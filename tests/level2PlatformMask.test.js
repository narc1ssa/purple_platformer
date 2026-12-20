// Run with: node tests/level2PlatformMask.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const noop=()=>{},ctx=new Proxy({}, {get:()=>noop}),els={};
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert};
const tests=`
 const expected=[
  ['start',0,378,172],['leftBridge',166,419,233],['leftIsland',330,450,157],
  ['upperLeft',463,337,135],['upperMiddle',672,267,103],['centerLow',571,532,218],
  ['center',789,469,227],['upperRight',930,277,159],['rightBridge',1013,509,125],
  ['rightIsland',1131,463,168],['mushroom',1317,365,106],['rightStep',1290,550,98],
  ['finish',1473,452,219],['leftLedge',72,573,166],['waterfallLedge',304,569,57],
  ['lowerLeftLedge',0,710,80],['lowerLeft',372,777,97],['lowerMiddle',662,791,98],
  ['lowerRight',1000,763,139],['lowerRight2',1139,763,140],['rightLedge',1491,679,201]
 ];
 assert.equal(secondPlatforms.length,expected.length+1); // the pre-existing passable crate
 for(const [id,x,y,w] of expected){
  const p=secondPlatforms.find(p=>p.id===id);assert.ok(p,id);
  assert.equal(p.x,x,id);assert.equal(p.y,y,id);assert.equal(p.w,w,id);
 }
 assert.equal(secondPlatforms.find(p=>p.id==='crate').y,405);
 assert.equal(secondBridges[0],secondPlatforms.find(p=>p.id==='leftBridge'));
 assert.equal(secondBridges[1],secondPlatforms.find(p=>p.id==='rightBridge'));
 resetGame();setScene(secondScene);enemies=[];
 // Land on each surface; the adjoining lower pair intentionally shares one level.
 for(const [id,x,y,w] of expected){
  Object.assign(player,{x:x+w/2-player.w/2,y:y-player.h-2,vx:0,vy:5,onGround:false});
  const before=player.y+player.h;player.y+=player.vy;resolveVertical(before);
  assert.equal(player.y+player.h,y,id);assert.equal(player.onGround,true,id);
 }
 // Both bridges support dropping through at the corrected height.
 for(const bridge of secondBridges){
  Object.assign(player,{x:bridge.x+bridge.w/2-player.w/2,y:bridge.y-player.h,vx:0,vy:0,onGround:true});
  assert.equal(dropThroughBridge(),true);assert.ok(player.y+player.h>bridge.y);
 }
 // Enemy feet stay on corrected white-rectangle tops for their entire patrol.
 setScene(secondScene);player.invincible=10000;
 for(let i=0;i<900;i++){update();for(const e of enemies){
   assert.equal(e.y+e.h,e.platform.y);assert.ok(e.x>=e.platform.x&&e.x+e.w<=e.platform.x+e.platform.w);
 }}
 assert.equal(enemies[0].platform.y,532);assert.equal(enemies[1].platform.y,463);
 // Unsupported open water is not a surface.
 setScene(secondScene);enemies=[];lives=3;
 Object.assign(player,{x:520,y:730,vx:0,vy:18,onGround:false,invincible:0});
 update();assert.equal(lives,2);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
assert.ok(fs.existsSync('уровень2_платформы.png'));
console.log('Level 2 platform mask: edges, player landings, bridges, enemies and water verified.');
