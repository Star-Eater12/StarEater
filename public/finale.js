'use strict';
// Drive the WebGL sequence and fallback from the same timeline controls.
const lastSun=(()=>{
 const $=id=>document.getElementById(id);
 let active=null;
 const film=$('finalFilm'),wrap=$('cinema'),skip=$('skipFilm'),play=$('playFilm');
 const labels=[
  ['earthTitle',12.15,16.3],
  ['silence',26.55,31.75],['consequence',28.86,31.75],['endMark',32,35.35]
 ];
 function position(){
  if(!active?.native)return film.currentTime;
  return Math.min(36,active.offset+(active.playing?(performance.now()-active.start)/1000:0))
 }
 function draw(){
  if(!active)return;
  const time=position();
  if(active.native){
   if(time<27&&space.finale)space.finale(time);
   const fade=Math.max(clamp((time-25.52)/.91,0,1),clamp(1-Math.abs(time-11.2)/.78,0,1));
   if(time>=35.35&&time<36&&active.playing)wrap.classList.add('blackout');else wrap.classList.remove('blackout');

   wrap.style.backgroundColor='rgba(0,0,0,'+fade+')';
   if(time===36&&active.playing){
    active.offset=36;active.playing=false;
    $('toggleFilm').textContent='Play';
    film.onended();
    if(!active)return
   }
  }
  for(const [id,start,end] of labels){
   const el=$(id),q=clamp(Math.min((time-start)/.78,(end-time)/(id==='endMark'?1.13:.7)),0,1);
   el.style.opacity=q*q*(3-2*q)
  }
  if(active?.preview){
   $('filmTime').textContent='0:'+String(Math.floor(time)).padStart(2,'0')+' / 0:36';
   $('seekFilm').value=time
  }
 }
 function resume(){
  if(!active||document.hidden)return;
  const session=active;
  play.hidden=true;
  if(active.native){
   if(active.offset>=36)active.offset=0;
   active.start=performance.now();active.playing=true;
   $('toggleFilm').textContent='Pause';
   soundtrack.film(true,active.offset);return
  }
  soundtrack.film(true,film.currentTime);
  film.play().catch(()=>{
   if(active===session&&!document.hidden){soundtrack.film(false);play.hidden=false}
  })
 }
 function exit(){
  if(!active)return;
  const done=active.done;
  if(active.native){
   c.clearRect?.(0,0,canvas.width,canvas.height);
   $('overlay').hidden=false;wrap.style.backgroundColor='';
   wrap.classList.remove('native','blackout');film.hidden=false
  }
  active=null;film.pause();wrap.hidden=true;skip.hidden=true;
  $('sound').hidden=false;
  done()
 }
 function run(done,preview=false){
  if(active)return;
  active={done,preview,native:!!space.finale,offset:0,playing:false};
  if(active.native){
   space.prepareEnding();film.hidden=true;
   $('overlay').hidden=true;wrap.classList.add('native')
  }
  if(!active.native&&preview)film.poster='./last-sun.jpg';else film.removeAttribute('poster');
  wrap.hidden=false;$('sound').hidden=true;skip.hidden=false;
  skip.textContent=preview?'Back to game':'Skip';
  $('filmControls').hidden=!preview;
  $('filmError').hidden=true;
  film.currentTime=0;
  play.hidden=!preview;
  play.textContent='Play finale';
  $('toggleFilm').textContent='Play';
  draw();
  if(!active.native&&(!film.getAttribute('src')||film.error)){film.src='./last-sun.mp4';film.load()}
  if(!preview)resume()
 }
 function toggle(){
  if(!active)return;
  if(active.native){
   if(!active.playing)return resume();
   active.offset=position();active.playing=false;film.onpause();return
  }
  if(film.paused){
   if(film.ended)film.currentTime=0;
   resume()
  }else film.pause()
 }
 function init(){
  skip.onclick=exit;
  film.onended=()=>{
   if(!active)return;
   if(!active.preview)return exit();
   play.textContent='Replay finale';play.hidden=false;
   soundtrack.film(false)
  };
  film.onerror=()=>{
   if(!active)return;
   if(!active.preview)return exit();
   $('filmError').hidden=false
  };
  film.onplaying=()=>{
   if(!active)return;
   $('toggleFilm').textContent='Pause';play.hidden=true;
   soundtrack.film(true,film.currentTime)
  };
  film.onwaiting=()=>{if(active)soundtrack.film(false)};
  film.onpause=()=>{
   if(!active)return;
   if(!active.preview&&!document.hidden){play.hidden=false;play.textContent='Resume'}
   $('toggleFilm').textContent='Play';soundtrack.film(false)
  };
  $('seekFilm').oninput=e=>{
   if(active?.native){
    active.offset=+e.target.value;active.start=performance.now();
    if(active.playing)soundtrack.film(true,active.offset);
    draw();return
   }
   film.currentTime=+e.target.value;
   if(!film.paused)soundtrack.film(true,film.currentTime);
   draw()
  };
  play.onclick=$('toggleFilm').onclick=toggle;
  document.addEventListener('visibilitychange',()=>{
   if(!active)return;
   if(document.hidden){active.resume=active.native?active.playing:!film.paused;if(active.resume)toggle()}
   else if(active.resume)resume()
  })
 }
 function preload(){
  if(space.finale)return space.prepareEnding();
  if(!film.getAttribute('src')){film.preload='auto';film.src='./last-sun.mp4'}
 }
 return {init,run,draw,exit,toggle,preload}
})();
