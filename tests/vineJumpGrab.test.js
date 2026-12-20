// Run with: node tests/vineJumpGrab.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const handlers={},els={},draws=[],noop=()=>{};
const ctx=new Proxy({drawImage:im=>draws.push(im.src)},{get:(o,k)=>o[k]||noop});
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:(type,fn)=>handlers[type]=fn},
 Image:class{constructor(){this.complete=true;this.naturalWidth=184;this.naturalHeight=318;}},
 requestAnimationFrame:noop,assert,handlers,draws};
const checks=`
 const key=(type,code)=>handlers[type]({code,repeat:false,preventDefault(){}});
 const setup=()=>{resetGame();setScene(secondScene);enemies=[];keys.left=false;keys.right=false;
  upKeys.clear();downKeys.clear();player.invincible=9999;};
 const vine=secondScene.vines.find(v=>v.platformId==='rightIsland'&&v.x===1166);
 for(const [direction,x] of [['right',1055],['left',1200]]){
  setup();const ground=secondPlatforms.find(p=>p.id==='lowerRight2');
  Object.assign(player,{x,y:ground.y-player.h,vx:0,vy:0,onGround:true});
  // Real jump with horizontal movement; no Up/Down or manual climb input.
  key('keydown',direction==='right'?'ArrowRight':'ArrowLeft');key('keydown','Space');
  for(let i=0;i<50&&!player.climbing;i++)update();key('keyup','Space');
  assert.equal(player.climbing,vine,direction+' auto-grab');assert.equal(player.climbDirection,0);
  assert.equal(player.vx,0);assert.equal(player.vy,0);assert.equal(player.onGround,false);
  assert.ok(Math.abs(player.x+player.w/2-vine.x)<.001);
  const x0=player.x,y0=player.y;
  for(let i=0;i<15;i++)update();assert.equal(player.x,x0);assert.equal(player.y,y0);
  player.invincible=9999;draws.length=0;drawHero();assert.match(draws[0],/hero_ladder_idle_/);
  // Pausing freezes the hold; releasing horizontal then Up climbs normally.
  paused=true;key('keydown','ArrowUp');update();assert.equal(player.y,y0);paused=false;
  key('keyup',direction==='right'?'ArrowRight':'ArrowLeft');update();assert.ok(player.y<y0);
  key('keyup','ArrowUp');const y1=player.y;update();assert.equal(player.y,y1);
  // Jumping off while still overlapping cannot instantly re-catch the same vine.
  key('keydown','Space');assert.equal(player.climbing,null);assert.equal(player.vy,-player.jump);
  for(let i=0;i<12;i++){update();assert.notEqual(player.climbing,vine,'jump releases the vine');}
  key('keyup','Space');
 }
 // A caught player can let go by releasing and pressing a horizontal key anew.
 setup();Object.assign(player,{x:1055,y:763-player.h,vx:0,vy:0,onGround:true});
 key('keydown','ArrowRight');key('keydown','Space');
 for(let i=0;i<50&&!player.climbing;i++)update();key('keyup','Space');assert.equal(player.climbing,vine);
 key('keyup','ArrowRight');update();key('keydown','ArrowRight');update();
 assert.equal(player.climbing,null);key('keyup','ArrowRight');
 // Swept intersection catches a fast crossing, but a jump above or below misses.
 setup();platforms=[];const center=vine.x, allVines=secondScene.vines;secondScene.vines=[vine];
 function sweep(bottom){
  Object.assign(player,{x:center+100-player.w/2,y:bottom-player.h,vx:0,vy:0,onGround:false,
   climbing:null,vineGrabBlocks:[],vineAutoHold:false});
  tryJumpVineGrab(center-100-player.w/2,bottom);
 }
 sweep((vine.top+vine.bottom)/2);assert.equal(player.climbing,vine);
 sweep(vine.top-30);assert.equal(player.climbing,null);
 sweep(vine.bottom+30);assert.equal(player.climbing,null);secondScene.vines=allVines;
 // Every registered vine supports a swept automatic catch, across all six maps.
 for(const scene of [firstScene,secondScene,thirdScene,fourthScene,fifthScene,sixthScene]){
  setScene(scene);const saved=scene.vines;
  for(const v of saved){
   scene.vines=[v];const feet=(v.top+v.bottom)/2;
   Object.assign(player,{x:v.x+20-player.w/2,y:feet-player.h,vx:0,vy:0,
    onGround:false,climbing:null,vineGrabBlocks:[],vineAutoHold:false});
   tryJumpVineGrab(v.x-20-player.w/2,feet);
   assert.equal(player.climbing,v,scene.image.src+' '+v.id);
  }
  scene.vines=saved;
 }
 // Ordinary walking and a fall without a jump do not latch automatically.
 setup();Object.assign(player,{x:vine.x-player.w/2,y:763-player.h,vx:0,vy:0,onGround:true});
 update();assert.equal(player.climbing,null);
 setup();platforms=[];Object.assign(player,{x:vine.x-player.w/2,y:600-player.h,vx:0,vy:3,
  onGround:false,vineJumping:false});update();assert.equal(player.climbing,null);
 // Jumping from the vine itself doesn't recapture either overlapping vine.
 setup();const a=thirdScene.vines.find(v=>v.x===402),b=thirdScene.vines.find(v=>v.x===437);
 setScene(thirdScene);enemies=[];Object.assign(player,{x:a.x-player.w/2,y:800-player.h,
  vx:0,vy:0,onGround:false,climbing:a,invincible:9999});
 jump();assert.ok(player.vineGrabBlocks.includes(a));assert.ok(player.vineGrabBlocks.includes(b));
 for(let i=0;i<10;i++){update();assert.notEqual(player.climbing,a);assert.notEqual(player.climbing,b);}
 setScene(roboScene);assert.equal(player.vineJumping,false);assert.equal(player.climbing,null);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Automatic vine grabs: crossing both directions, holding, jumping free, bounds and pause verified.');
