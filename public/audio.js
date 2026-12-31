'use strict';
// The music is an independent looping mix. Never block flight on audio playback.
const soundtrack=(()=>{
 const track=new Audio('./horizon.mp3');
 track.preload='none';
 track.loop=true;
 let started=false,gain=null,target=0,unlock=false;
 function volume(){
  const v=meta.music/100*(mode==='play'?1:mode==='pause'?.22:.52);
  target=document.hidden?0:v;
  if(gain){
   gain.gain.setTargetAtTime(target,ac.currentTime,.11)
  }else track.volume=target;
 }
 function toggle(){
  if(!started||document.hidden||!meta.music){track.pause();return}
  if(!unlock&&location.protocol!=='file:'&&ac?.createMediaElementSource){
   unlock=true;
   try{
    gain=ac.createGain();gain.gain.value=0;
    ac.createMediaElementSource(track).connect(gain);gain.connect(ac.destination)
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
 function init(){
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
  document.addEventListener('visibilitychange',toggle);
  document.addEventListener('click',e=>{
   if(e.target.closest('button')&&!e.target.closest('#system')&&track.paused&&meta.music)begin()
  });
  paint()
 }
 return {init,begin,volume,open};
})();
