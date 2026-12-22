// Run with: node tests/roboWorld.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const draws=[],translates=[],listeners={},elements={},noop=()=>{};
const ctx=new Proxy({drawImage:(im,...args)=>draws.push({src:im.src,args}),translate:(...args)=>translates.push(args)}, {get:(o,k)=>o[k]||noop});
const el=id=>elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx};
const env={document:{getElementById:el},window:{addEventListener:(type,fn)=>listeners[type]=fn},
 Image:class{constructor(){this.complete=true;this.naturalWidth=120;this.naturalHeight=120;}},
 requestAnimationFrame:noop,assert,draws,translates,listeners};
const checks=`
 resetGame();setScene(roboScene);
 assert.equal(scenes[6],roboScene);assert.equal(roboScene.image.src,'карта2.png?v=2');
 assert.equal(roboScene.width,3960*roboScale);assert.equal(roboCollectibles.length,21);
 assert.equal(roboCoinFrames.length,22);assert.equal(roboStarFrames.length,24);
 assert.equal(enemies.length,6);assert.ok(enemies.every(e=>e.kind==='robot1'));
 assert.equal(mobFrames.robot1.left.length,9);assert.equal(mobFrames.robot1.right.length,9);
 const enemy=enemies[0];const origin=enemy.x;
 player.invincible=10000;
 for(let i=0;i<450;i++){update();for(const e of enemies){
  assert.ok(e.x>=e.platform.x&&e.x+e.w<=e.platform.x+e.platform.w);
  assert.equal(e.y+e.h,e.platform.y);
 }}
 assert.notEqual(enemy.x,origin);
 enemy.dir=1;draws.length=0;drawEnemy(enemy);assert.match(draws[0].src,/robot1_right_/);
 enemy.dir=-1;draws.length=0;drawEnemy(enemy);assert.match(draws[0].src,/robot1_left_/);
 damageEnemy(enemy);assert.equal(enemy.state,'dying');draws.length=0;drawEnemy(enemy);
 assert.match(draws[0].src,/robot1_death_/);
 // Items use their own animated frames and progress persists, then resets.
 frame=0;draws.length=0;drawCoin(roboCollectibles[0]);drawStar(roboCollectibles[16]);
 assert.match(draws[0].src,/robo_coin_0/);assert.match(draws[1].src,/robo_star_0/);
 frame=5;draws.length=0;drawCoin(roboCollectibles[0]);drawStar(roboCollectibles[16]);
 assert.match(draws[0].src,/robo_coin_1/);assert.match(draws[1].src,/robo_star_1/);
 enemies=[];const item=roboCollectibles[0];
 Object.assign(player,{x:item.x-30,y:item.y-30,vx:0,vy:0,invincible:100});update();
 assert.ok(item.collected);assert.equal(coinCount,1);setScene(firstScene);setScene(roboScene);assert.ok(item.collected);
 resetGame();assert.equal(item.collected,false);assert.equal(coinCount,0);
 // Camera follows the player without stretching the source or moving the HUD.
 setScene(roboScene);player.x=2500;draws.length=0;translates.length=0;draw();
 assert.equal(draws[0].src,'карта2.png?v=2');
 assert.equal(draws[0].args.join(","),[0,0,roboScene.width,H].join(","));
 assert.equal(translates[0][0],-(player.x+player.w/2-W/2));
 // Crystals remain alive and travel beyond the old right edge.
 projectiles=[];player.attackCooldown=0;player.facing=1;attack();const crystal=projectiles[0];update();
 assert.ok(projectiles.includes(crystal));assert.ok(crystal.x>W);
 // Full physical route with the real hazards and robots, shooting while moving.
 resetGame();setScene(roboScene);
 const tick=()=>{if(player.grabbedBy)jump();attack();update();};
 const go=x=>{keys.right=true;for(let i=0;i<300&&player.x<x*roboScale&&!ended&&currentScene===roboScene;i++)tick();
  keys.right=false;for(let i=0;i<12;i++)tick();};
 const hop=x=>{for(let i=0;i<100&&!player.onGround&&!ended;i++)tick();assert.ok(player.onGround);jump();
  keys.right=true;for(let i=0;i<200&&player.x<x*roboScale&&!ended&&currentScene===roboScene;i++)tick();keys.right=false;
  for(let i=0;i<100&&!player.onGround&&!ended;i++)tick();for(let i=0;i<10;i++)tick();};
 for(let i=0;i<5;i++)tick();go(460);hop(600);go(785);go(1010);hop(1350);
 go(1800);hop(2150);go(2400);go(3000);hop(3200);go(3530);go(3900);
 assert.equal(ended,false);assert.ok(lives>0);assert.equal(currentScene,level8Scene);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
for(const [prefix,count] of [['robo_coin',22],['robo_star',24],['robot1_left',9],['robot1_right',9],['robot1_death',9]])
 for(let i=0;i<count;i++)assert.ok(fs.existsSync('sprites/'+prefix+'_'+i+'.png'));
console.log('Robo world: animated items, patrolling robots, scrolling, progress and complete route verified.');
