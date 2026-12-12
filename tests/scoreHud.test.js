// Run with: node tests/scoreHud.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = () => {};
const makeHeart = () => ({lost:false, classList:{toggle(name, value) {assert.equal(name,'lost'); this.owner.lost=value;}}});
const hearts = Array.from({length:3}, makeHeart);
for(const heart of hearts) heart.classList.owner=heart;
const ctx = new Proxy({}, {get: () => noop});
const els = {};
const el = () => ({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
els.hearts = el();els.hearts.children=hearts;
const env = {document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert};
const tests = `
 resetGame();assert.equal(heartsEl.ariaLabel,'Жизни: 3 из 3');
 assert.deepEqual([...heartsEl.children].map(h=>h.lost),[false,false,false]);
 assert.equal(coinCountEl.textContent,'0');assert.equal(coinCountEl.ariaLabel,'Собрано предметов: 0 из 59');
 loseLife();assert.equal(heartsEl.ariaLabel,'Жизни: 2 из 3');
 assert.deepEqual([...heartsEl.children].map(h=>h.lost),[false,false,true]);
 player.invincible=0;loseLife();assert.deepEqual([...heartsEl.children].map(h=>h.lost),[false,true,true]);
 // Collecting an item updates the real counter rather than displaying the art's fixed 128.
 enemies=[];const item=collectibles[0];
 Object.assign(player,{x:item.x-30,y:item.y-30,vx:0,vy:0,invincible:0});update();
 assert.ok(item.collected);assert.equal(coinCountEl.textContent,'1');
 assert.equal(coinCountEl.ariaLabel,'Собрано предметов: 1 из 59');
 coinCount=59;updateHud();assert.equal(coinCountEl.textContent,'59');
 resetGame();assert.equal(coinCountEl.textContent,'0');
 assert.deepEqual([...heartsEl.children].map(h=>h.lost),[false,false,false]);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
const html=fs.readFileSync('index.html','utf8');
for(const name of ['avatar','heart_0','heart_1','heart_2','coin','multiply']) {
 const path='sprites/score_'+name+'.png';
 assert.ok(fs.existsSync(path));assert.ok(html.includes(path));
}
assert.ok(!html.includes('coin-mini'));assert.ok(!html.includes('0 / 9'));
// The width, spacing and text all scale by one half, including on small screens.
const css=fs.readFileSync('styles.css','utf8');
assert.match(css,/width:\s*clamp\(90px,\s*12vw,\s*170px\)/);
assert.match(css,/max-width:\s*calc\(50vw - 42px\)/);
assert.match(css,/gap:\s*clamp\(1px,\s*0\.25vw,\s*4px\)/);
assert.match(css,/font-size:\s*clamp\(9px,\s*1\.6vw,\s*21px\)/);
assert.ok(html.includes('styles.css?v=5'));
console.log('Score HUD: original artwork, live lives, collectibles, accessibility and reset verified.');
