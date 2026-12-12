// Run with: node tests/bossProjectiles.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = () => {};
const draws = [];
const ctx = new Proxy({drawImage: image => draws.push(image.src)}, {get: (t, p) => t[p] || noop});
const els = {};
const el = () => ({children: [], classList: {add: noop, remove: noop, toggle: noop}, addEventListener: noop, getContext: () => ctx});
const env = {document: {getElementById: id => els[id] ||= el()}, window: {addEventListener: noop},
  Image: class {constructor(){this.complete=true;this.naturalWidth=100;this.naturalHeight=100;}},
  requestAnimationFrame: noop, assert, draws, console};
const tests = `
 resetGame(); setScene(sixthScene); let boss = enemies[0];
 assert.equal(boss.speed, 1.9); assert.equal(bossBallFrames.length, 3);
 // On the same platform, the boss sees only in its facing direction.
 Object.assign(boss, {x: 1100, y: 434, dir: 1, hitStun: 0, shotCooldown: 0, shotWindup: 0});
 Object.assign(player, {x: 1350, y: 530-player.h, invincible: 0});
 assert.equal(bossSeesPlayer(boss), true);
 boss.dir=-1; assert.equal(bossSeesPlayer(boss), false);
 for(let i=0;i<150;i++) updateBossAttack(boss);
 assert.equal(bossProjectiles.length,0);
 boss.dir=1;
 for(let i=0;i<10;i++) updateBossAttack(boss);
 boss.dir=-1;updateBossAttack(boss);assert.equal(boss.shotWindup,0);
 boss.dir=1;
 for(let i=0;i<29;i++) updateBossAttack(boss);
 assert.equal(bossProjectiles.length,0); assert.equal(boss.shotWindup,29);
 updateBossAttack(boss); assert.equal(bossProjectiles.length,1);
 let ball=bossProjectiles[0]; assert.ok(ball.vx>0); assert.ok(Math.abs(Math.hypot(ball.vx,ball.vy)-7)<1e-9);
 draws.length=0;draw();assert.ok(draws.some(src=>src && src.startsWith('sprites/boss_ball_')));
 for(let i=0;i<119;i++) updateBossAttack(boss);
 assert.equal(bossProjectiles.length,1); // cooldown
 // A projectile actually reaches the target and costs exactly one heart.
 for(let i=0;i<100 && lives===3;i++) updateBossProjectiles();
 assert.equal(lives,2); assert.equal(bossProjectiles.length,0); assert.equal(player.invincible,120);
 // Invincibility removes another ball without taking a second life.
 bossProjectiles.push({x:player.x,y:player.y+10,vx:1,vy:0,life:10});
 updateBossProjectiles();assert.equal(lives,2);assert.equal(bossProjectiles.length,0);
 // The direction and aim also work to the left.
 Object.assign(boss,{dir:-1,shotCooldown:0,shotWindup:0});
 Object.assign(player,{x:950,y:530-player.h});
 for(let i=0;i<30;i++)updateBossAttack(boss);
 assert.equal(bossProjectiles.length,1);assert.ok(bossProjectiles[0].vx<0);
 // Platforms block vision and projectiles, including exact frame-boundary crossings.
 const originalPlatforms=platforms;platforms=[{x:900,y:350,w:600}];
 Object.assign(player,{x:1000,y:200});
 assert.equal(bossSeesPlayer(boss),false);
 bossProjectiles=[{x:1000,y:349,vx:0,vy:1,life:10}];
 updateBossProjectiles();assert.equal(bossProjectiles.length,0);
 platforms=originalPlatforms;
 // Pausing freezes balls and attack timers. Changing scenes or resetting removes them.
 bossProjectiles=[{x:1000,y:300,vx:5,vy:0,life:20}];
 paused=true; const before=bossProjectiles[0].x;update();assert.equal(bossProjectiles[0].x,before);
 paused=false;setScene(firstScene);assert.equal(bossProjectiles.length,0);
 setScene(sixthScene);boss=enemies[0];bossProjectiles=[{x:10,y:10,vx:1,vy:0,life:20}];
 killEnemy(boss);assert.equal(bossProjectiles.length,0);
 for(let i=0;i<100;i++)update();assert.equal(bossProjectiles.length,0);
 bossProjectiles=[{x:10,y:10,vx:1,vy:0,life:20}];resetGame();assert.equal(bossProjectiles.length,0);
 // The live update loop produces a shot and damages a stationary player.
 resetGame();setScene(sixthScene);boss=enemies[0];
 Object.assign(boss,{x:1050,y:530-boss.h,dir:1,platform:sixthPlatforms.find(p=>p.id==='finish'),onGround:true});
 Object.assign(player,{x:1450,y:530-player.h,vx:0,vy:0,onGround:true,invincible:0});
 let sawBall=false;
 for(let i=0;i<110 && lives===3;i++){update();if(bossProjectiles.length)sawBall=true;}
 assert.equal(sawBall,true);assert.equal(lives,2);
 // Swept collision catches a fast ball and game over cannot remove extra hearts.
 setScene(sixthScene);lives=1;player.invincible=0;
 bossProjectiles=[{x:player.x-30,y:player.y+10,vx:100,vy:0,life:10},
                  {x:player.x-30,y:player.y+10,vx:100,vy:0,life:10}];
 updateBossProjectiles();assert.equal(lives,0);assert.equal(ended,true);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env,{timeout:25000});
for(let i=0;i<3;i++) assert.ok(fs.existsSync('sprites/boss_ball_'+i+'.png'));
console.log('Boss shots: sight, aim, cooldown, damage, pause and resets verified.');
