'use strict';
// Perihelion — original 4/4 score. All events use the AudioContext clock.
// Subdivisions are counted from one origin, never from successive timer ticks.
const soundtrack=(()=>{
 const beat=60/108, tick=beat/4;
 const roots=[38,34,41,36,38,43,33,36,34,36,38,41,43,39,34,33];
 const phrases=[
  [[0,57,3],[3,62,4],[8,65,6],[14,64,2]],
  [[2,60,4],[7,58,3],[10,53,5]],
  [[0,57,5],[6,60,3],[10,65,4]],
  [[0,67,6],[8,64,3],[12,60,3]],
  [[0,62,9],[10,57,3],[13,53,3]],
  [[0,55,4],[6,58,5],[12,62,4]],
  [[0,64,4],[5,60,3],[8,57,7]],
  [[2,55,3],[6,60,4],[12,64,3]]
 ];
 let master,noise,horn,origin,next=0,timer,started=false;
 let pending=[],lastHit=-1,lastBig=-1;
 const hz=n=>440*2**((n-69)/12);
 function output(src,t,level,attack,hold,release,cutoff){
  const env=ac.createGain(),g=env.gain;
  g.setValueAtTime(0,t);g.linearRampToValueAtTime(level,t+attack);
  g.setValueAtTime(level,t+attack+hold);
  const end=t+attack+hold+release;
  g.exponentialRampToValueAtTime(.00001,end);
  if(cutoff){
   const filter=ac.createBiquadFilter();filter.frequency.value=cutoff;filter.Q.value=.4;
   src.connect(filter);filter.connect(env)
  }else src.connect(env);
  env.connect(master);src.start(t);src.stop(end+.01)
 }
 function bow(t,n,d,g,soft=false){
  for(const cents of [-6,6]){
   const src=ac.createOscillator();src.type='sawtooth';
   src.frequency.value=hz(n);src.detune.value=cents;
   output(src,t,g*.5,soft?.19:.019,d,soft?.85:.19,hz(n)*(soft?2.9:5.2))
  }
 }
 function brass(t,n,d,g){
  if(!horn){bow(t,n,d,g*.34);return}
  const src=ac.createBufferSource();src.buffer=horn;
  src.playbackRate.value=2**((n-50)/12);
  output(src,t,g,.024,d,.32)
 }
 function wash(t,level,length,cutoff){
  const src=ac.createBufferSource();src.buffer=noise;
  output(src,t,level,.003,.006,length,cutoff)
 }
 function drum(t,g,high=false){
  const base=high?114:57;
  for(const k of [1,1.51,2.13]){
   const o=ac.createOscillator();
   o.frequency.setValueAtTime(base*k*1.76,t);
   o.frequency.exponentialRampToValueAtTime(base*k,t+.041);
   output(o,t,g/(k*k),.003,.009,(high?.42:.87)/k)
  }
  wash(t,g*.81,high?.28:.15,high?5200:1800)
 }
 function schedule(i,t){
  const s=i%16,bar=Math.floor(i/16)%16,root=roots[bar];
  const playing=mode==='play',combat=playing&&!!boss;
  const chase=playing&&(combat||combo>=4||enemies.length>=3||p.energy>=24);
  const third=[34,36,41,39].includes(root)?4:3;
  if(s===0){
   bow(t,root-12,beat*3.6,.105,true);
   bow(t,root+7,beat*3.4,.046,true);
   bow(t,root+12+third,beat*3.1,.033,true)
  }
  if(!playing)return;
  if(collapse){
   if(s%4===0)brass(t,root+19,beat*.78,.52);
   return
  }
  if(s%4===0){
   drum(t,s===0?.34:s===8?.29:.18);
   bow(t,root+(s===12?7:0),beat*.46,.135)
  }
  if(s===4||s===12||s===10)drum(t,s===10?.115:.18,true);
  if(s===7||s===14)drum(t,.14);
  if(chase){
   if(s%2===0)bow(t,root+[12,19,12+third,19,12,24,19,12][s/2],.083,.095);
   if([3,6,11,15].includes(s))drum(t,.12,true);
   if(s===0||s===10)brass(t,root+12,.28,.46)
  }
  if(combat){
   if(s===0||s===6||s===12){
    brass(t,root+7,.34,.6);brass(t,root+19,.31,.36);drum(t,.2)
   }
   if(s%2)wash(t,.07,.17,4700);
   if(!s)wash(t,.16,1.5,9500)
  }
  if(p.hp<=2&&(s===0||s===3||s===8||s===11))drum(t,.23);
  if(bar%4!==3||chase){
   for(const [at,n,len] of phrases[bar%8]){
    if(s!==at)continue;
    const note=bar<8?n:root+12+[0,third,7,12][Math.floor(at/4)];
    brass(t,note,Math.min(.64,len*tick*.77),combat?.8:.66)
   }
  }
 }
 function pump(){
  if(!master||!meta.music||document.hidden||ac.state!=='running')return;
  const now=ac.currentTime;
  next=Math.max(next,Math.ceil((now-origin)/tick));
  while(origin+next*tick<now+.12){
   schedule(next,origin+next*tick);next++
  }
 }
 function volume(){
  if(!master)return;
  const v=document.hidden?0:meta.music/100*(mode==='play'?1:mode==='pause'?.16:.46);
  master.gain.setTargetAtTime(v,ac.currentTime,.034);
  if(!v||mode!=='play')flush(true)
 }
 function flush(force=false){
  if(!pending.length)return;
  const now=ac.getOutputTimestamp?.().contextTime;
  const audible=now>0?now:ac.currentTime-(ac.outputLatency||0);
  const keep=[];
  for(const event of pending){
   if(force||ac.state!=='running'||event.time<=audible+.008||ac.currentTime-event.time>.25)event.draw();
   else keep.push(event)
  }
  pending=keep
 }
 // Physics resolves on input. The shock front and orchestral hit share a sixteenth.
 function accent(big,draw){
  if(!timer||!meta.music||document.hidden||ac.state!=='running')return draw();
  const i=Math.max(0,Math.ceil((ac.currentTime+.006-origin)/tick)),t=origin+i*tick;
  if(lastHit!==i){drum(t,.32);lastHit=i}
  if(big&&lastBig!==i){
   const root=roots[Math.floor(i/16)%16];
   brass(t,root+12,.32,.82);brass(t,root+19,.32,.55);
   wash(t,.19,1.25,8500);drum(t,.24,true);lastBig=i
  }
  pending.push({time:t,draw})
 }
 function setup(){
  master=ac.createGain();master.gain.value=0;
  const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=5;
  master.connect(limiter);limiter.connect(ac.destination);
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
  const samples=noise.getChannelData(0);
  let seed=127;
  for(let i=0;i<samples.length;i++){seed=seed*16807%2147483647;samples[i]=seed/1073741824-1}
  // A short stereo hall tail, with no delay on the dry signal.
  const room=ac.createConvolver(),wet=ac.createGain();wet.gain.value=.29;
  const ir=ac.createBuffer(2,Math.floor(ac.sampleRate*1.68),ac.sampleRate);
  for(let ch=0;ch<2;ch++){
   const channel=ir.getChannelData(ch);
   for(let i=0;i<channel.length;i++)channel[i]=samples[(i+ch*5347)%samples.length]*(1-i/channel.length)**3
  }
  room.buffer=ir;master.connect(room);room.connect(wet);wet.connect(limiter);
  origin=ac.currentTime+.045;
  // One original horn section sample, played at different pitches by the score.
  ac.decodeAudioData(Uint8Array.from(atob(hornData),c=>c.charCodeAt(0)).buffer).then(b=>horn=b).catch(()=>{});
 }
 function toggle(){
  if(!started||!ac)return;
  if(!meta.music||document.hidden){
   clearInterval(timer);timer=null;volume();return
  }
  try{
   if(!master)setup();
   volume();pump();
   if(!timer)timer=setInterval(pump,25);
   $('mixNotice').textContent=''
  }catch{
   $('mixNotice').textContent='Music unavailable on this device.'
  }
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
   if(e.target.closest('button')&&!e.target.closest('#system')&&!timer&&meta.music)begin()
  });
  paint()
 }
 const hornData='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';
 return {init,begin,volume,open,accent,flush};
})();
