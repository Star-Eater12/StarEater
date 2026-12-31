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
function resize(){
 W=innerWidth;H=innerHeight;D=min(devicePixelRatio||1,1.8,Math.sqrt(2350000/(W*H)));
 for(let cv of [canvas,$('overlay')]){cv.width=W*D;cv.height=H*D}
 U=clamp(min(W/910,H/630),.6,1.85);R=hypot(W,H)/U/2;
 if(pReady&&mode!=='intro'&&mode!=='vault')render()
}
let pReady=false;
onresize=resize;resize();
function audio(){try{if(!ac)ac=new AudioContext();if(ac.state==='suspended')ac.resume()}catch(e){}}
function tone(f,end,len=.1,amp=.04,type='sine'){if(muted||!ac)return;let a=ac.currentTime,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,a+len);v.gain.setValueAtTime(amp,a);v.gain.exponentialRampToValueAtTime(.0001,a+len);o.connect(v);v.connect(ac.destination);o.start();o.stop(a+len)}
function toggleSound(){muted=!muted;$('sound').textContent=muted?'SFX OFF':'SFX ON';audio();tone(500,800)}
function titleArt(){c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);space.title(W,H,clock)}
const key='StarEater.save.1';let meta={runs:0,suns:0,rifts:0,endless:0,dailyBest:0,cores:0,best:0,wins:0,perks:[0,0,0]},stored=true;
try{Object.assign(meta,JSON.parse(localStorage.getItem(key)||'{}'))}catch(e){stored=false}
function save(){try{localStorage.setItem(key,JSON.stringify(meta))}catch(e){stored=false}}
function panel(html,intro=false){layer.hidden=false;layer.className=intro?'intro':'';layer.innerHTML='<section class="'+(intro?'':'center')+'">'+html+'</section>';layer.scrollTop=0;$('pause').style.display='none';$('hud').style.display='none';release()}
function vault(){mode='vault';panel(`<div class="micro">◆ ${meta.cores} cores available</div><h2>Stellar forge</h2><p>Each level earns a core. Every sun earns five more. Forge upgrades stay with you between runs.</p><div class="grid">${[['♥','Dense core','Start with one extra heart.'],['◎','Long reach','Add 24 to your starting pull radius.'],['↯','Quick ignition','Shorten dash recharge by 0.18 seconds.']].map(([icon,n,d],i)=>{let l=meta.perks[i],cost=[3,8,15][l];return `<button class="card" style="--col:${[pink,mint,gold][i]}" onclick="forge(${i})" ${l===3||meta.cores<cost?'disabled':''}>${glyph([4,2,3][i],[pink,mint,gold][i])}<h3>${n}</h3><p>${d}</p><small>${l}/3 · ${l===3?'Max':cost+' ◆'}</small></button>`}).join('')}</div><div class="buttons"><button onclick="home()">Back</button><button class="primary" onclick="start()">Begin run →</button></div><small>${stored?'Saved on this device':'Storage unavailable · this session only'}</small>`)}
function forge(i){let cost=[3,8,15][meta.perks[i]];if(cost&&meta.cores>=cost){meta.cores-=cost;meta.perks[i]++;save();tone(260,960,.3);vault()}}
let collapse=null;let p,food,enemies,shots,fx,lasers,keys={},stick=null,age,enemyTime,bonus,shake,notice,boss,options,earned,spawnCount,comboTime,combo,zoom,phase,dirX,dirY;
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
function play(){if(document.activeElement)document.activeElement.blur();mode='play';layer.hidden=true;$('hud').hidden=false;$('hud').style.display='block';$('pause').style.display='block';$('dash').style.display='block';release()}
function start(){
if(runType!==1&&!unlocked(build))build=0;
pReady=true;collapse=null;audio();tone(90,420,.55);p={x:0,y:0,vx:0,vy:0,r:15,hp:5+meta.perks[0],max:5+meta.perks[0],xp:0,need:17,lvl:1,mass:0,cd:0,dash:0,inv:1,skills:Array(8).fill(0),arc:0,gun:0,bites:0};
food=[];enemies=[];shots=[];fx=[];lasers=[];boss=null;age=0;enemyTime=5;bonus=0;shake=0;notice=0;earned=0;spawnCount=0;combo=comboTime=0;zoom=1;phase=0;dirX=1;dirY=0;
initRun();
for(let i=0;i<12;i++){let a=i*2.4,r=65+i*20;spawnFood(cos(a)*r,sin(a)*r,0)}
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
function pauseRun(){if(mode==='pause'){play();return}if(mode!=='play')return;mode='pause';panel(`<div class="micro">Level ${p.lvl} · ${p.mass} mass · ${earned} ◆</div><h2>Orbit suspended</h2><p>Steer with WASD, arrows or drag. Dash through red ships and suns with Space or the dash button. Dashing also clears nearby bullets. Absorb blue shards and planets to grow.</p><p style="margin-top:16px">${skills.map((s,i)=>p.skills[i]?s[1]+' '+p.skills[i]:'').filter(Boolean).join(' · ')||'No mutations yet'}</p><div class="buttons"><button class="primary" onclick="play()">Resume</button><button onclick="finish(false)">End run</button></div>`)}
function finish(win){
 if(mode==='over')return;
 if(runType===2)meta.endless=max(meta.endless,p.mass);
 if(runType===1){meta.dailyBest=max(meta.dailyDate===runDate?meta.dailyBest:0,p.mass);meta.dailyDate=runDate}
 mode='over';if(win)meta.wins++;addCore(0);tone(win?200:250,win?1200:35,.7);panel(`<div class="micro">${phase} suns eaten · +${earned} cores</div><h2>${win?'Galaxy devoured.':'Gravity collapsed.'}</h2><p>Level ${p.lvl} &nbsp; · &nbsp; ${p.mass.toLocaleString()} mass &nbsp; · &nbsp; ${floor(age/60)}m ${floor(age%60)}s</p><p style="margin-top:10px">${kills} ships · ${runRifts} rifts · ${peak} best chain ${p.mass>record?'· Personal best':''}</p><p style="margin-top:15px">${win?'You consumed the last sun. Try a different constellation of powers.':earned?'Your cores are safe. Spend them in the forge before diving back in.':'Dash through attackers. Steering away from a sun makes it chase you.'}</p><div class="buttons"><button class="primary" onclick="start()">New run →</button><button onclick="vault()">Forge · ${meta.cores} ◆</button><button onclick="home()">Title</button></div>`)}
function edge(distance){let a=random()*TAU,r=distance||min(W,H)/U/zoom*.63;return [p.x+cos(a)*r,p.y+sin(a)*r]}
function spawnFood(x,y,type){
if(x===undefined)[x,y]=edge(rand(245,R*1.29/zoom));
if(type===undefined)type=random()<.095?1:0;
food.push({x,y,type,r:type===0?rand(4,7):type===1?rand(12,21):10,seed:random()*TAU,id:floor(random()*3),vx:0,vy:0})
}
function spawnEnemy(){
let [x,y]=edge(),kind=spawnCount++%(runRule===2?2:4)===(runRule===2?0:2)?'gunner':'scout',hp=kind==='gunner'?3+phase:2+phase;
enemies.push({x,y,kind,hp,max:hp,r:kind==='gunner'?20:15,fire:1.55,flash:0,hit:0,turn:random()*TAU})
}
const sunNames=['HELIOS','VIOLET GIANT','THE LAST SUN'];
function wake(){
let [x,y]=edge(min(W,H)/U/zoom*.37),hp=[44,105,185][phase%3]+floor(phase/3)*85;
boss={x,y,kind:'sun',r:54+(phase%3)*8,hp,max:hp,fire:2.1,flash:0,hit:0,turn:0};enemies.push(boss);shots=[];p.cd=0;p.hp=min(p.max,p.hp+1);message('DASH THROUGH THE SUN',gold,2.4);tone(140,46,1,.1,'triangle')
}
function burst(x,y,col,n=10,s=155){for(let i=0;i<n;i++){let a=random()*TAU,v=rand(30,s),life=rand(.17,.55);fx.push({x,y,vx:cos(a)*v,vy:sin(a)*v,life,max:life,col,r:rand(1.2,3.8)})}}
function wave(x,y,r,col){fx.push({x,y,r,col,life:.36,max:.36,wave:true})}
function hurt(e,d){
if(mode!=='play'||e.hp<=0)return;e.hp-=d;e.flash=.1;
if(e.hp>0)return;
burst(e.x,e.y,e===boss?gold:pink,e===boss?80:16,300);shake=max(shake,4);tone(145,39,.2,.06,'triangle');
if(e===boss){
collapse={x:e.x,y:e.y,r:e.r,q:0};phase++;meta.suns++;boss=null;shots=[];p.hp=p.max;p.inv=2;
if(phase===1)p.skills[0]++;
if(phase===2)p.skills[5]++;
p.mass+=1000;addCore(5);shake=5;wave(e.x,e.y,490,gold);tone(300,32,1.05,.12,'triangle');
if(phase===3&&runType!==2){message('THE LAST SUN FALLS',gold,2);return}
message(phase===1?'SUN I   /   +1 ORBITAL MOON':phase===2?'SUN II   /   +1 PLASMA CANNON':'Sun consumed · +5 cores',gold,2.4);
for(let i=0;i<12;i++)spawnFood(e.x+rand(-130,130),e.y+rand(-130,130),0)
}else{kills++;for(let i=0;i<3;i++)spawnFood(e.x+rand(-18,18),e.y+rand(-18,18),i===0&&random()<.13?2:0)}
}
function damage(){if(p.inv>0||p.dash>0||mode!=='play')return;p.hp--;p.inv=1.08;shake=10;combo=0;burst(p.x,p.y,pink,18);tone(190,42,.35,.08,'sawtooth');if(p.hp<=0)finish(false)}
function dash(){
if(collapse||mode!=='play'||p.cd>0)return;audio();
let x=(+!!keys.d-!!keys.a),y=(+!!keys.s-!!keys.w);if(stick){x=stick.x;y=stick.y}
if(!x&&!y){let e=nearby(360)[0];if(e){x=e.x-p.x;y=e.y-p.y}}
let d=hypot(x,y);if(d){dirX=x/d;dirY=y/d}
p.dash=.215;p.inv=max(p.inv,.43);p.cooldown=p.cd=max(.65,2.25-.18*perk(2)-.32*p.skills[3])*(runRule===1?.65:1);p.dx=dirX;p.dy=dirY;
for(let e of enemies)e.rammed=false;
tone(440,44,.24,.1,'triangle');wave(p.x,p.y,85,mint);shake=3
}
const dist=e=>hypot(e.x-p.x,e.y-p.y);
function nearby(r){return enemies.filter(e=>e.hp>0&&dist(e)<r).sort((a,b)=>dist(a)-dist(b))}
function moon(j){let a=age*2.9+j*TAU/p.skills[0],r=66+p.r;return [p.x+cos(a)*r,p.y+sin(a)*r]}
function eat(f){
let n=f.type===1?3:1;p.xp+=n;p.bites++;comboTime=1.35;combo++;peak=max(combo,peak);p.energy=min(24,p.energy+1);p.mass+=n*10*min(5,1+floor(combo/8));
if(f.type===2)p.hp=min(p.max,p.hp+1);
burst(f.x,f.y,f.type===2?pink:mint,4,70);tone(330+min(15,combo)*24,800+combo%12*42,.09,.028);
if(p.skills[6]&&p.bites%5===0){let r=145+p.skills[6]*35;wave(p.x,p.y,r,gold);for(let e of nearby(r))hurt(e,1+p.skills[6])}
}
function step(dt){
if(collapse){
collapse.q+=dt*.78;shake=2;
if(collapse.q>=1){collapse=null;shake=12;burst(p.x,p.y,gold,85,360);wave(p.x,p.y,500,mint);tone(75,740,.54,.11);if(phase===3&&runType!==2)finish(true)}
return
}
age+=dt;p.flash=max(0,p.flash-dt);updateRift(dt);notice-=dt;shake=max(0,shake-29*dt);if(notice<=0)$('toast').style.opacity=0;
if((comboTime-=dt)<=0)combo=0;
p.inv-=dt;p.cd-=dt;p.dash-=dt;
let x=(+!!keys.d-!!keys.a),y=(+!!keys.s-!!keys.w);if(stick){x=stick.x;y=stick.y}
let n=hypot(x,y),speed=225+34*p.skills[7]+(runRule===0?68:0);if(n>.05){dirX=x/n;dirY=y/n}
p.vx+=(x/max(n,1)*speed-p.vx)*min(1,dt*11);p.vy+=(y/max(n,1)*speed-p.vy)*min(1,dt*11);
if(p.dash>0){p.x+=p.dx*dt*1120;p.y+=p.dy*dt*1120;burst(p.x,p.y,mint,2,65)}
else{p.x+=p.vx*dt;p.y+=p.vy*dt}
zoom+=(max(.66,1-(p.lvl-1)*.031)-zoom)*dt*2;
let pull=108+24*perk(1)+(runRule===3?54:0)+48*p.skills[2]+p.lvl*3;
for(let f of food){
let d=dist(f)||.01;
if(d<pull+f.r){let speed=260+(1-d/(pull+f.r))*510+p.skills[2]*30;
 let a=atan2(f.y-p.y,f.x-p.x)+dt*3.2;
 let r=max(0,d-dt*speed);f.x=p.x+cos(a)*r;f.y=p.y+sin(a)*r}
if(d<p.r+f.r+3){f.dead=true;eat(f)}
}
food=food.filter(f=>!f.dead&&dist(f)<R*1.32/zoom);
while(food.length<min(180,74+floor(R/22)))spawnFood();
if((bonus-=dt)<0){bonus=2.2;let [a,b]=edge(rand(145,300));spawnFood(a,b,1)}
if((enemyTime-=dt)<=0){if(enemies.length<6+phase*2)spawnEnemy();enemyTime=boss?3.7:max(1.1,3.2-p.lvl*.18)}
if(p.skills[1]&&(p.arc-=dt)<=0){let a=p.x,b=p.y;for(let e of nearby(290).slice(0,p.skills[1]+1+(p.skills[0]?1:0))){lasers.push({x:a,y:b,X:e.x,Y:e.y,life:.16});a=e.x;b=e.y;hurt(e,1+.5*p.skills[1]);p.arc=1.33}}
if(p.skills[5]&&(p.gun-=dt)<=0){let e=nearby(520)[0];if(e){shots.push({x:p.x,y:p.y,target:e,r:5,life:1.4});p.gun=.62/(1+.33*p.skills[5])}}
let moons=Array.from({length:p.skills[0]},(_,j)=>moon(j));
for(let e of enemies){
if(e.hp<=0)continue;
let d=dist(e),a=atan2(p.y-e.y,p.x-e.x);e.a=a;e.flash-=dt;e.hit-=dt;e.fire-=dt;
let isSun=e===boss,gun=e.kind==='gunner',v=isSun?(d>275?165:d<145?-32:32):gun?(d>250?105:d<175?-70:0):94+phase*24;
if(runRule===3)v*=1.24;if(d>R/zoom*.9)v=320;
e.x+=cos(a)*v*dt;e.y+=sin(a)*v*dt;
if(gun||isSun){
if(e.fire<=0&&d<R/zoom){
let count=isSun?[9,7,15][phase%3]:1;
if(isSun)e.turn++;
for(let j=0;j<count;j++){let q=isSun&&phase%3===1?a+(j-3)*.17:a+j*TAU/count+(isSun?e.turn*.29:0),s=isSun?148+min(5,phase)*32:176;shots.push({x:e.x,y:e.y,vx:cos(q)*s,vy:sin(q)*s,r:isSun?7:5,life:5})}
if(isSun&&phase%3===2&&e.turn%2===0){for(let j=-2;j<=2;j++){let q=a+j*.19;shots.push({x:e.x,y:e.y,vx:cos(q)*300,vy:sin(q)*300,r:6,life:4})}}
e.fire=isSun?[1.65,e.turn%3===0?1.7:.48,1.1][phase%3]:2.4}
}
if(p.dash>0&&d<p.r+e.r+22+p.skills[3]*12&&!e.rammed){e.rammed=true;hurt(e,7+2*p.skills[7]+p.skills[3]);wave(e.x,e.y,85,mint);shake=6}
else if(d<p.r+e.r-3&&e.hp>0){damage();if(!isSun){e.x-=cos(a)*66;e.y-=sin(a)*66}}
if(e.hit<=0&&moons.some(([u,v])=>hypot(u-e.x,v-e.y)<e.r+13)){hurt(e,2);e.hit=.47}
}
enemies=enemies.filter(e=>e.hp>0);
for(let f of shots){
f.life-=dt;
if(f.target){let e=f.target,d=hypot(e.x-f.x,e.y-f.y);if(e.hp<=0)f.life=0;else if(d<e.r+10){hurt(e,1.5);let next=p.skills[2]&&!f.pierced&&nearby(440).find(q=>q!==e);if(next){f.target=next;f.pierced=true}else f.life=0}else{f.x+=(e.x-f.x)/d*540*dt;f.y+=(e.y-f.y)/d*540*dt}}
else{f.x+=f.vx*dt;f.y+=f.vy*dt;if(moons.some(([u,v])=>hypot(u-f.x,v-f.y)<19)||p.dash>0&&dist(f)<90){f.life=0;burst(f.x,f.y,mint,3)}else if(dist(f)<p.r+f.r){damage();f.life=0}}
}
shots=shots.filter(f=>f.life>0);lasers=lasers.filter(f=>(f.life-=dt)>0);
for(let f of fx){f.life-=dt;if(!f.wave){f.x+=f.vx*dt;f.y+=f.vy*dt}}
fx=fx.filter(f=>f.life>0).slice(-450);
if(!collapse&&!boss&&p.xp>=p.need&&mode==='play'){p.xp-=p.need;p.lvl++;p.need=16+p.lvl*11+phase*14;p.r=min(56,p.r+2.4);addCore(1);choose()}
if(boss)p.xp=min(p.need-1,p.xp)
}
function render(){
 let project=space.game(W,H,U*zoom,clock,p,{food,enemies,boss,shots,fx,lasers,phase:phase%3,collapse,moon,age,shake,rift,reach:perk(1)+(runRule===3?2.25:0)});
 c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
 if(combo>=4){c.fillStyle=gold;c.textAlign='center';c.font='900 14px monospace';c.fillText('×'+min(5,1+floor(combo/8))+'  /  '+combo,W/2,H/2-(p.r+36)*U*zoom)}
 for(let e of enemies){
  let [x,y]=project(e.x-p.x,e.y-p.y),n=max(abs(x)/(W*.46),abs(y)/(H*.42));
  if(n>1){c.save();c.translate(W/2+x/n,H/2+y/n);c.rotate(atan2(y,x));path([9,0,-6,6,-3,0,-6,-6],e===boss?gold:pink);c.restore()}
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
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pauseRun()});
function frame(now){
let dt=min(.08,(now-last)/1000);last=now;clock+=dt;
if(mode==='intro'||mode==='vault')titleArt();
else if(mode==='play'){while(dt>0&&mode==='play'){let h=min(.016,dt);step(h);dt-=h}render()}
requestAnimationFrame(frame)
}
if(space){home();requestAnimationFrame(frame)}
else layer.innerHTML='<section><h2>WebGL 2 needed</h2><p>Open the game in a current browser with hardware acceleration enabled.</p></section>';
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();if(mode==='play')pauseRun()});
canvas.addEventListener('webglcontextrestored',()=>{space=createSpace(canvas);resize()});
