// Run with: node tests/roboLadders.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const handlers={},els={},draws=[],noop=()=>{};
const ctx=new Proxy({drawImage:im=>draws.push(im.src)}, {get:(o,k)=>o[k]||noop});
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:(type,fn)=>handlers[type]=fn},
 Image:class{constructor(){this.complete=true;this.naturalWidth=120;this.naturalHeight=120;}},
 requestAnimationFrame:noop,assert,handlers,draws};
const checks=`
 resetGame();setScene(roboScene);enemies=[];
 const expected=[['hangingLeft',1440,194,415],['factory',1590,618,834],
  ['lava',2570,727,850],['towerUpper',3055,405,554],
  ['towerLower',3055,554,731],['towerRight',3100,282,591]];
 assert.equal(roboLadders.length,expected.length);
 const key=(type,code)=>handlers[type]({code,repeat:false,preventDefault(){}});
 const supported=(ladder,y)=>platforms.some(p=>Math.abs(p.y-y)<.01 &&
  ladder.x-player.w/2<p.x+p.w && ladder.x+player.w/2>p.x);
 const close=(a,b)=>Math.abs(a-b)<1e-7;
 function place(ladder,feet,isSupported){
  upKeys.clear();downKeys.clear();keys.left=false;keys.right=false;
  Object.assign(player,{x:ladder.x-player.w/2,y:feet-player.h,vx:0,vy:0,
   onGround:isSupported,climbing:isSupported?null:ladder,climbDirection:0,ladderGrabBlocked:false,invincible:10000});
 }
 for(const [id,x,top,bottom] of expected){
  setScene(roboScene);enemies=[];const ladder=roboLadders.find(l=>l.id===id);
  assert.ok(ladder);assert.equal(ladder.x,x*roboScale);assert.equal(ladder.top,top*roboScale);
  assert.equal(ladder.bottom,bottom*roboScale);
  const hasTop=supported(ladder,ladder.top),hasBottom=supported(ladder,ladder.bottom);
  if(id!=='towerUpper')assert.ok(hasTop,id+' top platform');
  if(id!=='lava')assert.ok(hasBottom,id+' bottom platform');
  // Descend from the top, stop mid-ladder, and resume to the bottom.
  place(ladder,ladder.top,hasTop);key('keydown','ArrowDown');update();
  assert.equal(player.climbing,ladder,id+' start down');assert.equal(player.climbDirection,1);
  player.invincible=9999;draws.length=0;drawHero();assert.match(draws[0],/hero_ladder_down_/);
  for(let i=0;i<8;i++)update();key('keyup','ArrowDown');let stationary=player.y;update();
  assert.equal(player.y,stationary);assert.equal(player.climbDirection,0);
  key('keydown','KeyS');for(let i=0;i<200 && player.y+player.h<ladder.bottom-.01;i++)update();
  key('keyup','KeyS');assert.ok(close(player.y+player.h,ladder.bottom),id+' down');
  if(hasBottom){assert.equal(player.climbing,null,id);assert.ok(player.onGround,id);}
  else {assert.equal(player.climbing,ladder);assert.equal(lives,3,'lava end stays above the hazard');}
  // Ascend all the way back, using the actual Up key and existing animation.
  key('keydown','ArrowUp');update();assert.equal(player.climbing,ladder,id+' start up');
  player.invincible=9999;draws.length=0;drawHero();assert.match(draws[0],/hero_ladder_up_/);
  for(let i=0;i<200 && player.y+player.h>ladder.top+.01;i++)update();
  key('keyup','ArrowUp');assert.ok(close(player.y+player.h,ladder.top),id+' up');
  if(hasTop){assert.equal(player.climbing,null,id);assert.ok(player.onGround,id);}
  else assert.equal(player.climbing,ladder,id+' unsupported end stays on ladder');
 }
 // Adjacent ladder sections connect at the actual middle platform in both directions.
 setScene(roboScene);enemies=[];const lower=roboLadders.find(l=>l.id==='towerLower');
 const upper=roboLadders.find(l=>l.id==='towerUpper');place(lower,lower.bottom,true);
 key('keydown','KeyW');for(let i=0;i<250 && player.y+player.h>upper.top+.01;i++)update();
 key('keyup','KeyW');assert.ok(close(player.y+player.h,upper.top));assert.equal(player.climbing,upper);
 key('keydown','ArrowDown');for(let i=0;i<250 && player.y+player.h<lower.bottom-.01;i++)update();
 key('keyup','ArrowDown');assert.ok(close(player.y+player.h,lower.bottom));assert.ok(player.onGround);
 // Space releases the ladder and allows a normal jump, without immediate re-grab.
 place(lower,lower.bottom,true);key('keydown','ArrowUp');update();key('keydown','Space');
 assert.equal(player.climbing,null);assert.equal(player.vy,-player.jump);update();assert.equal(player.climbing,null);
 key('keyup','Space');key('keyup','ArrowUp');
 // Pause freezes climbing and ordinary up-away-from-ladder still jumps.
 place(lower,lower.bottom,true);key('keydown','ArrowUp');update();const y=player.y;paused=true;update();
 assert.equal(player.y,y);paused=false;key('keyup','ArrowUp');
 setScene(roboScene);enemies=[];Object.assign(player,{x:65,y:roboScene.spawnY,vx:0,vy:0,onGround:true});
 key('keydown','ArrowUp');assert.equal(player.vy,-player.jump);key('keyup','ArrowUp');
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Robo World ladders: matching positions, up/down, shared sections, animations, pause and jump verified.');
