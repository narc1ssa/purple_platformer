// Run with: node tests/star.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const imagesDrawn = [];
const noop = () => {};
const context = new Proxy({drawImage: image => imagesDrawn.push(image.src)}, {get: (obj, prop) => obj[prop] || noop});
const element = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop}, addEventListener: noop, getContext: () => context});
const elements = {};
const sandbox = {
  document: {getElementById: id => elements[id] ||= element()},
  window: {addEventListener: noop},
  Image: class {constructor() {this.complete = true; this.naturalWidth = 189; this.naturalHeight = 166;}},
  requestAnimationFrame: noop,
  assert, imagesDrawn
};
const test = `
  const star = collectibles.find(item => item.kind === 'star');
  assert.equal(starFrames.length, 32);
  for (let i = 0; i < 32; i++) {
    frame = i * 5;
    imagesDrawn.length = 0;
    drawStar(star);
    assert.equal(imagesDrawn.length, 1);
    assert.equal(imagesDrawn[0], \`sprites/star_\${i}.png\`);
  }
  frame = 160; imagesDrawn.length = 0; drawStar(star);
  assert.equal(imagesDrawn.length, 1);
  assert.equal(imagesDrawn[0], 'sprites/star_0.png');
  collectibles.forEach(item => item.collected = true);
  imagesDrawn.length = 0; draw();
  assert.equal(imagesDrawn.some(src => src && src.startsWith('sprites/star_')), false);
  star.collected = false; imagesDrawn.length = 0; draw();
  assert.equal(imagesDrawn.filter(src => src && src.startsWith('sprites/star_')).length, 1);
`;
vm.runInNewContext(fs.readFileSync('game.js', 'utf8') + '\n' + test, sandbox);
console.log('Star animation and collection rendering tests passed.');
