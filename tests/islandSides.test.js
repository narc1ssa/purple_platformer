// Run with: node tests/islandSides.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = () => {};
const ctx = new Proxy({}, {get: () => noop});
const els = {};
const el = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop},
  addEventListener: noop, getContext: () => ctx});
const env = {document: {getElementById: id => els[id] ||= el()},
  window: {addEventListener: noop}, Image: class {constructor() {this.complete = false;}},
  requestAnimationFrame: noop, assert};
const tests = `
 resetGame(); setScene(thirdScene); enemies = [];
 const wall = thirdPlatforms.find(p => p.id === 'upperTall');
 const bridge = thirdPlatforms.find(p => p.id === 'upperBridge');
 assert.equal(wall.x, 996); assert.equal(bridge.y, 279);
 // Walk from the bridge into the actual wall in the screenshot.
 Object.assign(player, {x: wall.x-player.w-20, y: bridge.y-player.h,
   vx: 0, vy: 0, onGround: true, invincible: 10000});
 keys.right = true; for (let i=0; i<25; i++) update(); keys.right = false;
 assert.equal(player.x+player.w, wall.x); assert.equal(player.y+player.h, bridge.y);
 // Moving away is never blocked; after returning, jumping clears the edge and lands on top.
 keys.left = true; for (let i=0; i<3; i++) update(); keys.left = false;
 assert.ok(player.x+player.w < wall.x);
 keys.right = true; for (let i=0; i<8; i++) update(); keys.right = false;
 assert.equal(player.x+player.w, wall.x);
 jump(); keys.right = true; for (let i=0; i<16; i++) update(); keys.right = false;
 for (let i=0; i<80 && !player.onGround; i++) update();
 assert.equal(player.y+player.h, wall.y); assert.ok(player.onGround);
 // One isolated island in each scene: test both faces, high-speed sweeps,
 // free movement above and below it, and escape from an initially overlapping position.
 for (const [scene, id] of [[firstScene,'upperLeft'], [secondScene,'upperMiddle'],
   [thirdScene,'highLeft'], [fourthScene,'highLeft'], [fifthScene,'middleIsland'],
   [sixthScene,'upperLeft']]) {
  setScene(scene); const p=scene.platforms.find(p=>p.id===id); platforms=[p];
  const center=p.y+Math.min(30,p.islandSides.depth/2);
  Object.assign(player,{x:p.x-player.w-100,y:center-player.h,vx:250});
  let prev=player.x; player.x+=player.vx; resolveIslandSides(prev,player.y);
  assert.equal(player.x+player.w,p.x,id+' left face'); assert.equal(player.vx,0);
  Object.assign(player,{x:p.x+p.w+100,y:center-player.h,vx:-250});
  prev=player.x;player.x+=player.vx;resolveIslandSides(prev,player.y);
  assert.equal(player.x,p.x+p.w,id+' right face'); assert.equal(player.vx,0);
  for(const feet of [p.y-5,p.y+p.islandSides.depth+5]) {
   Object.assign(player,{x:p.x-player.w-5,y:feet-player.h,vx:20});
   prev=player.x;player.x+=player.vx;resolveIslandSides(prev,player.y);
   assert.equal(player.x,prev+20,id+' passage above/below');
  }
  Object.assign(player,{x:p.x-10,y:center-player.h,vx:-20});
  prev=player.x;player.x+=player.vx;resolveIslandSides(prev,player.y);
  assert.equal(player.x,prev-20,id+' escape');
 }
 // The internal right edge of the raised part is not a wall across its lower terrace.
 const terrace=thirdPlatforms.find(p=>p.id==='upperRight');
 assert.equal(wall.islandSides.right,false);
 assert.equal(thirdPlatforms.find(p=>p.id==='rightLower').islandSides.right,false);
 assert.equal(terrace.y,282);
 // Crates, bridges, and moving platforms remain one-way and side-free.
 for(const scene of scenes) for(const p of scene.platforms) {
  if (/crate/i.test(p.id) || p.moving || scene.bridges.includes(p))
   assert.equal(p.islandSides,undefined,p.id+' must not have side walls');
 }
 setScene(thirdScene);enemies=[];
 Object.assign(player,{x:bridge.x+5,y:bridge.y-player.h,vx:0,vy:0,onGround:true});
 assert.equal(dropThroughBridge(),true); update();
 assert.ok(player.y+player.h>bridge.y);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
console.log('Island walls, screenshot bridge, jumping, underside and one-way objects verified.');
