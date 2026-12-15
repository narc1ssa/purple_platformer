// Run with: node tests/level2LeftLedge.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const noop=()=>{},ctx=new Proxy({}, {get:()=>noop}),els={};
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},
 addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert};
const checks=`
 resetGame();setScene(secondScene);enemies=[];
 const ledge=secondPlatforms.find(p=>p.id==='leftLedge');
 const waterfall=secondPlatforms.find(p=>p.id==='waterfallLedge');
 assert.deepEqual([ledge.x,ledge.y,ledge.w],[72,573,166]);
 assert.deepEqual([waterfall.x,waterfall.y,waterfall.w],[304,569,57]);
 assert.equal(ledge.islandSides.right,false);assert.notEqual(ledge.islandSides.left,false);
 // Approach the right edge below its top, as when falling beside the waterfall.
 Object.assign(player,{x:ledge.x+ledge.w+12,y:ledge.y+35-player.h,vx:0,vy:0,onGround:false,invincible:0});
 keys.left=true;let crossed=false;
 for(let i=0;i<6&&lives===3;i++){
  update();if(player.x<ledge.x+ledge.w){crossed=true;break;}
 }
 keys.left=false;assert.ok(crossed,'the right face must not stop the player');assert.equal(lives,3);
 // Walking from the waterfall ledge still lands on top of the circled platform.
 Object.assign(player,{x:waterfall.x,y:waterfall.y-player.h,vx:0,vy:0,onGround:true,invincible:0});
 keys.left=true;for(let i=0;i<16;i++)update();keys.left=false;
 assert.ok(player.onGround);assert.equal(player.y+player.h,ledge.y);
 // Only the requested face changes: the left wall remains solid.
 platforms=[ledge];
 Object.assign(player,{x:ledge.x-player.w-5,y:ledge.y+40-player.h,vx:20,vy:0,onGround:false});
 let before=player.x;player.x+=player.vx;resolveIslandSides(before,player.y);
 assert.equal(player.x,ledge.x-player.w);assert.equal(player.vx,0);
 // The surface still catches descending players, and can be passed from below.
 Object.assign(player,{x:ledge.x+30,y:ledge.y-player.h-3,vx:0,vy:8,onGround:false});
 let bottom=player.y+player.h;player.y+=player.vy;resolveVertical(bottom);
 assert.equal(player.y+player.h,ledge.y);assert.ok(player.onGround);
 Object.assign(player,{x:ledge.x+30,y:ledge.y-player.h+5,vx:0,vy:-8,onGround:false});
 bottom=player.y+player.h;player.y+=player.vy;resolveVertical(bottom);assert.equal(player.onGround,false);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Second level left ledge: passable right face, solid left face and top verified.');
