// Run with: node tests/cheat.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = () => {};
const handlers = {};
const context = new Proxy({}, {get: () => noop});
const el = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop}, addEventListener: noop, getContext: () => context});
const elements = {};
const env = {document: {getElementById: id => elements[id] ||= el()},
  window: {addEventListener: (name, handler) => handlers[name]=handler},
  Image: class {constructor() {this.complete=false;}},
  requestAnimationFrame: noop, assert, handlers};
const checks = `
  const key = (code, extra = {}) => {
    let prevented = false;
    handlers.keydown({code, shiftKey: false, altKey: false, ctrlKey: false,
      metaKey: false, repeat: false, ...extra, preventDefault() { prevented = true; }});
    return prevented;
  };
  resetGame();
  firstScene.collectibles[0].collected = true;
  coinCount = 1; lives = 2;
  keys.right = true; keys.left = true; downKeys.add('ArrowDown');
  assert.equal(key('Digit3', {shiftKey: true}), true);
  assert.equal(currentScene, thirdScene); assert.equal(player.x, thirdScene.spawnX);
  assert.equal(player.y, thirdScene.spawnY); assert.equal(lives, 2); assert.equal(coinCount, 1);
  assert.equal(firstScene.collectibles[0].collected, true);
  assert.equal(keys.right, false); assert.equal(keys.left, false); assert.equal(downKeys.size, 0);
  assert.equal(player.onGround, false); assert.equal(ended, false);
  assert.equal(key('Digit2', {shiftKey: true}), true);
  assert.equal(currentScene, secondScene); assert.equal(enemies.length, 2);
  assert.equal(key('Digit1', {shiftKey: true}), true);
  assert.equal(currentScene, firstScene); assert.equal(enemies.length, 3);
  assert.equal(key('Numpad3', {shiftKey: true}), true);
  assert.equal(currentScene, thirdScene);
  assert.equal(key('Digit2'), false); assert.equal(currentScene, thirdScene);
  assert.equal(key('Digit4', {shiftKey: true}), true); assert.equal(currentScene, fourthScene);
  assert.equal(key('Numpad4', {shiftKey: true}), true); assert.equal(currentScene, fourthScene);
  key('Digit3', {shiftKey: true}); assert.equal(currentScene, thirdScene);
  assert.equal(key('Digit5', {shiftKey: true}), true); assert.equal(currentScene, fifthScene);
  assert.equal(key('Numpad5', {shiftKey: true}), true); assert.equal(currentScene, fifthScene);
  key('Digit3', {shiftKey: true}); assert.equal(currentScene, thirdScene);
  assert.equal(key('Digit6', {shiftKey: true}), true); assert.equal(currentScene, sixthScene);
  assert.equal(key('Numpad6', {shiftKey: true}), true); assert.equal(currentScene, sixthScene);
  key('Digit3', {shiftKey: true}); assert.equal(currentScene, thirdScene);
  assert.equal(key('Digit7', {shiftKey: true}), true); assert.equal(currentScene, roboScene);
  assert.equal(key('Numpad7', {shiftKey: true}), true); assert.equal(currentScene, roboScene);
  key('Digit3', {shiftKey: true}); assert.equal(currentScene, thirdScene);
  assert.equal(key('Digit8', {shiftKey: true}), true); assert.equal(currentScene, level8Scene);
  assert.equal(key('Numpad8', {shiftKey: true}), true); assert.equal(currentScene, level8Scene);
  key('Digit3', {shiftKey: true}); assert.equal(currentScene, thirdScene);
  assert.equal(key('Digit9', {shiftKey: true}), false); assert.equal(currentScene, thirdScene);
  assert.equal(key('Digit1', {shiftKey: true, ctrlKey: true}), false);
  assert.equal(currentScene, thirdScene);
  assert.equal(key('Digit2', {shiftKey: true, repeat: true}), true);
  assert.equal(currentScene, thirdScene);
  paused = true; showOverlay('pause');
  key('Digit2', {shiftKey: true});
  assert.equal(currentScene, secondScene); assert.equal(paused, false); assert.equal(ended, false);
  lives = 0; ended = true; showOverlay('lose');
  key('Digit1', {shiftKey: true});
  assert.equal(currentScene, firstScene); assert.equal(lives, 3);
  assert.equal(ended, false); assert.equal(paused, false); assert.equal(coinCount, 1);
  update(); assert.ok(player.y + player.h <= 453);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks, env);
console.log('Developer scene shortcuts and progress preservation tests passed.');
