// Run with: node tests/level3PlatformMask.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const noop=()=>{},ctx=new Proxy({}, {get:()=>noop}),els={};
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert};
const tests=`
 const expected=[
 ['start',0,394,227],['leftBridge',225,404,98],['leftStep',321,400,61],
 ['leftUpper',331,315,112],['flowerIsland',439,329,79],['highLeft',520,162,112],
 ['upperMiddle',654,245,143],['crystalIsland',770,284,138],['upperBridge',906,279,98],
 ['upperTall',996,203,135],['upperRight',1092,282,168],['rightUpperStep',1385,292,84],
 ['finish',1510,289,165],['rightHighStep',1639,358,53],['center',613,452,248],
 ['centerLow',923,550,190],['rightIsland',1125,490,140],['rightLedge',1401,449,248],
 ['leftLedge',57,519,127],['waterfallLeft',250,527,63],['lowerBridge',344,598,114],
 ['lowerLeftStep',284,610,68],['lowerIsland',450,571,100],['bottomLeft',316,739,146],
 ['bottomSlime',459,758,101],['bottomWaterfall',831,746,80],['bottomCenter',732,822,123],
 ['bottomCoin1',892,824,90],['bottomCoin2',1021,805,68],['bottomStep',1096,744,85],
 ['bottomRightStep',1203,798,71],['bottomRightBridge',1274,822,177],
 ['rightLower',1253,665,239],['rightBottom',1466,734,226],['leftBottomLedge',0,640,132]
 ];
 assert.equal(thirdPlatforms.length,expected.length+3+4); // unchanged crates and four lifts
 for(const [id,x,y,w] of expected){
  const p=thirdPlatforms.find(p=>p.id===id);assert.ok(p,id);
  assert.equal(p.x,x,id);assert.equal(p.y,y,id);assert.equal(p.w,w,id);
 }
 // The marked top edge catches a falling player, not the lower edge of the rectangle.
 resetGame();setScene(thirdScene);enemies=[];
 const all=platforms;
 for(const [id,x,y,w] of expected){
  const p=thirdPlatforms.find(p=>p.id===id);platforms=[p];
  Object.assign(player,{x:x+w/2-player.w/2,y:y-player.h-3,vx:0,vy:8,onGround:false});
  const before=player.y+player.h;player.y+=player.vy;resolveVertical(before);
  assert.equal(player.y+player.h,y,id);assert.equal(player.onGround,true,id);
 }
 platforms=all;
 // Every crate stays at its original position, can catch a jump and is passable from both sides.
 for(const [id,x,y,w,support] of [
  ['upperCrate',1134,238,44,'upperRight'],['centerCrate',718,362,48,'center'],
  ['rightCrate',1540,675,50,'rightBottom']]) {
  const c=thirdPlatforms.find(p=>p.id===id),p=thirdPlatforms.find(p=>p.id===support);
  assert.equal(c.x,x);assert.equal(c.y,y);assert.equal(c.w,w);
  for(const [dir,start] of [['right',x-player.w-5],['left',x+w+5]]) {
   setScene(thirdScene);enemies=[];keys.left=false;keys.right=false;
   Object.assign(player,{x:start,y:p.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
   keys[dir]=true;for(let i=0;i<24;i++)update();keys[dir]=false;
   if(dir==='right')assert.ok(player.x>x+w,id+' blocks right');
   else assert.ok(player.x+player.w<x,id+' blocks left');
  }
  // A real jump from the adjacent platform lands on top of the same crate.
  setScene(thirdScene);enemies=[];platforms=[p,c];keys.left=false;keys.right=false;
  Object.assign(player,{x:x-player.w-5,y:p.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
  jump();keys.right=true;for(let i=0;i<8;i++)update();keys.right=false;
  for(let i=0;i<70&&!player.onGround;i++)update();
  assert.equal(player.y+player.h,y,id+' jump');assert.ok(player.onGround);
  setScene(thirdScene);enemies=[];platforms=[c];
  Object.assign(player,{x:x+5,y:y-player.h-3,vx:0,vy:8,onGround:false});
  let before=player.y+player.h;player.y+=player.vy;resolveVertical(before);
  assert.equal(player.y+player.h,y,id+' landing');assert.ok(player.onGround);
  Object.assign(player,{x:x+5,y:y-player.h+5,vx:0,vy:-8,onGround:false});
  before=player.y+player.h;player.y+=player.vy;resolveVertical(before);
  assert.equal(player.onGround,false,id+' should be passable from below');
 }
 // Lifts still dock at the corrected adjacent surfaces.
 setScene(thirdScene);
 const p=id=>thirdPlatforms.find(p=>p.id===id);
 assert.equal(p('centerBridge').maxY,p('bottomCoin1').y);
 assert.equal(p('centerBridge').minY,p('center').y);
 assert.equal(p('rightBridge').maxY,p('rightLower').y);
 assert.equal(p('rightBridge').minY,p('rightLedge').y);
 assert.equal(p('middlePlatform').maxY,p('centerLow').y);
 assert.equal(p('middlePlatform').minY,p('upperRight').y);
 assert.equal(p('waterfallPlatform').maxY,p('center').y);
 assert.equal(p('waterfallPlatform').minY,p('leftUpper').y);
 for(const id of ['leftBridge','upperBridge','lowerBridge','bottomRightBridge'])
  assert.ok(thirdBridges.includes(p(id)));
 for(const ladder of thirdLadders)for(const height of [ladder.top,ladder.bottom])
  assert.ok(thirdPlatforms.some(p=>p.y===height && ladder.x-player.w/2<p.x+p.w && ladder.x+player.w/2>p.x));
 // Enemies patrol at the corrected heights, without walking over the water.
 setScene(thirdScene);player.invincible=10000;
 for(let i=0;i<900;i++){update();for(const e of enemies){
  assert.equal(e.y+e.h,e.platform.y);assert.ok(e.x>=e.platform.x&&e.x+e.w<=e.platform.x+e.platform.w);
 }}
 assert.equal(enemies.find(e=>e.kind==='mob1').platform.y,758);
 assert.equal(enemies.find(e=>e.kind==='mob3').platform.y,452);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
assert.ok(fs.existsSync('уровень3_платформы.png'));
console.log('Level 3 platform mask, crates, ladders, lifts and enemy patrols verified.');
