// Run with: node tests/level1PlatformMask.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const calls = [], noop = () => {};
const ctx = new Proxy({translate: (...args) => calls.push(['translate', ...args]),
  drawImage: (image, ...args) => calls.push(['image', ...args])}, {get: (o, p) => o[p] || noop});
const els = {}, el = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop},
  addEventListener: noop, getContext: () => ctx});
const env = {document: {getElementById: id => els[id] ||= el()}, window: {addEventListener: noop},
  Image: class {constructor() {this.complete = true; this.naturalWidth = 177; this.naturalHeight = 204;}},
  requestAnimationFrame: noop, assert, calls};
const checks = `
 // Coordinates are the top edges of the supplied white rectangles, in 1693×929 pixels.
 const expected = [
  ['start',0,453,272], ['leftBridge',270,472,182], ['main',452,469,431],
  ['upperLeft',646,249,135], ['upperMiddle',890,232,163], ['upperRight',1090,236,143],
  ['upperStep',1293,322,109], ['finish',1502,372,191], ['middleStep',879,402,126],
  ['rightStep',1179,449,109], ['center',994,537,320], ['rightBridge',1314,543,196],
  ['rightBridgeLedge',1500,546,152], ['waterfallStep',879,560,63],
  ['leftUpperStep',483,609,74], ['leftLowerStep',426,668,84], ['leftLedge',0,691,193],
  ['rightLedge',1617,709,76], ['lowerRight',1217,762,274], ['lowerMiddle',665,779,91],
  ['lowerIsland',1100,780,89], ['rightLowerStep',1501,799,98]
 ];
 resetGame();enemies=[];
 assert.equal(platforms.length,expected.length+1); // the existing one-way crate
 for (const [id,x,y,w] of expected) {
  const p=firstScene.platforms.find(p=>p.id===id);assert.ok(p,id);
  assert.deepEqual([p.x,p.y,p.w],[x,y,w],id);
  // Isolate each surface so overlapping neighbours cannot hide an incorrect landing.
  platforms=[p];Object.assign(player,{x:x+w/2-player.w/2,y:y-player.h-3,vx:0,vy:8,onGround:false});
  const previousBottom=player.y+player.h;player.y+=player.vy;resolveVertical(previousBottom);
  assert.equal(player.y+player.h,y,id+' landing');assert.ok(player.onGround,id);
  calls.length=0;player.climbing=null;player.attackTimer=0;drawHero();
  const transform=calls.find(c=>c[0]==='translate'), image=calls.find(c=>c[0]==='image');
  assert.ok(transform&&image,id);assert.equal(transform[2]+image[2]+image[4],y,id+' visible feet');
 }
 setScene(firstScene);enemies=[];
 assert.equal(firstScene.spawnY+player.h,453);
 assert.equal(bridges[0],firstScene.platforms.find(p=>p.id==='leftBridge'));
 assert.equal(bridges[1],firstScene.platforms.find(p=>p.id==='rightBridge'));
 const crate=firstScene.platforms.find(p=>p.id==='crate');
 assert.deepEqual([crate.x,crate.y,crate.w],[651,403,62]);assert.equal(crate.islandSides,undefined);

 const tick=()=>{if(player.climbing?.kind==='vine')jump();update();};
 // Actual walking crosses the 3-pixel rise from the left bridge without a jump.
 const go=x=>{keys.right=true;for(let i=0;i<300&&player.x<x&&currentScene===firstScene;i++)tick();keys.right=false;};
 const settle=()=>{for(let i=0;i<100&&!player.onGround&&currentScene===firstScene;i++)tick();
  for(let i=0;i<5&&currentScene===firstScene;i++)tick();};
 go(330);settle();assert.equal(player.y+player.h,472);
 go(520);settle();assert.equal(player.y+player.h,469);
 // The updated heights still allow an ordinary playable route to the next map.
 go(800);settle();jump();go(900);settle();assert.equal(player.y+player.h,232);
 go(1050);settle();assert.equal(player.y+player.h,236);
 go(1360);settle();assert.equal(player.y+player.h,322);
 go(1405);settle();jump();go(1490);settle();assert.equal(player.y+player.h,372);
 go(1640);assert.equal(currentScene,secondScene);assert.equal(lives,3);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
assert.ok(fs.existsSync('платформы.png'));
console.log('First-level mask, visible feet, bridge transitions and playable route verified.');
