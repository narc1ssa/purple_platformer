// Run with: node tests/heroFootAlignment.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const calls=[],noop=()=>{};
const ctx=new Proxy({translate:(...args)=>calls.push({type:'translate',args}),
 scale:(...args)=>calls.push({type:'scale',args}),
 drawImage:(image,...args)=>calls.push({type:'image',src:image.src,args})},{get:(o,p)=>o[p]||noop});
const els={};const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=177;this.naturalHeight=204;}},
 requestAnimationFrame:noop,assert,calls};
const tests=`
 function check(expectedPrefix){
   calls.length=0;const before={x:player.x,y:player.y,w:player.w,h:player.h,vx:player.vx,vy:player.vy};
   drawHero();const t=calls.find(c=>c.type==='translate');const scale=calls.find(c=>c.type==='scale');
   const image=calls.find(c=>c.type==='image');assert.ok(t&&image&&scale);
   assert.ok(image.src.startsWith('sprites/'+expectedPrefix),image.src);
   assert.equal(t.args[0],player.x+player.w/2);
   assert.equal(t.args[1]+image.args[1]+image.args[3],player.y+player.h,'visible feet must match physics feet');
   assert.equal(image.args[3],player.h+36); // visual size is unchanged
   for(const k of Object.keys(before))assert.equal(player[k],before[k],'render mutated '+k);
 }
 resetGame();setScene(secondScene);enemies=[];
 for(const id of ['lowerRight','lowerRight2']){
  const platform=secondPlatforms.find(p=>p.id===id);
  Object.assign(player,{x:platform.x+10,y:platform.y-player.h-2,vx:0,vy:7,onGround:false,invincible:0,climbing:null});
  const prior=player.y+player.h;player.y+=player.vy;resolveVertical(prior);
  assert.equal(player.y+player.h,platform.y);assert.ok(player.onGround);
  for(let i=0;i<6;i++){frame=i*18;player.vx=0;player.attackTimer=0;check('hero_idle_');}
  for(const facing of [-1,1])for(let i=0;i<7;i++){
   frame=i*7;player.facing=facing;player.vx=2;check('hero_run_');
   assert.equal(calls.find(c=>c.type==='scale').args[0],facing);
  }
  for(let i=0;i<7;i++){player.vx=0;player.attackTimer=24-Math.ceil(i*24/7);check('hero_attack_');}
 }
 // The same anchor works while airborne and while climbing.
 player.attackTimer=0;player.onGround=false;player.climbing=null;frame=10;check('hero_run_');
 player.climbing={};player.climbDirection=-1;player.climbFrame=0;check('hero_ladder_up_');
 player.climbDirection=1;check('hero_ladder_down_');
 player.climbDirection=0;check('hero_ladder_idle_');
 // Feet stay attached to a moving platform as it carries the player.
 setScene(thirdScene);enemies=[];const lift=thirdPlatforms.find(p=>p.id==='centerBridge');
 platforms=[lift];Object.assign(player,{x:lift.x+10,y:lift.y-player.h,vx:0,vy:0,onGround:true,invincible:0,climbing:null});
 for(let i=0;i<8;i++){update();assert.equal(player.y+player.h,lift.y);check('hero_idle_');}
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
console.log('Hero sprite feet align with collision feet and platform tops in every animation.');
