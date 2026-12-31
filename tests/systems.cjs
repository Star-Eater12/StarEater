const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=name=>fs.readFileSync(require.resolve('../public/'+name+'.js'),'utf8');
let idOptions,buttonOptions,initializations=0,configRequests=0,posts=0,timeoutId=0;
const noop=()=>{},timers=new Map(),storage=new Map(),listeners={};
const mockAudio={paused:true,pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()}};
const sounds=[],levels=[];
function param(){return {value:0,setValueAtTime:noop,linearRampToValueAtTime:noop,exponentialRampToValueAtTime:noop,
 setTargetAtTime:v=>levels.push(v)}}
function node(){return {connect:noop,frequency:param(),gain:param(),detune:param(),Q:param(),
 threshold:param(),ratio:param(),playbackRate:param(),start:t=>sounds.push(t),stop:noop}}
const ctx={state:'running',currentTime:0,sampleRate:24000,createGain:node,createOscillator:node,
 createBiquadFilter:node,createBufferSource:node,createConvolver:node,createDynamicsCompressor:node,
 createBuffer:(n,size)=>({length:size,getChannelData:()=>new Float32Array(size)}),
 decodeAudioData:async()=>({})};
const elements=new Map();
function el(id){
 if(!elements.has(id))elements.set(id,{style:{setProperty:noop},hidden:true,isConnected:true,
  setAttribute:noop,addEventListener:noop,getContext:()=>({}),replaceChildren:noop,
  querySelectorAll:()=>[],clientWidth:375,reset:noop,closest:()=>null});
 return elements.get(id);
}
const context=vm.createContext({
 innerWidth:1200,innerHeight:720,devicePixelRatio:1,
 onresize:null,onblur:null,onkeydown:null,onkeyup:null,requestAnimationFrame:noop,
 location:{protocol:'https:',hostname:'stareater.vercel.app',hash:''},
 localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
 document:{getElementById:el,createElement:el,addEventListener:(k,fn)=>(listeners[k]??=[]).push(fn)},
 AudioContext:function(){return ctx},atob,setInterval:fn=>{ctx.pump=fn;return 1},clearInterval:()=>{ctx.pump=null},AbortController,
 setTimeout:(fn)=>{timers.set(++timeoutId,fn);return timeoutId},clearTimeout:id=>timers.delete(id),
 google:{accounts:{id:{initialize(o){idOptions=o;initializations++},renderButton(el,o){buttonOptions=o}}}},
 fetch:async(path,opts)=>{
  assert.equal(path,'/api/suggestions');
  if(opts.method==='POST'){
   posts++;assert.equal(JSON.parse(opts.body).credential,'mock-response');
   return {ok:false,status:401,json:async()=>({error:'Expired'})}
  }
  configRequests++;return {ok:true,json:async()=>({clientId:'example-client'})}
 }
});
context.window=context.self=context.top=context;
const run=s=>vm.runInContext(s,context);
const tick=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 // Match the exact load order in the shipped page.
 const html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
 for(const m of html.matchAll(/<script src="\.\/(\w+)\.js"/g))run(source(m[1]));
 assert.equal(run('mode'),'intro');
 assert.match(el('layer').innerHTML,/Launch expedition/);
 assert.equal(sounds.length,0);
 // Simulate a device without WebGL. Use a still for reduced motion or unsupported video.
 let drawn,still=false;
 context.Image=class{naturalWidth=1280};
 context.HTMLVideoElement=class{};
 context.matchMedia=()=>({matches:still});
 Object.assign(el('video'),{play:mockAudio.play,pause:mockAudio.pause,readyState:2});
 run('c').drawImage=frame=>{drawn=frame};
 run('space.title()');assert.equal(drawn,el('video'));assert.equal(drawn.muted,true);
 still=true;run('space.title()');
 assert.equal(el('video').paused,true);assert.equal(drawn.src,'./eclipse.webp');
 still=false;run('space.title()');assert.equal(el('video').paused,false);
 run('start()');
 assert.equal(el('video').paused,true);
 assert.ok(ctx.pump);
 ctx.currentTime=.1;
 run('p.energy=24;shots=[{x:0,y:0}];pulse()');
 assert.equal(run('shots.length'),0);
 assert.equal(run('p.flash'),0);
 const impact=sounds.at(-1);
 assert.ok(Math.abs(impact-(.045+60/108/4))<1e-6);
 ctx.currentTime=impact;run('soundtrack.flush()');
 assert.equal(run('p.flash'),.48);
 // Compare the same downbeat with and without a boss.
 function downbeat(bar){
  ctx.currentTime=.045+bar*4*60/108-.05;
  sounds.length=0;ctx.pump();return sounds.length
 }
 const quiet=downbeat(16);
 run('combo=5');const chase=downbeat(32);
 run('wake()');const combat=downbeat(48);
 assert.ok(quiet>0 && chase>quiet && combat>chase);
 el('musicVolume').oninput({target:{value:'0'}});
 assert.equal(ctx.pump,null);assert.equal(run('muted'),false);
 run('p.energy=24;p.flash=0;pulse()');assert.equal(run('p.flash'),.48);
 el('musicVolume').oninput({target:{value:'29'}});
 assert.equal(levels.at(-1),.29);
 el('sfx').onclick();assert.equal(run('muted'),true);assert.ok(ctx.pump);
 el('sound').onclick();assert.equal(run('mode'),'pause');assert.ok(levels.at(-1)<.1);
 assert.equal(JSON.parse(storage.get('StarEater.save.1')).music,29);
 run('play();finish(false);home();feedback()');await tick();
 assert.equal(configRequests,1);assert.equal(initializations,1);
 assert.equal(idOptions.client_id,'example-client');
 assert.equal(idOptions.use_fedcm_for_button,true);
 buttonOptions.click_listener();
 for(const cb of timers.values())cb();
 assert.equal(el('retry').hidden,false);
 let old=buttonOptions.state;
 el('idea').value='Make space bigger';
 await el('retry').onclick();
 assert.equal(initializations,1);
 idOptions.callback({credential:'stale',state:old});
 assert.equal(el('submitIdea').disabled,true);
 idOptions.callback({credential:'mock-response',state:buttonOptions.state});
 assert.equal(el('submitIdea').disabled,false);assert.equal(posts,0);
 await el('ideaForm').onsubmit({preventDefault:noop});
 assert.equal(posts,1);assert.equal(el('submitIdea').disabled,true);
 assert.equal(el('idea').value,'Make space bigger');assert.equal(el('retry').hidden,false);
 await el('retry').onclick();run('home()');
 idOptions.callback({credential:'stale',state:buttonOptions.state});
 assert.equal(run('mode'),'intro');
 assert.equal(el('submitIdea').disabled,true);
 context.location.protocol='file:';run('feedback()');await tick();
 assert.equal(el('official').hidden,false);
 console.log('Audio and feedback UI checks passed.');
})().catch(err=>{console.error(err);process.exitCode=1});
