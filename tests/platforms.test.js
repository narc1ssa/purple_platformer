// Run with: node tests/platforms.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const noop = () => {};
const ctx = new Proxy({}, { get: () => noop });
const makeElement = () => ({
  children: [], classList: { add: noop, remove: noop, toggle: noop },
  addEventListener: noop, getContext: () => ctx
});
const elements = {};
const handlers = {};
const sandbox = {
  document: { getElementById: id => elements[id] ||= makeElement() },
  window: { addEventListener: (type, handler) => { handlers[type] = handler; } },
  Image: class { constructor() { this.complete = false; } },
  requestAnimationFrame: noop, assert, console, handlers
};
const checks = `
  // Every marked surface can catch the player, including the islands in the water.
  for (const p of platforms) {
    Object.assign(player, {x: p.x + p.w / 2 - player.w / 2, y: p.y - player.h - 3, vy: 8, onGround: false});
    const previousBottom = player.y + player.h;
    player.y += player.vy;
    resolveVertical(previousBottom);
    assert.equal(player.y + player.h, p.y, p.id);
    assert.equal(player.onGround, true, p.id);
  }
  // A platform is passable from below, but catches a descending player from above.
  Object.assign(player, {x: 900, y: 220, vy: -10, onGround: false});
  const risingY = player.y;
  resolveVertical(player.y + player.h);
  assert.equal(player.y, risingY);
  assert.equal(player.onGround, false);

  // Walking from the start onto the bridge must not encounter an invisible wall.
  resetGame(); keys.right = true;
  for (let i = 0; i < 55; i++) update();
  assert.ok(player.x > 270);
  assert.equal(player.y + player.h, 469);
  assert.equal(player.onGround, true);
  keys.right = false;

  // Down + Space drops through each bridge and not through adjacent ground.
  const key = (type, code, repeat = false) => {
    let prevented = false;
    handlers[type]({code, repeat, preventDefault() { prevented = true; }});
    return prevented;
  };
  for (const [x, y] of [[320, 472], [1370, 543]]) {
    resetGame(); enemies = [];
    Object.assign(player, {x, y: y - player.h, vy: 0, onGround: true});
    assert.equal(key('keydown', 'ArrowDown'), true);
    assert.equal(key('keydown', 'Space'), true);
    assert.equal(player.onGround, false);
    assert.ok(player.vy > 0);
    for (let i = 0; i < 5; i++) update();
    assert.ok(player.y + player.h > y, 'must fall below bridge');
    key('keyup', 'ArrowDown');
  }
  // With no platform underneath, dropping from the left bridge reaches the water.
  resetGame(); enemies = [];
  Object.assign(player, {x: 320, y: 472 - player.h, vy: 0, onGround: true});
  key('keydown', 'ArrowDown'); key('keydown', 'Space'); key('keyup', 'ArrowDown');
  for (let i = 0; i < 50 && lives === 3; i++) update();
  assert.equal(lives, 2);
  assert.equal(player.x, 320); assert.equal(player.y+player.h,472);

  // A lower platform must still catch the player after the right bridge.
  resetGame(); enemies = [];
  Object.assign(player, {x: 1370, y: 543 - player.h, vy: 0, onGround: true});
  key('keydown', 'KeyS'); key('keydown', 'Space'); key('keyup', 'KeyS');
  for (let i = 0; i < 35; i++) update();
  assert.equal(player.y + player.h, 762);
  assert.equal(player.onGround, true);
  assert.equal(lives, 3);

  // Down + Space on ground remains an ordinary jump; Space alone works on bridges.
  for (const [x, y, down] of [[600, 469, true], [1560, 546, true], [320, 472, false]]) {
    resetGame(); enemies = [];
    Object.assign(player, {x, y: y - player.h, vy: 0, onGround: true});
    if (down) key('keydown', 'ArrowDown');
    key('keydown', 'Space');
    assert.equal(player.vy, -player.jump);
    if (down) key('keyup', 'ArrowDown');
  }
  // Multiple down keys and blur cannot leave the control stuck.
  resetGame(); enemies = [];
  key('keydown', 'ArrowDown'); key('keydown', 'KeyS'); key('keyup', 'ArrowDown');
  Object.assign(player, {x: 320, y: 472 - player.h, vy: 0, onGround: true});
  key('keydown', 'Space'); assert.ok(player.vy > 0);
  handlers.blur();
  Object.assign(player, {x: 320, y: 472 - player.h, vy: 0, onGround: true});
  key('keydown', 'Space'); assert.equal(player.vy, -player.jump);

  // The crate can be crossed from both sides, but also catches a jump from above.
  const crate = platforms.find(p => p.id === 'crate');
  for (const [x, direction] of [[crate.x - player.w, 'right'], [crate.x + crate.w, 'left']]) {
    resetGame(); enemies = [];
    Object.assign(player, {x, y: 469 - player.h, vx: 0, vy: 0, onGround: true});
    keys[direction] = true;
    for (let i = 0; i < 25; i++) update();
    keys[direction] = false;
    if (direction === 'right') assert.ok(player.x > crate.x + crate.w);
    else assert.ok(player.x + player.w < crate.x);
    assert.equal(player.y + player.h, 469);
  }
  resetGame(); enemies = [];
  Object.assign(player, {x: crate.x - player.w, y: 469 - player.h, vx: 0, vy: 0, onGround: true});
  jump(); keys.right = true;
  for (let i = 0; i < 8; i++) update();
  keys.right = false;
  for (let i = 0; i < 50; i++) update();
  assert.equal(player.y + player.h, crate.y);
  assert.equal(player.onGround, true);
  assert.ok(player.x < crate.x + crate.w && player.x + player.w > crate.x);

  // The highest marked platforms can be reached by jumping from the middle step.
  resetGame();
  Object.assign(player, {x: 900, y: 402 - player.h, vy: 0, onGround: true});
  jump();
  for (let i = 0; i < 60; i++) update();
  assert.equal(player.y + player.h, 232);
  assert.equal(player.onGround, true);

  // Water rescues the hero, but cannot bypass the two-second invincibility.
  resetGame();
  Object.assign(player, {x: 300, y: 710, vy: 18, invincible: 100});
  update();
  assert.equal(lives, 3);
  assert.equal(player.x, player.spawnX);
  assert.equal(player.y, player.spawnY);

  // Landing on low islands must be safe, not mistaken for water.
  resetGame();
  Object.assign(player, {x: 680, y: 779 - player.h - 1, vy: 5});
  update();
  assert.equal(lives, 3);
  assert.equal(player.y + player.h, 779);
  assert.equal(player.onGround, true);

  // Enemies remain completely within their assigned platforms over many turns.
  resetGame();
  for (let i = 0; i < 2000; i++) {
    update();
    for (const enemy of enemies) {
      assert.ok(enemy.x >= enemy.platform.x && enemy.x + enemy.w <= enemy.platform.x + enemy.platform.w);
      assert.equal(enemy.y + enemy.h, enemy.platform.y);
    }
  }
  // The old finish leads to the second map only at the right edge.
  resetGame();
  Object.assign(player, {x: 1565, y: 546 - player.h, vy: 0});
  update(); assert.equal(currentScene, firstScene);
  Object.assign(player, {x: W - player.w, y: 372 - player.h, vy: 0});
  update(); assert.equal(currentScene, secondScene);
  assert.equal(ended, false);
  console.log('Platform, jump, water, enemy patrol and finish tests passed.');
`;
vm.runInNewContext(fs.readFileSync('game.js', 'utf8') + '\n' + checks, sandbox);
