// Run with: node tests/level1LowerStar.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const calls=[],noop=()=>{};
const ctx=new Proxy({drawImage:(image,...args)=>calls.push({src:image.src,args})}, {get:(o,p)=>o[p]||noop});
const elements={},el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},
 addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>elements[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=189;this.naturalHeight=166;}},
 requestAnimationFrame:noop,assert,calls};
const checks=`
 resetGame();enemies=[];
 const island=firstScene.platforms.find(p=>p.id==='lowerMiddle');
 const star=firstScene.collectibles.find(item=>item.kind==='star' && item.x===710 && item.y===735);
 assert.ok(star);assert.equal(firstScene.collectibles.length,10);assert.equal(totalCollectibles,63);
 assert.ok(star.x>island.x && star.x<island.x+island.w);
 assert.ok(star.y+30<island.y,'the star is visibly above the marked top');
 assert.equal(firstScene.collectibles.filter(item=>item.kind==='star').length,2);
 // The existing sprite animation is used, with the item centered above the island.
 frame=0;calls.length=0;drawStar(star);assert.equal(calls.length,1);
 assert.equal(calls[0].src,'sprites/star_0.png');assert.equal(calls[0].args[1],star.y+Math.sin(star.x)*5-30);
 frame=5;calls.length=0;drawStar(star);assert.equal(calls[0].src,'sprites/star_1.png');
 // Reach it using actual drop-through and walking physics, without falling into water.
 Object.assign(player,{x:380,y:472-player.h,vx:0,vy:0,onGround:true,invincible:0});
 assert.equal(dropThroughBridge(),true);keys.right=true;
 for(let i=0;i<100&&(!player.onGround||i===0)&&lives===3;i++)update();
 keys.right=false;assert.equal(player.y+player.h,609);assert.equal(lives,3);assert.equal(star.collected,false);
 // Walk off the ledge under the now-passable main island toward the star.
 keys.right=true;
 for(let i=0;i<100&&player.x<680&&lives===3;i++)update();
 keys.right=false;for(let i=0;i<100&&!player.onGround&&lives===3;i++)update();
 assert.equal(lives,3);assert.ok(player.onGround);assert.equal(player.y+player.h,island.y);
 assert.ok(star.collected);assert.equal(coinCount,1);assert.equal(coinCountEl.textContent,'1');
 assert.equal(coinCountEl.ariaLabel,'Собрано предметов: 1 из 63');
 // Collected progress survives damage and scene changes; restarting clears it.
 player.invincible=0;loseLife();assert.equal(lives,2);assert.ok(star.collected);
 setScene(secondScene);setScene(firstScene);assert.ok(star.collected);assert.equal(coinCount,1);
 resetGame();assert.equal(star.collected,false);assert.equal(coinCount,0);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('First level lower-island star: position, animation, route, collection and reset verified.');
