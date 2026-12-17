// Run with: node tests/roboSprings.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const draws=[],handlers={},els={},noop=()=>{};
const ctx=new Proxy({drawImage:(im,...args)=>draws.push({src:im.src,args})},{get:(o,k)=>o[k]||noop});
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:(type,fn)=>handlers[type]=fn},
 Image:class{constructor(){this.complete=true;this.naturalWidth=218;this.naturalHeight=444;}},
 requestAnimationFrame:noop,assert,draws,handlers};
const checks=`
 const near=(a,b)=>Math.abs(a-b)<1e-7;
 for(let index=0;index<2;index++){
  resetGame();setScene(roboScene);enemies=[];
  const spring=roboSprings[index],other=roboSprings[1-index],initial=spring.y;
  assert.ok(roboPlatforms.includes(spring));assert.equal(spring.frameIndex,0);
  // Idle springs don't animate, even as the rest of the world progresses.
  for(let i=0;i<80;i++)update();assert.equal(spring.frameIndex,0);assert.equal(other.frameIndex,0);
  // A real fall from above lands on the visible cap and activates only this spring.
  Object.assign(player,{x:spring.center-player.w/2,y:spring.y-player.h-50,vx:0,vy:0,onGround:false,invincible:10000});
  for(let i=0;i<60&&!player.onGround;i++)update();
  assert.ok(player.onGround);assert.ok(near(player.y+player.h,spring.y));assert.equal(spring.frameIndex,0);
  for(let i=0;i<28;i++){
   update();assert.ok(player.onGround,'rider remains supported');assert.ok(near(player.y+player.h,spring.y),'feet follow the cap');
   assert.equal(other.frameIndex,0);
   draws.length=0;drawRoboMachinery();
   assert.equal(draws[index].src,'sprites/robo_spring_'+spring.frameIndex+'.png');
  }
  assert.equal(spring.frameIndex,7);assert.ok(spring.y<initial-100*roboScale);
  const raised=spring.y;
  for(let i=0;i<60;i++)update();assert.equal(spring.frameIndex,7);assert.ok(near(player.y+player.h,raised));
  paused=true;let oldFrame=frame;update();assert.equal(frame,oldFrame);assert.equal(spring.frameIndex,7);assert.ok(near(player.y+player.h,raised));paused=false;
  // The player can jump off from the raised cap; the unoccupied spring compresses.
  jump();assert.ok(player.vy<0);assert.equal(player.onGround,false);
  for(let i=0;i<28;i++)update();assert.equal(spring.frameIndex,0);assert.ok(near(spring.y,initial));
  assert.ok(player.y+player.h<initial,'hero was lifted and can jump higher');
  for(let i=0;i<90&&!player.onGround;i++)update();
  const upper=roboPlatforms.find(p=>p.id===(index===0?'upper1':'upper3'));
  assert.ok(player.onGround && near(player.y+player.h,upper.y),'can jump from raised spring to upper platform');
  // Leaving a spring mid-extension stops the extension and reverses it.
  Object.assign(player,{x:spring.center-player.w/2,y:spring.y-player.h,vx:0,vy:0,onGround:true});
  for(let i=0;i<12;i++)update();assert.equal(spring.frameIndex,3);
  jump();for(let i=0;i<12;i++)update();assert.equal(spring.frameIndex,0);
  // Resetting the scene restores idle physics and frame.
  Object.assign(player,{x:spring.center-player.w/2,y:spring.y-player.h,vx:0,vy:0,onGround:true});
  for(let i=0;i<8;i++)update();assert.equal(spring.frameIndex,2);
  setScene(firstScene);assert.equal(spring.frameIndex,0);assert.ok(near(spring.y,initial));
 }
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Robo springs: landing, rider lift, independent poses, pause, jump, retraction and reset verified.');
