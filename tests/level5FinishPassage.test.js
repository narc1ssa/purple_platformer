// Run with: node tests/level5FinishPassage.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const listeners={},els={},noop=()=>{},ctx=new Proxy({}, {get:()=>noop});
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:(type,fn)=>listeners[type]=fn},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert,listeners};
const checks=`
 resetGame();setScene(fifthScene);enemies=[];
 const top=fifthPlatforms.find(p=>p.id==='finish');
 const lower=fifthPlatforms.find(p=>p.id==='rightUpper');
 const ladder=fifthLadders.find(l=>l.x===1530);
 assert.deepEqual([top.x,top.y,top.w],[1447,190,220]);
 assert.deepEqual([lower.x,lower.y,lower.w],[1405,374,257]);
 assert.equal(top.islandSides.left,false);assert.notEqual(top.islandSides.right,false);
 // As pictured: the hero stands at the lower island edge and walks beneath
 // the top island's left wall without jumping or falling.
 Object.assign(player,{x:top.x-player.w-5,y:lower.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
 keys.right=true;for(let i=0;i<20;i++){
  update();assert.ok(player.onGround,'lower platform supports the player');
  assert.equal(player.y+player.h,lower.y);
 }
 keys.right=false;assert.ok(player.x>top.x,'walked through the former upper wall');
 // A real jump from the adjacent island also reaches the lower platform.
 setScene(fifthScene);enemies=[];
 const neighbour=fifthPlatforms.find(p=>p.id==='midRight');
 Object.assign(player,{x:1325,y:neighbour.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
 jump();keys.right=true;for(let i=0;i<28;i++)update();keys.right=false;
 for(let i=0;i<100&&!player.onGround;i++)update();
 assert.ok(player.onGround,'jump lands on lower island');assert.equal(player.y+player.h,lower.y);
 assert.ok(player.x+player.w>lower.x && player.x<lower.x+lower.w);
 // Climb the existing ladder from the same lower surface to the goal.
 Object.assign(player,{x:ladder.x-player.w/2,y:lower.y-player.h,vx:0,vy:0,onGround:true,climbing:null});
 const key=(type,code)=>listeners[type]({code,repeat:false,preventDefault(){}});
 key('keydown','ArrowUp');for(let i=0;i<100&&player.y+player.h>ladder.top;i++)update();key('keyup','ArrowUp');
 assert.equal(player.y+player.h,top.y);assert.ok(player.onGround);assert.equal(player.climbing,null);
 // The top island still catches falls, and the opposite face remains solid.
 platforms=[top];
 Object.assign(player,{x:top.x+40,y:top.y-player.h-4,vx:0,vy:8,onGround:false});
 const feet=player.y+player.h;player.y+=player.vy;resolveVertical(feet);
 assert.ok(player.onGround);assert.equal(player.y+player.h,top.y);
 Object.assign(player,{x:top.x+top.w+5,y:top.y+50-player.h,vx:-20,vy:0,onGround:false});
 const prev=player.x;player.x+=player.vx;resolveIslandSides(prev,player.y);
 assert.equal(player.x,top.x+top.w);assert.equal(player.vx,0);
 assert.notEqual(lower.islandSides.left,false);assert.notEqual(lower.islandSides.right,false);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Level 5 finish: clear lower passage, ladder, upper surface and opposite wall verified.');
