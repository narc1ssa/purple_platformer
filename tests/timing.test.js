// Run with: node tests/timing.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync('game.js', 'utf8');

function makeGame(imageComplete = true) {
  const callbacks = [];
  const ctx = new Proxy({}, {get: () => () => {}});
  const el = () => ({children: [], classList: {add() {}, remove() {}, toggle() {}}, addEventListener() {}, getContext: () => ctx});
  const elements = {};
  const game = vm.createContext({
    document: {getElementById: id => elements[id] ||= el()},
    window: {addEventListener() {}},
    Image: class { constructor() { this.complete = imageComplete; this.naturalWidth = imageComplete ? 250 : 0; this.naturalHeight = 250; } },
    requestAnimationFrame: cb => callbacks.push(cb)
  });
  vm.runInContext(code, game);
  return {game, callbacks};
}
function tick(callbacks, timestamp) {
  assert.equal(callbacks.length, 1, 'there must be exactly one animation loop');
  callbacks.shift()(timestamp);
}
for (const hz of [30, 60, 120, 144]) {
  const {game, callbacks} = makeGame();
  // A cached image can be complete already and still fire its load event later.
  vm.runInContext('levelImage.onload(); levelImage.onload()', game);
  assert.equal(callbacks.length, 1, 'load must not start another loop');
  vm.runInContext('keys.right = true', game);
  for (let i = 0; i <= hz; i++) tick(callbacks, i * 1000 / hz);
  assert.equal(vm.runInContext('frame', game), 60, `${hz} Hz must advance 60 steps per second`);
  assert.ok(Math.abs(vm.runInContext('player.x', game) - (105 + 60 * 6.2)) < 1e-7);
}
// First load or a broken background must also start exactly once.
for (const event of ['onload', 'onerror']) {
  const {game, callbacks} = makeGame(false);
  assert.equal(callbacks.length, 0);
  vm.runInContext(`levelImage.${event}(); levelImage.${event}()`, game);
  assert.equal(callbacks.length, 1);
  tick(callbacks, 0);
  tick(callbacks, 1000); // Catch-up after a tab stall is bounded to 100 ms.
  assert.equal(vm.runInContext('frame', game), 6);
}
console.log('Timing and single-start tests passed at 30, 60, 120 and 144 Hz.');
