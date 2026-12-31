const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const noop = () => {};
const graphics = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => graphics : noop });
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
console.log('Star Eater smoke test passed.');
