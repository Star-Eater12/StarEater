const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const noop = () => {};
const graphics = new Proxy({}, { get: (obj, k) => obj[k] ?? (k === 'createRadialGradient' ? () => graphics : noop) });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {style: {setProperty: noop}, addEventListener: noop, getContext: () => graphics});
  return elements.get(id);
}
const saves = new Map();
const context = vm.createContext({
  createSpace: () => ({title: noop, game: () => (x,y) => [x,y]}),
  assert, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  onresize: null, onblur: null, onkeydown: null, onkeyup: null,
  document: {getElementById: element, createElement: element, addEventListener: noop},
  localStorage: {getItem: k => saves.get(k), setItem: (k,v) => saves.set(k,v)},
  requestAnimationFrame: noop
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../public/deck.js'), 'utf8'), context);
const js = fs.readFileSync(path.join(__dirname, '../public/game.js'), 'utf8');
vm.runInContext(js, context);
vm.runInContext(`
  frame(16);
  start();
  assert.equal(mode, 'play');
  step(0.016);
  render();
  pauseRun();
  assert.equal(mode, 'pause');
  pauseRun();
  for (let level = 2; level <= 12; level++) {
    p.xp = p.need;
    step(0.016);
    assert.equal(mode, 'choose');
    mutate(0);
    assert.equal(p.lvl, level);
    if (level % 4 === 0) {
      assert.ok(boss);
      const before = [...p.skills];
      hurt(boss, boss.hp);
      if (level === 4) assert.equal(p.skills[0], before[0]+1);
      if (level === 8) assert.equal(p.skills[5], before[5]+1);
      for (let i = 0; i < 81; i++) step(0.016);
    }
  }
  assert.equal(mode, 'over');
  assert.equal(meta.wins, 1);
  assert.equal(meta.cores, 26);
  vault();
  forge(0);
  assert.equal(JSON.parse(localStorage.getItem(key)).perks[0], 1);
  start();
  assert.equal(p.max, 6);
  assert.equal(unlocked(3), true);
  p.energy=24;
  shots=[{x:0,y:0}];
  pulse();
  assert.equal(p.energy,0);
  assert.equal(shots.length,0);
  for(let i=0;i<3;i++){rift={x:p.x,y:p.y,life:5,hold:1.14};updateRift(.02)}
  assert.equal(unlocked(2),true);
  runType=1;start();
  assert.equal(p.max,5);
  p.lvl=6;options=[0,1,2];mode='choose';
  mutate(0);
  assert.equal(earned,4);
  start();p.lvl=6;mode='choose';mutate(0);
  assert.equal(earned,0);
  runType=2;start();
  for(let i=0;i<5;i++){
    wake();
    assert.ok(Number.isFinite(boss.hp));
    hurt(boss,boss.hp);
    for(let n=0;n<81;n++)step(.016);
    assert.equal(mode,'play');
  }
  assert.equal(phase,5);
  finish(false);assert.equal(meta.endless,p.mass);
  home();vault();guide();logbook();
  space=compatibilityRenderer();home();frame(1500);start();step(.016);render();
  runType=0;start();
  const h=1/120;
  keys.d=true;
  flight(h);
  assert.ok(p.vx>0 && p.vx<20);
  for(let i=0;i<120;i++)flight(h);
  let cruising=p.vx;
  delete keys.d;
  flight(h);
  assert.ok(p.vx<cruising && p.vx>cruising*.95);
  keys.x=true;
  for(let i=0;i<30;i++)flight(h);
  assert.ok(p.vx<10);
  delete keys.x;
  let before=p.x;
  dash();flight(h);assert.ok(p.x-before<4);
  for(let i=0;i<35;i++)flight(h);
  assert.ok(p.x-before>185 && p.vx>0 && p.spin>3);
  assert.ok(p.leanX>0 && p.leanX<=73);
  render();
  start();
  let orb={x:100,y:0,r:5,type:0,vx:0,vy:0,seed:1};
  food=[orb];
  for(let i=0;i<12;i++)gravityStep(h,111);
  assert.ok(orb.y>0 && orb.x<100);
  for(let i=0;i<300&&!orb.dead;i++)gravityStep(h,111);
  assert.equal(p.bites,1);
  assert.ok(dist(orb)<.001);
  start();food=[];
  spawnFood(54,0,1);
  let planet=food[0],distance=dist(planet);
  dash();
  for(let i=0;i<42;i++){
    flight(h);gravityStep(h,111);
    assert.ok(dist(planet)<distance);
    distance=dist(planet);
  }
  assert.equal(p.bites,0);
  assert.ok(planet.fall>0 && planet.fall<1 && planet.tail.length===12);
  render();
  for(let i=0;i<80&&!planet.dead;i++){flight(h);gravityStep(h,111)}
  assert.equal(p.bites,1);
  assert.equal(p.xp,3);
  assert.ok(dist(planet)<.001);
  start();
  let projectile={x:0,y:100,vx:180,vy:0};
  bendShot(projectile,h);
  assert.ok(projectile.vy<0);
  assert.ok(abs(hypot(projectile.vx,projectile.vy)-180)<1e-6);

`, context);
// Follow a stationary horizon through multiple orbits, including peak pickup heat.
// Measure the Canvas shadow, disk shape and projected WebGL lens.
const uniforms = {};
const gl = new Proxy({
  getUniformLocation: (_, name) => name,
  uniform4f: (name, ...values) => { uniforms[name] = values; },
  getProgramParameter: () => true,
  getShaderParameter: () => true
}, { get: (obj, key) => obj[key] ?? noop });
context.gl = gl;
context.atob=atob;vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/fleet.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../public/space.js'), 'utf8'), context);
vm.runInContext('start(); food=[]; age=3; p.inv=0; rift=null;', context);
let shadow, pitch;
graphics.ellipse = (x,y,rx,ry) => {
  if (!x && !y) pitch = ry/rx;
};
graphics.arc = (x,y,r) => {
  if (graphics.fillStyle === '#02020a') shadow = r;
};
function sampleIdle(title, t) {
  shadow = pitch = undefined;
  context.sampleTime = t;
  vm.runInContext(`
    age=clock=sampleTime;
    p.spin=clock*1.85;
    p.heat=clock===5 ? 1 : 0;
    space=canvasSpace;
    ${title ? 'titleArt()' : 'render()'};
    space=glSpace;
    ${title ? 'titleArt()' : 'render()'};
  `,context);
  assert.ok(shadow>0 && pitch>0 && uniforms.well[2]>0);
  return [shadow,pitch.toFixed(6),...uniforms.well.slice(0,3),uniforms.frame[3]];
}
vm.runInContext('const canvasSpace=compatibilityRenderer(),glSpace=createSpace({getContext:()=>gl});',context);
for (const title of [false,true]) {
  const initial=sampleIdle(title,3),spin=uniforms.well[3];
  for (const t of [3.3,5,7.2,12,23]) {
    assert.deepEqual(sampleIdle(title,t),initial);
    assert.ok(uniforms.well[3]>spin);
  }
}
console.log('Star Eater smoke test passed.');

vm.runInContext(`
 runType=0;build=0;start();
 assert.equal(p.need,52);
 for(let i=1;i<20;i++)assert.ok(evolutionCost(i+1)>evolutionCost(i));
 for(let i=0;i<10;i++)spawnEnemy();
 for(const kind of ['lancer','carrier','weaver','gunner','scout'])assert.ok(enemies.some(e=>e.kind===kind));
 // The Lancer locks its firing line so lateral movement really does evade it.
 enemies=[];
 const lancer=spawnEnemy('lancer',[190,0]);lancer.fire=0;
 steer(lancer,Math.PI,190,.01);
 assert.ok(lancer.charge>0);
 for(let i=0;i<130;i++)steer(lancer,1.8,190,h);
 assert.ok(lancer.rush>0&&lancer.vx<0&&abs(lancer.vy)<1e-6);
 lancer.rammed=true;p.cd=2;hurt(lancer,7);assert.equal(p.cd,.4);
 const carrier=spawnEnemy('carrier',[180,0]);
 hurt(carrier,10);assert.equal(enemies.filter(e=>e.kind==='drone').length,2);
 const warden=spawnEnemy('warden',[100,0]);
 hurt(warden,2);assert.ok(warden.hp>warden.max-1&&warden.shield);
 hurt(warden,7);assert.ok(!warden.shield);
 const weaver=spawnEnemy('weaver',[50,0]);weaver.fire=0;steer(weaver,Math.PI,50,h);
 assert.equal(mines.length,1);p.dash=.2;updateMines(h);assert.equal(p.energy,3);assert.equal(mines.length,0);
 p.dash=0;p.inv=0;
 mines=[{x:0,y:0,t:0}];const hpBefore=p.hp;updateMines(.95);assert.equal(p.hp,hpBefore);
 updateMines(.25);assert.equal(p.hp,hpBefore-1);
 mines=[{x:10,y:15,t:0}];p.energy=24;pulse();assert.equal(mines.length,0);
 for(let i=0;i<3;i++){spawnEnemy('lancer');spawnEnemy('weaver');spawnEnemy('warden')}
 space=glSpace;render();space=canvasSpace;render();
`,context);
console.log('Patrol, timing and counterplay checks passed.');

// Reload an Eclipse save using the actual bootstrap and storage key.
saves.set('StarEater.save.1', JSON.stringify({cores:124,perks:[3,3,3]}));
const oldSave=vm.createContext({...context,createSpace:()=>({title:noop,game:()=> (x,y)=>[x,y]})});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/deck.js'),'utf8'),oldSave);
vm.runInContext(js,oldSave);
vm.runInContext(`
 assert.deepEqual([...meta.perks].join(), '3,3,3,0,0,0');
 assert.equal(meta.cores,124);
 vault();forge(3);forge(4);forge(5);
 assert.equal(JSON.parse(localStorage.getItem(key)).cores,79);
 start();food=[];enemies=[];
 const reach=pullRadius();
 spawnEnemy('scout',[70,0]);eat({type:1});
 assert.ok(food.some(f=>f.wreck));
 for(let j=0;j<90;j++)step(1/120);
 assert.ok(p.r>15&&pullRadius()>reach);
 assert.ok(!food.some(f=>f.wreck));
 p.energy=24;pulse();assert.ok(p.echo>0);
 runType=1;start();assert.equal(perk(3),0);assert.equal(p.max,5);
`,oldSave);
console.log('Eclipse save migration and tidal growth passed.');
vm.runInContext(`
 start();space=glSpace;
 Object.keys(roster).forEach((name,i)=>spawnEnemy(name,[175,i*42]));
 for(let id=0;id<3;id++)food.push({x:100,y:100,type:0,id,seed:1,r:6,vx:0,vy:0});
 render();space.finale(19);space.finale(22);
 for(let i=2;i<1000;i++){
  const id=worldSpec(7,i).id;
  assert.notEqual(id,worldSpec(7,i-1).id);assert.notEqual(id,worldSpec(7,i-2).id)
 }
`,context);
vm.runInContext(`
 for(const s of ['7','0011AABB','Via Láctea #32 🌌','12345678901234567890123456789012','🪐'.repeat(32)]){
  assert.ok(validSeed(s));
  assert.equal(worldLink('#world-'+encodeURIComponent(s)+'-23')[0],s);
  assert.equal(seedValue(s),seedValue(s))
 }
 assert.equal(seedValue('0011AABB'),0x0011aabb);
 assert.notEqual(seedValue('x'.repeat(31)+'a'),seedValue('x'.repeat(31)+'b'));
 assert.equal(worldLink('#world-%XX-0'),null);
 assert.ok(!validSeed('a'.repeat(33))&&!validSeed('  '))
`,context);
