'use strict';
// Permanent unlocks are accomplishments, not consumables.
const paths=[
 'M6 17a6 6 0 1 1 12 0M3 9Q-1 24 19 14Q27 8 19 6M16 5h4v4',
 'M14 2 4 14h7l-1 8 10-13h-7z',
 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 9v6M9 12h6',
 'm3 17 7-5-7-5m9 12 9-7-9-7',
 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 'M4 20 7 11 19 3 21 5 13 17zM10 10l4 4M3 14l-1 3M7 22l3-1',
 'm12 1 2 8 8 3-8 2-2 9-2-9-8-2 8-3zM4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 'm12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10'
];
function glyph(i,col){return '<span class="glyph" style="--col:'+col+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[i]+'"/></svg></span>'}
const builds=[
 ['Event Horizon','Starts with a wider gravity field.',2,''],
 ['Interceptor','Chain dashes. Start with Comet Drive and a faster engine.',3,'Defeat Helios'],
 ['Hive Mind','Start with two moons and one less heart.',0,'Seal three rifts'],
 ['Stormfront','Start with lightning and Nova Bloom.',1,'Defeat the last sun']
];
let build=0,runType=0,runDate='',rift=null,riftTimer=0,runRifts=0,peak=0,kills=0,runRule=0,record=0;
const day=()=>new Date().toISOString().slice(0,10);
const rules=['Fast orbit · Double engine speed bonus','Solar wind · Dash recharges 35% faster','Meteor shower · Twice as many gunners','Tidal surge · Extra gravity and faster enemies'];
const unlocked=i=>[true,meta.suns>0,meta.rifts>=3,meta.wins>0][i];
function dailyIndex(){return Math.floor(Date.now()/86400000)%rules.length}
function duration(n){return floor(n/60)+':'+String(floor(n%60)).padStart(2,'0')}
function pickMode(i){runType=i;home()}
function rotateBuild(n){build=(build+n+builds.length)%builds.length;home()}
const icons={
 forge:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10M8 5l9 5',
 log:'M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 0-5-2-9 0zM12 6v14',
 controls:'M8 6h8c3 0 4 2 5 6l1 5q0 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-5q1-6 5-6ZM6 11h4m-2-2v4m7-1h.5m2-2h.5',
 feedback:'M4 3h16q2 0 2 2v10q0 2-2 2h-9l-6 5v-5H4q-2 0-2-2V5q0-2 2-2ZM7 8h10M7 12h6',
 core:'M12 1 22 12 12 23 2 12ZM12 6l5 6-5 6-5-6Z',
 best:'M7 3h10v5q0 6-5 7-5-1-5-7Zm0 2H2q0 6 6 6m9-6h5q0 6-6 6m-4 4v5m-5 1h10',
 back:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',go:'m4 5 7 7-7 7m9-14 7 7-7 7',
 enter:'M21 5v10H4m5-5-5 5 5 5'
};
function icon(key){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'}
function home(){
 mode='intro';
 let [name,desc,id,req]=builds[build],daily=runType===1,done=meta.day===day(),ok=daily||unlocked(build);
 let dailyTask=rules[dailyIndex()]+'. Reach level 6 for '+(done?'a personal best.':'four cores.');
 const modes=['Expedition','Daily trial','Endless'];
 panel(`<div class="stamp">${icon('core')}<b>${meta.cores}</b> Cores <i></i>${icon('best')}<b>${meta.best.toLocaleString()}</b> Best</div>
 <div class="start">
 <div class="eyebrow"><i></i>Eclipse</div>
 <h1><img src="./mark.svg" alt="Star Eater"></h1>
 <div class="tabs">${modes.map((n,i)=>'<button aria-pressed="'+(runType===i)+'" onclick="pickMode('+i+')">'+n+'</button>').join('')}</div>
 <p class="mission">${['Grow your black hole and devour three suns.','A new challenge every day at 00:00 UTC.','Survive wave after wave of stronger suns.'][runType]}</p>
 <div class="deck">${glyph(daily?6:id,'#ffb56d')}<div>
 <strong>${daily?'Daily anomaly':name}</strong><p>${daily?dailyTask:ok?desc:req+' to unlock.'}</p></div>
 ${daily?'':'<button aria-label="Previous core" onclick="rotateBuild(-1)">'+icon('back')+'</button><button aria-label="Next core" onclick="rotateBuild(1)">'+icon('next')+'</button>'}</div>
 <button class="primary launch" onclick="start()" ${ok?'':'disabled'}>${icon('go')}${ok?['Launch expedition','Start daily trial','Start endless'][runType]:'Core locked'}<kbd>Enter ${icon('enter')}</kbd></button>
 </div>
 <nav><button onclick="vault()">${icon('forge')}Forge</button><button onclick="logbook()">${icon('log')}Flight log</button><button onclick="guide()">${icon('controls')}Controls</button><button onclick="feedback()">${icon('feedback')}Send an idea</button></nav>`,true)
}
function logbook(){
 mode='log';
 panel(`<div class="micro">Lifetime records</div><h2>Flight log</h2><p>${meta.runs} flights · ${meta.wins} victories · ${meta.rifts} rifts · ${meta.suns} suns</p>
 <div class="grid">${builds.slice(1).map(([name,d,i,goal],j)=>`<div class="card" style="--col:${skills[i][3]}">${glyph(i,skills[i][3])}<h3>${name}</h3><p>${d}</p><small>${unlocked(j+1)?'Unlocked':goal}</small></div>`).join('')}</div>
 <p>Best endless mass · ${meta.endless.toLocaleString()} &nbsp; / &nbsp; Today · ${meta.dailyDate===day()?meta.dailyBest:0}</p><div class="buttons"><button onclick="home()">Back</button></div>`)
}
function guide(){
 mode='guide';panel(`<div class="micro">Field manual</div><h2>How to play</h2>
 <p>Thrust with WASD, arrows or drag. Release to coast. Brake with X or hold the stick at center. Collect cyan shards and planets to level up. Stay inside the gold rifts until the ring fills to heal and earn a core.</p><br>
 <p>Dash with Space or right-click to ram a target. Release movement to auto-aim. Absorb 24 objects to charge a burst, then press E to clear bullets and hit nearby enemies.</p><br>
 <p>Pair a cannon with gravity for piercing shots, or combine a moon and lightning for extra arcs. Defeat a sun every four levels.</p><br><p>Sidestep a Lancer’s amber line or ram it for a faster dash reset. Carriers split into drones. Dash through violet mines to gain charge, and ram Wardens to break their shields.</p><div class="buttons"><button onclick="home()">Back</button></div>`)
}
function initRun(){
 runDate=day();runRule=runType===1?dailyIndex():-1;
 rift=null;riftTimer=9;runRifts=0;peak=0;kills=0;
 p.energy=0;p.flash=0;p.cooldown=1;
 record=runType===2?meta.endless:runType===1?(meta.dailyDate===runDate?meta.dailyBest:0):meta.best;
 if(runType===1){p.max=p.hp=5;p.skills[2]=1}
 else{
  p.skills[builds[build][2]]++;
  if(build===1)p.skills[7]++;
  if(build===2){p.skills[0]++;p.max--;p.hp--}
  if(build===3)p.skills[6]++;
 }
 meta.runs++;save();
}
function perk(i){return runType===1?0:meta.perks[i]}
function updateRift(dt){
 if(boss){rift=null;riftTimer=7;return}
 if(!rift){
  if((riftTimer-=dt)>0)return;
  let [x,y]=edge(min(195,min(W,H)/U/zoom*.31));rift={x,y,life:11,hold:0};
  message('Hold the gold rift for a reward',gold,1.8)
 }
 rift.life-=dt;
 if(dist(rift)<67)rift.hold+=dt;
 else rift.hold=max(0,rift.hold-dt*.24);
 if(rift.hold>=1.15){
  wave(rift.x,rift.y,170,gold);burst(rift.x,rift.y,gold,32);tone(300,1060,.4);
  if(perk(5))for(const e of nearby(580).slice(0,perk(5))){
   lasers.push({x:rift.x,y:rift.y,X:e.x,Y:e.y,life:.25});hurt(e,6)
  }
  meta.rifts++;runRifts++;p.hp=min(p.max,p.hp+1);p.energy=min(24,p.energy+12);addCore(1);
  message(meta.rifts===3?'Hive Mind unlocked':'Rift sealed · +1 core',gold);
  rift=null;riftTimer=24
 }else if(rift.life<=0){rift=null;riftTimer=14}
}
function pulse(){
 if(mode!=='play'||collapse||p.energy<24)return;
 if(perk(4))p.echo=.52;
 p.energy=0;p.flash=.48;p.inv=max(p.inv,.8);tone(420,26,.55,.13,'triangle');
 mines=mines.filter(f=>dist(f)>370);wave(p.x,p.y,370,gold);burst(p.x,p.y,gold,45,430);shots=shots.filter(f=>f.target||dist(f)>370);
 for(let e of nearby(370))hurt(e,10+phase*2)
}
function hudUpdate(){
 const sector=['Helios','Violet Rift','Ember Sea'][phase%3];
 $('level').textContent='LV '+String(p.lvl).padStart(2,'0');
 $('mass').textContent=p.mass.toLocaleString()+' MASS';
 $('bar').title=p.xp+' / '+p.need+' XP';
 const heart=p.hp+'/'+p.max;
 if($('health').title!==heart){$('health').title=heart;$('health').innerHTML='<i class="live"></i>'.repeat(max(0,p.hp))+'<i></i>'.repeat(p.max-p.hp)}
 $('bar').style.width=min(100,100*p.xp/p.need)+'%';
 $('sector').hidden=!!boss;$('boss').hidden=!boss;
 if(boss)$('boss').innerHTML=sunNames[phase%3]+' · '+Math.ceil(100*boss.hp/boss.max)+'%<div><i style="width:'+100*max(0,boss.hp/boss.max)+'%"></i></div>';
 else $('sector').innerHTML='0'+(phase%3+1)+' &nbsp; / &nbsp; '+sector+' <span>'+duration(age)+'</span>';
 let hint=boss?'Dash through the sun to damage it':rift?'Hold the gold ring · '+Math.ceil(rift.life)+'s':age<6?(W<721?'Drag to move · Center to brake':'WASD or drag · X to brake'):age<13?(W<721?'Dash through ships':'Space to dash through ships'):p.energy===24?(W<721?'Tap Burst to clear fire':'Press E to release a burst'):'Next sun · Level '+(phase+1)*4;
 $('hint').innerHTML='<b>◆ '+earned+' &nbsp; / &nbsp; '+phase+(runType===2?'':' of 3')+' SUNS</b>'+hint;
 for(let [id,name,key,q,str] of [['dash','Dash','Space',1-p.cd/p.cooldown,p.cd.toFixed(1)+'s'],['pulse','Burst','E',p.energy/24,Math.floor(p.energy/24*100)+'%']]){
  let el=$(id);el.disabled=q<1||!!collapse;el.style.setProperty('--pct',clamp(q,0,1)*100+'%');
  const label='<span>'+name+'<b>'+(q>=1?(W<721?'Ready':key):str)+'</b></span>';if(el.innerHTML!==label)el.innerHTML=label
 }
}
