// Run with: node tests/bossLevel.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const draws=[],transforms=[],noop=()=>{};
const ctx=new Proxy({drawImage:image=>draws.push(image.src),scale:(...v)=>transforms.push(v)},
 {get:(target,prop)=>target[prop]||noop});
const els={};const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=210;this.naturalHeight=154;}},
 requestAnimationFrame:noop,assert,draws,transforms,console};
const tests=`
 resetGame();setScene(fifthScene);lives=2;coinCount=1;fifthScene.collectibles[0].collected=true;
 Object.assign(player,{x:W-player.w,y:190-player.h,vx:0,vy:0,onGround:true,invincible:100});
 enemies=[];update();assert.equal(currentScene,sixthScene);assert.equal(ended,false);
 assert.equal(lives,2);assert.equal(coinCount,1);assert.ok(fifthScene.collectibles[0].collected);
 assert.equal(sixthScene.collectibles.length,3);assert.equal(totalCollectibles,84);
 assert.equal(enemies.length,1);let boss=enemies[0];assert.equal(boss.kind,'boss');
 assert.equal(boss.health,3);assert.equal(boss.maxHealth,3);assert.equal(boss.speed,1.9);
 assert.equal(boss.w,112);assert.equal(boss.h,96);assert.equal(boss.visualHeight,112);
 assert.equal(mobFrames.boss.walk.length,8);assert.equal(mobFrames.boss.open.length,6);assert.equal(mobFrames.boss.idle.length,4);
 draws.length=0;draw();assert.equal(draws[0],'sprites/level6_map-high.png?v=1');
 assert.ok(draws.some(x=>x&&x.startsWith('sprites/boss_')));
 // The new background does not duplicate the independently animated collectibles.
 assert.equal(draws.filter(x=>x&&x.startsWith('sprites/coin_blood_')).length,2);
 assert.equal(draws.filter(x=>x&&x.startsWith('sprites/star_blood_')).length,1);
 sixthCollectibles[0].collected=true;draws.length=0;draw();
 assert.equal(draws.filter(x=>x&&x.startsWith('sprites/coin_blood_')).length,1);
 sixthCollectibles[0].collected=false;
 // Sprites face the way indicated by the boss direction and animate while moving.
 boss.vx=3.8;boss.dir=1;boss.animOffset=0;draws.length=0;transforms.length=0;drawEnemy(boss);
 assert.equal(draws[0],'sprites/boss_walk_0.png');assert.equal(transforms.some(t=>t[0]===-1),false);
 boss.dir=-1;boss.animOffset=8;draws.length=0;transforms.length=0;drawEnemy(boss);
 assert.equal(draws[0],'sprites/boss_walk_1.png');assert.ok(transforms.some(t=>t[0]===-1));
 // Boss really searches its way across every platform, moving at its own speed,
 // jumping and descending without teleporting or passing through solid platforms.
 setScene(sixthScene);boss=enemies[0];let jumps=0;
 for(const p of sixthPlatforms){
  const goal=p.x+p.w/2;Object.assign(player,{x:goal-player.w/2,y:p.y-player.h,onGround:true});
  let reached=false;
  for(let i=0;i<1800;i++){
   const x=boss.x,y=boss.y,oldGround=boss.onGround;updateBoss(boss);
   assert.ok(Math.abs(boss.x-x)<=boss.speed+1e-7,'boss teleported horizontally');
   assert.ok(Math.abs(boss.y-y)<=18.001,'boss teleported vertically');
   if(oldGround&&!boss.onGround&&boss.vy<0)jumps++;
   if(boss.platform===p&&boss.onGround&&Math.abs(boss.x+boss.w/2-goal)<35){reached=true;break;}
  }
  assert.equal(reached,true,'boss did not reach '+p.id);
 }
 assert.ok(jumps>=5,'boss should jump between platforms');
 // The same pursuit runs inside the live game update, in both directions.
 setScene(sixthScene);boss=enemies[0];
 Object.assign(player,{x:100,y:500-player.h,vx:0,vy:0,onGround:true,invincible:10000});
 for(let i=0;i<1600;i++)update();
 assert.equal(boss.platform.id,'start');assert.ok(Math.abs(boss.x+boss.w/2-(player.x+player.w/2))<100);
 Object.assign(player,{x:1400,y:530-player.h,vx:0,vy:0,onGround:true,invincible:10000});
 for(let i=0;i<1800;i++)update();
 assert.equal(boss.platform.id,'finish');assert.ok(Math.abs(boss.x+boss.w/2-(player.x+player.w/2))<100);
 assert.equal(lives,2);
 // Front-side projectile hits and standing on top never damage the boss.
 for(const dir of [-1,1]){
  setScene(sixthScene);boss=enemies[0];boss.dir=dir;player.invincible=1000;
  const front=dir===1?boss.x+boss.w+5:boss.x-5;
  projectiles.push({x:front,y:boss.y+boss.h/2,vx:-dir*11,life:10});
  update();assert.equal(boss.health,3);assert.equal(boss.state,'patrol');assert.equal(projectiles.length,0);
 }
 resetGame();setScene(sixthScene);boss=enemies[0];
 Object.assign(player,{x:boss.x+24,y:boss.y-player.h-2,vx:0,vy:8,invincible:0});
 update();assert.equal(lives,2);assert.equal(boss.health,3);assert.equal(boss.state,'patrol');
 // Locked exit before defeat, even when already at the far edge.
 setScene(sixthScene);boss=enemies[0];player.invincible=1000;
 Object.assign(player,{x:W-player.w,y:530-player.h,vx:0,vy:0,onGround:true});update();
 assert.equal(ended,false);assert.equal(boss.health,3);
 // Three genuine crystal attacks from behind, separated by the existing attack cooldown.
 resetGame();setScene(sixthScene);boss=enemies[0];boss.dir=1;
 Object.assign(player,{x:boss.x-90,y:530-player.h,vx:0,vy:0,facing:1,onGround:true});
 for(let expected=2;expected>=0;expected--){
  attack();for(let i=0;i<15&&boss.health>expected;i++)update();
  assert.equal(boss.health,expected,'rear hit did not register');assert.equal(lives,3);
  if(expected>0){assert.equal(boss.state,'patrol');assert.ok(boss.hitStun>0);
    while(player.attackCooldown>0)update();}
 }
 assert.equal(boss.state,'dying');assert.equal(ended,false);
 // Contact and repeated projectiles after the third hit cannot award extra damage.
 for(let i=0;i<50;i++)update();assert.equal(boss.state,'dead');assert.equal(boss.health,0);
 Object.assign(player,{x:W-player.w,y:530-player.h,vx:0,vy:0,onGround:true,invincible:100});update();
 assert.equal(ended,false);assert.equal(currentScene,roboScene);
 // Front/back checks also work for the opposite facing direction and a hit cooldown.
 resetGame();setScene(sixthScene);boss=enemies[0];boss.dir=-1;
 assert.equal(hitBossFromBehind(boss,{x:boss.x-2,vx:11}),false);assert.equal(boss.health,3);
 assert.equal(hitBossFromBehind(boss,{x:boss.x+boss.w-3,vx:-11}),true);assert.equal(boss.health,2);
 assert.equal(hitBossFromBehind(boss,{x:boss.x+boss.w-3,vx:-11}),false);assert.equal(boss.health,2);
 for(let i=0;i<15;i++)updateBoss(boss);
 assert.equal(hitBossFromBehind(boss,{x:boss.x+boss.w-3,vx:-11}),true);assert.equal(boss.health,1);
 player.invincible=0;lives=3;loseLife();assert.equal(lives,2);assert.equal(boss.health,1);
 resetGame();setScene(sixthScene);assert.equal(enemies[0].health,3);
 // Hazard zones remain scaled exactly as on the preceding levels.
 for(const spike of sixthSpikes){const hit=spikeHitbox(spike);assert.ok(Math.abs(hit.w-spike.w*0.9)<1e-9);}
 // The protagonist can reach the arena across actual terrain and the bridge.
 setScene(sixthScene);enemies=[];
 const go=x=>{keys.right=true;for(let i=0;i<250&&player.x<x&&!ended;i++)update();keys.right=false;};
 const stop=()=>{for(let i=0;i<80&&!player.onGround&&!ended;i++)update();for(let i=0;i<12&&!ended;i++)update();};
 const hop=x=>{assert.ok(player.onGround);jump();go(x);stop();};
 for(let i=0;i<5;i++)update();go(360);stop();assert.equal(player.y+player.h,560);
 hop(540);assert.equal(player.y+player.h,370);go(650);stop();hop(790);
 assert.equal(player.y+player.h,285);go(930);stop();
 assert.equal(player.y+player.h,530);assert.equal(lives,3);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env,{timeout:25000});
for(const [kind,n] of [['walk',8],['open',6],['idle',4]])for(let i=0;i<n;i++)assert.ok(fs.existsSync('sprites/boss_'+kind+'_'+i+'.png'));
console.log('Boss level: pathfinding, all platforms, back attacks, three hits and locked exit verified.');
