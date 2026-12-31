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
 if(mode==='finale')return;
 if(pReady&&mode!=='intro'&&mode!=='vault')render()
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
function vault(){mode='vault';panel(`<div class="micro">◆ ${meta.cores} cores available</div><h2>Stellar forge</h2><p>Each level earns a core. Every sun earns five more. Forge upgrades stay with you between runs.</p><div class="grid">${[['♥','Dense core','Start with one extra heart.'],['◎','Long reach','Add 24 to your starting pull radius.'],['↯','Quick ignition','Shorten dash recharge by 0.18 seconds.']].map(([icon,n,d],i)=>{let l=meta.perks[i],cost=forgePrices[l];return `<button class="card" style="--col:${[pink,mint,gold][i]}" onclick="forge(${i})" ${l===3||meta.cores<cost?'disabled':''}>${glyph([4,2,3][i],[pink,mint,gold][i])}<h3>${n}</h3><p>${d}</p><small>${l}/3 · ${l===3?'Max':cost+' ◆'}</small></button>`}).join('')}</div><div class="buttons"><button onclick="home()">Back</button><button class="primary" onclick="start()">Begin run →</button></div><small>${stored?'Saved on this device':'Storage unavailable · this session only'}</small>`)}
function forge(i){let cost=forgePrices[meta.perks[i]];if(cost&&meta.cores>=cost){meta.cores-=cost;meta.perks[i]++;save();tone(260,960,.3);vault()}}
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
function start(){
if(runType!==1&&!unlocked(build))build=0;
pReady=true;collapse=null;mines=[];audio();if(typeof soundtrack!=="undefined")soundtrack.begin();tone(90,420,.55);p={x:0,y:0,cx:0,cy:0,cxv:0,cyv:0,leanX:0,leanY:0,dx:0,dy:0,wake:[],heat:0,spin:0,vx:0,vy:0,r:15,hp:5+meta.perks[0],max:5+meta.perks[0],xp:0,seen:new Set(),need:evolutionCost(1),lvl:1,mass:0,cd:0,dash:0,inv:1,skills:Array(8).fill(0),arc:0,gun:0,bites:0};
food=[];enemies=[];shots=[];fx=[];lasers=[];boss=null;age=0;enemyTime=3.6;bonus=0;shake=0;notice=0;earned=0;spawnCount=0;combo=comboTime=0;zoom=1;phase=0;dirX=1;dirY=0;
initRun();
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
panel(`<div class="micro">Level ${p.lvl} &nbsp; / &nbsp; +1 core banked</div><h2>Choose a mutation</h2><p>${p.lvl%4===0?'Sun approaching. Dash through its core.':p.skills[5]&&!p.skills[2]?'Gravity Well unlocks piercing plasma.':p.skills[0]&&!p.skills[1]?'Chain Lightning gains an extra arc with a moon.':'Choose your next power.'}</p><div class="grid">${options.map((i,j)=>{let [icon,n,d,col]=skills[i];if(p.skills[i]>=skills[i][4]){n='Overclock';d='Restore one heart and recharge your burst.'}return `<button class="card" style="--col:${col}" onclick="mutate(${j})">${glyph(i,col)}<h3>${n}</h3><p>${d}</p><small>[${j+1}] &nbsp; ${p.skills[i]?'Rank '+(p.skills[i]+1):'New power'}</small></button>`}).join('')}</div><small>Choose with 1 · 2 · 3 or tap a power</small>`)
}
function mutate(j){if(mode!=='choose')return;let i=options[j];if(p.skills[i]>=skills[i][4]){p.hp=min(p.max,p.hp+1);p.energy=24}else p.skills[i]++;if(i===4&&p.max<12){p.max++;p.hp=min(p.max,p.hp+2)}p.inv=1.25;play();tone(500,1000);if(runType===1&&p.lvl===6&&meta.day!==runDate){meta.day=runDate;addCore(4);message('Daily trial complete · +4 cores',gold)}else if(p.lvl%4===0)wake();else message(skills[i][1]+' online',skills[i][3])}
function pauseRun(){if(mode==='pause'){play();return}if(mode!=='play')return;mode='pause';panel(`<div class="micro">Level ${p.lvl} · ${p.mass} mass · ${earned} ◆</div><h2>Orbit suspended</h2><p>Thrust with WASD, arrows or drag. Release to coast. Brake with X or hold the stick at center. Dash through red ships and suns with Space or the dash button. Dashing also clears nearby bullets. Absorb blue shards and planets to grow.</p><p style="margin-top:16px">${skills.map((s,i)=>p.skills[i]?s[1]+' '+p.skills[i]:'').filter(Boolean).join(' · ')||'No mutations yet'}</p><div class="buttons"><button class="primary" onclick="play()">Resume</button><button onclick="finish(false)">End run</button></div>`)}
// The Last Sun. Keep the simulation frozen and use the existing overlay and audio mix.
let finale=null;
function beginFinale(){
 mode='finale';release();collapse=null;
 $('hud').hidden=true;$('pause').style.display='none';
 const skip=document.createElement('button');
 skip.textContent='Skip';skip.onclick=endFinale;
 $('system').prepend(skip);
 finale={time:0,skip,earth:earthGlobe()};
}
function endFinale(){
 if(mode!=='finale')return;
 finale.skip.remove();finale=null;finish(true)
}
function ease(a,b,t){let u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)}
function haze(x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');disk(x,y,r,g)
}
// Orthographic sphere. Rotate the map beneath independent clouds and the night lights.
function earthGlobe(){
 const size=448,cv=document.createElement('canvas');cv.width=cv.height=size;
 const ctx=cv.getContext('2d'),im=ctx.createImageData(size,size),buf=im.data;
 const map=document.createElement('canvas');map.width=1080;map.height=540;
 const m=map.getContext('2d');m.setTransform(3,0,0,-3,540,270);
 function land(points){
  m.beginPath();for(let i=0;i<points.length;i+=2)m.lineTo(points[i],points[i+1]);m.closePath();m.fill()
 }
 land([-17,15,-16,23,-6,36,10,37,11,33,23,32,32,31,43,12,51,12,48,4,42,-2,40,-11,35,-19,35,-24,26,-34,18,-35,12,-18,14,-12,9,2,2,6,-9,4,-15,10]);
 land([-10,36,0,36,3,42,7,44,13,44,16,39,18,40,13,46,20,40,24,36,25,41,36,45,28,40,36,36,44,13,56,17,60,25,68,24,77,8,88,22,100,14,104,1,108,14,120,23,133,36,160,63,90,77,36,67,27,71,12,66,5,58,14,56,23,65,21,56,10,54,-5,48,-1,44,-9,43]);
 land([-8,50,2,51,-4,59,-7,57,-4,54]);land([-11,51,-6,52,-6,55,-10,55]);
 land([-81,8,-73,12,-62,10,-49,0,-35,-6,-40,-20,-50,-26,-55,-35,-64,-41,-68,-55,-75,-48,-71,-30,-76,-13,-82,-5]);
 land([-168,67,-146,70,-115,69,-90,74,-60,60,-54,48,-69,44,-75,35,-81,25,-84,30,-96,28,-90,18,-86,21,-77,8,-84,9,-104,20,-117,32,-125,49,-144,59]);
 land([-72,77,-41,84,-17,77,-42,60,-53,64]);land([50,-13,49,-23,44,-26,44,-18]);
 land([-26,64,-15,64,-16,67,-25,67]);land([-180,-71,-60,-66,10,-73,180,-70,180,-90,-180,-90]);
 const mask=m.getImageData(0,0,1080,540).data;
 const pixels=[],lights=[];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)*2/size-1,v=(y+.5)*2/size-1,z=sqrt(1-u*u-v*v);if(!z)continue;
  const lat=Math.asin(-v)*360/TAU,lon=atan2(u,z)*360/TAU;
  const w=sin(21*u+5*sin(v*13))+sin(45*v+9*u+3*sin(u*12+v*5))+sin(95*v+11*sin(u*6+v*3)+4*sin(u*15))+random()*1.7;
  pixels.push(4*(y*size+x),floor(540+3*lon+w*.65),1080*floor(270-3*lat),max(.04,z*.78-u*.77-v*.18),Math.pow(1-z,3),max(0,w-1.85)*76,lat);
 }
 for(let [lon,lat] of [[-9,39],[-4,40],[0,52],[2,49],[5,52],[12,42],[13,52],[30,31],[31,30],[37,56],[28,41],[3,6],[18,-34],[-74,41],[-47,-23],[-43,-22],[46,25],[55,25],[72,19]]){
  for(let i=0;i<55;i++)lights.push([lon+sin(i)*random()*4,lat+cos(i)*random()*3,random()])
 }
 const data=new Float32Array(pixels);
 return function(t,r){
  const turn=-7+(t-12)*3,fade=1-ease(14,19,t);
  for(let k=0;k<data.length;k+=7){
   const i=data[k],j=data[k+2]+((data[k+1]+turn*3)|0),a=data[k+3]*(.3+.7*fade),b=data[k+4],cloud=data[k+5],lat=data[k+6];
   const ground=mask[j*4+3]>100,desert=ground&&lat>12&&lat<34;
   buf[i]=a*((desert?215:ground?74:13)+cloud)+53*b;
   buf[i+1]=a*((desert?169:ground?141:85)+cloud)+163*b;
   buf[i+2]=a*((ground?93:185)+cloud)+235*b+12;buf[i+3]=255
  }
  ctx.putImageData(im,0,0);c.drawImage(cv,-r,-r,r*2,r*2);
  for(let [lon,lat,s] of lights){
   let a=(lon-turn)*TAU/360,b=lat*TAU/360;
   if(cos(a)>0&&s>ease(14,18.7,t))disk(r*sin(a)*cos(b),-r*sin(b),r*(.002+s*.004),'#ffda88')
  }
 }
}
function horizonArt(x,y,r,t){
 c.save();c.translate(x,y);c.rotate(-.16);
 haze(0,0,r*3.7,'#f259263f');
 c.globalCompositeOperation='lighter';
 for(let i=0;i<44;i++){
  const q=1+i*.054;
  c.beginPath();c.ellipse(0,0,r*q,r*q*.17,0,0,TAU);c.strokeStyle='rgba(255,144,65,'+(.35/q/q)+')';c.lineWidth=r*.038;c.stroke()
 }
 for(let i=0;i<520;i++){
  const q=1+(i*.618%1)*2.35,a=i*83+t*3/q;
  disk(r*q*cos(a),r*q*.17*sin(a),r*.012,'#ffb95a9c')
 }
 c.globalCompositeOperation='source-over';disk(0,0,r,'#010106');ring(0,0,r,'#ffdeb0',r*.026);
 for(let i=1;i<15;i++)ring(0,0,r*(1+i*.019),'#ff9b4026',r*.023);
 c.restore()
}
function drawFinale(dt){
 const f=finale,prev=f.time,t=f.time+=document.hidden?0:dt;
 if(t>=29){endFinale();return}
 for(let cue of [1,6.6,15,20.5])if(prev<cue&&t>=cue)tone(96,24,2.4,.09,'triangle');
 const scale=min(W/1000,H/575),pull=ease(0.7,7,t),wide=ease(7,10,t),close=ease(11,14,t),loss=ease(15,22,t);
 c.save();c.setTransform(D,0,0,D,0,0);c.fillStyle='#02040b';c.fillRect(0,0,W,H);
 c.translate(W/2,H/2);c.scale(scale,scale);
 for(let i=0;i<1200;i++){
  const k=1+.1*(1-wide+close)+.003*t;
  disk(((i*.75487766%1)-.5)*W/scale*k,((i*.56984029%1)-.5)*H/scale*k,.25+i%7*.11,i%4?'#bedcff80':'#fff4daba')
 }
 const hx=-230*(1-wide+close*(1-loss)),hr=85+16*pull-79*wide+82*close;
 horizonArt(hx,0,hr,t);
 if(t>7&&t<14){
  c.save();c.globalAlpha=wide*(1-close);c.rotate(-.16);
  const colors=['#b5aaa1','#ffbc71','#5dbbff','#e36544','#d9a77d','#f3d09e','#a6f8ef','#507cff'];
  colors.forEach((col,i)=>{
   let r=[83,114,151,192,253,325,387,460][i],a=[2,4,0,2.9,5,3.8,1,.34][i]+(t-11)*.45/(i+1);
   c.beginPath();c.ellipse(0,0,r,r*.49,0,0,TAU);c.strokeStyle='#c8e3ff55';c.lineWidth=1;c.stroke();
   if(i===2&&t>=11)return;
   c.save();c.translate(r*cos(a),.49*r*sin(a));let s=[4,7,9,6,26,21,13,12][i];
   let g=c.createRadialGradient(-s*.5,-s*.4,0,0,0,s);g.addColorStop(0,'white');g.addColorStop(.4,col);g.addColorStop(1,'#0a0c1a');disk(0,0,s,g);
   if(i===5){c.beginPath();c.ellipse(0,0,37,7,-.25,0,TAU);c.strokeStyle=col;c.lineWidth=4;c.stroke()}
   c.restore()
  });c.restore()
 }
 const earth=t>=11,q=earth?loss:pull,r=(earth?9+142*close:148)*(1-q),x=earth?151+60*close-109*q:200-315*q;
 if(r>.5){
  c.save();c.translate(x,earth?-24*(1-close):0);c.scale(1+q*.85,1-q*.42);
  haze(0,0,r*(earth?1.26:2.25),earth?'#258affaa':'#ff6600db');
  if(earth){f.earth(t,r);ring(0,0,r,'#83deff',1.4)}
  else{
   let g=c.createRadialGradient(-.2*r,-.23*r,0,0,0,r);g.addColorStop(0,'#fffbea');g.addColorStop(.68,'#ffbe39');g.addColorStop(1,'#f95109');disk(0,0,r,g);
   for(let i=0;i<2300;i++){let a=i*9.3+t*.13,d=r*sqrt(i/2300);disk(d*cos(a),d*sin(a),r*(.006+.012*sin(i)**2),i%2?'#fff9ab55':'#f544002a')}
   ring(0,0,r,'#ffeb99',2)
  }
  c.restore()
 }
 if(q>0&&q<1){
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=min(1,q*8,(1-q)*9);
  for(let i=0;i<1800;i++){
   let u=(i*.618+t*.44)%1,v=1-u,a=-u*u*1.48+sin(i*3)*.07;
   let d=(x-hx-r*.7)*v+hr*u;
   disk(hx+d*cos(a),d*sin(a)+v*r*.42*sin(i*7.31),.45+i%5*.46,earth?['#79cbff','#427ddf','#fff2bc'][i%3]:'#ff972e')
  }c.restore()
 }
 c.restore();
 c.save();c.setTransform(D,0,0,D,0,0);
 c.fillStyle='#010207';c.globalAlpha=max(1-ease(0,.8,t),ease(22,24,t));c.fillRect(0,0,W,H);
 function title(str,start,end,y,size,color){
  c.globalAlpha=ease(start,start+.8,t)*(1-ease(end-1,end,t));c.fillStyle=color;c.textAlign='center';
  c.font='bold '+min(size,W/str.length*1.25,H*.055)+'px Space, sans-serif';c.fillText(str,W/2,H*y)
 }
 title('THE LAST SUN',.5,5,.85,23,gold);
 title('SOLAR SYSTEM',8.4,12.2,.85,19,ice);
 title('EARTH',12.6,16.7,.85,22,ice);
 title('No life remains.',21.8,25,.73,22,'#deefff');
 title('STAR EATER',24,29,.46,44,'#ffffff');
 title('E C L I P S E',24.4,29,.54,16,gold);
 title('Music   /   Beyond the Horizon',24.8,29,.68,15,'#afc7dc');
 c.restore()
}

function finish(win){
 if(mode==='over')return;
 if(runType===2)meta.endless=max(meta.endless,p.mass);
 if(runType===1){meta.dailyBest=max(meta.dailyDate===runDate?meta.dailyBest:0,p.mass);meta.dailyDate=runDate}
 if(win&&mode!=='finale'){
  meta.wins++;addCore(0);
  beginFinale();return
 }
 mode='over';addCore(0);tone(win?200:250,win?1200:35,.7);panel(`<div class="micro">${phase} suns eaten · +${earned} cores</div><h2>${win?'Galaxy devoured.':'Gravity collapsed.'}</h2><p>Level ${p.lvl} &nbsp; · &nbsp; ${p.mass.toLocaleString()} mass &nbsp; · &nbsp; ${floor(age/60)}m ${floor(age%60)}s</p><p style="margin-top:10px">${kills} ships · ${runRifts} rifts · ${peak} best chain ${p.mass>record?'· Personal best':''}</p><p style="margin-top:15px">${win?'The last light of Earth has faded.':earned?'Your cores are safe. Spend them in the forge before diving back in.':'Dash through attackers. Steering away from a sun makes it chase you.'}</p><div class="buttons"><button class="primary" onclick="start()">New run →</button><button onclick="vault()">Forge · ${meta.cores} ◆</button><button onclick="home()">Title</button></div>`)}
function edge(distance){let a=random()*TAU,r=distance||min(W,H)/U/zoom*.63;return [p.x+cos(a)*r,p.y+sin(a)*r]}
function spawnFood(x,y,type){
if(x===undefined)[x,y]=edge(rand(245,R*1.29/zoom));
if(type===undefined)type=random()<.065?1:0;
food.push({x,y,type,r:type===0?rand(4,7):type===1?rand(12,21):10,seed:random()*TAU,id:floor(random()*3),vx:0,vy:0})
}
// Alternate pressure and recovery. Each sun unlocks more complex patrols.
const roster={
 ember:[14,3,'#ffb83c'],voidling:[11,4,'#c38aff'],
 scout:[15,2,'#ff5775'],gunner:[20,3,'#ff916b'],lancer:[17,3,'#ffba51'],
 weaver:[19,4,'#e077ff'],carrier:[24,6,'#ff7869'],drone:[10,1,'#ff596a'],
 warden:[23,6,'#ffcc6d']
};
const patrols=[
 ['scout','lancer','gunner','scout','carrier','scout','weaver','gunner','lancer','scout'],
 ['warden','gunner','lancer','scout','carrier','weaver','gunner','lancer'],
 ['weaver','scout','lancer','warden','carrier','gunner','scout','lancer','gunner']
];
const lessons={
 ember:'Dwarf star  /  Dash through to absorb',
 voidling:'Small black hole  /  Dash into its pull to absorb',
 lancer:'Lancer  /  Sidestep the amber line',carrier:'Carrier  /  Watch for two drones',weaver:'Weaver  /  Dash through violet mines',warden:'Warden  /  Ram to break its shield'};
function spawnEnemy(kind,point,offset=0){
 const [x,y]=point||edge();
 if(!kind){
  const list=patrols[min(phase,2)];
  kind=runRule===2&&spawnCount%2===0?'gunner':list[spawnCount%list.length];
  if((kind==='weaver'||kind==='warden')&&enemies.some(e=>e.kind===kind))kind='scout';
  // Substitute patrol slots instead of increasing the enemy cap.
  if(!boss && spawnCount%4===3){
   const visitor=spawnCount%8===3?'ember':'voidling';
   if(!enemies.some(e=>e.kind===visitor))kind=visitor
  }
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
  case 'ember':v=d>190?123:65;orbit=80*sin(age*2+e.turn);break;
  case 'voidling':{
   v=85;orbit=52;
   const pull=dt*260*max(0,1-d/210);
   if(!p.dash){p.vx-=cos(a)*pull;p.vy-=sin(a)*pull}
   break
  }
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
const forgePrices=[5,14,28];
const sunNames=['HELIOS','VIOLET GIANT','THE LAST SUN'];
function wake(){
let [x,y]=edge(min(W,H)/U/zoom*.37),hp=[44,105,185][phase%3]+floor(phase/3)*85;
boss={x,y,kind:'sun',born:age,r:54+(phase%3)*8,hp,max:hp,fire:2.1,flash:0,hit:0,turn:0};enemies.push(boss);shots=[];mines=[];p.cd=0;p.hp=min(p.max,p.hp+1);message('DASH THROUGH THE SUN',gold,2.4);tone(140,46,1,.1,'triangle')
}
function burst(x,y,col,n=10,s=155){for(let i=0;i<n;i++){let a=random()*TAU,v=rand(30,s),life=rand(.17,.55);fx.push({x,y,vx:cos(a)*v,vy:sin(a)*v,life,max:life,col,r:rand(1.2,3.8)})}}
function wave(x,y,r,col){fx.push({x,y,r,col,life:.36,max:.36,wave:true})}
function absorbVisitor(e,d){
 if(mode!=='play'||e.hp<=0||p.dash<=0||d>=p.r+e.r+22+p.skills[3]*12)return false;
 if(e.kind!=='ember'&&e.kind!=='voidling')return false;
 e.hp=0;
 p.mass+=e.kind==='ember'?60:90;
 p.energy=min(24,p.energy+3);
 p.heat=min(1,p.heat+.25);
 const color=roster[e.kind][2];
 wave(p.x,p.y,95,color);burst(e.x,e.y,color,14);tone(165,640,.22);
 return true
}
function hurt(e,d){
if(mode!=='play'||e.hp<=0)return;
if(e.shield){
 if(d>=7){e.shield=false;wave(e.x,e.y,66,gold);tone(720,110,.21)}
 else d*=.16
}
e.hp-=d;e.flash=.1;
if(e.hp>0)return;
burst(e.x,e.y,e===boss?gold:pink,e===boss?80:16,300);shake=max(shake,4);tone(145,39,.2,.045,'triangle');
if(e===boss){
collapse={x:e.x,y:e.y,r:e.r,q:0};phase++;meta.suns++;boss=null;shots=[];mines=[];p.hp=p.max;p.inv=2;
if(phase===1)p.skills[0]++;
if(phase===2)p.skills[5]++;
p.mass+=1000;addCore(5);shake=5;wave(e.x,e.y,490,gold);tone(300,32,1.05,.12,'triangle');
if(phase===3&&runType!==2){message('THE LAST SUN FALLS',gold,2);return}
message(phase===1?'SUN I   /   +1 ORBITAL MOON':phase===2?'SUN II   /   +1 PLASMA CANNON':'Sun consumed · +5 cores',gold,2.4);
for(let i=0;i<12;i++)spawnFood(e.x+rand(-130,130),e.y+rand(-130,130),0)
 }else{
 kills++;
 if(e.kind==='carrier'&&enemies.length<14){
  for(const side of [-1,1]){
   const a=(e.a||0)+side*1.35;
   spawnEnemy('drone',[e.x+cos(a)*34,e.y+sin(a)*34],a)
  }
 }
 if(e.kind==='lancer'&&e.rammed){p.cd=min(p.cd,.4);wave(e.x,e.y,120,gold)}
 const loot=e.kind==='drone'?1:e.kind==='warden'?6:3;
 for(let i=0;i<loot;i++)spawnFood(e.x+rand(-18,18),e.y+rand(-18,18),i===0&&random()<.13?2:0)}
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
tone(260,44,.24,.064,'triangle');wave(p.x,p.y,85,mint);shake=3
}
const dist=e=>hypot(e.x-p.x,e.y-p.y);
function nearby(r){return enemies.filter(e=>e.hp>0&&dist(e)<r).sort((a,b)=>dist(a)-dist(b))}
function moon(j){let a=age*2.9+j*TAU/p.skills[0],r=66+p.r;return [p.x+cos(a)*r,p.y+sin(a)*r]}
function eat(f){
p.heat=min(1,p.heat+(f.type===1?.36:.105));
let n=f.type===1?3:1;if(!boss||p.xp<floor(p.need*.18))p.xp+=n;p.bites++;comboTime=1.35;combo++;peak=max(combo,peak);p.energy=min(24,p.energy+1);p.mass+=n*10*min(5,1+floor(combo/8));
if(f.type===2)p.hp=min(p.max,p.hp+1);
tone(220+min(15,combo)*8,330,.068,.011);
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
 let target=max(.64,1-(p.lvl-1)*.031)-min(.1,speed*.00028);
 zoom+=(target-zoom)*(1-Math.exp(-dt*3.3))
}
function gravityStep(dt,pull){
 for(const f of food){
  let dx=p.x-f.x,dy=p.y-f.y,d=hypot(dx,dy)||.01;
  // Once bound, fall in the moving frame of the hole. Keep the last
  // twelve positions for a curved tidal stream, even through a dash.
  if(f.fall!==undefined || d<2.95*p.r+f.r){
   if(f.fall===undefined){
    f.fall=0;f.angle=atan2(-dy,-dx);f.orbit=d;f.tail=[];
    f.duration=(f.type===1?.71:.55)*clamp(d/(p.r*3),.2,1.1)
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
if(phase===3&&runType!==2){finish(true);return}
p.spin+=dt*4;collapse.q+=dt*.78;shake=2;
if(collapse.q>=1){collapse=null;shake=6;burst(p.x,p.y,gold,85,360);wave(p.x,p.y,500,mint);tone(75,740,.54,.11)}
return
}
age+=dt;p.flash=max(0,p.flash-dt);updateRift(dt);notice-=dt;shake=max(0,shake-29*dt);if(notice<=0)$('toast').style.opacity=0;
if((comboTime-=dt)<=0)combo=0;
p.inv-=dt;p.cd-=dt;flight(dt);updateMines(dt);
let pull=108+24*perk(1)+(runRule===3?54:0)+48*p.skills[2]+p.lvl*3;
gravityStep(dt,pull);
food=food.filter(f=>!f.dead&&dist(f)<R*1.32/zoom);
while(food.length<min(180,74+floor(R/22)))spawnFood();
if((bonus-=dt)<0){bonus=3.3;let [a,b]=edge(rand(145,300));spawnFood(a,b,1)}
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
for(let j=0;j<count;j++){let q=isSun&&phase%3===1?a+(j-3)*.17:a+j*TAU/count+(isSun?e.turn*.29:0),s=isSun?148+min(5,phase)*32:176;shots.push({x:e.x,y:e.y,vx:cos(q)*s,vy:sin(q)*s,r:isSun?7:5,life:5})}
if(isSun&&phase%3===2&&e.turn%2===0){for(let j=-2;j<=2;j++){let q=a+j*.19;shots.push({x:e.x,y:e.y,vx:cos(q)*300,vy:sin(q)*300,r:6,life:4})}}
e.fire=isSun?[1.65,e.turn%3===0?1.7:.48,1.1][phase%3]:2.4}
}
if(absorbVisitor(e,d))continue;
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
if(!collapse&&!boss&&p.xp>=p.need&&mode==='play'){p.xp-=p.need;p.lvl++;p.need=evolutionCost(p.lvl);p.r=min(56,p.r+2.4);addCore(1);choose()}
if(boss)p.xp=min(floor(p.need*.18),p.xp)
}
function render(){
 c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
 // Heat accelerates the plasma. Only growth and a sun collapse resize the horizon.
 const horizon=p.r*1.41*(collapse?1+sin(collapse.q*Math.PI)*1.25:1);
 let project=space.game(W,H,U*zoom,clock,p,{horizon,food,enemies,boss,shots,fx,lasers,phase:phase%3,collapse,moon,age,shake,rift,reach:perk(1)+(runRule===3?2.25:0)});
 warningArt(project);
 let [ox,oy]=project(0,0);if(combo>=8){c.fillStyle=gold;c.textAlign='center';c.font='900 14px monospace';c.fillText('×'+min(5,1+floor(combo/8))+'  /  '+combo,W/2+ox,H/2+oy-(p.r+36)*U*zoom)}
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
if(typeof soundtrack!=='undefined'&&!$('mix').hidden){
 if(e.key==='Escape'){soundtrack.open(false);$('sound').focus();return}
 if(e.target.closest('#mix'))return
}
if(mode==='finale'){if(e.key==='Escape')endFinale();return}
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
else if(mode==='finale')drawFinale(dt);
else if(mode==='play'){accumulated+=dt;
 while(accumulated>=1/120&&mode==='play'){step(1/120);accumulated-=1/120}
 if(mode!=='play')accumulated=0;
 if(mode!=='finale')render()}
requestAnimationFrame(frame)
}
if(typeof soundtrack!=='undefined')soundtrack.init();
if(typeof location!=='undefined'&&location.hash==='#feedback')feedback();else home();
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
const palettes=[['#ffce99','#ff784f','#691e66'],['#80ffe1','#208dc3','#18234f'],['#fac4ff','#9e60ff','#35217a'],['#fff2a1','#f58844','#7f234c']];
// One cached sprite per live collectible. Keep cosmetic randomness out of gameplay.
function worldSprite(seed){
 let state=Math.floor(seed/TAU*4294967296);
 const roll=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const worlds=[
  ['#134493','#22b8cc','#70be72','#fff3bd'], // archipelagos
  ['#57244b','#cd5630','#ffae48','#ffefbc'], // dunes
  ['#27405f','#579bdc','#acf4ff','#ffffff'], // glaciers
  ['#281637','#6f3655','#ff5422','#ffda50'], // lava
  ['#372359','#9951cb','#fba8cd','#ffe7e0'], // gas giants
  ['#103252','#228d98','#6debc7','#f3ffdb']
 ];
 const kind=Math.floor(roll()*worlds.length),colors=worlds[kind];
 const ringed=roll()<(kind>=4?.55:.14),size=ringed?144:88;
 const img=make(size,size),b=img.getContext('2d'),r=40;
 b.translate(size/2,size/2);
 const hue=Math.round(roll()*64-32);
 const tilt=roll()*1.7-.85,depth=.22+roll()*.24,span=1.36+roll()*.28;
 function arc(front){
  if(!ringed)return;
  b.save();b.rotate(tilt);
  for(let i=0;i<3;i++){
   b.beginPath();b.ellipse(0,0,r*(span+i*.07),r*depth*(1+i*.05),0,front?0:Math.PI,front?Math.PI:TAU);
   b.strokeStyle=colors[i+1];b.lineWidth=i===1?3:1.4;b.stroke()
  }
  b.restore()
 }
 arc(false);
 b.save();b.beginPath();b.arc(0,0,r,0,TAU);b.clip();
 b.save();b.rotate(tilt);b.fillStyle=colors[0];b.fillRect(-r,-r,80,80);
 const grid=Float32Array.from({length:1024},roll);
 function noise(x,y){
  let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
  u*=u*(3-2*u);v*=v*(3-2*v);
  const k=i+j*32;
  return (grid[k]*(1-u)+grid[k+1]*u)*(1-v)+(grid[k+32]*(1-u)+grid[k+33]*u)*v
 }
 const scale=14+roll()*19,freq=.25+roll()*.38,sea=.4+roll()*.2;
 for(let y=-40;y<40;y++){
  const half=Math.sqrt(1600-y*y);
  let start=-40,last=-1;
  for(let x=-40;x<=40;x++){
   let idx=-1;
   if(x<40&&Math.abs(x)<=half){
    const u=(x+42)/scale,v=(y+42)/scale;
    let h=.65*noise(u,v)+.25*noise(u*2,v*2)+.1*noise(u*5,v*5);
    if(kind>=4)h=.5+.33*Math.sin(y*freq+2*h+.003*x*x)+.3*(h-.5);
    if(kind===3)h=1-Math.min(1,Math.abs(h-sea)*8);
    if(kind===2)h+=.28*Math.abs(y)/40;
    idx=h<sea-.14?0:h<sea?1:h<sea+.18?2:3
   }
   if(idx!==last){
    if(last>=0){b.fillStyle=colors[last];b.fillRect(start,y,x-start,1)}
    start=x;last=idx
   }
  }
 }
 if(kind>=4){
  b.beginPath();b.ellipse(roll()*30-15,roll()*34-17,5+roll()*8,4,0,0,TAU);
  b.fillStyle=colors[1];b.fill();b.strokeStyle=colors[3];b.stroke()
 }
 b.restore();
 const shade=b.createRadialGradient(-18,-20,0,-13,-15,56);
 shade.addColorStop(0,'#ffffff70');shade.addColorStop(.42,'#ffffff00');
 shade.addColorStop(.83,'#080d32aa');shade.addColorStop(1,'#070720f5');
 b.fillStyle=shade;b.fillRect(-40,-40,80,80);b.restore();
 b.strokeStyle=colors[2];b.lineWidth=1.6;b.stroke();arc(true);
 const tinted=make(size,size),out=tinted.getContext('2d');out.filter='hue-rotate('+hue+'deg)';out.drawImage(img,0,0);return tinted
}
function drawWorld(f){
 const image=f.world||(f.world=worldSprite(f.seed)),half=image.width*f.r/80;
 c.drawImage(image,f.x-half,f.y-half,half*2,half*2)
}
function planet(x,y,r,id,tilt=0){
let [a,b,d]=palettes[id%4];c.save();c.translate(x,y);c.rotate(tilt);
if(id===2){c.strokeStyle='#cdabff';c.lineWidth=r*.16;c.beginPath();c.ellipse(0,0,r*1.68,r*.34,0,Math.PI,TAU);c.stroke()}
let g=c.createRadialGradient(-r*.56,-r*.54,0,-r*.4,-r*.4,r*1.5);g.addColorStop(0,a);g.addColorStop(.52,b);g.addColorStop(.83,d);g.addColorStop(1,'#08091c');disk(0,0,r,g);
c.save();c.clip();for(let j=0;j<12;j++){c.beginPath();c.ellipse(-r*.2,(j/6-1.6)*r,r*1.7,r*.73,0,0,TAU);c.strokeStyle=j%3?'#09102a21':'#ffffff21';c.lineWidth=r*(.025+(j%4)*.025);c.stroke()}c.restore();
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
let col=[gold,'#d588ff','#ff647d'][phase%3];glow(0,0,r*2.7,col,.64);c.rotate(age*.32);
for(let i=0;i<36;i++){c.rotate(TAU/36);let l=r*(1.17+.28*sin(i*8+age*3));path([-4,-r*.87,0,-l,4,-r*.87],col+'bf')}
let g=c.createRadialGradient(-r*.22,-r*.26,0,0,0,r);g.addColorStop(0,'#fffefa');g.addColorStop(.52,col);g.addColorStop(1,'#ff376b');disk(0,0,r,g);
for(let j=0;j<20;j++){let a=j*7.7,d=r*(.2+.65*sin(j*1.73)**2);ring(cos(a)*d,sin(a)*d,r*(.04+abs(sin(j))*.09),'#fff7e055',1.8)}
ring(0,0,r,'#fff6bb',3);ring(0,0,r+12+sin(age*4)*4,col,1.3);
if(e.fire<.55)ring(0,0,r+max(0,e.fire)*74,'#ff477a',4)
}else if(e.kind==='ember'){
 glow(0,0,r*3.1,'#ff6a17',.9);
 c.rotate(age*.85);
 for(let i=0;i<14;i++){
  c.rotate(TAU/14);
  path([-3,-r*.8,1,-r*(1.34+.23*sin(age*5+i*4)),3,-r*.8],'#ff9b27')
 }
 const g=c.createRadialGradient(-3,-4,0,0,0,r);
 g.addColorStop(0,'#ffffff');g.addColorStop(.68,'#ffed82');g.addColorStop(1,'#ff5715');
 disk(0,0,r,g);ring(0,0,r,'#ffe5a0',1.4)
}else if(e.kind==='voidling'){
 glow(0,0,r*3.7,'#8841ff',.85);
 c.rotate(-.5);
 for(let i=0;i<3;i++){
  const q=(age*.8+i/3)%1;
  ring(0,0,r*(2.5-1.45*q),'rgba(192,148,255,'+(.65*sin(q*Math.PI))+')',1.5)
 }
 disk(0,0,r,'#03020e');ring(0,0,r,'#eedaff',1.6);
 c.beginPath();c.ellipse(0,0,r*1.85,r*.42,0,-.25,Math.PI+.25);
 c.strokeStyle='#c681ff';c.lineWidth=3;c.stroke()
}else{
c.rotate(e.a||0);glow(0,0,r*2.5,roster[e.kind][2],.42);
const sprite=silhouettes.indexOf(e.kind);
if(ships?.naturalWidth&&sprite>=0){
 const size=r*128/26;
 if(e.kind==='weaver')c.rotate(age*1.7);
 if(e.kind==='gunner'){
  ring(0,0,r*1.43,'#ff9b72',1.5);
  if(e.fire<.5)line(0,0,290,0,'#ff668b99',1.5)
 }
 c.drawImage(ships,sprite*128,0,128,128,-size/2,-size/2,size,size)
}else{
c.scale(r/18,r/18);
path([-9,-6,-22-random()*9,0,-9,6],'#ff965b');
path([21,0,-14,17,-8,0,-14,-17],roster[e.kind][2]);path([13,0,-12,9,-6,0,-12,-9],'#531947');path([7,0,-5,4,-5,-4],'#fff4c9');
if(e.kind==='lancer'){path([35,0,-12,6,-12,-6],'#ffb53d');line(0,0,27,0,'#fff4d8',2)}
if(e.kind==='carrier')for(const s of [-1,1]){disk(0,s*13,8,'#da5857');ring(0,s*13,6,'#ffe4b9',2)}
if(e.kind==='weaver'){c.rotate(age*2);for(let i=0;i<4;i++){c.rotate(TAU/4);path([0,-6,9,-14,0,-25,-7,-13],'#eb85ff')}}
if(e.kind==='warden')path([17,-21,25,-15,25,15,17,21,9,0],'#ffd278');
if(e.kind==='gunner'){ring(0,0,20,'#ff9b72',2);if(e.fire<.5)line(0,0,330,0,'#ff668b66',1.5)}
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
 let q=(j*.618+clock*.17)%1,a=j*17+p.spin*.54+q*q*4.9,d=p.r*1.46+(1-q)*106;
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
if(f.type===1)drawWorld(f);
else if(f.type===2){glow(f.x,f.y,28,pink);line(f.x-7,f.y,f.x+7,f.y,'white',4);line(f.x,f.y-7,f.x,f.y+7,'white',4)}
else{let r=f.r*(1+.1*sin(age*3+f.seed));glow(f.x,f.y,r*3.4,ice,.38);c.save();c.translate(f.x,f.y);c.rotate(f.seed+age*.64);path([0,-r*1.35,r,0,0,r*1.35,-r,0],ice);path([0,-r*1.35,0,r*1.35,-r,0],'#ecffff');c.restore()}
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
 glow(rift.x,rift.y,75,gold,.4);ring(rift.x,rift.y,67,gold,2);
 for(let j=0;j<10;j++){let a=age*1.5+j*TAU/10;disk(rift.x+cos(a)*67,rift.y+sin(a)*67,3,gold)}
 path([rift.x,rift.y-22,rift.x+11,rift.y,rift.x,rift.y+22,rift.x-11,rift.y],gold)
}
c.restore();
return (x,y)=>[(x+ox)*unit,(y+oy)*unit]
}
return {title:titleArt,stopTitle,game:render}
}

