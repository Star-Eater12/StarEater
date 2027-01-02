'use strict';
const $=id=>document.getElementById(id),canvas=$('sky'),c=$('overlay').getContext('2d'),layer=$('layer'),TAU=Math.PI*2,{sin,cos,hypot,atan2,random,floor,max,min,abs,sqrt}=Math;
const rand=(a,b)=>a+(b-a)*random(),pick=a=>a[floor(random()*a.length)],clamp=(n,a,b)=>max(a,min(n,b)),mint='#79ffda',pink='#ff5586',gold='#ffd77c',violet='#b398ff',ice='#6dd8ff';
let W,H,D,U,R,clock=0,mode='intro',ac,muted=false,last=0;
function disk(x,y,r,col){if(r<=0)return;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function ring(x,y,r,col,w=1){if(r<=0)return;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()}
function line(x,y,a,b,col,w){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
function path(pts,col){c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fillStyle=col;c.fill()}
let space;
try {space=createSpace(canvas)} catch(err){console.error(err)}
if(!space)space=compatibilityRenderer();
function resize(){
 W=innerWidth;H=innerHeight;D=min(devicePixelRatio||1,1.8,Math.sqrt(2350000/(W*H)));
 for(let cv of [canvas,$('overlay')]){cv.width=W*D;cv.height=H*D}
 U=clamp(min(W/910,H/630),.6,1.85);R=hypot(W,H)/U/2;
 if(pReady&&mode!=='atlas'&&mode!=='finale'&&mode!=='intro'&&mode!=='vault')render()
}
let pReady=false;
onresize=resize;resize();
function audio(){try{if(!ac)ac=new AudioContext();if(ac.state==='suspended')ac.resume()}catch(e){}}
function tone(f,end,len=.1,amp=.04,type='sine'){if(muted||!ac)return;let a=ac.currentTime,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,a+len);v.gain.setValueAtTime(amp,a);v.gain.exponentialRampToValueAtTime(.0001,a+len);o.connect(v);v.connect(ac.destination);o.start();o.stop(a+len)}
function titleArt(){c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);space.title(W,H,clock)}
const key='StarEater.save.1';let meta={runs:0,suns:0,rifts:0,endless:0,dailyBest:0,cores:0,best:0,wins:0,perks:[0,0,0]},stored=true;
try{Object.assign(meta,JSON.parse(localStorage.getItem(key)||'{}'))}catch(e){stored=false}
function save(){try{localStorage.setItem(key,JSON.stringify(meta))}catch(e){stored=false}}
function panel(html,intro=false){
 if(mode!=='intro'&&mode!=='vault')space.stopTitle?.();
 if(typeof soundtrack!=='undefined')soundtrack.volume();
 if(mode!=='feedback'&&typeof activeForm!=='undefined')activeForm=null;
 layer.hidden=false;layer.className=intro?'intro':'';layer.innerHTML='<section class="'+(intro?'':'center')+'">'+html+'</section>';layer.scrollTop=0;$('pause').style.display='none';$('hud').style.display='none';release()}
const forgePaths=[
 ['Dense core',4,pink,'+1 starting heart'],
 ['Long reach',2,mint,'+24 pull radius'],
 ['Quick ignition',3,gold,'−0.18 s dash cooldown'],
 ['Tidal lock',0,violet,'Planets strike nearby ships on capture. +36 blast radius per rank.'],
 ['Echo burst',6,ice,'Each burst releases a second wave. +2 damage per rank.'],
 ['Storm relay',1,gold,'Rifts call lightning on nearby ships. +1 strike per rank.']
];
// Append new ranks in memory without touching the old balance or save key.
meta.perks=forgePaths.map((_,i)=>meta.perks?.[i]??0);
const priceFor=i=>(i<3?forgePrices:[15,30,50,80,120])[meta.perks[i]];
function vault(){
 mode='vault';
 panel(`<div class="micro">◆ ${meta.cores} cores available</div><h2>Stellar forge</h2>
 <p>Permanent upgrades for Expedition and Endless. Select a card to buy one rank.</p>
 <div class="grid forge">${forgePaths.map(([name,id,col,desc],i)=>{
  const cost=priceFor(i);
  return `<button class="card" style="--col:${col}" onclick="forge(${i})" ${!cost||meta.cores<cost?'disabled':''}>
  ${glyph(id,col)}<h3>${name}</h3><p>${desc}</p><small>${meta.perks[i]}/5 · ${cost?cost+' ◆':'Max'}</small></button>`
 }).join('')}</div>
 <div class="buttons"><button onclick="home()">Back</button><button class="primary" onclick="start()">Begin run →</button></div>
 <small>${stored?'Saved on this device':'Storage unavailable · this session only'}</small>`)
}
function forge(i){
 const cost=priceFor(i);
 if(cost&&meta.cores>=cost){
  const scroll=layer.scrollTop;
  meta.cores-=cost;meta.perks[i]++;save();tone(260,960,.3);vault();layer.scrollTop=scroll
 }
}
let collapse=null,mines=[];let p,food,enemies,shots,fx,lasers,keys={},stick=null,age,enemyTime,bonus,shake,notice,boss,options,earned,spawnCount,comboTime,combo,zoom,phase,dirX,dirY;
const skills=[
['◉','Moon swarm','Gain a moon that smashes ships and blocks incoming fire.',mint,5],
['ϟ','Chain lightning','Strike nearby enemies automatically. More ranks add arcs.',ice,4],
['◎','Gravity well','Pull matter from 48 units farther away and accelerate it.',violet,4],
['➤','Comet drive','Dash more often and leave a larger shockwave.',gold,4],
['✚','Second heart','Gain a heart slot and restore two hearts.',pink,4],
['✧','Stolen cannon','Fire homing plasma at the nearest enemy.',mint,5],
['✹','Nova bloom','Every fifth bite blasts nearby enemies.',gold,4],
['⟡','Flux engine','Move 15% faster and deal extra ram damage.',ice,3]
];
function release(){keys={};stick=null}
function play(){space.stopTitle?.();if(document.activeElement)document.activeElement.blur();mode='play';if(typeof soundtrack!=='undefined'){soundtrack.open(false);soundtrack.volume()}layer.hidden=true;$('hud').hidden=false;$('hud').style.display='block';$('pause').style.display='block';$('dash').style.display='block';release()}
function start(systemSeed=freshSeed(),firstPlanet=0){
if(runType!==1&&!unlocked(build))build=0;
pReady=true;collapse=null;mines=[];audio();if(typeof soundtrack!=="undefined")soundtrack.begin();tone(90,420,.55);p={x:0,y:0,cx:0,cy:0,cxv:0,cyv:0,leanX:0,leanY:0,dx:0,dy:0,wake:[],heat:0,spin:0,vx:0,vy:0,r:15,echo:0,feed:0,hp:5+meta.perks[0],max:5+meta.perks[0],xp:0,seen:new Set(),need:evolutionCost(1),lvl:1,mass:0,cd:0,dash:0,inv:1,skills:Array(8).fill(0),arc:0,gun:0,bites:0};
food=[];enemies=[];shots=[];fx=[];lasers=[];boss=null;age=0;enemyTime=3.6;bonus=0;shake=0;notice=0;earned=0;spawnCount=0;combo=comboTime=0;zoom=1;phase=0;dirX=1;dirY=0;
initRun();
p.worldSeed=runType===1?Number(runDate.replace(/-/g,'')):systemSeed>>>0;
p.worldIndex=runType===1?0:firstPlanet;
const sky=worldSpec(p.worldSeed,p.worldIndex+1);
p.skyClass=sky.id;p.skySeed=sky.seed;
// Preserve the opening tutorial, then vary the order of later patrols.
p.patrols=patrols.map((list,i)=>{
 const order=list.slice(),first=i?0:3;
 if(runType!==1)for(let j=order.length-1;j>first;j--){
  const k=first+floor(random()*(j-first+1));
  [order[k],order[j]]=[order[j],order[k]]
 }
 return order
});
for(let i=0;i<10;i++){let a=i*2.4,r=85+i*24;spawnFood(cos(a)*r,sin(a)*r,0)}
for(let i=0;i<70;i++)spawnFood();play();message('Pull in the blue shards',mint,2.4)
}
function message(str,col=mint,d=1.6){$('toast').textContent=str;$('toast').style.color=col;$('toast').style.opacity=1;notice=d}
function addCore(n){meta.cores+=n;earned+=n;meta.best=max(meta.best,p.mass);save()}
function choose(){
mode='choose';tone(320,1250,.4);let pool=skills.map((_,i)=>i).filter(i=>p.skills[i]<skills[i][4]);options=[];
if(pool.length<3)pool=skills.map((_,i)=>i);
if(p.lvl===2)options.push(pick([0,1,5]));
while(options.length<3){let i=pick(pool);if(!options.includes(i))options.push(i)}
panel(`<div class="micro">Level ${p.lvl} &nbsp; / &nbsp; +1 core banked</div>
 <h2>Choose a mutation</h2>
 <div class="draft">${options.map((i,j)=>{
  let [,name,desc,col,cap]=skills[i],rank=p.skills[i];
  const full=rank>=cap;
  if(full){name='Overclock';desc='Restore one heart and recharge your burst.'}
  else if(i===1&&p.skills[0])desc='Your moons add an extra lightning arc.';
  else if(i===5&&p.skills[2])desc='Gravity Well lets homing shots pierce a second ship.';
  return `<button style="--col:${col}" onclick="mutate(${j})">
   ${glyph(i,col)}<span><b>${name}</b><small>${full?'Instant':rank?'Rank '+rank+' → '+(rank+1):'New'}</small>
   <span class="detail">${desc}</span></span><kbd>${j+1}</kbd></button>`
 }).join('')}</div><small>${p.lvl%4===0?'Sun approaching · Dash through its core':'Press 1–3 or tap a mutation'}</small>`)
layer.className='evolve';
}
function mutate(j){if(mode!=='choose')return;let i=options[j];if(p.skills[i]>=skills[i][4]){p.hp=min(p.max,p.hp+1);p.energy=24}else p.skills[i]++;if(i===4&&p.max<14){p.max++;p.hp=min(p.max,p.hp+2)}p.inv=1.25;play();tone(500,1000);if(runType===1&&p.lvl===6&&meta.day!==runDate){meta.day=runDate;addCore(4);message('Daily trial complete · +4 cores',gold)}else if(p.lvl%4===0)wake();else message(skills[i][1]+' online',skills[i][3])}
function pauseRun(){if(mode==='pause'){play();return}if(mode!=='play')return;mode='pause';panel(`<div class="micro">Level ${p.lvl} · ${p.mass} mass · ${earned} ◆</div><h2>Orbit suspended</h2><p>Thrust with WASD, arrows or drag. Release to coast. Brake with X or hold the stick at center. Dash through red ships and suns with Space or the dash button. Dashing also clears nearby bullets. Absorb blue-marked salvage and planets to grow.</p><p style="margin-top:16px">${skills.map((s,i)=>p.skills[i]?s[1]+' '+p.skills[i]:'').filter(Boolean).join(' · ')||'No mutations yet'}</p><div class="buttons"><button class="primary" onclick="play()">Resume</button><button onclick="finish(false)">End run</button></div>`)}
function showEnding(preview=false){
 mode='finale';release();space.stopTitle?.();
 $('hud').hidden=true;$('hud').style.display='none';$('pause').style.display='none';layer.hidden=true;
 if(typeof soundtrack!=='undefined')soundtrack.open(false);
 lastSun.run(()=>{
  if(preview){history.replaceState(null,'',location.pathname+location.search);home()}
  else showResults(true);
  if(typeof soundtrack!=='undefined')soundtrack.leaveFilm()
 },preview)
}
function finish(win){
 if(mode==='over'||mode==='finale')return;
 if(runType===2)meta.endless=max(meta.endless,p.mass);
 if(runType===1){meta.dailyBest=max(meta.dailyDate===runDate?meta.dailyBest:0,p.mass);meta.dailyDate=runDate}
 if(win)meta.wins++;
 addCore(0);
 if(win&&typeof lastSun!=='undefined'){showEnding();return}
 showResults(win)
}
function showResults(win){
 mode='over';if(!win)tone(250,35,.7);panel(`<div class="micro">${win?'Flight log':phase+' suns eaten'} · +${earned} cores</div><h2>${win?'End of transmission.':'Gravity collapsed.'}</h2><p>Level ${p.lvl} &nbsp; · &nbsp; ${p.mass.toLocaleString()} mass &nbsp; · &nbsp; ${floor(age/60)}m ${floor(age%60)}s</p><p style="margin-top:10px">${kills} ships · ${runRifts} rifts · ${peak} best chain ${p.mass>record?'· Personal best':''}</p><p style="margin-top:15px">${win?'No signal from Earth.':earned?'Your cores are safe. Spend them in the forge before diving back in.':'Dash through attackers. Steering away from a sun makes it chase you.'}</p><div class="buttons"><button class="primary" onclick="start()">New run →</button><button onclick="vault()">Forge · ${meta.cores} ◆</button><button onclick="home()">Title</button></div>`)}
function edge(distance){let a=random()*TAU,r=distance||min(W,H)/U/zoom*.63;return [p.x+cos(a)*r,p.y+sin(a)*r]}
function spawnFood(x,y,type){
if(x===undefined)[x,y]=edge(rand(max(245,pullRadius()*1.34),R*1.29/zoom));
if(type===undefined)type=random()<.055?1:0;
food.push({x,y,type,r:type===0?rand(4,7):type===1?rand(12,21):10,seed:random()*TAU,id:floor(random()*6),vx:0,vy:0});
if(type===1)Object.assign(food[food.length-1],worldSpec(p.worldSeed,p.worldIndex++))
}
// Alternate pressure and recovery. Each sun unlocks more complex patrols.
const roster={
 scout:[15,2,'#ff5775'],gunner:[20,3,'#ff916b'],lancer:[17,3,'#ffba51'],
 weaver:[19,4,'#e077ff'],carrier:[24,6,'#ff7869'],drone:[10,1,'#ff596a'],
 warden:[23,6,'#ffcc6d']
};
const patrols=[
 ['scout','lancer','gunner','scout','carrier','scout','weaver','gunner','lancer','scout'],
 ['warden','gunner','lancer','scout','carrier','weaver','gunner','lancer'],
 ['weaver','scout','lancer','warden','carrier','gunner','scout','lancer','gunner']
];
const lessons={lancer:'Lancer  /  Sidestep the amber line',carrier:'Carrier  /  Watch for two drones',weaver:'Weaver  /  Dash through violet mines',warden:'Warden  /  Ram to break its shield'};
function spawnEnemy(kind,point,offset=0){
 const [x,y]=point||edge();
 if(!kind){
  const list=p.patrols[phase%3];
  kind=runRule===2&&spawnCount%2===0?'gunner':list[spawnCount%list.length];
  if((kind==='weaver'||kind==='warden')&&enemies.some(e=>e.kind===kind))kind='scout';
  spawnCount++;
 }
 const [r,base]=roster[kind],hp=base+(kind==='drone'?0:min(phase,8));
 let e={x,y,kind,hp,max:hp,r,fire:1.55,flash:0,hit:0,turn:random()*TAU,
  charge:0,rush:0,shield:kind==='warden',born:age,vx:cos(offset)*(point?220:0),vy:sin(offset)*(point?220:0)};
 enemies.push(e);
 if(lessons[kind]&&!p.seen.has(kind)&&!boss){p.seen.add(kind);message(lessons[kind],roster[kind][2],2.65)}
 return e
}
function steer(e,a,d,dt){
 let v=94+min(5,phase)*18,orbit=25;
 switch(e.kind){
  case 'sun':v=d>275?165:d<145?-32:32;orbit=34;break;
  case 'gunner':v=d>250?105:d<175?-70:0;orbit=74;break;
  case 'drone':v=152;orbit=58*sin((age-e.born)*6);break;
  case 'carrier':v=68;orbit=24;break;
  case 'warden':v=e.shield?84:120;orbit=15;break;
  case 'weaver':
   v=d>220?125:d<136?-58:12;orbit=121;
   if(e.fire<=0&&d<325&&mines.length<6){
    mines.push({x:e.x,y:e.y,t:0});e.fire=2.7
   }
   break;
  case 'lancer':
   if(e.rush>0){
    e.rush=max(0,e.rush-dt);e.a=e.lock;
    e.vx=cos(e.lock)*625;e.vy=sin(e.lock)*625;
    if(!e.rush){e.vx*=.17;e.vy*=.17}
    return
   }
   if(e.charge>0){
    e.a=e.lock;e.vx=e.vy=0;e.charge=max(0,e.charge-dt);
    if(!e.charge){e.rush=.64;e.fire=3.45}
    return
   }
   if(e.fire<=0&&d<318){
    e.lock=a;e.charge=1.04;e.vx=e.vy=0;tone(230,520,.36,.038,'triangle');return
   }
   v=d>270?138:d<165?-98:0;orbit=82;break
 }
 if(runRule===3)v*=1.24;
 if(d>R/zoom*.9)v=320;
 const side=sin(e.turn+1)>0?1:-1,w=1-Math.exp(-(e===boss?1.7:4.7)*dt);
 e.vx=(e.vx||0)*(1-w)+w*(cos(a)*v-sin(a)*side*orbit);
 e.vy=(e.vy||0)*(1-w)+w*(sin(a)*v+cos(a)*side*orbit)
}
function updateMines(dt){
 for(const f of mines){
  f.t+=dt;
  const d=dist(f);
  if(d<80&&p.dash>0){
   f.t=8;burst(f.x,f.y,violet);spawnFood(f.x,f.y,1);
   p.energy=min(24,p.energy+3)
  }else if(f.t>=1.15&&(d<64||f.t>=6.5)){
   if(d<64)damage();
   wave(f.x,f.y,64,violet);f.t=8
  }
 }
 mines=mines.filter(f=>f.t<7&&dist(f)<R*1.6/zoom)
}
function warningArt(project){
 function point(x,y){const [u,v]=project(x-p.x,y-p.y);return [W/2+u,H/2+v]}
 c.save();
 for(const f of mines){
  const [x,y]=point(f.x,f.y),[a]=point(f.x+64,f.y),[,b]=point(f.x,f.y+64);
  const live=f.t>=1.15;
  c.beginPath();c.ellipse(x,y,abs(a-x),abs(b-y),0,0,TAU);
  c.fillStyle=live?'#df6bff21':'#df6bff0a';c.fill();
  c.strokeStyle=live?'#ee84ffbf':'#f9d6ff55';c.lineWidth=1.5;c.stroke();
  ring(x,y,live?10:21-f.t*9,'#ffb3ff',1.8);
  disk(x,y,4,'#fff2fd')
 }
 for(const e of enemies){
  if(e.flare&&e.fire<.7){
   const [x,y]=point(e.x,e.y);
   for(let j=0;j<20;j++){
    if(j%10<3)continue;
    const a=j*TAU/20+(e.turn+1)*Math.PI/3;
    const [u,v]=point(e.x+205*cos(a),e.y+205*sin(a));
    line(x+.48*(u-x),y+.48*(v-y),u,v,'#ffb656aa',2)
   }
  }
  if(e.charge>0){
   const [x,y]=point(e.x,e.y),[a,b]=point(e.x+400*cos(e.lock),e.y+400*sin(e.lock));
   line(x,y,a,b,'#ff9b292c',11);c.setLineDash([11,6]);line(x,y,a,b,'#ffbe5c',2);
   c.setLineDash([]);ring(x,y,13+22*e.charge,'#ffd891',2)
  }
  if(e.shield){const [x,y]=point(e.x,e.y);ring(x,y,e.r*1.47*U*zoom,'#ffd78a',2)}
 }
 c.restore()
}
const evolutionCost=level=>level===1?52:Math.round(34+22*level+1.12*level*level);
const forgePrices=[5,14,28,55,95];
const sunNames=['HELIOS','VIOLET GIANT','THE LAST SUN'];
function wake(){
if(phase===2&&runType!==2&&typeof lastSun!=='undefined')lastSun.preload();
let [x,y]=edge(min(W,H)/U/zoom*.37),hp=[44,105,185][phase%3]+floor(phase/3)*85;
boss={x,y,kind:'sun',born:age,r:phase%3===2?83:54+(phase%3)*8,hp,max:hp,fire:2.1,flash:0,hit:0,turn:0};enemies.push(boss);shots=[];mines=[];p.cd=0;p.hp=min(p.max,p.hp+1);message(phase%3===2?'THE LAST SUN  /  Dash through its core':'DASH THROUGH THE SUN',gold,2.4);tone(140,46,1,.1,'triangle')
}
function burst(x,y,col,n=10,s=155){for(let i=0;i<n;i++){let a=random()*TAU,v=rand(30,s),life=rand(.17,.55);fx.push({x,y,vx:cos(a)*v,vy:sin(a)*v,life,max:life,col,r:rand(1.2,3.8)})}}
function wave(x,y,r,col){fx.push({x,y,r,col,life:.36,max:.36,wave:true})}
function hurt(e,d){
if(mode!=='play'||e.hp<=0)return;
if(e.shield){
 if(d>=7){e.shield=false;wave(e.x,e.y,66,gold);tone(720,110,.21)}
 else d*=.16
}
e.hp-=d;e.flash=.1;
if(e===boss&&phase%3===2&&!e.flare&&e.hp>0&&e.hp<=e.max*.5){
 e.flare=true;e.fire=1.65;shots=[];mines=[];p.cd=0;
 wave(e.x,e.y,345,gold);message('CORONA BREACH  /  Find the gaps',gold,1.6)
}
if(e.hp>0)return;
burst(e.x,e.y,e===boss?gold:pink,e===boss?80:16,300);shake=max(shake,4);tone(145,39,.2,.06,'triangle');
if(e===boss){
collapse={x:e.x,y:e.y,r:e.r,q:0};phase++;meta.suns++;boss=null;shots=[];mines=[];p.hp=p.max;p.inv=2;
if(phase===1)p.skills[0]++;
if(phase===2)p.skills[5]++;
p.feed+=60;p.mass+=1000;addCore(5);shake=5;wave(e.x,e.y,490,gold);tone(300,32,1.05,.12,'triangle');
if(phase===3&&runType!==2){$('hud').hidden=true;$('hud').style.display='none';return}
message(phase===1?'SUN I   /   +1 ORBITAL MOON':phase===2?'SUN II   /   +1 PLASMA CANNON':'Sun consumed · +5 cores',gold,2.4);
for(let i=0;i<12;i++)spawnFood(e.x+rand(-130,130),e.y+rand(-130,130),0)
 }else{
 kills++;
 // Keep the defeated hull visible until its debris crosses the horizon.
 spawnFood(e.x,e.y,0);
 const hull=food[food.length-1];
 Object.assign(hull,{r:e.r,wreck:true,fall:0,angle:atan2(e.y-p.y,e.x-p.x),
  orbit:dist(e),tail:[],duration:.68});
 if(e.kind==='carrier'&&enemies.length<14){
  for(const side of [-1,1]){
   const a=(e.a||0)+side*1.35;
   spawnEnemy('drone',[e.x+cos(a)*34,e.y+sin(a)*34],a)
  }
 }
 if(e.kind==='lancer'&&e.rammed){p.cd=min(p.cd,.4);wave(e.x,e.y,120,gold)}
 const loot=e.kind==='drone'?1:e.kind==='warden'?6:3;
 for(let i=1;i<loot;i++)spawnFood(e.x+rand(-18,18),e.y+rand(-18,18),i===0&&random()<.13?2:0)}
}
function damage(){if(p.inv>0||p.dash>0||mode!=='play')return;p.hp--;p.inv=1.08;shake=6;combo=0;burst(p.x,p.y,pink,18);tone(190,42,.35,.08,'sawtooth');if(p.hp<=0)finish(false)}
function dash(){
if(collapse||mode!=='play'||p.cd>0)return;audio();
let x=(+!!keys.d-!!keys.a),y=(+!!keys.s-!!keys.w);if(stick){x=stick.x;y=stick.y}
if(!x&&!y){let e=nearby(360)[0];if(e){x=e.x-p.x;y=e.y-p.y}}
let d=hypot(x,y);if(d){dirX=x/d;dirY=y/d}
p.dash=.28;p.heat=1;
 p.vx=p.vx*.48+dirX*176;p.vy=p.vy*.48+dirY*176;p.inv=max(p.inv,.43);p.cooldown=p.cd=max(.65,2.25-.18*perk(2)-.32*p.skills[3])*(runRule===1?.65:1);p.dx=dirX;p.dy=dirY;
for(let e of enemies)e.rammed=false;
tone(440,44,.24,.1,'triangle');wave(p.x,p.y,85,mint);shake=3
}
const dist=e=>hypot(e.x-p.x,e.y-p.y);
function nearby(r){return enemies.filter(e=>e.hp>0&&dist(e)<r).sort((a,b)=>dist(a)-dist(b))}
function moon(j){let a=age*2.9+j*TAU/p.skills[0],r=66+p.r;return [p.x+cos(a)*r,p.y+sin(a)*r]}
function pullRadius(){
 return 111+24*perk(1)+(runRule===3?54:0)+48*p.skills[2]+(p.r-15)*1.6
}
function eat(f){
 p.feed+=f.type===1?6:1;
 if(f.type===1){
  const radius=80+36*perk(3);
  wave(p.x,p.y,radius,gold);
  if(perk(3))for(const e of nearby(radius))hurt(e,2)
 }
p.heat=min(1,p.heat+(f.type===1?.36:.105));
let n=f.type===1?3:1;if(!boss||p.xp<floor(p.need*.18))p.xp+=n;p.bites++;comboTime=1.35;combo++;peak=max(combo,peak);p.energy=min(24,p.energy+1);p.mass+=n*10*min(5,1+floor(combo/8));
if(f.type===2)p.hp=min(p.max,p.hp+1);
tone(330+min(15,combo)*24,800+combo%12*42,.09,.028);
if(p.skills[6]&&p.bites%5===0){let r=145+p.skills[6]*35;wave(p.x,p.y,r,gold);for(let e of nearby(r))hurt(e,1+p.skills[6])}
}
// Fixed-step flight. Thrust is bounded; drag and braking act on momentum.
function flight(dt){
 let x=+!!keys.d-!!keys.a,y=+!!keys.s-!!keys.w;
 if(stick){x=stick.x;y=stick.y}
 const n=hypot(x,y),input=min(1,n),mass=1+min(.48,(p.r-15)*.01+p.mass*.000003);
 if(n>.04){dirX=x/n;dirY=y/n}
 const speed=hypot(p.vx,p.vy),top=295+35*p.skills[7]+(runRule===0?68:0);
 const opposed=speed>0?max(0,-(dirX*p.vx+dirY*p.vy)/speed):0;
 const brake=keys.x||stick&&n<.08;
 const thrust=brake?0:input*top*(4.15+1.6*opposed)/mass;
 const drag=brake?15:(2.2+input*.65+1.3*speed/top+opposed*input*2.7)/mass;
 let ax=dirX*thrust,ay=dirY*thrust;
 if(boss&&!brake){
  const d=max(1,dist(boss)),gravity=min(370,9000000/(d*d+15000));
  ax+=(boss.x-p.x)/d*gravity;ay+=(boss.y-p.y)/d*gravity
 }
 const vx=p.vx,vy=p.vy;
 p.vx=(vx+dt*ax)/(1+dt*drag);p.vy=(vy+dt*ay)/(1+dt*drag);
 if(!input&&!boss&&speed<.6)p.vx=p.vy=0;
 // An integrated thrust pulse peaks mid-dash. Preserve the exit impulse.
 let surge=0;
 if(p.dash>0){
  const prev=p.dash;p.dash=max(0,prev-dt);
  surge=186*(cos(Math.PI*p.dash/.28)-cos(Math.PI*prev/.28))*.5;
  if(p.dash===0){p.vx+=p.dx*97;p.vy+=p.dy*97}
 }
 p.x+=(vx+p.vx)*dt*.5+p.dx*surge;p.y+=(vy+p.vy)*dt*.5+p.dy*surge;
 // Critically damped tracking rig. A short dash can outrun the camera.
 const follow=7.8;
 p.cxv+=((p.x-p.cx)*follow*follow-2*follow*p.cxv)*dt;
 p.cyv+=((p.y-p.cy)*follow*follow-2*follow*p.cyv)*dt;
 p.cx+=p.cxv*dt;p.cy+=p.cyv*dt;
 p.leanX=73*Math.tanh((p.x-p.cx)*.54/73);p.leanY=65*Math.tanh((p.y-p.cy)*.54/65);
 p.heat*=Math.exp(-dt*3.1);
 p.spin+=(1.85+speed*.002+p.heat*2.3+surge*.012/dt)*dt;
 p.wake.push({x:p.x,y:p.y,boost:surge>0});if(p.wake.length>53)p.wake.shift();
 let target=max(.87,1-(p.lvl-1)*.012)-min(.05,speed*.00014);
 zoom+=(target-zoom)*(1-Math.exp(-dt*3.3))
}
function spawnSystem(x,y){
 spawnFood(x,y,1);
 const planet=food[food.length-1],count=2+phase%3;
 for(let j=0;j<count;j++){
  spawnFood(x,y,0);
  const a=planet.seed+j*TAU/count,r=planet.r+19+j*4;
  Object.assign(food[food.length-1],{parent:planet,a,radius:r,x:x+r*cos(a),y:y+r*sin(a)})
 }
}
function gravityStep(dt,pull){
 for(const f of food){
  let dx=p.x-f.x,dy=p.y-f.y,d=hypot(dx,dy)||.01;
  if(f.parent){
   const host=f.parent;
   if(host.fall===undefined&&!host.dead&&d>pull*1.1&&dist(host)<R*1.32/zoom){
    f.a+=dt*1.45;f.x=host.x+cos(f.a)*f.radius;f.y=host.y+sin(f.a)*f.radius;
    f.vx=host.vx-sin(f.a)*f.radius*1.45;f.vy=host.vy+cos(f.a)*f.radius*1.45;
    continue
   }
   f.parent=null
  }
  // Once bound, fall in the moving frame of the hole. Keep the last
  // twelve positions for a curved tidal stream, even through a dash.
  if(f.fall!==undefined || d<max(2.95*p.r,pull*.54)+f.r){
   if(f.fall===undefined){
    f.fall=0;f.angle=atan2(-dy,-dx);f.orbit=d;f.tail=[];
    f.duration=(f.type===1?.92:.58)*clamp(d/(p.r*3),.2,1.1)
   }
   f.fall=min(1,f.fall+dt/f.duration);
   let q=f.fall,theta=f.angle+3.1*q+3.7*q*q;
   let radius=f.orbit*(1-.48*q-.52*q*q);
   let x=cos(theta)*radius,y=sin(theta)*radius;
   f.tail.push({x,y});if(f.tail.length>12)f.tail.shift();
   f.x=p.x+x;f.y=p.y+y;
   if(q===1){f.dead=true;eat(f)}
   continue
  }
  const radius=pull+f.r,falloff=clamp((radius*1.32-d)/(.43*radius),0,1);
  if(falloff>0){
   const ux=dx/d,uy=dy/d;
   // Softened inverse-square attraction and tangential frame dragging.
   const accel=falloff*min(7200,2450*(radius*radius)/(d*d+.26*radius*radius));
   let radial=f.vx*ux+f.vy*uy,tangent=f.vx*uy-f.vy*ux;
   let torque=(sqrt(accel*d)*.65-tangent)*5*falloff;
   let force=accel-2.85*radial*falloff;
   f.vx+=dt*(ux*force+uy*torque);f.vy+=dt*(uy*force-ux*torque);
   if(f.type===1){
    const kick=dt*accel*.012; p.vx-=ux*kick;p.vy-=uy*kick
   }
  }else{
   const drag=Math.exp(-dt*.86);
   f.vx=f.vx*drag+sin(f.seed*13)*11*(1-drag);f.vy=f.vy*drag+cos(f.seed*13)*11*(1-drag)
  }
  f.x+=f.vx*dt;f.y+=f.vy*dt
 }
}
// A drag field makes near misses curve without trapping incoming projectiles.
function bendShot(f,dt){
 let x=p.x-f.x,y=p.y-f.y,d=max(1,hypot(x,y));
 if(d>240)return;
 const speed=hypot(f.vx,f.vy)||1;
 const turn=dt*min(1.38,(p.r+20)*300/(d*d+2500))*(x*f.vy-y*f.vx)/(d*speed);
 let vx=f.vx*cos(turn)+f.vy*sin(turn);
 f.vy=f.vy*cos(turn)-f.vx*sin(turn);f.vx=vx
}

function step(dt){
if(collapse){
if(phase===3&&runType!==2){collapse=null;finish(true);return}
p.spin+=dt*4;collapse.q+=dt*.78;shake=2;
if(collapse.q>=1){collapse=null;shake=6;burst(p.x,p.y,gold,85,360);wave(p.x,p.y,500,mint);tone(75,740,.54,.11)}
return
}
age+=dt;p.flash=max(0,p.flash-dt);updateRift(dt);notice-=dt;shake=max(0,shake-29*dt);if(notice<=0)$('toast').style.opacity=0;
if((comboTime-=dt)<=0)combo=0;
p.inv-=dt;p.cd-=dt;flight(dt);updateMines(dt);
// Smooth, monotonic growth. Bound the hitbox even in Endless.
const goal=15+41*p.feed/(175+p.feed);
p.r+=(goal-p.r)*(1-Math.exp(-dt*6));
if(p.echo>0&&(p.echo-=dt)<=0){
 wave(p.x,p.y,370,ice);
 for(const e of nearby(370))hurt(e,2*perk(4))
}
let pull=pullRadius();
gravityStep(dt,pull);
food=food.filter(f=>!f.dead&&dist(f)<R*1.32/zoom);
while(food.length<min(180,74+floor(R/22)))spawnFood();
if((bonus-=dt)<0){bonus=3.6;let [a,b]=edge(rand(180,330));spawnSystem(a,b)}
if((enemyTime-=dt)<=0){if(enemies.length<min(12,5+phase*2))spawnEnemy();enemyTime=boss?5.4:max(1.5,3.65-p.lvl*.17)+(spawnCount%6===0?2.2:0)}
if(p.skills[1]&&(p.arc-=dt)<=0){let a=p.x,b=p.y;for(let e of nearby(290).slice(0,p.skills[1]+1+(p.skills[0]?1:0))){lasers.push({x:a,y:b,X:e.x,Y:e.y,life:.16});a=e.x;b=e.y;hurt(e,1+.5*p.skills[1]);p.arc=1.33}}
if(p.skills[5]&&(p.gun-=dt)<=0){let e=nearby(520)[0];if(e){shots.push({x:p.x,y:p.y,target:e,r:5,life:1.4});p.gun=.62/(1+.33*p.skills[5])}}
let moons=Array.from({length:p.skills[0]},(_,j)=>moon(j));
for(let e of enemies){
if(e.hp<=0)continue;
let d=dist(e),a=atan2(p.y-e.y,p.x-e.x);e.a=a;e.flash-=dt;e.hit-=dt;e.fire-=dt;
let isSun=e===boss,gun=e.kind==='gunner';
steer(e,a,d,dt);
e.x+=e.vx*dt;e.y+=e.vy*dt;
if(gun||isSun){
if(e.fire<=0&&d<R/zoom){
let count=isSun?[9,7,15][phase%3]:1;
if(isSun)e.turn++;
if(isSun&&e.flare){
 // Two opposite safe lanes rotate by a sixth of a turn per volley.
 for(let j=0;j<20;j++){
  if(j%10<3)continue;
  const angle=j*TAU/20+e.turn*Math.PI/3,speed=j%2?184:238;
  shots.push({x:e.x,y:e.y,vx:cos(angle)*speed,vy:sin(angle)*speed,r:7,life:5})
 }
 e.fire=1.24
}else{
for(let j=0;j<count;j++){let q=isSun&&phase%3===1?a+(j-3)*.17:a+j*TAU/count+(isSun?e.turn*.29:0),s=isSun?148+min(5,phase)*32:176;shots.push({x:e.x,y:e.y,vx:cos(q)*s,vy:sin(q)*s,r:isSun?7:5,life:5})}
if(isSun&&phase%3===2&&e.turn%2===0){for(let j=-2;j<=2;j++){let q=a+j*.19;shots.push({x:e.x,y:e.y,vx:cos(q)*300,vy:sin(q)*300,r:6,life:4})}}
e.fire=isSun?[1.65,e.turn%3===0?1.7:.48,1.1][phase%3]:2.4}}
}
if(p.dash>0&&d<p.r+e.r+22+p.skills[3]*12&&!e.rammed){e.rammed=true;hurt(e,7+2*p.skills[7]+p.skills[3]);wave(e.x,e.y,85,mint);shake=3}
else if(d<p.r+e.r-3&&e.hp>0&&age-e.born>.24){if(p.inv<=0){
 let impact=isSun?260:118;
 p.vx+=cos(a)*impact;p.vy+=sin(a)*impact;
 if(!isSun){e.vx=-cos(a)*390;e.vy=-sin(a)*390}
 damage()
}}
if(e.hit<=0&&moons.some(([u,v])=>hypot(u-e.x,v-e.y)<e.r+13)){hurt(e,2);e.hit=.47}
}
enemies=enemies.filter(e=>e.hp>0);
for(let f of shots){
f.life-=dt;
if(f.target){let e=f.target,d=hypot(e.x-f.x,e.y-f.y);if(e.hp<=0)f.life=0;else if(d<e.r+10){hurt(e,1.5);let next=p.skills[2]&&!f.pierced&&nearby(440).find(q=>q!==e);if(next){f.target=next;f.pierced=true}else f.life=0}else{f.x+=(e.x-f.x)/d*540*dt;f.y+=(e.y-f.y)/d*540*dt}}
else{bendShot(f,dt);f.x+=f.vx*dt;f.y+=f.vy*dt;if(moons.some(([u,v])=>hypot(u-f.x,v-f.y)<19)||p.dash>0&&dist(f)<90){f.life=0;burst(f.x,f.y,mint,3)}else if(dist(f)<p.r+f.r){damage();f.life=0}}
}
shots=shots.filter(f=>f.life>0);lasers=lasers.filter(f=>(f.life-=dt)>0);
for(let f of fx){f.life-=dt;if(!f.wave){f.x+=f.vx*dt;f.y+=f.vy*dt}}
fx=fx.filter(f=>f.life>0).slice(-450);
if(!collapse&&!boss&&p.xp>=p.need&&mode==='play'){p.xp-=p.need;p.lvl++;p.need=evolutionCost(p.lvl);addCore(1);choose()}
if(boss)p.xp=min(floor(p.need*.18),p.xp)
}
function render(){
 c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
 // Heat accelerates the plasma. Only growth and a sun collapse resize the horizon.
 const horizon=p.r*1.41*(collapse?1+sin(collapse.q*Math.PI)*1.25:1);
 let project=space.game(W,H,U*zoom,clock,p,{horizon,food,enemies,boss,shots,fx,lasers,phase:phase%3,collapse,moon,age,shake,rift,pull:pullRadius()});
 warningArt(project);
 let [ox,oy]=project(0,0);
 const beat=typeof soundtrack==='undefined'?0:soundtrack.react();
 if(beat&&combo>=4&&!collapse){
  c.save();c.globalAlpha=.38*beat;
  ring(W/2+ox,H/2+oy,(horizon*1.65+14*(1-beat))*U*zoom,[mint,violet,gold][phase%3],2);
  c.restore()
 }
 if(combo>=8){c.fillStyle=gold;c.textAlign='center';c.font='900 14px monospace';c.fillText('×'+min(5,1+floor(combo/8))+'  /  '+combo,W/2+ox,H/2+oy-(p.r+36)*U*zoom)}
 for(let e of enemies){
  let [x,y]=project(e.x-p.x,e.y-p.y),n=max(abs(x)/(W*.46),abs(y)/(H*.42));
  if(n>1){c.save();c.translate(W/2+x/n,H/2+y/n);c.rotate(atan2(y,x));path([9,0,-6,6,-3,0,-6,-6],e===boss?gold:roster[e.kind][2]);c.restore()}
  else if(e!==boss&&e.hp<e.max){let u=W/2+x-13,v=H/2+y-29;line(u,v,u+26,v,'#3f2941',3);line(u,v,u+26*e.hp/e.max,v,pink,3)}
 }
 if(stick){disk(stick.a,stick.b,47,'#ffffff10');ring(stick.a,stick.b,47,'#ffffff52',2);disk(stick.a+stick.x*40,stick.b+stick.y*40,17,'#ffffffe0')}
if(rift){
 let [x,y]=project(rift.x-p.x,rift.y-p.y),n=max(abs(x)/(W*.4),abs(y)/(H*.36),1);
 let a=W/2+x/n,b=H/2+y/n;
 if(n>1){c.save();c.translate(a,b);c.rotate(atan2(y,x));path([13,0,-7,8,-2,0,-7,-8],gold);c.restore()}
 else{c.strokeStyle=gold;c.lineWidth=4;c.beginPath();c.arc(a,b,37*U,-Math.PI/2,TAU*rift.hold/1.15-Math.PI/2);c.stroke()}
}
hudUpdate()
}
let movingKeys={arrowleft:'a',arrowright:'d',arrowup:'w',arrowdown:'s'};
onkeydown=e=>{
if(mode==='finale'){
 if(e.key==='Escape')lastSun.exit();
 if(e.code==='Space'&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();lastSun.toggle()}
 return
}
if(typeof soundtrack!=='undefined'&&!$('mix').hidden){
 if(e.key==='Escape'){soundtrack.open(false);$('sound').focus();return}
 if(e.target.closest('#mix'))return
}
if(mode==='atlas'){
 if(e.key==='Escape')leaveAtlas(false);
 if(e.target?.tagName!=='INPUT'&&e.key==='ArrowRight')setWorld(atlasIndex+1);
 if(e.target?.tagName!=='INPUT'&&e.key==='ArrowLeft')setWorld(atlasIndex-1);
 return
}
if(mode==='feedback'){if(e.key==='Escape')home();return}
if(e.repeat)return;let k=e.key.toLowerCase();k=movingKeys[k]||k;
if(mode==='choose'&&['1','2','3'].includes(k)){mutate(+k-1);return}
if(k==='escape'||k==='p'){pauseRun();return}
if(mode==='intro'&&k==='enter'&&document.activeElement===document.body){e.preventDefault();start();return}
if(mode!=='play')return;
if(k==='e'){pulse();return}
if(k===' '||k==='shift'){e.preventDefault();dash()}else keys[k]=true
};
onkeyup=e=>{let k=e.key.toLowerCase();delete keys[movingKeys[k]||k]};
canvas.oncontextmenu=e=>e.preventDefault();canvas.onpointerdown=e=>{if(e.button===2){dash();return}if(mode!=='play'||stick)return;audio();canvas.setPointerCapture(e.pointerId);stick={id:e.pointerId,a:e.clientX,b:e.clientY,x:0,y:0}};
canvas.onpointermove=e=>{if(!stick||stick.id!==e.pointerId)return;let x=e.clientX-stick.a,y=e.clientY-stick.b,n=max(38,hypot(x,y));stick.x=x/n;stick.y=y/n};
canvas.onpointercancel=canvas.onpointerup=e=>{if(stick&&e.pointerId===stick.id)stick=null};
$('pulse').onpointerdown=e=>{e.preventDefault();pulse()};
$('dash').onpointerdown=e=>{e.preventDefault();dash()};
onblur=()=>{release();if(mode==='play')pauseRun()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){space.stopTitle?.();if(mode==='play')pauseRun()}});
let accumulated=0;
function frame(now){
let dt=min(.08,(now-last)/1000);last=now;clock+=dt;
if(mode==='intro'||mode==='vault')titleArt();
else if(mode==='atlas')showWorld();
else if(mode==='finale')lastSun.draw();
else if(mode==='play'){accumulated+=dt;
 while(accumulated>=1/120&&mode==='play'){step(1/120);accumulated-=1/120}
 if(mode!=='play')accumulated=0;
 if(mode!=='finale')render()}
requestAnimationFrame(frame)
}
if(typeof soundtrack!=='undefined')soundtrack.init();
if(typeof lastSun!=='undefined')lastSun.init();
const requestedWorld=typeof location!=='undefined'&&worldLink(location.hash);
if(requestedWorld)atlas(...requestedWorld);
else if(typeof location!=='undefined'&&location.hash==='#last-sun')showEnding(true);
else if(typeof location!=='undefined'&&location.hash==='#feedback')feedback();else home();
requestAnimationFrame(frame);
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();if(mode==='play')pauseRun()});
canvas.addEventListener('webglcontextrestored',()=>{space=createSpace(canvas)||compatibilityRenderer();resize()});

// Shared gameplay, with simplified visuals for devices without WebGL 2.
function compatibilityRenderer(){
let back,stars,prevW,prevH;
const ships=typeof Image!=='undefined'?new Image():null;
const silhouettes=['scout','gunner','weaver','carrier','lancer','warden','drone'];
if(ships)ships.src='./ships.png';
// Use a render of the same 3D scene on devices where GPU rendering is unavailable.
let reel,poster,playing=false;
function stopTitle(){
 if(playing){playing=false;reel.pause()}
}
function cinematic(){
 if(typeof Image==='undefined'||document.hidden)return false;
 if(!poster){poster=new Image();poster.src='./eclipse.webp'}
 const motion=typeof HTMLVideoElement!=='undefined'&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(motion&&!reel){
  reel=document.createElement('video');
  reel.muted=true;reel.playsInline=true;reel.loop=true;reel.preload='auto';
  reel.src='./eclipse.mp4'
 }
 if(!motion)stopTitle();
 else if(!reel.error&&!playing){playing=true;reel.play().catch(()=>{})}
 const frame=motion&&!reel.error&&reel.readyState>=2?reel:poster;
 if(frame===poster&&!poster.naturalWidth)return false;
 const portrait=W<=720&&H>510;
 const w=portrait?W*1.63:max(W,H*1.6),h=w/1.6;
 const x=(portrait?.55:.714)*W-.714*w,y=(portrait?min(.23*H,.43*h):.434*H)-.434*h;
 c.drawImage(frame,x,y,w,h);
 if(portrait){
  const fade=c.createLinearGradient(0,y+.72*h,0,y+h);
  fade.addColorStop(0,'#03070c00');fade.addColorStop(1,'#03070c');
  c.fillStyle=fade;c.fillRect(0,y+.72*h,W,H)
 }
 return true
}
function glow(x,y,r,col,alpha=1){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()}
function make(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
function prepare(){
if(prevW===W&&prevH===H)return;
prevW=W;prevH=H;
back=make(W*D,H*D);let b=back.getContext('2d');b.scale(D,D);b.fillStyle='#040613';b.fillRect(0,0,W,H);
for(let i=0;i<80;i++){let x=random()*W,y=H*(.8-.6*x/W)+rand(-H*.27,H*.27),r=rand(.05,.4)*max(W,H),g=b.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,pick(['#5235bd10','#24468d16','#7026a90e','#15699710']));g.addColorStop(1,'#08072100');b.fillStyle=g;b.fillRect(x-r,y-r,r*2,r*2)}
for(let i=0;i<W*H/600;i++){b.fillStyle=pick(['#8593ff6a','#ffffff61','#86faff50']);b.fillRect(random()*W,random()*H,random()*1.4,1)}
stars=Array.from({length:420},()=>[random()*W,random()*H,rand(.05,.5),random()*TAU])
}function background(cx,cy,r,x=clock*16,y=0){
prepare();c.setTransform(D,0,0,D,0,0);c.drawImage(back,0,0,W,H);
for(let [sx,sy,z,a] of stars){let xx=((sx-x*z)%W+W)%W,yy=((sy-y*z)%H+H)%H;
let dx=xx-cx,dy=yy-cy,d=hypot(dx,dy)/r;
if(d<12){
 let a=1.74*Math.exp(-d*.49),k=1+3/(d*d+1);
 xx=cx+k*(dx*cos(a)-dy*sin(a));yy=cy+k*(dy*cos(a)+dx*sin(a))
}
c.globalAlpha=.6+.32*sin(clock*1.6+a);disk(xx,yy,z*2.7,'#daeaff');if(z>.46){line(xx-3,yy,xx+3,yy,'#97baff',.6);line(xx,yy-3,xx,yy+3,'#97baff',.6)}}
c.globalAlpha=1
}
const palettes=[['#ffce99','#ff784f','#691e66'],['#80ffe1','#208dc3','#18234f'],['#fac4ff','#9e60ff','#35217a'],['#fff2a1','#f58844','#7f234c'],['#c4faff','#41abd8','#123276'],['#f5f2d0','#8cbd79','#183244']];
function planet(x,y,r,id,tilt=0,seed=0){
let [a,b,d]=palettes[id%6];c.save();c.translate(x,y);c.rotate(tilt);
if(id===2){c.strokeStyle='#cdabff';c.lineWidth=r*.16;c.beginPath();c.ellipse(0,0,r*1.68,r*.34,0,Math.PI,TAU);c.stroke()}
let g=c.createRadialGradient(-r*.56,-r*.54,0,-r*.4,-r*.4,r*1.5);g.addColorStop(0,a);g.addColorStop(.52,b);g.addColorStop(.83,d);g.addColorStop(1,'#08091c');disk(0,0,r,g);
c.save();c.clip();for(let j=0;j<12;j++){c.beginPath();c.ellipse(-r*.2,(j/6-1.6+.06*sin(j+seed*3))*r,r*1.7,r*.73,0,0,TAU);c.strokeStyle=j%3?'#09102a21':'#ffffff21';c.lineWidth=r*(.025+(j%4)*.025+.012*sin(j*3+seed));c.stroke()}c.restore();
ring(0,0,r,a+'a1',r*.024);if(id===2){c.beginPath();c.ellipse(0,0,r*1.68,r*.34,0,0,Math.PI);c.strokeStyle='#caabff';c.lineWidth=r*.145;c.stroke()}
c.restore()
}
function hole(x,y,r,hero=false){
c.save();c.translate(x,y);let spin=hero?clock*1.48:p.spin;
c.rotate(-.28);
let hue=hero?'#ff8b57':phase===1?'#cf94ff':phase===2?'#ffbc63':'#ff8542';
glow(0,0,r*3.1,hero?'#df3a9c':'#31aacd',.5);glow(0,0,r*1.65,hue,.88);
function arcs(front){
let n=hero?260:105,pitch=.48;
for(let j=0;j<n;j++){
 let q=j/n,d=1.16+q*1.97,a=j*2.39+spin*2.95/d**1.5;
 let rr=r*d;
 for(let k=0;k<4;k++){
  let b=a-k*.16;
  if((sin(b)>0)!==front)continue;
  c.strokeStyle=j%7===0?'#fffbd9':j%4?hue:'#ffcc8a';
  c.globalAlpha=(1-q*.79)*(.37+.54*sin(j*77)**2)*(1-k*.22);
  c.lineWidth=r*(hero?.021:.065);
  c.beginPath();c.ellipse(0,0,rr,rr*pitch,0,b-.17,b+.01);c.stroke()
 }
 if(j%11===0&&(sin(a)>0)===front){
  c.globalAlpha=.96;glow(cos(a)*rr,sin(a)*rr*pitch,r*.22,'#fffada')
 }
}c.globalAlpha=1}
arcs(false);disk(0,0,r*1.06,'#02020a');ring(0,0,r*1.08,hue,r*.1);ring(0,0,r*1.035,'#fffce4',r*.042);
if(hero){for(let j=0;j<22;j++){c.beginPath();c.arc(0,0,r*(1.11+j*.012),Math.PI+.2+j*.02,TAU-j*.021);c.lineWidth=r*.014;c.strokeStyle='rgba(255,176,106,'+(.65-j*.028)+')';c.stroke()}}
for(let j=0;j<3;j++){
 let a=spin+j*TAU/3;
 for(let i=0;i<18;i++){
  let b=a-i*.069,d=r*(1.12+i*.024);
  c.globalAlpha=1-i/18;c.beginPath();c.arc(0,0,d,b-.1,b+.05);c.strokeStyle=i<3?'#fffad4':hue;c.lineWidth=r*.077;c.stroke()
 }
 glow(cos(a)*r*1.12,sin(a)*r*1.12,r*.37,'#ffecac',.95)
}
c.globalAlpha=1;arcs(true);c.restore()
}
function titleArt(){
if(cinematic())return;
let mobile=W<=720&&H>500,x=W*(mobile?.65:.727),y=H*(mobile?.235:.47),r=min(W*(mobile?.15:.102),H*.2);
background(x,y,r);planet(W*.91,H*.84,r*.56,2,-.37);planet(W*.54,H*.14,r*.21,1,.25);planet(W*.48,H*.88,r*.14,0,.2);
for(let j=0;j<60;j++){let q=((j*.137+clock*.026)%1),a=j*2.17+clock*.13+q*1.4,l=r*(1.3+q*3.3);disk(x+cos(a)*l,y+sin(a)*l*.69,l*.0035,j%2?'#ffcd91':'#eedaff')}
hole(x,y,r,true)
}
function enemyArt(e){
let x=e.x,y=e.y,r=e.r;c.save();c.translate(x,y);
if(e===boss){
let col=[gold,'#d588ff',e.flare?'#fff1c1':'#ff9840'][phase%3];glow(0,0,r*2.7,col,.64);c.rotate(age*.32);
for(let i=0;i<36;i++){c.rotate(TAU/36);let l=r*(1.17+.28*sin(i*8+age*3));path([-4,-r*.87,0,-l,4,-r*.87],col+'bf')}
let g=c.createRadialGradient(-r*.22,-r*.26,0,0,0,r);g.addColorStop(0,'#fffefa');g.addColorStop(.52,col);g.addColorStop(1,'#ff376b');disk(0,0,r,g);
for(let j=0;j<20;j++){let a=j*7.7,d=r*(.2+.65*sin(j*1.73)**2);ring(cos(a)*d,sin(a)*d,r*(.04+abs(sin(j))*.09),'#fff7e055',1.8)}
ring(0,0,r,'#fff6bb',3);ring(0,0,r+12+sin(age*4)*4,col,1.3);
if(e.fire<.55)ring(0,0,r+max(0,e.fire)*74,'#ff477a',4)
}else{
c.rotate(e.a||0);glow(0,0,r*2.5,roster[e.kind][2],.42);
const sprite=silhouettes.indexOf(e.kind);
if(e.kind==='gunner'){
 ring(0,0,r*1.54,'#ff5478',1.6);
 if(e.fire<.5)line(0,0,290,0,'#ff668b99',1.5);
 c.save();c.scale(r,r);
 path([-1,-.6,.38,-.6,.7,0,.38,.6,-1,.6],'#354257');
 for(let s of [-1,1]){
  c.scale(1,s);
  line(.25,.57,1.3,.57,'#c7d7e4',.24);
  line(1.16,.57,1.33,.57,e.fire<.48?'#fff5bf':'#ff751f',.28);
  path([-1.07,.42,-.98,1.05,-.36,1.21,.56,.73,.36,.33],'#ed3832');
  line(-.94,.88,.29,.59,'#ff9369',.09);
  line(-1.07,.42,-1.07,.77,'#ffb465',.13);
  c.scale(1,s)
 }
 path([-.88,-.24,-.88,.24,.45,.16,.45,-.16],'#9c192b');
 line(.02,0,.37,0,'#ffedab',.23);c.restore()
}else if(ships?.naturalWidth&&sprite>=0){
 const size=r*128/26;
 if(e.kind==='weaver')c.rotate(age*1.7);

 c.drawImage(ships,sprite*128,0,128,128,-size/2,-size/2,size,size)
}else{
c.scale(r/18,r/18);
path([-9,-6,-22-random()*9,0,-9,6],'#ff965b');
path([21,0,-14,17,-8,0,-14,-17],roster[e.kind][2]);path([13,0,-12,9,-6,0,-12,-9],'#531947');path([7,0,-5,4,-5,-4],'#fff4c9');
if(e.kind==='lancer'){path([35,0,-12,6,-12,-6],'#ffb53d');line(0,0,27,0,'#fff4d8',2)}
if(e.kind==='carrier')for(const s of [-1,1]){disk(0,s*13,8,'#da5857');ring(0,s*13,6,'#ffe4b9',2)}
if(e.kind==='weaver'){c.rotate(age*2);for(let i=0;i<4;i++){c.rotate(TAU/4);path([0,-6,9,-14,0,-25,-7,-13],'#eb85ff')}}
if(e.kind==='warden')path([17,-21,25,-15,25,15,17,21,9,0],'#ffd278');

}
}
if(e.flash>0)disk(0,0,r,'#ffffffaa');c.restore()
}
function render(w,h,unit,t,player,{horizon}){
let ox=p.leanX+shake*.32*sin(clock*93),oy=p.leanY+shake*.32*sin(clock*81);
let cx=W/2+ox*unit,cy=H/2+oy*unit;
background(cx,cy,horizon*unit,p.x,p.y);
if(phase>0){glow(W*.22,H*.63,W*.8,phase===1?'#7b28dd':'#b72141',.28);glow(W*.89,H*.15,W*.55,phase===1?'#2052db':'#cc6722',.24)}
c.save();c.translate(cx,cy);c.scale(unit,unit);
for(let j=0;j<62;j++){
 let q=(j*.618+clock*.17)%1,a=j*17+p.spin*.54+q*q*4.9,d=p.r*1.46+(1-q)*pullRadius()*.87;
 disk(cos(a)*d,sin(a)*d*.82,1+q,j%3?'#accaffac':'#ffb156bb')
}
c.translate(-p.x,-p.y);
for(let j=1;j<p.wake.length;j++){
 let f=p.wake[j],b=p.wake[j-1];line(b.x,b.y,f.x,f.y,f.boost?'#5cdfffab':'#887aff55',j*p.r/53)
}
let viewW=W/2/unit+abs(ox),viewH=H/2/unit+abs(oy);
for(let f of food){
if(abs(f.x-p.x)>viewW+32||abs(f.y-p.y)>viewH+32)continue;
if(f.fall){
 for(let j=1;j<f.tail.length;j++){
  let u=f.tail[j-1],v=f.tail[j];
  line(p.x+u.x,p.y+u.y,p.x+v.x,p.y+v.y,f.type===1?'#ff995680':'#92eeff88',f.r*j*.09*(1-f.fall*f.fall))
 }
 let scale=1-f.fall*f.fall;
 c.save();c.translate(f.x,f.y);c.rotate(f.fall*6);c.scale(scale,scale*(1+.8*f.fall));c.translate(-f.x,-f.y)
}
if(!f.fall&&hypot(f.vx,f.vy)>82)line(f.x,f.y,f.x-f.vx*.085,f.y-f.vy*.085,"#92eeff66",3);
if(f.wreck){glow(f.x,f.y,f.r*2,pink,.65);path([f.x-f.r,f.y+f.r*.6,f.x,f.y-f.r,f.x+f.r,f.y+f.r*.6,f.x,f.y],pink)}
else if(f.type===1)planet(f.x,f.y,f.r,f.id,-.44+.32*sin(f.seed),f.seed);
else if(f.type===2){glow(f.x,f.y,28,pink);line(f.x-7,f.y,f.x+7,f.y,'white',4);line(f.x,f.y-7,f.x,f.y+7,'white',4)}
else{let r=f.r*(1+.1*sin(age*3+f.seed));glow(f.x,f.y,r*3.4,ice,.22);c.save();c.translate(f.x,f.y);c.rotate(f.seed+age*.64);c.scale(r*1.3,r*(1+.22*sin(age+f.seed)));
const shape=floor(f.seed*31)%6;
path([[-1,-.9,.45,-.92,1,.48,.41,.94,-1,.29],[-1,-.91,-.32,-.49,.86,-.57,.86,.57,-.32,.49,-1,.91],[-1.3,-.24,.98,-.24,.98,.24,.65,.24,.65,1.1,-.36,1.1,-.36,.24,-1.3,.24],[-1,-.4,-.54,-1,.52,-.72,1,.28,.1,.79,-.9,.45],[-1,-.8,-.4,-.8,-.4,.33,1,.33,1,.8,-1,.8],[-1,-.8,1,-.8,1,-.4,-.4,-.4,-.4,.4,1,.4,1,.8,-1,.8]][shape],'#8999a5');
line(-.86,0,.83,0,'#344861',.32);line(-.27,-.55,-.27,.55,'#86ffff',.34);c.restore()}
if(f.fall)c.restore();
}
for(let e of enemies)enemyArt(e);
if(collapse){
let {q,x,y,r}=collapse,a=atan2(y-p.y,x-p.x),l=hypot(y-p.y,x-p.x);
for(let j=0;j<68;j++){let v=clamp(q-j*.005,0,1),b=a+7*v*v,h=(1-v)*(l+75*v),xx=p.x+cos(b)*h,yy=p.y+sin(b)*h;disk(xx,yy,r*(1-v)*.32,j%2?gold:'#fff5cc')}
let b=a+7*q*q,h=(1-q)*(l+75*q),xx=p.x+cos(b)*h,yy=p.y+sin(b)*h;
glow(xx,yy,r*2,gold,.82);disk(xx,yy,r*(1-q),'#fffce1');ring(p.x,p.y,520*(1-q),gold,2)
}
for(let f of shots){let col=f.target?mint:pink;glow(f.x,f.y,f.r*3.6,col,.8);disk(f.x,f.y,f.r,col);disk(f.x,f.y,f.r*.51,'#fff')}
for(let l of lasers){let a=l.x,b=l.y;for(let i=1;i<=8;i++){let x=l.x+(l.X-l.x)*i/8+rand(-8,8),y=l.y+(l.Y-l.y)*i/8+rand(-8,8);line(a,b,x,y,'#2ba5ff77',7);line(a,b,x,y,'#d8fbff',2);a=x;b=y}}
for(let f of fx){let a=f.life/f.max;c.globalAlpha=a;if(f.wave)ring(f.x,f.y,f.r*(1-a),f.col,4*a);else line(f.x,f.y,f.x-f.vx*.052,f.y-f.vy*.052,f.col,f.r*a)}
c.globalAlpha=1;
for(let j=0;j<p.skills[0];j++){let [x,y]=moon(j);planet(x,y,12,j%3,-.4)}
if(p.skills[5])for(let i=0;i<p.skills[5];i++){let a=i*TAU/p.skills[5]-age*1.8;c.save();c.translate(p.x+cos(a)*(p.r+19),p.y+sin(a)*(p.r+19));c.rotate(a);path([10,0,-5,6,-3,0,-5,-6],mint);c.restore()}
if(p.inv>0)ring(p.x,p.y,p.r+9,p.dash>0?mint:'#ffffffa8',2);
hole(p.x,p.y,horizon);

if(rift){
 c.save();c.translate(rift.x,rift.y);c.rotate(-.39);
 glow(0,0,81,gold,.34);
 for(let i=-9;i<=9;i++){
  const y=i*6,x=7*sin(y*.09-age*.36),w=1-i*i/100;
  for(let side of [-1,1]){
   const u=x+side*(12+12*w+3*sin(i*7+side));
   path([u-6*w,y-5,u+4*w,y-7,u+8*w,y+3,u-3*w,y+6],i%3?'#765237':'#986831');
   line(x+side*9*w,y,7*sin((y+6)*.09-age*.36)+side*9*(1-(i+1)**2/100),y+6,gold,2)
  }
  glow(x,y,17,gold,.33)
 }
 c.restore();
}
c.restore();
return (x,y)=>[(x+ox)*unit,(y+oy)*unit]
}
function observe(w,h,t,id,variant,yaw,zoom){
 background(-w,-h,5);
 planet(w*(w<h*.98?.5:.66),h*(w<h*.98?.395:.5),min(w,h)*.28*zoom,id,-.27,variant+yaw+t*.045)
}
return {title:titleArt,stopTitle,game:render,observe}
}

