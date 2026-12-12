// Run with: node tests/level3.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const draws = [];
const noop = () => {};
const ctx = new Proxy({drawImage: image => draws.push(image.src)}, {get: (obj, prop) => obj[prop] || noop});
const el = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop}, addEventListener: noop, getContext: () => ctx});
const elements = {};
const env = {document: {getElementById: id => elements[id] ||= el()}, window: {addEventListener: noop},
  Image: class {constructor() {this.complete=true;this.naturalWidth=1692;this.naturalHeight=930;}},
  requestAnimationFrame: noop, assert, draws};
const tests = `
  resetGame(); setScene(secondScene); lives=2; coinCount=1;
  firstScene.collectibles[0].collected=true;
  Object.assign(player, {x: W-player.w, y: 452-player.h, vx: 0, vy: 0});
  update();
  assert.equal(currentScene, thirdScene); assert.equal(ended, false);
  assert.equal(lives, 2); assert.equal(coinCount, 1);
  assert.equal(firstScene.collectibles[0].collected, true);
  assert.equal(player.x, 65); assert.equal(player.y, 296);
  assert.equal(totalCollectibles, 62);
  draws.length=0; draw(); assert.equal(draws[0], 'уровень3-high.png?v=1');
  assert.equal(draws.filter(src => src && src.startsWith('sprites/foam_')).length, 3);
  assert.equal(collectibles.length, 17);
  assert.equal(draws.filter(src => src && src.startsWith('sprites_icons/coin')).length, 16);
  const star=collectibles.find(item => item.kind==='star');
  assert.ok(star && !star.collected);
  // Collected items disappear and persist through a life loss.
  const coin=collectibles[0];
  Object.assign(player, {x: coin.x-30, y: coin.y-30, vx: 0, vy: 0});
  update(); assert.equal(coin.collected, true);
  const afterCollection=coinCount;
  Object.assign(player, {x: 580, y: 765, vx: 0, vy: 18, invincible: 100});
  update(); assert.equal(lives, 2); assert.equal(coin.collected, true);
  assert.equal(coinCount, afterCollection); assert.equal(currentScene, thirdScene);
  // Low islands still catch the player before the water check.
  resetGame(); setScene(thirdScene);
  Object.assign(player, {x: 910, y: 824-player.h-3, vy: 8, onGround: false});
  const bottom=player.y+player.h; player.y+=player.vy; resolveVertical(bottom);
  assert.equal(player.y+player.h,824); assert.equal(player.onGround,true);
  enemies=[]; player.invincible=100;
  for (const bridge of bridges) {
    Object.assign(player, {x: bridge.x + Math.min(bridge.w/2, 32)-player.w/2,
      y: bridge.y-player.h, vx: 0, vy: 0, onGround: true});
    assert.equal(dropThroughBridge(), true);
    update(); assert.ok(player.y+player.h>bridge.y);
  }
  // Real movement and jumps can reach the flag at the right edge.
  resetGame(); setScene(thirdScene); enemies=[];
  const go=target=>{keys.right=true; for(let i=0;i<400&&player.x<target&&!ended&&currentScene===thirdScene;i++)update();keys.right=false;};
  const stop=()=>{for(let i=0;i<55&&!player.onGround&&!ended;i++)update();for(let i=0;i<15&&!ended;i++)update();for(let i=0;i<80&&!player.onGround&&!ended;i++)update();};
  const hop=target=>{assert.equal(player.onGround,true);jump();go(target);stop();};
  for(let i=0;i<5;i++)update();
  go(270);stop();assert.equal(player.y+player.h,404);
  hop(350);assert.equal(player.y+player.h,315);
  go(405);stop();hop(570);assert.equal(player.y+player.h,162);
  go(690);stop();hop(780);hop(900);assert.equal(player.y+player.h,279);
  hop(1010);assert.equal(player.y+player.h,203);
  go(1110);stop();hop(1380);assert.equal(player.y+player.h,292);
  hop(1520);assert.equal(player.y+player.h,289);
  go(1640);assert.equal(currentScene,fourthScene);assert.equal(ended,false);assert.equal(lives,3);
  resetGame();assert.equal(currentScene,firstScene);assert.equal(coin.collected,false);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
console.log('Third map transition, collectibles, platforms, bridges, water, restart and playable route tests passed.');
