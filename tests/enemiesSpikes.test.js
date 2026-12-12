// Run with: node tests/enemiesSpikes.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = () => {};
const ctx = new Proxy({}, {get: () => noop});
const el = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop}, addEventListener: noop, getContext: () => ctx});
const elements = {};
const env = {document: {getElementById: id => elements[id] ||= el()}, window: {addEventListener: noop},
  Image: class {constructor() {this.complete = false;}}, requestAnimationFrame: noop, assert};
const tests = `
  resetGame(); setScene(thirdScene);
  assert.equal(enemies.length, 4);
  assert.equal(enemies[0].kind, 'mob1');
  assert.equal(enemies[1].kind, 'mob2');
  assert.equal(enemies[3].kind, 'mob3');
  assert.equal(enemies[3].platform.id, 'center');
  const initial=enemies.map(e=>e.x);
  const flipped=enemies.map(()=>false);
  for (let i=0;i<1200;i++) {
    const dirs=enemies.map(e=>e.dir);
    update();
    enemies.forEach((e,j)=>{
      assert.ok(e.x>=e.platform.x && e.x+e.w<=e.platform.x+e.platform.w, 'enemy outside platform');
      assert.equal(e.y+e.h,e.platform.y);
      if(e.dir!==dirs[j])flipped[j]=true;
    });
  }
  assert.ok(enemies.some((e,i)=>Math.abs(e.x-initial[i])>1));
  assert.ok(flipped.every(Boolean),'each enemy must turn at a platform edge');
  assert.equal(lives, 3);

  // Crystal attacks and stomps work on enemies in the third scene.
  resetGame(); setScene(thirdScene);
  const victim=enemies[0];
  projectiles.push({x:victim.x+victim.w/2, y:victim.y+victim.h/2, vx:0, life:10});
  update(); assert.equal(victim.state,'dying');
  for(let i=0;i<50;i++)update(); assert.equal(victim.state,'dead');
  resetGame(); setScene(thirdScene);
  const stomped=enemies[0];
  Object.assign(player,{x:stomped.x, y:stomped.y-player.h-2, vx:0, vy:8, invincible:0});
  update(); assert.equal(stomped.state,'dying'); assert.equal(lives,3); assert.ok(player.vy<0);
  resetGame(); setScene(thirdScene);
  const contact=enemies[0];
  Object.assign(player,{x:contact.x-60,y:contact.y,vx:0,vy:0,invincible:0});
  update(); assert.equal(lives,2); assert.equal(player.x,contact.x+contact.speed-60);

  // Upward spikes deal exactly one heart and activate invulnerability.
  assert.equal(thirdSpikes.length, 6);
  for(const spike of thirdSpikes.filter(s=>s.orientation!=='down')){
    resetGame(); setScene(thirdScene); enemies=[];
    const putOnSpike=()=>Object.assign(player,{x:spike.x+spike.w/2-player.w/2,
      y:spike.y+spike.h/2-player.h/2,vx:0,vy:0,invincible:0});
    putOnSpike(); update();
    assert.equal(lives,2,'spike did not deal damage: '+JSON.stringify(spike));
    assert.equal(player.x,spike.x+spike.w/2-player.w/2); assert.ok(player.invincible>0);
    const inv=player.invincible;
    Object.assign(player,{x:spike.x+spike.w/2-player.w/2,
      y:spike.y+spike.h/2-player.h/2,vx:0,vy:0,invincible:inv});
    update(); assert.equal(lives,2,'invulnerability should prevent repeated damage');
    putOnSpike();update();assert.equal(lives,1,'spikes should deal damage again after protection');
    putOnSpike();update();assert.equal(lives,0);assert.equal(ended,true);
  }
  // Merely being beside spikes is safe; other scenes have no spike hazards.
  resetGame(); setScene(thirdScene); enemies=[];
  const spike=thirdSpikes.find(s=>s.orientation!=='down');
  Object.assign(player,{x:spike.x-player.w-1,y:spike.y-player.h/2,vx:0,vy:0,invincible:0});
  update();assert.equal(lives,3);
  resetGame();setScene(firstScene);enemies=[];
  Object.assign(player,{x:spike.x,y:spike.y-player.h/2,vx:0,vy:0,invincible:0});
  update();assert.equal(lives,3);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
console.log('Third-scene enemies, combat, spike damage, invulnerability and safe edges verified.');
