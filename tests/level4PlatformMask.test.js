// Run with: node tests/level4PlatformMask.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const calls=[], noop=()=>{};
const ctx = new Proxy({translate:(...args)=>calls.push(['translate',...args]),
  drawImage:(image,...args)=>calls.push(['image',...args])},{get:(o,p)=>o[p]||noop});
const els={}, el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},
  addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
  Image:class{constructor(){this.complete=true;this.naturalWidth=177;this.naturalHeight=204;}},
  requestAnimationFrame:noop,assert,calls};
const tests=`
 // Each top edge and width below comes from the supplied 1692×929 white mask.
 const expected=[
  ['start',0,400,278],['startBridge',270,416,191],['highLeft',449,302,111],
  ['highConnector',552,335,66],['highMain',617,340,214],['highSpikes',828,373,122],
  ['upperIsland',927,263,170],['starIsland',1103,203,106],['midRight',1189,370,139],
  ['finishBridge',1328,377,72],['finish',1400,369,292],['flagLedge',1569,207,123],
  ['leftLower',405,534,227],['lowerBridge',632,541,60],['lowerCenter',685,564,294],
  ['rightLower',1259,572,323],['rightLedge',1582,599,110],['midStep',1123,453,68],
  ['crusherTop',1046,598,75],['leftStep',164,678,181],['leftBottom',0,740,208],
  ['lowLeft',488,783,104],['woodStep',588,751,108],['lowSpikes1',749,793,137],
  ['lowIsland',987,773,79],['lowSpikes2',1116,796,101],['rightStep',1333,706,61],
  ['rightBottom',1372,750,103],['bottomBridge',1471,794,111]
 ];
 assert.equal(fourthPlatforms.length,expected.length+2); // unchanged crates
 resetGame();setScene(fourthScene);enemies=[];
 for(const [id,x,y,w] of expected){
  const p=fourthPlatforms.find(p=>p.id===id);assert.ok(p,id);
  assert.deepEqual([p.x,p.y,p.w],[x,y,w],id);
  // Test each edge in isolation, including overlaps between separate rectangles.
  platforms=[p];Object.assign(player,{x:x+w/2-player.w/2,y:y-player.h-3,vx:0,vy:8,onGround:false,invincible:0});
  const before=player.y+player.h;player.y+=player.vy;resolveVertical(before);
  assert.equal(player.y+player.h,y,id);assert.ok(player.onGround,id);
  calls.length=0;player.climbing=null;drawHero();
  const t=calls.find(c=>c[0]==='translate'),image=calls.find(c=>c[0]==='image');
  assert.ok(t&&image,id);assert.equal(t[2]+image[2]+image[4],y,id+' visible feet');
 }
 setScene(fourthScene);assert.equal(player.y+player.h,400);
 for(const id of ['startBridge','highConnector','lowerBridge','finishBridge','bottomBridge']){
  const p=fourthPlatforms.find(p=>p.id===id);assert.ok(fourthBridges.includes(p),id);
  Object.assign(player,{x:p.x+p.w/2-player.w/2,y:p.y-player.h,vx:0,vy:0,onGround:true});
  assert.equal(dropThroughBridge(),true,id);assert.ok(player.y+player.h>p.y);
 }
 // Both crates keep their original dimensions, support jumps, and permit crossing in both directions.
 for(const [id,x,y,w,support] of [
  ['highCrate',660,277,52,'highMain'],['lowerCrate',696,505,65,'lowerCenter']]){
  const c=fourthPlatforms.find(p=>p.id===id), ground=fourthPlatforms.find(p=>p.id===support);
  assert.deepEqual([c.x,c.y,c.w],[x,y,w]);assert.equal(c.islandSides,undefined);
  for(const [direction,start] of [['right',x-player.w-5],['left',x+w+5]]){
   setScene(fourthScene);enemies=[];keys.left=false;keys.right=false;
   Object.assign(player,{x:start,y:ground.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
   keys[direction]=true;for(let i=0;i<24;i++)update();keys[direction]=false;
   if(direction==='right')assert.ok(player.x>=x+w,id+' blocks right');
   else assert.ok(player.x+player.w<=x,id+' blocks left');
   assert.equal(player.y+player.h,ground.y,id+' ground');
  }
  setScene(fourthScene);enemies=[];keys.left=false;keys.right=false;
  Object.assign(player,{x:x-player.w-5,y:ground.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
  jump();keys.right=true;for(let i=0;i<8;i++)update();keys.right=false;
  for(let i=0;i<80&&!player.onGround;i++)update();
  assert.equal(player.y+player.h,y,id+' jump onto crate');assert.ok(player.onGround);
  for(let i=0;i<8;i++)update();assert.equal(player.y+player.h,y,id+' stand');
 }
 // Ladders terminate at their corrected supports; the left upper end is still a wall.
 assert.deepEqual(Array.from(fourthLadders,l=>[l.x,l.top,l.bottom]),
  [[285,520,678],[1500,369,572],[1425,572,750]]);
 for(const l of fourthLadders)assert.ok(fourthPlatforms.some(p=>p.y===l.bottom&&p.x<l.x+32&&p.x+p.w>l.x-32));
 // The small bridge-to-finish rise can be walked without catching on the island wall.
 setScene(fourthScene);enemies=[];
 Object.assign(player,{x:1332,y:377-player.h,vx:0,vy:0,onGround:true,invincible:10000});
 keys.right=true;for(let i=0;i<8;i++)update();keys.right=false;
 assert.ok(player.x>1340);assert.equal(player.y+player.h,369);
 // Both enemy patrols and their visible feet stay on their marked platform tops.
 setScene(fourthScene);player.invincible=10000;
 for(let i=0;i<600;i++){update();for(const e of enemies){
  assert.equal(e.y+e.h,e.platform.y);assert.ok(e.x>=e.platform.x&&e.x+e.w<=e.platform.x+e.platform.w);
  calls.length=0;drawEnemy(e);const t=calls.find(c=>c[0]==='translate');
  assert.ok(t);assert.equal(t[2],e.platform.y,'enemy visible feet');
 }}
 assert.equal(enemies[0].platform.y,340);assert.equal(enemies[1].platform.y,534);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
assert.ok(fs.existsSync('уровень4_платформы.png'));
console.log('Level 4 mask, visible feet, crates, bridges, ladders and enemy patrols verified.');
