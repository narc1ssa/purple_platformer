// Run with: node tests/level2JoinedPlatforms.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const noop=()=>{},ctx=new Proxy({}, {get:()=>noop}),els={};
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert};
const checks=`
 resetGame();setScene(secondScene);enemies=[];
 const left=secondPlatforms.find(p=>p.id==='lowerRight');
 const right=secondPlatforms.find(p=>p.id==='lowerRight2');
 assert.deepEqual([left.x,left.y,left.w],[1000,763,139]);
 assert.deepEqual([right.x,right.y,right.w],[1139,763,140]);
 assert.equal(left.x+left.w,right.x);assert.equal(left.y,right.y);
 assert.equal(left.islandSides.right,false);assert.equal(right.islandSides.left,false);
 // Walk across both halves without jumping, falling, or changing foot height.
 Object.assign(player,{x:1015,y:left.y-player.h,vx:0,vy:0,onGround:true,invincible:0});
 keys.right=true;
 for(let i=0;i<32;i++){
  update();assert.ok(player.onGround,'rightward support at frame '+i);
  assert.equal(player.y+player.h,left.y);assert.equal(lives,3);
 }
 assert.ok(player.x>right.x);keys.right=false;keys.left=true;
 for(let i=0;i<32;i++){
  update();assert.ok(player.onGround,'leftward support at frame '+i);
  assert.equal(player.y+player.h,left.y);assert.equal(lives,3);
 }
 assert.ok(player.x<left.x+left.w-player.w);keys.left=false;
 // Landing exactly on the join and on each side reaches the same top.
 for(const x of [left.x+20,right.x-player.w/2,right.x+20]){
  Object.assign(player,{x,y:left.y-player.h-6,vx:0,vy:12,onGround:false});
  const old=player.y+player.h;player.y+=player.vy;resolveVertical(old);
  assert.ok(player.onGround);assert.equal(player.y+player.h,763);
 }
 // Preserve the outside walls, and do not extend a surface into the water.
 platforms=[left,right];
 for(const [start,dx] of [[left.x-player.w-5,15],[right.x+right.w+5,-15]]){
  Object.assign(player,{x:start,y:left.y+20-player.h,vx:dx,vy:0,onGround:false});
  player.x+=dx;resolveIslandSides(start,player.y);
  assert.notEqual(player.x,start+dx,'outer face remains solid');
 }
 Object.assign(player,{x:right.x+right.w+5,y:left.y-player.h-5,vx:0,vy:10,onGround:false});
 const old=player.y+player.h;player.y+=player.vy;resolveVertical(old);assert.equal(player.onGround,false);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Level 2 joined lower platforms: level walking in both directions, landings and outer edges verified.');
