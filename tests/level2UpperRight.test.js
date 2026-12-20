// Run with: node tests/level2UpperRight.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = () => {}, ctx = new Proxy({}, {get: () => noop}), els = {};
const el = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop},
  addEventListener: noop, getContext: () => ctx});
const env = {document: {getElementById: id => els[id] ||= el()}, window: {addEventListener: noop},
  Image: class {constructor() {this.complete = false;}}, requestAnimationFrame: noop, assert};
const checks = `
 resetGame();setScene(secondScene);enemies=[];
 const finish=secondPlatforms.find(p=>p.id==='finish');
 const lower=secondPlatforms.find(p=>p.id==='lowerRight2');
 const ledge=secondPlatforms.find(p=>p.id==='rightLedge');
 assert.deepEqual([finish.x,finish.y,finish.w],[1473,452,219]);
 assert.deepEqual([lower.y,ledge.x,ledge.y],[763,1491,679]);
 assert.equal(finish.islandSides,undefined,'upper finish must have no side walls');
 assert.ok(ledge.islandSides,'the lower ledge keeps its own walls');
 assert.ok(secondPlatforms.find(p=>p.id==='rightStep').islandSides);
 // Both sides of the upper platform remain passable at the height of the jump.
 platforms=[finish];
 for(const [start,dx] of [[finish.x-player.w-5,20],[finish.x+finish.w+5,-20]]) {
  Object.assign(player,{x:start,y:600-player.h,vx:dx});
  player.x+=dx;resolveIslandSides(start,player.y);
  assert.equal(player.x,start+dx);assert.equal(player.vx,dx);
 }
 // Its top still catches a player falling onto the finish island.
 Object.assign(player,{x:finish.x+30,y:finish.y-player.h-3,vx:0,vy:8,onGround:false});
 const before=player.y+player.h;player.y+=player.vy;resolveVertical(before);
 assert.equal(player.y+player.h,finish.y);assert.ok(player.onGround);
 // Isolate the existing side-wall jump from automatic vine grabs.
 secondScene.vines=[];
 // Real jump from the lower island to the lower right ledge, under the upper finish.
 setScene(secondScene);enemies=[];lives=3;
 Object.assign(player,{x:1230,y:lower.y-player.h,vx:0,vy:0,onGround:true,invincible:0});
 jump();keys.right=true;let crossed=false;
 for(let i=0;i<80 && (i<2 || !player.onGround) && lives===3;i++) {
  update();
  if(player.x+player.w>finish.x && player.y+player.h>finish.y && player.y+player.h<682) crossed=true;
 }
 keys.right=false;
 assert.ok(crossed,'jump must pass through the former side wall');
 assert.equal(lives,3);assert.ok(player.onGround);assert.equal(player.y+player.h,ledge.y);
 assert.ok(player.x+player.w>ledge.x && player.x<ledge.x+ledge.w);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Level 2 upper finish side-free; lower right jump and top landing verified.');
