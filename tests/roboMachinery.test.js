// Run with: node tests/roboMachinery.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const draws=[],els={},noop=()=>{};
const ctx=new Proxy({drawImage:(image,...args)=>draws.push({src:image.src,args})},{get:(o,k)=>o[k]||noop});
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class {constructor(){this.complete=true;}set src(v){this._src=v;
  this.naturalWidth=v.includes('robo_spring')?217:v.includes('robo_chain')?130:100;
  this.naturalHeight=v.includes('robo_spring')?444:v.includes('robo_chain')?268:100;}
  get src(){return this._src;}},requestAnimationFrame:noop,assert,draws};
const checks=`
 resetGame();setScene(roboScene);enemies=[];
 assert.equal(roboSpringFrames.length,8);assert.equal(roboChainFrames.length,3);
 assert.equal(roboSprings.length,2);assert.equal(roboChains.length,3);
 const close=(a,b)=>Math.abs(a-b)<1e-7;
 const run=n=>{frame=n;draws.length=0;drawRoboMachinery();return draws.slice();};
 let d=run(0);assert.equal(d.length,5);
 for(let i=0;i<2;i++){
  assert.equal(d[i].src,'sprites/robo_spring_0.png');
  assert.ok(close(d[i].args[0]+d[i].args[2]/2,roboSprings[i].x));
  assert.ok(close(d[i].args[1]+d[i].args[3],roboSprings[i].bottom));
 }
 for(let i=0;i<3;i++){
  assert.equal(d[i+2].src,'sprites/robo_chain_0.png');
  assert.ok(close(d[i+2].args[0]+d[i+2].args[2]/2,roboChains[i].x));
  assert.ok(close(d[i+2].args[1],roboChains[i].top));
 }
 assert.equal(run(7)[0].src,'sprites/robo_spring_1.png');
 d=run(14);assert.equal(d[0].src,'sprites/robo_spring_2.png');assert.equal(d[2].src,'sprites/robo_chain_1.png');
 d=run(28);assert.equal(d[0].src,'sprites/robo_spring_4.png');assert.equal(d[2].src,'sprites/robo_chain_2.png');
 d=run(49);assert.equal(d[0].src,'sprites/robo_spring_7.png');assert.equal(d[2].src,'sprites/robo_chain_1.png');
 assert.equal(run(56)[0].src,'sprites/robo_spring_6.png');
 // Drawn in the world after the background and before collectibles, only here.
 frame=14;draws.length=0;draw();
 assert.equal(draws[0].src,'sprites/roboworld_map.png?v=2');
 assert.equal(draws.filter(d=>d.src.startsWith('sprites/robo_spring_')).length,2);
 assert.equal(draws.filter(d=>d.src.startsWith('sprites/robo_chain_')).length,3);
 assert.ok(draws.findIndex(d=>d.src.startsWith('sprites/robo_spring_'))<draws.findIndex(d=>d.src.startsWith('sprites/robo_coin_')));
 paused=true;const before=frame;update();assert.equal(frame,before);paused=false;update();assert.equal(frame,before+1);
 setScene(firstScene);draws.length=0;drawRoboMachinery();assert.equal(draws.length,0);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
for(const [prefix,count] of [['robo_spring',8],['robo_chain',3]])for(let i=0;i<count;i++){
 const data=fs.readFileSync('sprites/'+prefix+'_'+i+'.png');
 assert.equal(data.toString('ascii',1,4),'PNG');assert.equal(data[25],6,'frames must have transparency');
}
console.log('Robo machinery: supplied frames, all positions, anchors, animation and pause verified.');
