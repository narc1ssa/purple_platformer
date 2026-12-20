// Run with: node tests/level5.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const draws=[], transforms=[], noop=()=>{};
const ctx=new Proxy({drawImage:image=>draws.push(image.src),scale:(...t)=>transforms.push(t)}, {get:(o,p)=>o[p]||noop});
const els={};const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=1692;this.naturalHeight=929;}},
 requestAnimationFrame:noop,assert,draws,transforms,console};
const tests=`
 resetGame();setScene(fourthScene);lives=2;coinCount=1;fourthScene.collectibles[0].collected=true;
 Object.assign(player,{x:fourthScene.exit.x,y:207-player.h,vx:0,vy:0,onGround:true});update();
 assert.equal(currentScene,fifthScene);assert.equal(ended,false);assert.equal(lives,2);assert.equal(coinCount,1);
 assert.equal(player.x,65);assert.equal(player.y,472);assert.equal(fifthScene.collectibles.length,12);
 assert.equal(enemies.length,4);assert.deepEqual(Array.from(enemies,e=>e.kind),['mob5','mob5','mob7','mob6']);
 assert.equal(fifthScene.itemStyle,'blood');assert.equal(bloodCoinFrames.length,16);assert.equal(bloodStarFrames.length,24);
 draws.length=0;draw();assert.equal(draws[0],'уровень5-high.png?v=1');
 assert.ok(!fifthSpikes.some(s=>s.x===493&&s.y===535),'removed spike must not remain hazardous');
 assert.equal(draws.filter(x=>x&&x.startsWith('sprites/coin_blood_')).length,11);
 assert.equal(draws.filter(x=>x&&x.startsWith('sprites/star_blood_')).length,1);
 // Both distinct directional boss animations and the mirrored side-views of smaller mobs.
 for(const enemy of enemies){
  enemy.animOffset=0;enemy.dir=-1;draws.length=0;transforms.length=0;drawEnemy(enemy);
  if(enemy.kind==='mob5')assert.match(draws[0],/mob5_left_0/);
  else assert.match(draws[0],new RegExp(enemy.kind+'_walk_0'));
  enemy.dir=1;draws.length=0;transforms.length=0;drawEnemy(enemy);
  if(enemy.kind==='mob5')assert.match(draws[0],/mob5_right_0/);
  else assert.ok(transforms.some(t=>t[0]===-1));
 }
 // Patrol does not leave platforms and reverses at both ends.
 setScene(fifthScene);player.invincible=10000;let directions=enemies.map(()=>new Set());
 for(let i=0;i<800;i++){update();enemies.forEach((e,n)=>{
  directions[n].add(e.dir);assert.ok(e.x>=e.platform.x && e.x+e.w<=e.platform.x+e.platform.w);
  assert.equal(e.y+e.h,e.platform.y);
 });}
 for(const d of directions)assert.equal(d.size,2);
 // Every type can be defeated with projectiles and can hurt the hero.
 for(let n=0;n<4;n++){
  setScene(fifthScene);let e=enemies[n];player.invincible=10000;
  for(let hit=1;hit<=3;hit++){projectiles.push({x:e.x+e.w/2,y:e.y+e.h/2,vx:0,life:10});update();assert.equal(e.health,3-hit);assert.equal(e.state,hit===3?'dying':'patrol');}
  draws.length=0;drawEnemy(e);assert.ok(draws[0]);for(let i=0;i<50;i++)update();assert.equal(e.state,'dead');
  setScene(fifthScene);e=enemies[n];lives=3;
  const contactX=e.x-60;Object.assign(player,{x:contactX,y:e.y,vx:0,vy:0,invincible:0});update();
  assert.equal(lives,2);assert.equal(player.x,contactX);
 }
 setScene(fifthScene);let e=enemies[2];lives=3;
 Object.assign(player,{x:e.x,y:e.y-player.h-2,vx:0,vy:8,invincible:0});update();
 assert.equal(e.state,'patrol');assert.equal(e.health,3);assert.equal(lives,2);
 // Blood items disappear and persist across life loss, then reset for a fresh game.
 setScene(fifthScene);enemies=[];const coin=collectibles[0],star=collectibles.find(i=>i.kind==='star');
 player.invincible=9999;
 for(const item of [coin,star]){Object.assign(player,{x:item.x-30,y:item.y-30,vx:0,vy:0});update();assert.equal(item.collected,true);}
 const count=coinCount;player.invincible=0;lives=3;loseLife();assert.equal(coinCount,count);assert.ok(coin.collected&&star.collected);
 // The lava and each upward spike are dangerous, without turning water into a platform.
 setScene(fifthScene);enemies=[];lives=3;Object.assign(player,{x:1000,y:720,vx:0,vy:8,invincible:0});
 update();assert.equal(lives,2);
 for(const spike of fifthSpikes.filter(s=>s.orientation!=='down')){
  setScene(fifthScene);enemies=[];lives=3;
  Object.assign(player,{x:spike.x+spike.w/2-player.w/2,y:spikeHitbox(spike).y-player.h+1,vx:0,vy:0,invincible:0});update();
  assert.equal(lives,2);assert.ok(player.invincible>0);
 }
 // Each walkable bridge still supports the established drop-through control.
 for(const bridge of fifthBridges){setScene(fifthScene);enemies=[];
  Object.assign(player,{x:bridge.x+bridge.w/2-player.w/2,y:bridge.y-player.h,vx:0,vy:0,onGround:true});
  assert.equal(dropThroughBridge(),true);
 }
 // Every ladder can be climbed to its top and left onto a platform.
 for(const ladder of fifthLadders){
  setScene(fifthScene);enemies=[];lives=3;upKeys.clear();downKeys.clear();
  Object.assign(player,{x:ladder.x-player.w/2,y:ladder.bottom-player.h,vx:0,vy:0,onGround:true,invincible:0});
  upKeys.add('KeyW');for(let i=0;i<100;i++)update();
  assert.equal(player.y+player.h,ladder.top);assert.equal(lives,3);
  assert.equal(player.climbing,null);assert.ok(player.onGround);
  upKeys.clear();
 }
 // Isolate the original route from automatic vine grabs.
 fifthScene.vines=[];
 // Route from the start to the goal with actual jump and platform physics.
 resetGame();setScene(fifthScene);enemies=[];
 const go=target=>{keys.right=true;for(let i=0;i<250&&player.x<target&&!ended&&currentScene===fifthScene;i++)update();keys.right=false;};
 const stop=()=>{for(let i=0;i<80&&!player.onGround&&!ended&&currentScene===fifthScene;i++)update();for(let i=0;i<12&&!ended&&currentScene===fifthScene;i++)update();};
 const hop=target=>{assert.equal(player.onGround,true,'takeoff '+player.x+' / '+(player.y+player.h));jump();go(target);stop();};
 for(let i=0;i<4;i++)update();
 go(160);stop();hop(245);assert.equal(player.y+player.h,427);
 hop(375);assert.equal(player.y+player.h,405);
 go(510);stop();hop(710);assert.equal(player.y+player.h,317);
 // The upper island remains reachable by jumping from the middle island.
 hop(820);assert.equal(player.y+player.h,272);
 // Descend the existing ladder to the central route.
 go(925);stop();downKeys.add('KeyS');for(let i=0;i<90;i++)update();downKeys.clear();assert.equal(player.y+player.h,442);
 go(1020);stop();go(1120);stop();assert.equal(player.y+player.h,475);
 hop(1220);assert.equal(player.y+player.h,425);
 hop(1410);assert.equal(player.y+player.h,233);
 // The finish island also has a solid side, so jump up to its top.
 hop(1480);assert.equal(player.y+player.h,190);go(1640);
 assert.equal(currentScene,sixthScene);assert.equal(ended,false);assert.equal(lives,3);
 resetGame();assert.equal(currentScene,firstScene);assert.equal(coin.collected,false);assert.equal(star.collected,false);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
for(const [prefix,n] of [['mob5_left',6],['mob5_right',6],['mob6_idle',7],['mob6_walk',7],['mob6_hurt',7],['mob7_idle',8],['mob7_walk',8],['mob7_hurt',8],['coin_blood',16],['star_blood',24]])
 for(let i=0;i<n;i++)assert.ok(fs.existsSync('sprites/'+prefix+'_'+i+'.png'));
console.log('Level 5: transitions, sprites, item animations, enemies, hazards, ladders and playable route verified.');
