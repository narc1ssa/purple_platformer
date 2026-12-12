// Run with: node tests/foam.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const draws = [];
const noop = () => {};
const context = new Proxy({drawImage: (image, ...args) => draws.push({src: image.src, args})}, {get: (obj, prop) => obj[prop] || noop});
const element = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop}, addEventListener: noop, getContext: () => context});
const elements = {};
const sandbox = {
  document: {getElementById: id => elements[id] ||= element()},
  window: {addEventListener: noop},
  Image: class {constructor() {this.complete = true; this.naturalWidth = 171; this.naturalHeight = 90;}},
  requestAnimationFrame: noop,
  assert, draws
};
const test = `
  frame = 0; draws.length = 0; draw();
  assert.ok(draws[0].src.startsWith('уровень_high.png'));
  assert.equal(draws[1].src, 'sprites/foam_0.png');
  assert.equal(draws[1].args.join(','), '228,668,171,90');
  assert.equal(draws[2].src, 'sprites/foam_1.png');
  assert.equal(draws[2].args.join(','), '885,710,171,90');
  frame = 12; draws.length = 0; drawWaterfallFoam();
  assert.equal(draws.length, 2);
  assert.equal(draws[0].src, 'sprites/foam_1.png');
  assert.equal(draws[1].src, 'sprites/foam_0.png');
  paused = true; update(); assert.equal(frame, 12);
  foamFrames[0].complete = false;
  draws.length = 0; drawWaterfallFoam(); assert.equal(draws.length, 1);
`;
vm.runInNewContext(fs.readFileSync('game.js', 'utf8') + '\n' + test, sandbox);
console.log('Waterfall foam placement, animation, pause and loading tests passed.');
