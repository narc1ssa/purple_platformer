// Run with: node tests/portal.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const noop=()=>{};
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,
 getContext:()=>new Proxy({}, {get:()=>noop})});
const env={document:{getElementById:el},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert};
const tests=`
 resetGame();setScene(fourthScene);enemies=[];lives=2;coinCount=2;
 firstScene.collectibles[0].collected=true;fourthScene.collectibles[0].collected=true;
 const portal=fourthScene.portal, flag=fourthScene.exit;
 assert.ok(portal && flag);
 // At the base of the stairs one can climb without touching the portal.
 Object.assign(player,{x:fourthLadders[1].x-player.w/2,y:355-player.h,vx:0,vy:0,onGround:true});
 update();assert.equal(currentScene,fourthScene);
 // Walking into the glowing part returns to the first level without resetting progress.
 Object.assign(player,{x:1430,y:355-player.h,vx:0,vy:0,onGround:true,invincible:50});
 keys.right=true;for(let i=0;i<50&&currentScene===fourthScene;i++)update();keys.right=false;
 assert.equal(currentScene,firstScene);assert.equal(player.x,firstScene.spawnX);assert.equal(player.y,firstScene.spawnY);
 assert.equal(lives,2);assert.equal(coinCount,2);assert.ok(firstScene.collectibles[0].collected);
 assert.ok(fourthScene.collectibles[0].collected);assert.equal(ended,false);assert.equal(enemies.length,3);
 // Portal collisions do not run while paused, and activate even with invincibility.
 setScene(fourthScene);enemies=[];Object.assign(player,{x:portal.x,y:portal.y,vx:0,vy:0,invincible:99});
 paused=true;update();assert.equal(currentScene,fourthScene);paused=false;update();
 assert.equal(currentScene,firstScene);assert.equal(lives,2);
 // Beyond the edge on the lower floor isn't a win; the flag is on its upper ledge.
 setScene(fourthScene);enemies=[];
 Object.assign(player,{x:W-player.w,y:355-player.h,vx:0,vy:0,onGround:true});update();
 assert.equal(currentScene,fourthScene);assert.equal(ended,false);
 // The upper ledge does not end the game until the whole player passes the flag pole.
 Object.assign(player,{x:flag.x-10,y:205-player.h,vx:0,vy:0,onGround:true});update();
 assert.equal(ended,false);assert.equal(currentScene,fourthScene);
 Object.assign(player,{x:flag.x,y:205-player.h,vx:0,vy:0,onGround:true});update();
 assert.equal(currentScene,fifthScene);assert.equal(ended,false);assert.equal(lives,2);
 // A fresh game resets collected items normally.
 resetGame();assert.equal(currentScene,firstScene);assert.equal(fourthScene.collectibles[0].collected,false);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
console.log('Portal returns to first level, preserves progress, and flag ledge controls victory.');
