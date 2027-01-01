'use strict';
// Google owns the button. Initialise once, and route the result to the active form only.
let googleReady, googleClient, activeForm, renderNumber=0;
function loadIdentity(){
 if(window.google?.accounts?.id)return Promise.resolve(window.google.accounts.id);
 if(!googleReady)googleReady=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const timeout=setTimeout(failed,12000);
  function failed(){
   clearTimeout(timeout);script.remove();googleReady=null;reject(new Error('Google did not load'));
  }
  script.async=true;
  script.src='https://accounts.google.com/gsi/client';
  script.onerror=failed;
  script.onload=()=>{
   clearTimeout(timeout);
   if(window.google?.accounts?.id)resolve(window.google.accounts.id);else failed()
  };
  document.head.append(script)
 });
 return googleReady
}

function feedback(){
 mode='feedback';
 panel(`<div class="form"><div class="micro">Player feedback</div><h2>Send an idea</h2>
 <p>Sign in to post a suggestion. The text is public in Star Eater’s GitHub history. We omit your Google name and email. Leave out personal details.</p>
 <div id="auth"></div><div role="status" id="status">Connecting to Google…</div>
 <button type="button" class="link" id="retry" hidden>Retry sign-in</button>
 <a href="https://stareater.vercel.app/#feedback" id="official" target="_blank" rel="noopener" hidden>Open the live feedback form ↗</a>
 <form id="ideaForm">
 <label for="topic">Category</label><select id="topic"><option>Gameplay</option><option>Graphics</option><option>Balance</option><option>Accessibility</option><option>Other</option></select>
 <label for="idea">Your suggestion</label><textarea id="idea" minlength="10" maxlength="600" required placeholder="What would you change, and why?"></textarea>
 <label class="agree"><input id="consent" required type="checkbox"> I agree to publish this text permanently.</label>
 <div class="buttons"><button type="button" onclick="home()">Back</button><button id="submitIdea" class="primary" disabled>Publish suggestion</button></div></form></div>`);
 const form=$('ideaForm'),submit=$('submitIdea'),retry=$('retry'),auth=$('auth'),status=$('status');
 let credential=null,attempt=0,timer;
 const active=()=>mode==='feedback'&&form.isConnected;
 function say(text,canRetry=false){
  if(!active())return;
  status.textContent=text;retry.hidden=!canRetry
 }
 function reset(){
  clearTimeout(timer);credential=null;activeForm=null;auth.replaceChildren();submit.disabled=true;
 }
 function signedIn(r){
  if(!active()||!r.credential)return;
  clearTimeout(timer);credential=r.credential;submit.disabled=false;activeForm=null;
  auth.replaceChildren();say('Signed in with Google. Review your suggestion before publishing.')
 }
 async function connect(){
  if(!active())return;
  reset();
  let current=++attempt;
  if(location.protocol!=='https:'||window.top!==window.self){
   say('Open the live game in its own tab to sign in.');$('official').hidden=false;return
  }
  say('Connecting to Google…');
  const controller=new AbortController(),deadline=setTimeout(()=>controller.abort(),9000);
  try{
   const response=await fetch('/api/suggestions',{cache:'no-store',signal:controller.signal});
   if(!response.ok)throw Error();
   const {clientId,archiveOffline}=await response.json();
   if(!active()||current!==attempt)return;
   if(!clientId){
    say(archiveOffline?'The feedback archive is unavailable. You can keep editing here and retry.':'Feedback is offline on this deployment.',true);
    if(location.hostname!=='stareater.vercel.app')$('official').hidden=false;
    return
   }
   const id=await loadIdentity();
   if(!active()||current!==attempt)return;
   if(!googleClient){
    id.initialize({client_id:clientId,ux_mode:'popup',auto_select:false,use_fedcm_for_button:true,
     callback:r=>{
      if(activeForm && (!r.state||r.state===activeForm.state))activeForm.receive(r)
     }});
    googleClient=clientId
   }
   if(googleClient!==clientId){say('Reload the game to use the new sign-in settings.');return}
   const state='idea-'+(++renderNumber);
   activeForm={state,receive:signedIn};
   id.renderButton(auth,{theme:'outline',size:'large',text:'signin_with',shape:'rectangular',
    width:Math.max(200,Math.min(380,Math.floor(auth.clientWidth))),state,
    click_listener:()=>{
     if(!active()||current!==attempt||credential)return;
     clearTimeout(timer);say('Complete sign-in in the Google window.');
     timer=setTimeout(()=>{
      if(!credential&&active()&&current===attempt)say('Still waiting for Google. If no window opened, allow pop-ups for this site and retry.',true)
     },7000)
    }});
   say('If no sign-in window opens, allow pop-ups for this site and retry.',true)
  }catch{
   if(active()&&current===attempt)say('Google sign-in could not load. Check your connection and allow accounts.google.com, then retry.',true)
  }finally{clearTimeout(deadline)}
 }
 retry.onclick=connect;
 form.onsubmit=async event=>{
  event.preventDefault();
  if(!credential||!active()||submit.disabled)return;
  submit.disabled=true;say('Publishing…');
  const fields=Array.from(form.querySelectorAll('textarea,input,select'));
  fields.forEach(e=>e.disabled=true);
  try{
   const r=await fetch('/api/suggestions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({credential,category:$('topic').value,text:$('idea').value,publish:$('consent').checked})});
   const data=await r.json();
   if(!active())return;
   if(!r.ok||!data.ok){
    if(r.status===401){reset();say('Sign in again to publish. Your draft is still here.',true)}
    else say(data.error||'Could not confirm your post.');
    return
   }
   reset();form.reset();say('Published. Thanks for helping shape Star Eater!')
  }catch{say('Could not confirm your post. Please try again later.')}
  finally{if(active()){fields.forEach(e=>e.disabled=false);submit.disabled=!credential}}
 };
 connect()
}
