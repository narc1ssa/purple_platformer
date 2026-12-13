// Run with: node tests/healthPickup.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const noop=()=>{},draws=[];
const ctx=new Proxy({drawImage:(image,...args)=>draws.push({src:image.src,args})},{get:(obj,p)=>obj[p]||noop});
const els={};const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=316;this.naturalHeight=283;}},
 requestAnimationFrame:noop,assert,draws};
const tests=`
 resetGame();setScene(thirdScene);
 assert.equal(thirdScene.healthPickups.length,1);
 const heart=thirdScene.healthPickups[0],bridge=thirdBridges.find(b=>b.id==='lowerBridge');
 const island=thirdPlatforms.find(p=>p.id==='bottomLeft');
 const blue=enemies.find(e=>e.kind==='mob1'&&e.platform.id==='bottomSlime');
 assert.ok(blue);assert.ok(heart.x>=bridge.x&&heart.x<=bridge.x+bridge.w);
 assert.ok(heart.y>bridge.y&&heart.x>=island.x&&heart.x<=island.x+island.w&&heart.y<island.y);
 assert.equal(totalCollectibles,63);assert.equal(coinCount,0);
 draws.length=0;draw();
 assert.equal(healthPickupFrames.length,32);
 let painted=draws.filter(d=>d.src&&d.src.startsWith('sprites/heart_'));
 assert.equal(painted[0].src,'sprites/heart_0.png');
 assert.equal(painted.length,1);assert.equal(painted[0].args[3],42);
 const firstY=painted[0].args[1];frame+=12;draws.length=0;draw();
 painted=draws.filter(d=>d.src&&d.src.startsWith('sprites/heart_'));assert.notEqual(painted[0].args[1],firstY);
 assert.equal(painted[0].src,'sprites/heart_2.png');
 for(let i=0;i<32;i++){frame=i*5;draws.length=0;draw();assert.ok(draws.some(d=>d.src==='sprites/heart_'+i+'.png'));}
 frame=160;draws.length=0;draw();assert.ok(draws.some(d=>d.src==='sprites/heart_0.png'));
 paused=true;const oldFrame=frame;update();assert.equal(frame,oldFrame);paused=false;
 // At full health it remains available and is not counted as a coin.
 Object.assign(player,{x:heart.x-player.w/2,y:island.y-player.h,vx:0,vy:0,onGround:true});
 update();assert.equal(lives,3);assert.equal(heart.collected,false);assert.equal(coinCount,0);
 // Real route: drop through the bridge next to the blue enemy and collect it.
 Object.assign(player,{x:heart.x-player.w/2,y:bridge.y-player.h,vx:0,vy:0,onGround:true,invincible:0});
 lives=2;updateHud();assert.equal(dropThroughBridge(),true);
 for(let i=0;i<100&&!heart.collected;i++)update();
 assert.equal(heart.collected,true);assert.equal(lives,3);assert.equal(coinCount,0);
 assert.equal(heartsEl.ariaLabel,'Жизни: 3 из 3');
 for(let i=0;i<100&&!player.onGround;i++)update();
 assert.equal(player.y+player.h,island.y);assert.equal(lives,3);assert.equal(blue.state,'patrol');
 draws.length=0;draw();assert.equal(draws.some(d=>d.src&&d.src.startsWith('sprites/heart_')),false);
 // No double collection, even after leaving and returning; a fresh game restores it.
 lives=2;setScene(secondScene);setScene(thirdScene);
 Object.assign(player,{x:heart.x-player.w/2,y:island.y-player.h,vx:0,vy:0,onGround:true,invincible:0});
 update();assert.equal(lives,2);assert.equal(heart.collected,true);
 resetGame();assert.equal(heart.collected,false);assert.equal(lives,3);
 setScene(thirdScene);enemies=[];lives=1;
 Object.assign(player,{x:heart.x-player.w/2,y:island.y-player.h,vx:0,vy:0,onGround:true,invincible:120});
 update();assert.equal(lives,2);assert.ok(heart.collected);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
for(let i=0;i<32;i++)assert.ok(fs.existsSync('sprites/heart_'+i+'.png'));
console.log('Level 3 heart: 32 animation frames, bridge location, healing, persistence and reset verified.');
