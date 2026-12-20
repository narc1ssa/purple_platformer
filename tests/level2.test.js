// Run with: node tests/level2.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const draws = [];
const noop = () => {};
const ctx = new Proxy({drawImage: image => draws.push(image.src)}, {get: (obj, prop) => obj[prop] || noop});
const el = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop}, addEventListener: noop, getContext: () => ctx});
const elements = {};
const env = {
  document: {getElementById: id => elements[id] ||= el()},
  window: {addEventListener: noop},
  Image: class {constructor() {this.complete = true; this.naturalWidth = 1693; this.naturalHeight = 929;}},
  requestAnimationFrame: noop, assert, draws
};
const test = `
  resetGame();
  firstScene.collectibles[0].collected = true;
  coinCount = 1; lives = 2;
  // The previous goal is now the transition, and must not reset progress.
  Object.assign(player, {x: W-player.w, y: 372-player.h, vx: 0, vy: 0});
  update();
  assert.equal(currentScene, secondScene);
  assert.equal(ended, false); assert.equal(lives, 2); assert.equal(coinCount, 1);
  assert.equal(player.x, secondScene.spawnX);
  assert.equal(player.y, secondScene.spawnY);
  assert.equal(firstScene.collectibles[0].collected, true);
  assert.equal(collectibles, secondScene.collectibles);
  draws.length = 0; draw();
  assert.equal(draws[0], 'уровень2-high.png?v=1');
  assert.equal(draws.filter(src => src && src.startsWith('sprites/foam_')).length, 3);
  assert.equal(enemies.length, 2);

  // The new section's objects can be collected without changing previous progress.
  enemies = [];
  const coin = secondScene.collectibles[0];
  Object.assign(player, {x: coin.x-30, y: coin.y-30, vx: 0, vy: 0});
  update();
  assert.equal(coin.collected, true); assert.equal(coinCount, 2);

  // The crate, bridges and water use the new section's coordinates.
  const crate = platforms.find(p => p.id === 'crate');
  Object.assign(player, {x: crate.x, y: crate.y-player.h-3, vy: 8, onGround: false});
  const before = player.y + player.h; player.y += player.vy; resolveVertical(before);
  assert.equal(player.y + player.h, crate.y); assert.equal(player.onGround, true);
  for (const bridge of bridges) {
    Object.assign(player, {x: bridge.x + 5, y: bridge.y-player.h, vy: 0, onGround: true});
    assert.equal(dropThroughBridge(), true);
    update(); assert.ok(player.y + player.h > bridge.y);
  }
  Object.assign(player, {x: 500, y: 710, vx: 0, vy: 18, invincible: 100});
  update(); assert.equal(lives, 2); assert.equal(player.invincible,99); assert.ok(player.onGround);
  assert.equal(currentScene, secondScene);

  // Restart returns to the first section and clears both sections' collectibles.
  resetGame();
  assert.equal(currentScene, firstScene); assert.equal(lives, 3); assert.equal(coinCount, 0);
  assert.equal(firstScene.collectibles[0].collected, false);
  assert.equal(secondScene.collectibles[0].collected, false);


 const tick=()=>{if(player.climbing?.kind==='vine')jump();update();};
  // An actual sequence of movement and jumps can traverse the entire new map.
  setScene(secondScene); enemies = [];
  const go = target => {const scene = currentScene; keys.right = true; for (let i=0; i<400 && player.x<target && !ended && currentScene === scene; i++) tick(); keys.right = false;};
  const settle = () => {for (let i=0; i<55 && !player.onGround && !ended; i++) tick(); for (let i=0; i<15 && !ended; i++) tick();};
  const hop = target => {assert.equal(player.onGround, true); jump(); go(target); settle();};
  for (let i=0; i<5; i++) tick();
  go(380); settle(); assert.equal(player.y + player.h, 450);
  hop(590); assert.equal(player.y + player.h, 532);
  go(710); settle(); hop(830); assert.equal(player.y + player.h, 469);
  go(1040); settle(); assert.equal(player.y + player.h, 509);
  hop(1160); assert.equal(player.y + player.h, 463);
  go(1330); settle(); assert.equal(player.y + player.h, 550);
  hop(1510); assert.equal(player.y + player.h, 452);
  go(1640); assert.equal(currentScene, thirdScene); assert.equal(ended, false); assert.equal(lives, 3);
`;
vm.runInNewContext(fs.readFileSync('game.js', 'utf8') + '\n' + test, env);
console.log('Second map transition, physics, progress, restart and playable route tests passed.');
