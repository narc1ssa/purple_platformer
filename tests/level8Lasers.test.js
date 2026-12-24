// Run with: node tests/level8Lasers.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const noop=()=>{},draws=[],translates=[],elements={};
const ctx=new Proxy({drawImage:(im,...args)=>draws.push({src:im.src,args}),
 translate:(...args)=>translates.push(args)},{get:(o,k)=>o[k]||noop});
const el=id=>elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx};
const env={document:{getElementById:el},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=120;this.naturalHeight=120;}},
 requestAnimationFrame:noop,assert,draws,translates};
const checks=`
 resetGame();setScene(level8Scene);enemies=[];const S=level8Scale;
 // Screenshot platform is lower than the small step on its left.
 const p=level8Platforms.find(p=>p.id==='rightHigh');
 const step=level8Platforms.find(p=>p.id==='rightHighStep');
 assert.equal(p.x,844*S);assert.equal(p.y,185*S);assert.equal(p.w,103*S);
 assert.equal(step.x,785*S);assert.equal(step.y,167*S);assert.equal(step.w,59*S);
 assert.equal(level8Ladders[0].top,p.y);
 Object.assign(player,{x:860*S,y:150*S-player.h,vx:0,vy:0,onGround:false,invincible:10000});
 for(let i=0;i<100&&!player.onGround;i++)update();
 assert.equal(player.onGround,true);assert.equal(player.y+player.h,p.y);
 // Hero continues to walk at the visible surface, not the previous invisible height.
 keys.right=true;for(let i=0;i<6;i++){update();assert.equal(player.y+player.h,p.y);}keys.right=false;
 player.invincible=0;translates.length=0;drawHero();assert.equal(translates[0][1],p.y);
 // Four map-aligned beams, including the vertical one and three horizontals.
 setScene(level8Scene);enemies=[];player.invincible=10000;
 assert.equal(level8Lasers.beams.length,4);assert.equal(level8LaserOffFrames.length,4);
 assert.equal(level8Lasers.ticks,0);assert.equal(level8LasersActive(),false);
 draws.length=0;draw();assert.equal(draws[0].src,'уровень8.png');
 for(let i=0;i<4;i++){
   const patch=draws.find(d=>d.src==='sprites/level8_laser_off_'+i+'.png');assert.ok(patch);
   const [x,y,w,h]=level8Lasers.patches[i];
   assert.equal(patch.args.join(','),[x*S,y*S,w*S,h*S].join(','));
 }
 // 180 simulation steps off, then exactly 120 on, then repeat.
 for(let i=0;i<179;i++)update();assert.equal(level8Lasers.ticks,179);assert.equal(level8LasersActive(),false);
 paused=true;for(let i=0;i<150;i++)update();assert.equal(level8Lasers.ticks,179);assert.equal(level8LasersActive(),false);
 paused=false;update();assert.equal(level8Lasers.ticks,180);assert.equal(level8LasersActive(),true);
 draws.length=0;drawLevel8Lasers();assert.equal(draws.length,0,'original lit artwork is visible');
 for(let i=0;i<119;i++)update();assert.equal(level8Lasers.ticks,299);assert.equal(level8LasersActive(),true);
 update();assert.equal(level8Lasers.ticks,0);assert.equal(level8LasersActive(),false);
 // Each beam is harmless off and causes one heart of damage when switched on.
 for(let i=0;i<level8Lasers.beams.length;i++){
  resetGame();setScene(level8Scene);enemies=[];const b=level8Lasers.beams[i];
  Object.assign(player,{x:b.x+b.w/2-player.w/2,y:b.y+b.h/2+3-player.h,vx:0,vy:0,onGround:false,invincible:0});
  level8Lasers.ticks=0;assert.equal(touchesLevel8Laser(player),false);update();assert.equal(lives,3,'off '+i);
  level8Lasers.ticks=179;const oldX=player.x;update();
  assert.equal(level8LasersActive(),true);assert.equal(lives,2,'on '+i);assert.equal(player.invincible,120);
  assert.equal(player.x,oldX,'damage does not teleport');update();assert.equal(lives,2,'invulnerability '+i);
 }
 // Damage and visuals stay consistent if the off-state assets are unavailable.
 setScene(level8Scene);enemies=[];level8LaserOffFrames[0].complete=false;
 assert.equal(level8LasersActive(),true);draws.length=0;drawLevel8Lasers();assert.equal(draws.length,0);
 player.invincible=10000;for(let i=0;i<10;i++)update();assert.equal(level8Lasers.ticks,0);
 level8LaserOffFrames[0].complete=true;assert.equal(level8LasersActive(),false);
 setScene(firstScene);draws.length=0;drawLevel8Lasers();assert.equal(draws.length,0);
 setScene(level8Scene);assert.equal(level8Lasers.ticks,0);assert.equal(level8LasersActive(),false);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
execFileSync('python3',['-c',String.raw`
from PIL import Image
src=Image.open('уровень8.png').convert('RGB')
boxes=[(418,83,35,100),(635,454,151,39),(781,704,102,39),(314,1271,110,33)]
coords=[(435,120),(700,473),(830,724),(360,1288)]
for i,((x,y,w,h),(cx,cy)) in enumerate(zip(boxes,coords)):
    patch=Image.open(f'sprites/level8_laser_off_{i}.png').convert('RGB')
    assert patch.size==(w,h)
    assert patch.getpixel((0,0))==src.getpixel((x,y))
    assert min(src.getpixel((cx,cy)))>210
    assert max(patch.getpixel((cx-x,cy-y)))<210
`],{stdio:'inherit'});
console.log('Level 8: screenshot platform height, four synchronized lasers, damage, pause and visual states verified.');
