const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=name=>fs.readFileSync(require.resolve('../public/'+name+'.js'),'utf8');
let idOptions,buttonOptions,initializations=0,configRequests=0,posts=0,timeoutId=0;
const noop=()=>{},timers=new Map(),storage=new Map(),listeners={};
const mockAudio={paused:true,pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()}};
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
 Audio:function(){return mockAudio},AbortController,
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
 assert.equal(mockAudio.paused,true);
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
 assert.equal(mockAudio.loop,true);assert.equal(mockAudio.paused,false);
 el('musicVolume').oninput({target:{value:'0'}});
 assert.equal(mockAudio.paused,true);assert.equal(run('muted'),false);
 el('musicVolume').oninput({target:{value:'29'}});
 assert.equal(mockAudio.volume,.29);
 el('sfx').onclick();assert.equal(run('muted'),true);assert.equal(mockAudio.paused,false);
 el('sound').onclick();assert.equal(run('mode'),'pause');assert.ok(mockAudio.volume<.1);
 assert.equal(JSON.parse(storage.get('StarEater.save.1')).music,29);
 const film=Object.assign(el('finalFilm'),{paused:true,currentTime:0,play:mockAudio.play,pause:mockAudio.pause,load:noop,removeAttribute:noop,getAttribute(name){return this[name]}});
 context.history={replaceState:noop};
 run('play();phase=2;p.lvl=12;wake()');
 assert.equal(run('sunNames[phase]'),'THE LAST SUN');
 run('hurt(boss,100)');
 assert.ok(run('boss.flare'));assert.equal(run('mode'),'play');
 run('boss.fire=0;step(1/120)');assert.equal(run('shots.length'),14);
 const wins=run('meta.wins');
 run('hurt(boss,boss.hp); for(let j=0;j<160&&mode==="play";j++)step(1/120)');
 assert.equal(run('mode'),'finale');assert.equal(run('meta.wins'),wins+1);
 film.onplaying();assert.equal(mockAudio.currentTime,53.8);
 film.currentTime=16;run('lastSun.draw()');assert.ok(+el('earthTitle').style.opacity>0);
 film.onended();el('skipFilm').onclick();
 assert.equal(run('mode'),'over');assert.equal(run('meta.wins'),wins+1);
 run('start(); finish(true)');el('skipFilm').onclick();film.onended();
 assert.equal(run('mode'),'over');assert.equal(run('meta.wins'),wins+2);
 run('showEnding(true)');film.onended();el('playFilm').onclick();el('skipFilm').onclick();
 assert.equal(run('meta.wins'),wins+2);
 // The real-time director and the fallback use the same controls.
 let ms=0,sceneTime=-1;
 context.performance={now:()=>ms};
 el('cinema').classList={add:noop,remove:noop};
 Object.assign(run('space'),{finale(t){sceneTime=t},prepareEnding:noop});
 run('showEnding(true)');assert.equal(film.hidden,true);
 el('playFilm').onclick();ms=16000;run('lastSun.draw()');assert.equal(sceneTime,16);
 el('toggleFilm').onclick();ms+=4000;run('lastSun.draw()');assert.equal(sceneTime,16);
 el('seekFilm').oninput({target:{value:'22'}});assert.equal(sceneTime,22);
 el('toggleFilm').onclick();ms+=14100;run('lastSun.draw()');
 assert.equal(el('playFilm').textContent,'Replay finale');
 el('playFilm').onclick();ms+=1500;run('lastSun.draw()');assert.equal(sceneTime,1.5);
 el('skipFilm').onclick();assert.equal(run('meta.wins'),wins+2);
 run('start();finish(true)');ms+=36100;run('lastSun.draw()');
 assert.equal(run('mode'),'over');assert.equal(run('meta.wins'),wins+3);
 assert.equal(el('overlay').hidden,false);
 console.log('The Last Sun, WebGL timeline, replay and video fallback passed.');
 run('start();finish(false);home();feedback()');await tick();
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
 verifySeeds();
 console.log('Audio and feedback UI checks passed.');
})().catch(err=>{console.error(err);process.exitCode=1});

// Isolate the Web Audio graph from the feedback mocks above.
async function testScore(){
 const starts=[],gains=[],cuts=[];
 const param=values=>({setTargetAtTime(v){values.push(v)}});
 const node=props=>({connect(other){return other},...props});
 const ac={currentTime:1,createGain:()=>node({gain:param(gains)}),
  createMediaElementSource:()=>node(),createDelay:()=>node({delayTime:{}}),
  createBiquadFilter:()=>node({frequency:param(cuts)}),
  createBufferSource:()=>node({start:(t,offset)=>starts.push(offset),stop:noop}),
  decodeAudioData:async()=>({})};
 const ctx=vm.createContext({ac,Audio:function(){return {...mockAudio,currentTime:1.2,paused:true}},
  audio:noop,document:{},location:{protocol:'https:'},$:()=>({}),
  fetch:async()=>({arrayBuffer:async()=>({})}),meta:{music:50,sectorScore:true},mode:'play',
  phase:0,boss:null,enemies:[],combo:0,p:{skills:[1,0],flash:0}});
 const exec=s=>vm.runInContext(s,ctx);
 exec(source('audio')+';soundtrack.begin()');await tick();
 exec('soundtrack.react()');const quiet=cuts.at(-1);
 exec('phase=1;combo=16;ac.currentTime++;soundtrack.react()');
 assert.ok(cuts.at(-1)>quiet);
 exec('phase=2;ac.currentTime++;soundtrack.react()');
 assert.deepEqual(starts,[0,16]);
 exec('meta.music=0;soundtrack.begin()');
 assert.equal(gains.at(-1),0);
 console.log('Adaptive mix, both sector changes and mute passed.');
}
testScore().catch(err=>{console.error(err);process.exitCode=1});

// Inspect the actual instanced geometry sent to WebGL without a browser.
function testSolarSystem(){
 const rows=[];
 const gl=new Proxy({
  DYNAMIC_DRAW:1,STATIC_DRAW:2,
  bufferData(target,data,usage){
   if(usage!==1)return;
   for(let i=0;i<data.length;i+=16){
    if(data[i+4]===1||data[i+4]===3||data[i+15]===19)
      rows.push(data.subarray(i,i+16))
   }
  }
 },{get:(obj,key)=>obj[key]??(()=>true)});
 const cv={getContext:()=>gl,width:1600,height:900};
 const renderer=vm.runInNewContext(source('space')+'\ncreateSpace')(cv);
 renderer.finale(11);
 const planets=rows.filter(b=>b[4]===1);
 assert.deepEqual(planets.map(b=>b[15]),[10,11,12,13,14,15,16,17]);
 assert.deepEqual(rows.filter(b=>b[4]===3).map(b=>b[15]),[15]);
 let previous=0;
 for(const b of planets){
  const distance=Math.hypot(b[0],b[1]-24);
  assert.ok(distance>previous);previous=distance
 }
 for(const [w,h] of [[1600,900],[390,844]]){
  cv.width=w;cv.height=h;
  const camera=Math.max(1.17*h,.71*w)/Math.min(w/1600,h/900);
  for(let f=13*24;f<21*24;f++){
   rows.length=0;renderer.finale(f/24);
   const earth=rows.find(b=>b[15]===-2),moon=rows.find(b=>b[15]===19);
   // Exact conic bounds of a perspective-projected sphere along the line of centers.
   const dx=moon[0]-earth[0],dy=moon[1]-earth[1],d=Math.hypot(dx,dy);
   function limb(b,sign){
    const z=camera-b[2],r=b[3],u=(b[0]*dx+b[1]*dy)/d;
    return (u*z+sign*r*Math.sqrt(z*z+u*u-r*r))/(z*z-r*r)
   }
   assert.ok(limb(moon,-1)>limb(earth,1),'Lunar overlap at frame '+f)
  }
 }
 console.log('Eight planets and 384 projected Moon positions passed.')
}
testSolarSystem();

function verifySeeds(){
 const preview=run('worldSpec(0x0011aabb,9)');
 assert.equal(preview.id,0);
 assert.equal(run("seedCode(0x0011aabb)"),"0011AABB");
 assert.notEqual(preview.seed,run('worldSpec(0x0011aabc,9).seed'));
 const runAgain=()=>run(`(()=>{
  start(0x0011aabb,9);
  const items=food.filter(item=>item.type===1);
  while(items.length<10){spawnFood(0,0,1);items.push(food[food.length-1])}
  return items.slice(0,10).map(({id,seed,r})=>({id,seed,r}))
 })()`);
 const planets=runAgain();
 assert.deepEqual(planets[0],preview);
 assert.deepEqual(planets,runAgain());
}
