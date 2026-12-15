// Run with: node tests/level1PassableIsland.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const noop=()=>{},ctx=new Proxy({}, {get:()=>noop}),els={};
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},
 addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert};
const checks=`
 resetGame();enemies=[];
 const main=firstScene.platforms.find(p=>p.id==='main');
 const ledge=firstScene.platforms.find(p=>p.id==='waterfallStep');
 const lower=firstScene.platforms.find(p=>p.id==='lowerMiddle');
 assert.deepEqual([main.x,main.y,main.w],[452,469,431]);
 assert.deepEqual([ledge.x,ledge.y,ledge.w],[879,560,63]);
 assert.equal(main.islandSides.left,false);assert.equal(main.islandSides.right,false);
 // Reproduce the screenshot: walk left from the small waterfall ledge.
 Object.assign(player,{x:main.x+main.w,y:ledge.y-player.h,vx:0,vy:0,onGround:true,invincible:0});
 keys.left=true;let passed=false,fell=false;
 for(let i=0;i<80&&lives===3;i++){
  update();if(player.x<main.x+main.w)passed=true;
  if(!player.onGround&&player.y+player.h>ledge.y)fell=true;
  if(player.onGround&&player.y+player.h===lower.y)break;
 }
 keys.left=false;
 assert.ok(passed,'must not hit the island at the right face');assert.ok(fell);
 assert.ok(player.onGround);assert.equal(player.y+player.h,lower.y);assert.equal(lives,3);
 // Each side is passable even at speed, and the top remains a one-way platform.
 platforms=[main];
 for(const [start,dx] of [[main.x-player.w-5,20],[main.x+main.w+5,-20]]){
  Object.assign(player,{x:start,y:main.y+30-player.h,vx:dx,vy:0,onGround:false});
  player.x+=dx;resolveIslandSides(start,player.y);
  assert.equal(player.x,start+dx);assert.equal(player.vx,dx);
 }
 Object.assign(player,{x:main.x+50,y:main.y-player.h-3,vx:0,vy:8,onGround:false});
 let bottom=player.y+player.h;player.y+=player.vy;resolveVertical(bottom);
 assert.equal(player.y+player.h,main.y);assert.ok(player.onGround);
 Object.assign(player,{x:main.x+50,y:main.y-player.h+5,vx:0,vy:-8,onGround:false});
 bottom=player.y+player.h;player.y+=player.vy;resolveVertical(bottom);assert.equal(player.onGround,false);
 // The left bridge still steps onto the island's top without jumping.
 setScene(firstScene);enemies=[];
 Object.assign(player,{x:350,y:472-player.h,vx:0,vy:0,onGround:true});
 keys.right=true;for(let i=0;i<15;i++)update();keys.right=false;
 assert.ok(player.x>400);assert.ok(player.onGround);assert.equal(player.y+player.h,main.y);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('First-level central island: passable sides, screenshot route, top and bridge verified.');
