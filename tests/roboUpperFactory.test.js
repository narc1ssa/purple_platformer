// Run with: node tests/roboUpperFactory.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const handlers={},els={},noop=()=>{},ctx=new Proxy({}, {get:()=>noop});
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:(type,fn)=>handlers[type]=fn},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert,handlers};
const checks=`
 resetGame();setScene(roboScene);enemies=[];
 const ladder=roboLadders.find(l=>l.id==='hangingLeft');
 const left=roboPlatforms.find(p=>p.id==='upper1');
 const factory=roboPlatforms.find(p=>p.id==='upperFactory');
 const right=roboPlatforms.find(p=>p.id==='upper2');
 const close=(a,b)=>Math.abs(a-b)<1e-7;
 assert.ok(close(left.x+left.w,factory.x));
 assert.ok(close(factory.x+factory.w,right.x));
 assert.ok(close(factory.y,ladder.top));assert.ok(close(factory.y,left.y));
 // Climb the real ladder from below, then walk onto the pictured platform.
 Object.assign(player,{x:ladder.x-player.w/2,y:ladder.bottom-player.h,vx:0,vy:0,
  onGround:true,climbing:null,invincible:10000});
 const key=(type,code)=>handlers[type]({code,repeat:false,preventDefault(){}});
 key('keydown','ArrowUp');
 for(let i=0;i<150 && player.y+player.h>ladder.top+.01;i++)update();
 key('keyup','ArrowUp');assert.ok(player.onGround);assert.ok(close(player.y+player.h,factory.y));
 keys.right=true;
 for(let i=0;i<35;i++) {update();assert.ok(player.onGround,'walking right stays supported');assert.ok(close(player.y+player.h,factory.y));}
 assert.ok(player.x+player.w/2 > 1590*roboScale,'reached factory platform');
 keys.right=false;keys.left=true;
 for(let i=0;i<55;i++) {update();assert.ok(player.onGround,'walking left stays supported');assert.ok(close(player.y+player.h,factory.y));}
 assert.ok(player.x+player.w/2 < 1400*roboScale,'returned across ladder to left platform');
 keys.left=false;
 // Falling onto the pictured surface and descending to the adjacent platform work.
 Object.assign(player,{x:1540*roboScale,y:factory.y-player.h-60,vx:0,vy:0,onGround:false});
 for(let i=0;i<50&&!player.onGround;i++)update();
 assert.ok(player.onGround);assert.ok(close(player.y+player.h,factory.y));
 Object.assign(player,{x:1640*roboScale,y:factory.y-player.h,vx:0,vy:0,onGround:true});
 keys.right=true;for(let i=0;i<35;i++)update();keys.right=false;
 assert.ok(player.x>right.x);assert.ok(player.onGround);assert.ok(close(player.y+player.h,right.y));
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Robo World factory upper platform: ladder, walking both ways, landing and descent verified.');
