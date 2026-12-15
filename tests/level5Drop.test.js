// Run with: node tests/level5Drop.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop=()=>{},ctx=new Proxy({}, {get:()=>noop}),els={};
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},
 addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert};
const checks=`
 resetGame();setScene(fifthScene);enemies=[];
 const from=fifthPlatforms.find(p=>p.id==='middleIsland');
 const upper=fifthPlatforms.find(p=>p.id==='upperCenter');
 const below=fifthPlatforms.find(p=>p.id==='center');
 assert.deepEqual([from.x,from.y,from.w],[650,317,158]);
 assert.deepEqual([upper.x,upper.y,upper.w],[867,272,315]);
 assert.deepEqual([below.x,below.y,below.w],[759,442,271]);
 assert.equal(upper.islandSides.left,false);
 assert.notEqual(upper.islandSides.right,false);
 // Reproduce the screenshot: walk right from the mushroom island without jumping.
 Object.assign(player,{x:750,y:from.y-player.h,vx:0,vy:0,onGround:true,invincible:0});
 keys.right=true;let walkedPastWall=false,wasFalling=false;
 for(let i=0;i<80&&lives===3;i++){
  update();
  if(player.x+player.w>upper.x && player.y+player.h>upper.y)walkedPastWall=true;
  if(!player.onGround && player.y+player.h>from.y)wasFalling=true;
  if(player.onGround && player.y+player.h===below.y)break;
 }
 keys.right=false;
 assert.ok(walkedPastWall,'the former left wall must not block movement');
 assert.ok(wasFalling,'the player must be able to walk off and fall');
 assert.equal(lives,3);assert.ok(player.onGround);assert.equal(player.y+player.h,below.y);
 // The upper island can still be reached and stood on with an ordinary jump.
 setScene(fifthScene);enemies=[];
 Object.assign(player,{x:750,y:from.y-player.h,vx:0,vy:0,onGround:true,invincible:0});
 jump();keys.right=true;for(let i=0;i<16;i++)update();keys.right=false;
 for(let i=0;i<80&&!player.onGround;i++)update();
 assert.ok(player.onGround);assert.equal(player.y+player.h,upper.y);assert.equal(lives,3);
 // Only that face changed: the right face remains solid, and the top catches falls.
 platforms=[upper];
 Object.assign(player,{x:upper.x+upper.w+5,y:upper.y+40-player.h,vx:-20,vy:0,onGround:false});
 const prev=player.x;player.x+=player.vx;resolveIslandSides(prev,player.y);
 assert.equal(player.x,upper.x+upper.w);assert.equal(player.vx,0);
 Object.assign(player,{x:upper.x+20,y:upper.y-player.h-3,vx:0,vy:8,onGround:false});
 const bottom=player.y+player.h;player.y+=player.vy;resolveVertical(bottom);
 assert.equal(player.y+player.h,upper.y);assert.ok(player.onGround);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Level 5 screenshot: clear left face, safe fall, upper landing and right wall verified.');
