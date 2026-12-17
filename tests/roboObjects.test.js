// Run with: node tests/roboObjects.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const handlers={},els={},noop=()=>{},ctx=new Proxy({}, {get:()=>noop});
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:(type,fn)=>handlers[type]=fn},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert,handlers};
const checks=`
 resetGame();setScene(roboScene);enemies=[];
 const expected=[
  ['upperCrate',118,210,104,'leftHigh'],['upperRedBarrel',239,205,68,'leftHigh'],
  ['upperBlueBarrel',327,213,59,'leftHigh'],['startCrate',325,502,83,'startStep'],
  ['startMetalCrate',414,520,70,'startStep'],['centerBlueBarrel',855,555,47,'centerLeft'],
  ['centerRedBarrel',900,555,70,'centerLeft'],['springCrate',1395,415,85,'springLeft'],
  ['bottomBlueBarrel',1272,747,62,'bottomCenter'],['bottomRedBarrel',1343,745,69,'bottomFactory'],
  ['bottomCrate',1428,750,97,'bottomFactory'],['factoryUpperCrate',1692,155,82,'upper2'],
  ['factoryUpperRedBarrel',1784,170,64,'upper2'],['factoryUpperBlueBarrel',1858,176,54,'upper2'],
  ['rightMetalCrate',2734,519,69,'rightCenter'],['rightRedBarrel',2810,474,62,'rightCenter'],
  ['rightBlueBarrel',2877,474,55,'rightCenter'],['rightCrate',2937,487,80,'rightCenter']
 ];
 assert.equal(roboObjectTops.length,expected.length);
 const key=(type,code)=>handlers[type]({code,repeat:false,preventDefault(){}});
 for(const [id,x,y,w,floorId] of expected){
  setScene(roboScene);enemies=[];keys.left=false;keys.right=false;
  const obj=roboObjectTops.find(p=>p.id===id),floor=roboPlatforms.find(p=>p.id===floorId);
  assert.ok(obj);assert.equal(obj.x,x*roboScale);assert.equal(obj.y,y*roboScale);
  assert.equal(obj.w,w*roboScale);assert.equal(obj.islandSides,undefined);
  // A real short keyboard press jumps from its support to the object and stays there.
  Object.assign(player,{x:obj.x+obj.w/2-player.w/2,y:floor.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
  key('keydown','Space');assert.equal(player.vy,-player.jump);key('keyup','Space');
  assert.equal(player.vy,-13,id+' short jump');
  for(let i=0;i<100&&!player.onGround;i++)update();
  assert.ok(player.onGround,id);assert.ok(Math.abs(player.y+player.h-obj.y)<1e-7,id+' landing');
  for(let i=0;i<8;i++)update();
  assert.ok(Math.abs(player.y+player.h-obj.y)<1e-7,id+' standing');
  // Moving through either face at object height does not block the player.
  platforms=[obj];
  for(const [start,dx] of [[obj.x-player.w-5,20],[obj.x+obj.w+5,-20]]){
   Object.assign(player,{x:start,y:obj.y+30-player.h,vx:dx,vy:0,onGround:false});
   player.x+=dx;resolveIslandSides(start,player.y);assert.equal(player.x,start+dx);assert.equal(player.vx,dx);
  }
 }
 // The pictured group is also reachable by jumping towards it from the side.
 setScene(roboScene);enemies=[];const obj=roboObjectTops.find(p=>p.id==='upperCrate');
 const ground=roboPlatforms.find(p=>p.id==='leftHigh');
 Object.assign(player,{x:obj.x-player.w-5,y:ground.y-player.h,vx:0,vy:0,onGround:true,invincible:1000});
 key('keydown','Space');key('keyup','Space');keys.right=true;
 for(let i=0;i<7;i++)update();keys.right=false;
 for(let i=0;i<80&&!player.onGround;i++)update();
 assert.ok(player.onGround);assert.ok(Math.abs(player.y+player.h-obj.y)<1e-7);
 // Holding jump retains the full height, and ordinary jumps elsewhere are unchanged.
 setScene(roboScene);enemies=[];
 Object.assign(player,{x:obj.x,y:ground.y-player.h,vx:0,vy:0,onGround:true});
 key('keydown','Space');update();assert.ok(player.vy < -13);key('keyup','Space');
 setScene(firstScene);enemies=[];Object.assign(player,{x:105,y:453-player.h,vx:0,vy:0,onGround:true});
 key('keydown','Space');key('keyup','Space');assert.equal(player.vy,-player.jump);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Robo World crates and barrels: short jumps, top landings, standing and passable sides verified.');
