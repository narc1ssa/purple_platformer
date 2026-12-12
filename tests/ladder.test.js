// Run with: node tests/ladder.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const listeners = {}, elements = {}, draws = [], transforms = [];
const noop = () => {};
const ctx = new Proxy({drawImage: image=>draws.push(image.src),scale:(...args)=>transforms.push(args)},
  {get: (obj, prop) => obj[prop] || noop});
const element = id => elements[id] ||= {children:[], classList:{add:noop,remove:noop,toggle:noop},
  addEventListener:(type, fn)=>{listeners[id+':'+type]=fn;}, getContext:()=>ctx};
const env = {document:{getElementById:element},
  window:{addEventListener:(type, fn)=>{listeners['window:'+type]=fn;}},
  Image:class{constructor(){this.complete=true;this.naturalWidth=184;this.naturalHeight=318;}},
  requestAnimationFrame:noop,assert,draws,transforms,listeners};
const tests = `
const fire=(type,code,extra={})=>listeners['window:'+type]({code,preventDefault(){},...extra});
const touch=(id,type)=>listeners[id+':'+type]({preventDefault(){}});
function place(ladder, feet) {
 Object.assign(player,{x:ladder.x-player.w/2,y:feet-player.h,vx:0,vy:0,onGround:true,
  climbing:null,climbDirection:0,ladderGrabBlocked:false,invincible:10000});
 upKeys.clear();downKeys.clear();keys.left=false;keys.right=false;
}
setScene(thirdScene);
assert.equal(thirdLadders.length,2);
for(const ladder of thirdLadders) {
 // Both ends connect to actual walkable platforms.
 for(const y of [ladder.top,ladder.bottom])assert.ok(platforms.some(p=>p.y===y &&
   ladder.x-player.w/2 < p.x+p.w && ladder.x+player.w/2 > p.x));
 place(ladder,ladder.bottom);fire('keydown','ArrowUp');update();
 assert.equal(player.climbing,ladder);assert.equal(player.climbDirection,-1);
 assert.equal(player.y+player.h,ladder.bottom-3);
 player.invincible=9999;draws.length=0;drawHero();assert.match(draws[0],/hero_ladder_up_/);
 let y=player.y; for(let i=0;i<6;i++)update();assert.ok(player.y<y);
 player.invincible=9999;draws.length=0;drawHero();assert.match(draws[0],/hero_ladder_up_1/);
 fire('keyup','ArrowUp'); y=player.y;update();update();
 assert.equal(player.y,y);assert.equal(player.climbDirection,0);
 player.invincible=9999;draws.length=0;drawHero();assert.match(draws[0],/hero_ladder_idle_/);
 fire('keydown','KeyW');for(let i=0;i<100;i++)update();
 assert.equal(player.climbing,null);assert.equal(player.y+player.h,ladder.top);assert.ok(player.onGround);
 fire('keyup','KeyW');fire('keydown','ArrowDown');update();
 assert.equal(player.climbing,ladder);assert.equal(player.climbDirection,1);
 player.invincible=9999;draws.length=0;drawHero();assert.match(draws[0],/hero_ladder_down_/);
 for(let i=0;i<100;i++)update();
 assert.equal(player.climbing,null);assert.equal(player.y+player.h,ladder.bottom);assert.ok(player.onGround);
 fire('keyup','ArrowDown');
 // Touch buttons perform the same ascent and descent and cancel releases the input.
 place(ladder,ladder.bottom);touch('jumpButton','pointerdown');update();
 assert.equal(player.climbDirection,-1);touch('jumpButton','pointercancel');update();assert.equal(player.climbDirection,0);
 touch('downButton','pointerdown');update();assert.equal(player.climbing,null);
 touch('downButton','pointercancel');assert.equal(downKeys.size,0);
}
// Jump off while holding up must not immediately reattach.
const ladder=thirdLadders[1];place(ladder,ladder.bottom);fire('keydown','ArrowUp');update();
fire('keydown','Space');assert.equal(player.climbing,null);assert.equal(player.vy,-player.jump);
update();assert.equal(player.climbing,null);assert.ok(player.vy<0);
fire('keyup','ArrowUp');update();assert.equal(player.ladderGrabBlocked,false);
// Left/right lets go and gravity resumes.
place(ladder,ladder.bottom);fire('keydown','KeyW');update();fire('keyup','KeyW');
fire('keydown','ArrowLeft');update();assert.equal(player.climbing,null);assert.ok(player.vy>0);fire('keyup','ArrowLeft');
// No climb away from the ladder; up remains a normal jump.
place(ladder,ladder.bottom);player.x=100;fire('keydown','ArrowUp');assert.equal(player.vy,-player.jump);
fire('keyup','ArrowUp');
// Pausing freezes ladder movement and scene changes clear climbing state.
place(ladder,ladder.bottom);fire('keydown','ArrowUp');update();let y=player.y;paused=true;update();assert.equal(player.y,y);
paused=false;fire('keyup','ArrowUp');setScene(firstScene);assert.equal(player.climbing,null);
assert.equal(firstScene.ladders,undefined);assert.equal(findLadder(-1),null);
// Damage while climbing leaves the hero in place and on the ladder.
setScene(thirdScene);place(ladder,ladder.bottom);fire('keydown','ArrowUp');update();
const beforeDamageX=player.x,beforeDamageY=player.y;player.invincible=0;loseLife();assert.equal(player.climbing,ladder);assert.equal(player.x,beforeDamageX);assert.equal(player.y,beforeDamageY);
fire('keyup','ArrowUp');
// Both keyboard aliases are released independently, including blur.
fire('keydown','ArrowUp');fire('keydown','KeyW');fire('keyup','KeyW');assert.ok(upKeys.has('ArrowUp'));
listeners['window:blur']();assert.equal(upKeys.size,0);assert.equal(downKeys.size,0);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
for (const [name,count] of [['up',8],['down',8],['idle',4]])
 for(let i=0;i<count;i++)assert.ok(fs.existsSync('sprites/hero_ladder_'+name+'_'+i+'.png'));
console.log('Ladders: assets, input, ascent, descent, idle, jump, pause and damage verified.');
