// Run with: node tests/mob3.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const draws = [], transforms = [];
const noop = () => {};
const ctx = new Proxy({drawImage: (image,...args) => draws.push({src:image.src,args}),
  scale: (...args) => transforms.push(args)}, {get: (obj, prop) => obj[prop] || noop});
const el = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop}, addEventListener: noop, getContext: () => ctx});
const elements = {};
const env = {document:{getElementById:id=>elements[id] ||= el()},window:{addEventListener:noop},
  Image:class {constructor(){this.complete=true;this.naturalWidth=273;this.naturalHeight=185;}},
  requestAnimationFrame:noop, assert, draws, transforms};
const tests = `
  resetGame();
  assert.equal(enemies.some(e=>e.kind==='mob3'),false);
  setScene(secondScene);assert.equal(enemies.some(e=>e.kind==='mob3'),false);
  setScene(thirdScene);
  let enemy=enemies.find(e=>e.kind==='mob3');
  assert.ok(enemy);assert.equal(enemies.filter(e=>e.kind==='mob3').length,1);
  assert.equal(enemy.platform.id,'center');
  assert.equal(enemy.y+enemy.h,enemy.platform.y);
  assert.equal(enemy.w,96);assert.equal(enemy.h,70);
  assert.equal(enemy.visualHeight,74);
  for (const [animation,count] of [['idle',6],['walk',6],['jump',7],['hurt',6]]) {
    assert.equal(mobFrames.mob3[animation].length,count);
    for(let i=0;i<count;i++)assert.equal(mobFrames.mob3[animation][i].src,
      'sprites/mob3_'+animation+'_'+i+'.png');
  }
  // The patrol and hit animations actually draw the corresponding sliced frames.
  enemy.animOffset=0; draws.length=0;drawEnemy(enemy);
  assert.equal(draws[0].src,'sprites/mob3_idle_0.png');
  enemy.animOffset=19; draws.length=0;drawEnemy(enemy);
  assert.equal(draws[0].src,'sprites/mob3_idle_5.png');
  enemy.animOffset=20; enemy.dir=1; draws.length=0;transforms.length=0;drawEnemy(enemy);
  assert.equal(draws[0].src,'sprites/mob3_walk_0.png');
  assert.equal(transforms.some(t=>t[0]===-1 && t[1]===1),false); // right-facing source
  enemy.dir=-1;transforms.length=0;drawEnemy(enemy);
  assert.ok(transforms.some(t=>t[0]===-1 && t[1]===1)); // left-facing patrol
  enemy.animOffset=0;transforms.length=0;drawEnemy(enemy);
  assert.ok(transforms.some(t=>t[0]===-1 && t[1]===1)); // idle keeps facing left
  enemy.animOffset=28;draws.length=0;drawEnemy(enemy);
  assert.equal(draws[0].src,'sprites/mob3_walk_1.png');
  enemy.state='dying';enemy.deathTimer=16;draws.length=0;transforms.length=0;drawEnemy(enemy);
  assert.equal(draws[0].src,'sprites/mob3_hurt_2.png');
  assert.ok(transforms.some(t=>t[0]===-1 && t[1]===1)); // no flip on hit
  // Original enemies keep their existing walk orientation.
  for (const kind of ['mob1','mob2']) {
    const other=enemies.find(e=>e.kind===kind);other.animOffset=20;
    other.dir=1;transforms.length=0;drawEnemy(other);
    assert.ok(transforms.some(t=>t[0]===-1 && t[1]===1));
    other.dir=-1;transforms.length=0;drawEnemy(other);
    assert.equal(transforms.some(t=>t[0]===-1 && t[1]===1),false);
  }
  enemy.state='dead';draws.length=0;drawEnemy(enemy);assert.equal(draws.length,0);

  // Enemy 3 patrols the central platform and reverses at both edges.
  setScene(thirdScene);enemy=enemies.find(e=>e.kind==='mob3');
  let left=false,right=false,turns=0;
  for(let i=0;i<1100;i++){
    const prev=enemy.dir; update();
    assert.ok(enemy.x>=enemy.platform.x && enemy.x+enemy.w<=enemy.platform.x+enemy.platform.w);
    assert.equal(enemy.y+enemy.h,enemy.platform.y);
    if(enemy.dir!==prev)turns++;
    left ||= enemy.dir<0;right ||= enemy.dir>0;
  }
  assert.ok(left&&right&&turns>=2);assert.equal(lives,3);

  // The new enemy uses the same projectiles, stomps and contact damage as the others.
  setScene(thirdScene);enemy=enemies.find(e=>e.kind==='mob3');
  projectiles.push({x:enemy.x+enemy.w/2,y:enemy.y+enemy.h/2,vx:0,life:10});
  update();assert.equal(enemy.state,'patrol');assert.equal(enemy.health,1);
  projectiles.push({x:enemy.x+enemy.w/2,y:enemy.y+enemy.h/2,vx:0,life:10});update();assert.equal(enemy.state,'dying');
  for(let i=0;i<50;i++)update();assert.equal(enemy.state,'dead');
  setScene(thirdScene);enemy=enemies.find(e=>e.kind==='mob3');
  Object.assign(player,{x:enemy.x,y:enemy.y-player.h-2,vx:0,vy:8,invincible:0});
  update();assert.equal(enemy.state,'patrol');assert.equal(enemy.health,1);assert.equal(lives,3);assert.ok(player.vy<0);
  Object.assign(player,{x:enemy.x,y:enemy.y-player.h-2,vx:0,vy:8});update();assert.equal(enemy.state,'dying');
  setScene(thirdScene);enemy=enemies.find(e=>e.kind==='mob3');
  Object.assign(player,{x:enemy.x-60,y:enemy.y,vx:0,vy:0,invincible:0});
  update();assert.equal(lives,2);assert.equal(player.x,enemy.x-enemy.speed-60);
  resetGame();setScene(thirdScene);
  assert.equal(enemies.find(e=>e.kind==='mob3').state,'patrol');
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
console.log('Enemy 3 assets, animations, central patrol, combat and reset verified.');
