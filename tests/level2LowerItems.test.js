// Run with: node tests/level2LowerItems.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const noop=()=>{};
const ctx=new Proxy({}, {get:()=>noop});
const els={};const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert};
const tests=`
 resetGame();setScene(secondScene);enemies=[];
 const newItems=secondCollectibles.slice(-3);
 assert.deepEqual(Array.from(newItems,item=>item.kind),['coin','coin','star']);
 assert.equal(secondCollectibles.length,9);assert.equal(totalCollectibles,84);
 const ground=secondPlatforms.find(p=>p.id==='lowerLeft');
 Object.assign(player,{x:388,y:ground.y-player.h,vx:0,vy:0,onGround:true,invincible:0});
 update();assert.equal(newItems[0].collected,true);assert.equal(coinCount,1);
 // Test collectible reach independently of automatic vine grabs.
 secondScene.vines=[];
 const go=x=>{keys.right=true;for(let i=0;i<150&&player.x<x&&lives===3;i++)update();keys.right=false;};
 const stop=()=>{for(let i=0;i<80&&!player.onGround&&lives===3;i++)update();};
 go(420);assert.equal(player.onGround,true);jump();go(680);stop();
 assert.equal(lives,3);assert.equal(player.y+player.h,791);assert.equal(newItems[1].collected,true);
 go(720);assert.equal(player.onGround,true);jump();go(1015);stop();
 assert.equal(lives,3);assert.equal(player.y+player.h,763);
 go(1105);assert.equal(newItems[2].collected,true);assert.equal(coinCount,3);
 assert.equal(coinCountEl.textContent,'3');
 // Progress survives losing a heart and returning to the level; restart clears it.
 player.invincible=0;loseLife();assert.equal(lives,2);assert.ok(newItems.every(i=>i.collected));
 setScene(firstScene);setScene(secondScene);assert.ok(newItems.every(i=>i.collected));
 resetGame();assert.ok(newItems.every(i=>!i.collected));assert.equal(coinCount,0);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
console.log('Level 2 lower islands: two coins and a star, reachable route, progress and reset verified.');
