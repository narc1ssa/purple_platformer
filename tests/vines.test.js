// Run with: node tests/vines.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const handlers={},els={},draws=[],noop=()=>{};
const ctx=new Proxy({drawImage:im=>draws.push(im.src)},{get:(o,k)=>o[k]||noop});
const el=id=>els[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},
 addEventListener:(type,fn)=>handlers[id+':'+type]=fn,getContext:()=>ctx};
const env={document:{getElementById:el},window:{addEventListener:(type,fn)=>handlers[type]=fn},
 Image:class{constructor(){this.complete=true;this.naturalWidth=184;this.naturalHeight=318;}},
 requestAnimationFrame:noop,assert,handlers,draws};
const checks=`
 const key=(type,code)=>handlers[type]({code,repeat:false,preventDefault(){}});
 const close=(a,b)=>Math.abs(a-b)<.001;
 const levels=[firstScene,secondScene,thirdScene,fourthScene,fifthScene,sixthScene];
 const place=(vine,feet,ground=false)=>{
  upKeys.clear();downKeys.clear();keys.left=false;keys.right=false;
  Object.assign(player,{x:vine.x-player.w/2,y:feet-player.h,vx:0,vy:0,onGround:ground,
   climbing:null,ladderGrabBlocked:false,climbDirection:0,invincible:100000});
 };
 for(const scene of levels){
  assert.ok(scene.vines.length>=6,'each natural map has its visible vines');
  const originalPortal=scene.portal;scene.portal=null; // test the climb independently of the portal
  for(const vine of scene.vines){
   resetGame();setScene(scene);enemies=[];
   const anchor=scene.platforms.find(p=>p.id===vine.platformId);
   assert.equal(vine.top,anchor.y);assert.ok(vine.bottom>vine.top,'nonempty vine '+vine.id);
   assert.ok(vine.x+player.w/2>anchor.x&&vine.x-player.w/2<anchor.x+anchor.w,'top is reachable');
   if(vine.x>scene.waterLeft&&vine.x<scene.waterRight)assert.ok(vine.bottom<(scene.waterY??810));
   // Start at the lower end using the actual Up key, climb to the island.
   place(vine,vine.bottom);key('keydown','ArrowUp');update();
   assert.equal(player.climbing,vine,scene.image.src+' '+vine.id+' grab');
   assert.equal(player.climbDirection,-1);
   draws.length=0;drawHero();assert.match(draws[0],/hero_ladder_up_/);
   for(let i=0;i<400&&player.climbing;i++)update();key('keyup','ArrowUp');
   assert.equal(player.climbing,null);assert.ok(player.onGround,scene.image.src+" "+vine.id+" x="+vine.x+" feet="+(player.y+player.h)+" top="+vine.top);assert.ok(close(player.y+player.h,vine.top));
   // Descend the same vine, stopping at its end or a platform.
   place(vine,vine.top,true);key('keydown','KeyS');update();
   assert.equal(player.climbing,vine,scene.image.src+' '+vine.id+' descent');
   assert.equal(player.climbDirection,1);draws.length=0;drawHero();assert.match(draws[0],/hero_ladder_down_/);
   for(let i=0;i<400&&player.y+player.h<vine.bottom-.001;i++)update();
   key('keyup','KeyS');assert.ok(close(player.y+player.h,vine.bottom));
  }
  scene.portal=originalPortal;
 }
 // The photographed second-level vine reaches the purple-mushroom island.
 setScene(secondScene);enemies=[];
 const pictured=secondScene.vines.find(v=>v.platformId==='rightIsland'&&v.x===1166);
 const lower=secondPlatforms.find(p=>p.id==='lowerRight2');
 assert.equal(pictured.top,463);assert.ok(Math.abs(pictured.bottom-lower.y)<=8);
 place(pictured,lower.y,true);key('keydown','KeyW');update();assert.equal(player.climbing,pictured);
 for(let i=0;i<200&&player.climbing;i++)update();key('keyup','KeyW');
 assert.ok(player.onGround);assert.ok(close(player.y+player.h,463));
 // Pause, stationary hold, jump off, and return to normal movement.
 place(pictured,pictured.bottom);key('keydown','ArrowUp');update();key('keyup','ArrowUp');
 let y=player.y;update();assert.equal(player.y,y);draws.length=0;drawHero();assert.match(draws[0],/hero_ladder_idle_/);
 key('keydown','ArrowUp');paused=true;update();assert.equal(player.y,y);paused=false;update();assert.ok(player.y<y);
 key('keydown','Space');assert.equal(player.climbing,null);assert.equal(player.vy,-player.jump);
 update();assert.equal(player.climbing,null);key('keyup','ArrowUp');key('keyup','Space');
 // A scene change cancels climbing; Robo World keeps only its existing ladders.
 setScene(roboScene);assert.equal(player.climbing,null);assert.equal(roboScene.vines,undefined);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Vines: visible positions, up/down, photographed route, animations, pause, jump and scene reset verified.');
