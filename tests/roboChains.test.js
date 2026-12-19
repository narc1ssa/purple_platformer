// Run with: node tests/roboChains.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const handlers={},els={},draws=[],noop=()=>{};
const ctx=new Proxy({drawImage:(image,...args)=>draws.push({src:image.src,args})},{get:(o,k)=>o[k]||noop});
const el=id=>els[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},
 addEventListener:(type,fn)=>handlers[id+':'+type]=fn,getContext:()=>ctx};
const env={document:{getElementById:el},window:{addEventListener:(type,fn)=>handlers[type]=fn},
 Image:class{constructor(){this.complete=true;}set src(v){this._src=v;this.naturalWidth=v.includes('robo_chain')?130:218;
 this.naturalHeight=v.includes('robo_chain')?268:444;}get src(){return this._src;}},
 requestAnimationFrame:noop,assert,handlers,draws};
const checks=`
 const key=(type,code)=>handlers[type]({code,repeat:false,preventDefault(){}});
 const near=(a,b)=>Math.abs(a-b)<1e-7;
 const floors=['startStep','upperBridge','spikeRight'];
 const releaseKeys=['Space','KeyW','ArrowUp'];
 for(let i=0;i<3;i++){
  resetGame();setScene(roboScene);enemies=[];const chain=roboChains[i];
  const floor=roboPlatforms.find(p=>p.id===floors[i]);
  // Enter beneath the claw using real horizontal movement.
  Object.assign(player,{x:chain.x-chain.width*.32-player.w/2-10,y:floor.y-player.h,
   vx:0,vy:0,onGround:true,invincible:10000});
  keys.right=true;for(let t=0;t<15&&!player.grabbedBy;t++)update();
  assert.equal(player.grabbedBy,chain,'claw captures the approaching player');
  assert.ok(near(player.x+player.w/2,chain.x));
  const x=player.x,y=player.y,life=lives;
  for(let t=0;t<35;t++)update();
  assert.equal(player.grabbedBy,chain);assert.equal(player.x,x);assert.equal(player.y,y);
  assert.equal(lives,life);assert.equal(player.onGround,false);
  assert.ok(near(chain.offset,chain.targetOffset));
  // Capture does not let ladders, ordinary movement, or a held key move the hero.
  keys.left=true;keys.right=false;key('keydown','ArrowDown');for(let t=0;t<5;t++)update();
  key('keyup','ArrowDown');keys.left=false;
  assert.equal(player.x,x);assert.equal(player.y,y);assert.equal(player.grabbedBy,chain);
  const prevOffset=chain.offset,prevFrame=frame;
  paused=true;key('keydown',releaseKeys[i]);assert.equal(player.grabbedBy,chain);update();
  assert.equal(frame,prevFrame);assert.equal(chain.offset,prevOffset);assert.equal(player.y,y);
  key('keyup',releaseKeys[i]);paused=false;
  // A fresh jump press frees the player and is not immediately recaptured.
  key('keydown',releaseKeys[i]);assert.equal(player.grabbedBy,null);assert.equal(player.vy,-player.jump);
  key('keyup',releaseKeys[i]);
  for(let t=0;t<50;t++){update();assert.equal(player.grabbedBy,null,'no instant recapture');}
  assert.equal(chain.offset,0);assert.equal(chain.targetOffset,0);
  // After leaving the capture zone, approaching again can trigger the claw.
  Object.assign(player,{x:chain.x+chain.width+player.w,y:floor.y-player.h,vx:0,vy:0,onGround:true});update();
  assert.equal(player.grabBlockedChain,null);
  Object.assign(player,{x:chain.x-chain.width*.32-player.w/2-10,y:floor.y-player.h,
   vx:0,vy:0,onGround:true});keys.right=true;
  for(let t=0;t<15&&!player.grabbedBy;t++)update();keys.right=false;
  assert.equal(player.grabbedBy,chain,'claw can capture again');
  setScene(firstScene);assert.equal(player.grabbedBy,null);assert.equal(chain.offset,0);assert.equal(chain.targetOffset,0);
 }
 // First claw extends visibly towards a player below it; the ceiling mount stays put.
 setScene(roboScene);enemies=[];const chain=roboChains[0],floor=roboPlatforms.find(p=>p.id==='startStep');
 Object.assign(player,{x:chain.x-player.w/2,y:floor.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});update();
 assert.equal(player.grabbedBy,chain);assert.ok(chain.targetOffset>0);
 for(let i=0;i<5;i++)update();assert.ok(chain.offset>0&&chain.offset<chain.targetOffset);
 draws.length=0;drawRoboMachinery();
 const chainDraws=draws.filter(d=>d.src==='sprites/robo_chain_2.png');
 assert.ok(chainDraws.some(d=>d.args.length===8 && d.args[4]===chain.x-chain.width/2 && d.args[5]===chain.top),'fixed mount');
 assert.ok(chainDraws.some(d=>d.args.length===8 && d.args[5]>chain.top),'extended links and claw');
 // Platforms shield players well below a claw; out-of-reach players are not grabbed.
 setScene(roboScene);enemies=[];const second=roboChains[1],conveyor=roboPlatforms.find(p=>p.id==='conveyor1');
 Object.assign(player,{x:second.x-player.w/2,y:conveyor.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
 for(let i=0;i<10;i++)update();assert.equal(player.grabbedBy,null,'no grabbing through bridge');
 setScene(roboScene);enemies=[];Object.assign(player,{x:chain.x-player.w/2,y:roboChainTip(chain)+300*roboScale,vx:0,vy:0,onGround:false,invincible:10000});
 tryRoboChainGrab();assert.equal(player.grabbedBy,null,'outside reach');
 // Other scenes have no grabbing, even at the same world coordinates.
 setScene(firstScene);Object.assign(player,{x:chain.x-player.w/2,y:roboChainTip(chain),vx:0,vy:0,onGround:false});
 tryRoboChainGrab();assert.equal(player.grabbedBy,null);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Robo chains: captures, animated reach, hold, jump release, rearming, obstruction, pause and resets verified.');
