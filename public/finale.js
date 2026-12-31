'use strict';
// The Last Sun uses a media clock, so dropped frames never advance its captions.
const lastSun=(()=>{
 const $=id=>document.getElementById(id);
 let active=null;
 const film=$('finalFilm'),wrap=$('cinema'),skip=$('skipFilm'),play=$('playFilm');
 const labels=[
  ['lastTitle',.35,4.35],['systemTitle',9.15,12.95],['earthTitle',13.28,17.4],
  ['silence',26.95,30.5],['endMark',30.35,36]
 ];
 function draw(){
  const time=film.currentTime;
  for(const [id,start,end] of labels){
   const el=$(id),q=clamp(Math.min((time-start)/.78,(end-time)/.7),0,1);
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
  film.play().catch(()=>{
   if(active===session&&!document.hidden)play.hidden=false
  })
 }
 function exit(){
  if(!active)return;
  const done=active.done;
  active=null;film.pause();wrap.hidden=true;skip.hidden=true;
  $('sound').hidden=false;
  done()
 }
 function run(done,preview=false){
  if(active)return;
  active={done,preview};
  if(preview)film.poster='./last-sun.jpg';else film.removeAttribute('poster');
  wrap.hidden=false;$('sound').hidden=true;skip.hidden=false;
  skip.textContent=preview?'Back to game':'Skip';
  $('filmControls').hidden=!preview;
  $('filmError').hidden=true;
  film.currentTime=0;
  play.hidden=!preview;
  play.textContent='Play finale';
  $('toggleFilm').textContent='Play';
  draw();
  if(!film.getAttribute('src')||film.error){film.src='./last-sun.mp4';film.load()}
  if(!preview)resume()
 }
 function toggle(){
  if(!active)return;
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
   film.currentTime=+e.target.value;
   if(!film.paused)soundtrack.film(true,film.currentTime);
   draw()
  };
  play.onclick=$('toggleFilm').onclick=()=>{soundtrack.begin();toggle()};
  document.addEventListener('visibilitychange',()=>{
   if(!active)return;
   if(document.hidden){active.resume=!film.paused;film.pause()}
   else if(active.resume)resume()
  })
 }
 function preload(){
  if(!film.getAttribute('src')){film.preload='auto';film.src='./last-sun.mp4'}
 }
 return {init,run,draw,exit,toggle,preload}
})();
