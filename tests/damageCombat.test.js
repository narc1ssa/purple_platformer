// Run with: node tests/damageCombat.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = () => {};
const draws = [];
const ctx = new Proxy({drawImage: image => draws.push(image.src)}, {get: (obj, key) => obj[key] || noop});
const elements = {};
const element = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop},
  addEventListener: noop, getContext: () => ctx});
const env = {document: {getElementById: id => elements[id] ||= element()},
  window: {addEventListener: noop},
  Image: class {constructor(){this.complete=true;this.naturalWidth=100;this.naturalHeight=100;}},
  requestAnimationFrame: noop, assert, draws};
const tests = `
 // Damage does not move or interrupt the hero, including while airborne.
 resetGame();setScene(thirdScene);enemies=[];
 Object.assign(player,{x:700,y:300,vx:3,vy:-4,invincible:0,onGround:false});
 const original={x:player.x,y:player.y,vx:player.vx,vy:player.vy};
 loseLife();assert.equal(lives,2);assert.equal(player.invincible,120);
 for(const key of Object.keys(original))assert.equal(player[key],original[key]);
 loseLife();assert.equal(lives,2);
 // The hero flashes throughout 120 fixed steps; the paused clock does not tick.
 draws.length=0;drawHero();assert.equal(draws.length,0);
 player.invincible=115;draws.length=0;drawHero();assert.equal(draws.length,1);
 player.invincible=120;paused=true;update();assert.equal(player.invincible,120);paused=false;
 for(let i=0;i<119;i++)update();assert.equal(player.invincible,1);
 update();assert.equal(player.invincible,0);loseLife();assert.equal(lives,1);
 player.invincible=0;loseLife();assert.equal(lives,0);assert.equal(ended,true);
 loseLife();assert.equal(lives,0);

 // Every actual enemy type takes the requested number of distinct crystal hits.
 for(const [scene,kind,hits] of [[thirdScene,'mob1',1],[thirdScene,'mob2',1],
   [thirdScene,'mob3',2],[fourthScene,'mob4',2],
   [fifthScene,'mob5',3],[fifthScene,'mob6',3],[fifthScene,'mob7',3]]) {
   resetGame();setScene(scene);let e=enemies.find(e=>e.kind===kind);enemies=[e];
   assert.equal(e.health,hits);player.invincible=10000;
   for(let hit=1;hit<=hits;hit++) {
     Object.assign(player,{x:e.x-100,y:e.y,vx:0,vy:0,facing:1,attackCooldown:0});
     attack();assert.equal(projectiles.length,1);
     for(let t=0;t<25 && e.health===hits-hit+1;t++)update();
     assert.equal(e.health,hits-hit,kind+' shot '+hit);
     assert.equal(e.state,hit===hits?'dying':'patrol');
     assert.equal(projectiles.length,0);
     if(hit<hits)assert.ok(e.hitFlash>0);
   }
   for(let i=0;i<50;i++)update();assert.equal(e.state,'dead');
   setScene(scene);assert.equal(enemies.find(e=>e.kind===kind).health,hits);
 }
 // A stomp counts as one hit for mob3/4, and neither damages nor kills mob5/6/7.
 for(const [scene,kind] of [[thirdScene,'mob3'],[fourthScene,'mob4'],
   [fifthScene,'mob5'],[fifthScene,'mob6'],[fifthScene,'mob7']]) {
   resetGame();setScene(scene);let e=enemies.find(e=>e.kind===kind);enemies=[e];
   Object.assign(player,{x:e.x,y:e.y-player.h-2,vx:0,vy:8,invincible:0});update();
   assert.equal(e.state,'patrol');
   if(kind==='mob3'||kind==='mob4') {
     assert.equal(e.health,1);assert.equal(lives,3);assert.ok(player.vy<0);
     Object.assign(player,{x:e.x,y:e.y-player.h-2,vx:0,vy:8});update();
     assert.equal(e.health,0);assert.equal(e.state,'dying');
   } else {
     assert.equal(e.health,3);assert.equal(lives,2);assert.ok(player.invincible>0);
     // Remaining on the enemy during invincibility does not damage either side.
     update();assert.equal(e.health,3);assert.equal(lives,2);
   }
 }
 // Damage doesn't reset enemy health, pickups or the current level.
 resetGame();setScene(fifthScene);let e=enemies.find(e=>e.kind==='mob6');
 damageEnemy(e);fifthScene.collectibles[0].collected=true;coinCount=1;
 const beforeX=player.x,beforeY=player.y;loseLife();
 assert.equal(e.health,2);assert.equal(currentScene,fifthScene);
 assert.equal(coinCount,1);assert.ok(fifthScene.collectibles[0].collected);
 assert.equal(player.x,beforeX);assert.equal(player.y,beforeY);

 // Falling into lava returns only to the latest safe platform, not the start.
 resetGame();setScene(fifthScene);enemies=[];
 const ledge=fifthPlatforms.find(p=>p.id==='centerBridge');
 Object.assign(player,{x:ledge.x+30,y:ledge.y-player.h,vx:0,vy:0,onGround:true,invincible:0});
 update();const safeX=player.x;assert.notEqual(safeX,player.spawnX);
 Object.assign(player,{x:700,y:720,vx:0,vy:18,onGround:false});update();
 assert.equal(lives,2);assert.equal(player.x,safeX);assert.equal(player.y+player.h,ledge.y);
 assert.equal(player.invincible,120);assert.equal(player.onGround,true);
 // A second fall during the blink cannot remove another heart.
 Object.assign(player,{x:700,y:720,vx:0,vy:18,onGround:false});update();
 assert.equal(lives,2);assert.equal(player.x,safeX);assert.equal(player.invincible,119);
 // Moving platforms use their current position, not an obsolete saved y.
 resetGame();setScene(thirdScene);enemies=[];
 const moving=thirdPlatforms.find(p=>p.moving);
 Object.assign(player,{x:moving.x+5,y:moving.y-player.h,vx:0,vy:0,onGround:true,invincible:0});
 update();const offset=player.x-moving.x;moving.y+=20;
 Object.assign(player,{x:580,y:800,vx:0,vy:18,onGround:false});update();
 assert.equal(lives,2);assert.equal(player.x,moving.x+offset);assert.equal(player.y+player.h,moving.y);
 // A scene switch clears the previous level's rescue point.
 setScene(firstScene);assert.equal(lastSafePosition,null);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env,{timeout:25000});
console.log('Damage, two-second protection, enemy hit counts, stomps and fall recovery verified.');
