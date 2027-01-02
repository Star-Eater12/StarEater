'use strict';
// The music is an independent looping mix. Never block flight on audio playback.
const soundtrack=(()=>{
 const track=new Audio('./horizon.mp3');
 track.preload='none';
 track.loop=true;
 let inFilm=false;
 let started=false,gain=null,target=0,unlock=false;
 // Both recordings run at 120 BPM. Keep the two sector loops on the
 // opening track's clock and fade between them at the next beat.
 let filter,echo,buffer,loading=false,sector=0,loop,previous='',nextCheck=0;
 function prepare(){
  if(!gain||!ac.createBiquadFilter||loading)return;
  loading=true;
  filter=ac.createBiquadFilter();filter.frequency.value=18000;
  const delay=ac.createDelay();delay.delayTime.value=.375;
  echo=ac.createGain();echo.gain.value=0;
  filter.connect(gain);filter.connect(delay).connect(echo).connect(gain);
  fetch('./sectors.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b))
   .then(b=>{buffer=b;previous=''}).catch(()=>{loading=false})
 }
 function switchTo(id){
  if(id===sector||!buffer)return;
  const now=ac.currentTime,wait=.5-track.currentTime%.5,when=now+wait;
  if(loop){
   loop.level.gain.setTargetAtTime(0,when,.16);
   loop.src.stop(when+1)
  }
  sector=id;
  bed.gain.setTargetAtTime(id?0:1,when,.16);
  if(!id){loop=null;return}
  const src=ac.createBufferSource(),level=ac.createGain();
  src.buffer=buffer;src.loop=true;src.loopStart=(id-1)*16;src.loopEnd=id*16;
  level.gain.value=0;level.gain.setTargetAtTime(1.13,when,.16);
  src.connect(level).connect(filter);src.start(when,src.loopStart);
  loop={src,level}
 }
 let bed;
 function react(){
  if(!meta.sectorScore||!filter||!p||mode!=='play'||track.paused||!meta.music)return 0;
  const beat=track.currentTime%.5;
  if(ac.currentTime>=nextCheck){
   nextCheck=ac.currentTime+.09;
   switchTo(phase%3);
   const intensity=Math.min(1,(boss ? .6 : 0)+Math.min(combo,16)/22+
    enemies.filter(e=>dist(e)<260).length*.1+p.flash);
   const delayMix=Math.min(.18,p.skills[1]*.03+p.skills[0]*.02+intensity*.09);
   const state=[intensity,delayMix,sector].join();
   if(previous!==state){
    previous=state;
    filter.frequency.setTargetAtTime(2100+intensity*15200,ac.currentTime,.14);
    echo.gain.setTargetAtTime(delayMix,ac.currentTime,.15)
   }
  }
  return Math.exp(-beat*11)
 }
 function volume(){
  if(filter&&(mode==="intro"||inFilm||!meta.sectorScore)){
   switchTo(0);previous='';
   filter.frequency.setTargetAtTime(18000,ac.currentTime,.2);
   echo.gain.setTargetAtTime(0,ac.currentTime,.15)
  }
  const v=meta.music/100*(mode==='play'||inFilm?1:(mode==='pause'||mode==='choose')?.22:.52);
  target=document.hidden?0:v;
  if(gain){
   gain.gain.setTargetAtTime(target,ac.currentTime,.11)
  }else track.volume=target;
 }
 function toggle(){
  if(!started||document.hidden||!meta.music){
   if(gain){switchTo(0);gain.gain.setTargetAtTime(0,ac.currentTime,.025)}
   track.pause();return
  }
  if(!unlock&&location.protocol!=='file:'&&ac?.createMediaElementSource){
   unlock=true;
   try{
    gain=ac.createGain();gain.gain.value=0;
    gain.connect(ac.destination);
    const input=ac.createMediaElementSource(track);
    prepare();
    if(filter){
     bed=ac.createGain();input.connect(bed).connect(filter)
    }else input.connect(gain)
   }catch{gain=null}
  }
  volume();
  if(track.paused)track.play().then(()=>{$('mixNotice').textContent=''}).catch(error=>{
   if(error.name!=='AbortError')$('mixNotice').textContent='Music unavailable. Tap the volume slider to retry.'
  })
 }
 function begin(){
  started=true;audio();toggle()
 }
 function paint(){
  $('scoreMode').textContent=meta.sectorScore?'Score · Adaptive':'Score · Epic';
  $('musicVolume').value=meta.music;
  $('musicValue').textContent=meta.music+'%';
  $('sfx').textContent=muted?'Off':'On';
  $('sfx').setAttribute('aria-pressed',String(!muted))
 }
 function open(show){
  $('mix').hidden=!show;
  $('sound').setAttribute('aria-expanded',String(show));
  if(show&&mode==='play')pauseRun();
  if(show)paint()
 }
 function selectScore(){
  track.loop=!inFilm;
  const url=inFilm?'./reckoning.mp3':meta.sectorScore?'./orbit.mp3':'./horizon.mp3';
  if(!track.src?.endsWith(url.slice(1)))track.src=url
 }
 function film(playing,seconds=0){
  if(!playing){track.pause();return}
  inFilm=true;selectScore();
  track.currentTime=seconds;begin()
 }
 function leaveFilm(){
  track.pause();
  if(mode==='over')started=false;
  inFilm=false;selectScore();volume();toggle()
 }
 function init(){
  selectScore();
  $('scoreMode').onclick=()=>{
   meta.sectorScore=!meta.sectorScore;selectScore();save();paint();begin()
  };
  $('screen').hidden=!document.fullscreenEnabled;
  $('screen').onclick=async()=>{
   try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen()
   }catch{$('screen').hidden=true}
  };
  if(!Number.isFinite(meta.music))meta.music=36;
  meta.music=clamp(meta.music,0,100);
  muted=meta.effects===false;
  $('sound').onclick=()=>open($('mix').hidden);
  $('closeMix').onclick=()=>open(false);
  $('sfx').onclick=()=>{audio();muted=!muted;meta.effects=!muted;paint();save();tone(500,800)};
  $('musicVolume').oninput=e=>{meta.music=Number(e.target.value);paint();begin();save()};
  $('musicVolume').onpointerdown=begin;
  document.addEventListener('pointerdown',e=>{if(!$('system').contains(e.target))open(false)});
  document.addEventListener('visibilitychange',()=>{if(mode!=='finale'||document.hidden)toggle()});
  document.addEventListener('click',e=>{
   if(mode!=='finale'&&e.target.closest('button')&&!e.target.closest('#system')&&track.paused&&meta.music)begin()
  });
  paint()
 }
 return {init,begin,volume,open,react,film,leaveFilm};
})();
