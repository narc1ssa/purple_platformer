// Run with: node tests/spikeHitboxes.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = () => {};
const el = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop},
  addEventListener: noop, getContext: () => new Proxy({}, {get: () => noop})});
const env = {document: {getElementById: el}, window: {addEventListener: noop},
  Image: class {constructor() {this.complete = false;}}, requestAnimationFrame: noop, assert};
const tests = `
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9, a+' != '+b);
  const epsilon=0.01;
  for(const scene of [thirdScene,fourthScene,fifthScene,sixthScene]) {
    for(const spike of scene.spikes) {
      const old={...spike}, hit=spikeHitbox(spike);
      if(spike.kind==='crusher') {
        assert.equal(hit,spike); // non-spike hazard must remain unchanged
        continue;
      }
      near(hit.w,spike.w*0.9);near(hit.h,spike.h*0.9);
      near(hit.x,spike.x+spike.w*0.05);near(hit.y,spike.y+spike.h*0.05);
      near(hit.x+hit.w/2,spike.x+spike.w/2);
      near(hit.y+hit.h/2,spike.y+spike.h/2);
      assert.deepEqual(spike,old); // do not mutate the scene or shrink again on each frame
      const cy=hit.y+hit.h/2,cx=hit.x+hit.w/2;
      // The previously dangerous outer band is safe at all four sides.
      for(const point of [
        {x:hit.x-epsilon,y:cy},{x:hit.x+hit.w+epsilon,y:cy},
        {x:cx,y:hit.y-epsilon},{x:cx,y:hit.y+hit.h+epsilon}
      ]) assert.equal(rectsOverlap({x:point.x,y:point.y,w:0.001,h:0.001},hit),false);
      for(const point of [
        {x:hit.x+epsilon,y:cy},{x:hit.x+hit.w-epsilon,y:cy},
        {x:cx,y:hit.y+epsilon},{x:cx,y:hit.y+hit.h-epsilon}
      ]) assert.equal(rectsOverlap({x:point.x,y:point.y,w:0.001,h:0.001},hit),true);
      assert.equal(rectsOverlap({x:cx,y:cy,w:1,h:1},hit),true);
    }
  }
  // Exercise the real physics update: overlap only with the old left edge is safe,
  // crossing the new boundary deals exactly one heart and grants invulnerability.
  resetGame();setScene(thirdScene);enemies=[];
  const spike=thirdSpikes.find(s=>s.orientation!=='down'), hit=spikeHitbox(spike);
  const position=(x,invincible=0)=>Object.assign(player,{x,y:hit.y+hit.h/2-player.h/2,
    vx:0,vy:0,invincible,onGround:false});
  position(hit.x-player.w-0.01);update();assert.equal(lives,3);
  position(hit.x-player.w+0.01);update();assert.equal(lives,2);assert.ok(player.invincible>0);
  const inv=player.invincible;position(hit.x-player.w+0.01,inv);update();assert.equal(lives,2);
  // Every downward-facing group remains visible but does not hurt on overlap,
  // regardless of which part of the player enters it, across all scenes.
  for (const [scene, expected] of [[thirdScene,3],[fourthScene,3],[fifthScene,3],[sixthScene,2]]) {
    const harmless=scene.spikes.filter(s=>s.orientation==='down');
    assert.equal(harmless.length,expected);
    for (const s of harmless) {
      resetGame();setScene(scene);enemies=[];
      const hit=spikeHitbox(s);
      Object.assign(player,{x:hit.x+hit.w/2-player.w/2,y:hit.y+hit.h/2-player.h/2,
        vx:0,vy:0,invincible:0,onGround:false});
      assert.ok(rectsOverlap(player,hit));
      update();assert.equal(lives,3,'downward spikes caused damage: '+JSON.stringify(s));
      assert.equal(player.invincible,0);
    }
  }
  // Upward-facing spikes still cost exactly one heart, including in the boss level.
  // Isolate spike damage from lava when a hazard is very low on the map.
  for (const scene of [thirdScene,fourthScene,fifthScene,sixthScene]) {
    const waterY=scene.waterY;
    scene.waterY=H+500;
    for (const s of scene.spikes.filter(s=>s.orientation!=='down' && s.kind!=='crusher')) {
      resetGame();setScene(scene);enemies=[];
      const hit=spikeHitbox(s);
      Object.assign(player,{x:hit.x+hit.w/2-player.w/2,y:hit.y+hit.h/2-player.h/2,
        vx:0,vy:0,invincible:0,onGround:false});
      update();assert.equal(lives,2,'upward spikes failed to hurt: '+JSON.stringify(s));
      assert.ok(player.invincible>0);
    }
    scene.waterY=waterY;
  }
  // Stone crusher remains dangerous all the way to its original outer edge.
  resetGame();setScene(fourthScene);enemies=[];
  const crusher=fourthSpikes.find(s=>s.kind==='crusher');assert.ok(crusher);
  Object.assign(player,{x:crusher.x+crusher.w-0.5,y:crusher.y+20,vx:0,vy:0,invincible:0});
  update();assert.equal(lives,2);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
console.log('Downward spikes are harmless; upward spikes, hitboxes and other hazards verified.');
