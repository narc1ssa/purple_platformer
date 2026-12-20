// Run with: node tests/level4.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const draws=[]; const noop=()=>{};
const ctx=new Proxy({drawImage:image=>draws.push(image.src)}, {get:(obj,key)=>obj[key]||noop});
const elements={}; const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>elements[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=1692;this.naturalHeight=929;}},
 requestAnimationFrame:noop,assert,draws,console};
const tests=`
 resetGame();setScene(thirdScene);lives=2;coinCount=1;firstScene.collectibles[0].collected=true;
 Object.assign(player,{x:W-player.w,y:289-player.h,vx:0,vy:0,onGround:true});update();
 assert.equal(currentScene,fourthScene);assert.equal(lives,2);assert.equal(coinCount,1);
 assert.equal(firstScene.collectibles[0].collected,true);assert.equal(ended,false);
 assert.equal(enemies.length,2);assert.equal(enemies[0].kind,'mob4');assert.equal(enemies[1].kind,'mob3');
 assert.equal(collectibles.length,12);assert.equal(totalCollectibles,84);
 draws.length=0;draw();assert.equal(draws[0],'уровень4-high.png?v=1');
 assert.equal(draws.filter(s=>s&&s.startsWith('sprites_icons/coin')).length,11);
 assert.ok(draws.some(s=>s&&s.startsWith('sprites/star_')));
 assert.ok(draws.some(s=>s&&s.startsWith('sprites/mob4_left_')));
 const four=enemies[0];four.dir=1;draws.length=0;drawEnemy(four);
 assert.match(draws[0],/mob4_right_/);four.dir=-1;draws.length=0;drawEnemy(four);
 assert.match(draws[0],/mob4_left_/);
 // All mob frames are actually loaded and both patrols stay on their own islands.
 for(const animation of ['idle','left','back','right'])assert.equal(mobFrames.mob4[animation].length,6);
 player.invincible=10000;let dirs=[new Set(),new Set()];
 for(let i=0;i<550;i++){update();enemies.forEach((e,n)=>{
   dirs[n].add(e.dir);assert.ok(e.x>=e.platform.x && e.x+e.w<=e.platform.x+e.platform.w);
   assert.equal(e.y+e.h,e.platform.y);
 });}
 assert.equal(dirs[0].size,2);assert.equal(dirs[1].size,2);
 // Both enemies respond to projectiles and contact like other enemies.
 for(let n=0;n<2;n++){
   setScene(fourthScene);const e=enemies[n];
   for(let hit=1;hit<=2;hit++){projectiles.push({x:e.x+e.w/2,y:e.y+e.h/2,vx:0,life:10});update();assert.equal(e.health,2-hit);assert.equal(e.state,hit===2?'dying':'patrol');}
   draws.length=0;drawEnemy(e);assert.ok(draws[0]);
 }
 setScene(fourthScene);let e=enemies[0];player.invincible=0;lives=3;
 Object.assign(player,{x:e.x,y:e.y-player.h-2,vx:0,vy:8});update();assert.equal(e.state,'patrol');assert.equal(e.health,1);assert.equal(lives,3);
 setScene(fourthScene);e=enemies[1];const contactX=e.x-60;Object.assign(player,{x:contactX,y:e.y,vx:0,vy:0,invincible:0});
 update();assert.equal(lives,2);assert.equal(player.x,contactX);
 // A collectible disappears and progress survives a life loss.
 setScene(fourthScene);enemies=[];const c=collectibles[0];
 Object.assign(player,{x:c.x-30,y:c.y-30,vx:0,vy:0,invincible:0});update();assert.ok(c.collected);
 const count=coinCount;loseLife();assert.ok(c.collected);assert.equal(coinCount,count);
 // Water and each upward spike deal a single heart and use invulnerability.
 for(const s of fourthSpikes.filter(s=>s.orientation!=='down')){
   setScene(fourthScene);enemies=[];lives=3;Object.assign(player,{x:s.x+s.w/2-player.w/2,y:spikeHitbox(s).y-player.h+1,vx:0,vy:0,invincible:0});
   update();assert.equal(lives,2);assert.ok(player.invincible>0);
   Object.assign(player,{x:s.x+s.w/2-player.w/2,y:spikeHitbox(s).y-player.h+1,vx:0,vy:0});update();assert.equal(lives,2);
 }
 setScene(fourthScene);enemies=[];lives=3;
 Object.assign(player,{x:700,y:790,vx:0,vy:18,invincible:10,onGround:false});update();assert.equal(lives,3);
 // All bridges permit the existing drop command.
 for(const bridge of fourthBridges){
   setScene(fourthScene);enemies=[];player.invincible=10000;
   Object.assign(player,{x:bridge.x+bridge.w/2-player.w/2,y:bridge.y-player.h,vx:0,vy:0,onGround:true});
   assert.equal(dropThroughBridge(),true);
 }
 // Two ladders connect real platforms; the left ladder ends at a wall and remains grabbable.
 for(const ladder of fourthLadders){
   setScene(fourthScene);enemies=[];player.invincible=10000;upKeys.clear();downKeys.clear();
   Object.assign(player,{x:ladder.x-player.w/2,y:ladder.bottom-player.h,vx:0,vy:0,onGround:true});
   upKeys.add('KeyW');for(let i=0;i<100;i++)update();
   assert.equal(player.y+player.h,ladder.top);
   if(ladder===fourthLadders[0]){assert.equal(player.climbing,ladder);jump();assert.equal(player.climbing,null);}
   else{assert.equal(player.climbing,null);assert.ok(player.onGround);}
   upKeys.clear();
 }

 const tick=()=>{if(player.climbing?.kind==='vine')jump();update();};
 // Walk and jump through the level using ordinary physics; no invincibility or teleportation.
 resetGame();setScene(fourthScene);enemies=[];
 const go=target=>{keys.right=true;for(let i=0;i<250&&player.x<target&&!ended&&currentScene===fourthScene;i++)tick();keys.right=false;};
 const stop=()=>{for(let i=0;i<80&&!player.onGround&&!ended&&currentScene===fourthScene;i++)tick();for(let i=0;i<12&&!ended&&currentScene===fourthScene;i++)tick();};
 const hop=target=>{assert.equal(player.onGround,true, 'takeoff x='+player.x+' y='+player.y);jump();go(target);stop();};
 for(let i=0;i<4;i++)tick();
 go(365);stop();assert.equal(player.y+player.h,416);
 hop(470);assert.equal(player.y+player.h,302);
 go(535);stop();hop(660);assert.ok(player.onGround);
 go(720);stop();hop(930);assert.equal(player.y+player.h,263);
 go(1000);stop();hop(1120);assert.equal(player.y+player.h,203);
 hop(1210);assert.equal(player.y+player.h,370);
 go(1300);stop();hop(1390);assert.equal(player.y+player.h,369);
 hop(1630);assert.equal(currentScene,fifthScene);assert.equal(ended,false);assert.equal(lives,3);
 resetGame();assert.equal(currentScene,firstScene);assert.equal(c.collected,false);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
for(const kind of ['idle','left','back','right'])for(let i=0;i<6;i++)assert.ok(fs.existsSync('sprites/mob4_'+kind+'_'+i+'.png'));
console.log('Fourth level: transitions, playable route, assets, combat, hazards, bridges, ladders and victory verified.');
