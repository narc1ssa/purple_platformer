// Run with: node tests/level5PlatformMask.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const calls=[], listeners={}, noop=()=>{};
const ctx=new Proxy({translate:(...v)=>calls.push(['translate',...v]),
  drawImage:(image,...v)=>calls.push(['image',...v])},{get:(o,p)=>o[p]||noop});
const els={},el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},
  addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},
 window:{addEventListener:(name,fn)=>listeners[name]=fn},
 Image:class{constructor(){this.complete=true;this.naturalWidth=177;this.naturalHeight=204;}},
 requestAnimationFrame:noop,assert,calls,listeners};
const checks=`
 const expected=[
  ['start',0,554,214],['startMiddle',210,572,65],['startStep',275,563,75],
  ['middleLeft',441,568,299],['leftMidIsland',228,427,107],['leftLadderTop',348,405,188],
  ['highLeft',151,171,296],['upperLeftCorner',63,111,85],['upperLeftLow',122,253,73],
  ['topRock1',413,58,65],['topRock2',473,33,70],['highBridge',449,206,154],
  ['highStep',601,222,64],['topSpikes',533,105,80],['topMiddle',685,104,196],
  ['topSmall',1010,168,54],['middleIsland',650,317,158],['upperCenter',867,272,315],
  ['center',759,442,271],['centerBridge',1063,475,135],['bridgeStep',1007,483,69],
  ['midRight',1194,425,184],['rightMiddle',1243,582,257],['rightUpper',1405,374,257],
  ['upperSmall',1251,242,71],['upperBridge',1308,233,108],['finish',1447,190,220],
  ['highSpikeIsland',1073,86,190],['highSpikeRight',1260,105,72],['lowBoss',706,658,278],
  ['lowerMiddle',1059,649,174],['lowerLeft',0,759,122],['lowerLeftStep',119,771,152],
  ['bottomLadder',498,736,139],['bottomMiddle',869,784,85],['bottomRight',1152,773,225],
  ['rightBottom',1436,744,83],['rightEdge',1604,526,54]
 ];
 assert.equal(fifthPlatforms.length,expected.length+3);
 resetGame();setScene(fifthScene);enemies=[];
 for(const [id,x,y,w] of expected){
  const p=fifthPlatforms.find(p=>p.id===id);assert.ok(p,id);
  assert.deepEqual([p.x,p.y,p.w],[x,y,w],id);
  platforms=[p];Object.assign(player,{x:x+w/2-player.w/2,y:y-player.h-3,vx:0,vy:8,onGround:false,invincible:0});
  const before=player.y+player.h;player.y+=player.vy;resolveVertical(before);
  assert.equal(player.y+player.h,y,id);assert.ok(player.onGround,id);
  calls.length=0;player.climbing=null;player.attackTimer=0;drawHero();
  const t=calls.find(c=>c[0]==='translate'), image=calls.find(c=>c[0]==='image');
  assert.ok(t&&image,id);assert.equal(t[2]+image[2]+image[4],y,id+' visible feet');
 }
 setScene(fifthScene);assert.equal(player.y+player.h,554);
 for(const id of ['highBridge','centerBridge','upperBridge']){
  const p=fifthPlatforms.find(p=>p.id===id);assert.ok(fifthBridges.includes(p));
  Object.assign(player,{x:p.x+p.w/2-player.w/2,y:p.y-player.h,vx:0,vy:0,onGround:true});
  assert.equal(dropThroughBridge(),true,id);assert.ok(player.y+player.h>p.y);
 }
 const key=(type,code)=>listeners[type]({code,repeat:false,preventDefault(){}});
 for(const [id,x,y,w,support] of [
  ['startCrate',275,515,52,'startStep'],['lowerCrate',1080,585,60,'lowerMiddle'],
  ['bottomCrate',1275,715,55,'bottomRight']]) {
  const c=fifthPlatforms.find(p=>p.id===id),ground=fifthPlatforms.find(p=>p.id===support);
  assert.deepEqual([c.x,c.y,c.w],[x,y,w]);assert.equal(c.islandSides,undefined);
  for(const [dir,start] of [['right',x-player.w-5],['left',x+w+5]]){
   setScene(fifthScene);enemies=[];keys.left=false;keys.right=false;
   Object.assign(player,{x:start,y:ground.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
   keys[dir]=true;for(let i=0;i<21;i++)update();keys[dir]=false;
   if(dir==='right')assert.ok(player.x>=x+w,id+' blocks right');
   else assert.ok(player.x+player.w<=x,id+' blocks left');
  }
  // Short taps jump onto crates beneath low ceilings using the real keyboard controls.
  setScene(fifthScene);enemies=[];keys.left=false;keys.right=false;
  Object.assign(player,{x:x-player.w-5,y:ground.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
  key('keydown','Space');assert.equal(player.vy,-player.jump);
  key('keyup','Space');assert.equal(player.vy,-11);
  keys.right=true;for(let i=0;i<8;i++)update();keys.right=false;
  for(let i=0;i<80&&!player.onGround;i++)update();
  assert.equal(player.y+player.h,y,id+' jump');assert.ok(player.onGround);
  for(let i=0;i<8;i++)update();assert.equal(player.y+player.h,y,id+' stand');
  // Holding jump retains the original full-height jump.
  setScene(fifthScene);enemies=[];
  Object.assign(player,{x:x-player.w-5,y:ground.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
  key('keydown','Space');update();assert.ok(player.vy < -11);key('keyup','Space');
 }
 // Releasing one of two held jump keys must not shorten the jump prematurely.
 setScene(fifthScene);enemies=[];
 Object.assign(player,{x:1011,y:649-player.h,vx:0,vy:0,onGround:true});
 key('keydown','Space');key('keydown','KeyW');key('keyup','Space');
 assert.equal(player.vy,-player.jump);key('keyup','KeyW');assert.equal(player.vy,-11);
 assert.deepEqual(Array.from(fifthLadders,l=>[l.x,l.top,l.bottom]),
  [[460,405,568],[560,568,736],[960,272,442],[1300,425,582],[1530,190,374],[765,104,190]]);
 setScene(fifthScene);player.invincible=10000;
 for(let i=0;i<800;i++){update();for(const e of enemies){
  assert.equal(e.y+e.h,e.platform.y);assert.ok(e.x>=e.platform.x&&e.x+e.w<=e.platform.x+e.platform.w);
  calls.length=0;drawEnemy(e);const t=calls.find(c=>c[0]==='translate');
  assert.ok(t);assert.equal(t[2],e.platform.y,'enemy visible feet');
 }}
 assert.deepEqual(Array.from(enemies,e=>e.platform.y),[272,658,442,582]);
 // Jump release away from the crates, and on other levels, does not alter jump physics.
 setScene(fifthScene);enemies=[];
 Object.assign(player,{x:100,y:554-player.h,vx:0,vy:0,onGround:true});
 key('keydown','Space');key('keyup','Space');assert.equal(player.vy,-player.jump);
 setScene(firstScene);enemies=[];Object.assign(player,{x:105,y:453-player.h,vx:0,vy:0,onGround:true});
 key('keydown','Space');key('keyup','Space');assert.equal(player.vy,-player.jump);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
assert.ok(fs.existsSync('уровень5_платформы.png'));
console.log('Level 5 mask, visible feet, bridges, ladders, crates and enemy patrols verified.');
