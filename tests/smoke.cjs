const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const noop = () => {};
const graphics = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => graphics : noop });
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {style: {}, addEventListener: noop, getContext: () => graphics});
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
`, context);
console.log('Star Eater smoke test passed.');
