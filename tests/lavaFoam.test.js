// Run with: node tests/lavaFoam.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const calls=[],noop=()=>{};
const ctx=new Proxy({drawImage:(image,...args)=>calls.push({src:image.src,args})},{get:(o,p)=>o[p]||noop});
const els={},el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},
 addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=432;this.naturalHeight=340;}},
 requestAnimationFrame:noop,assert,calls};
const checks=`
 assert.equal(lavaFoamFrames.length,2);
 assert.equal(lavaFoamFrames[0].src,'пена3.png');assert.equal(lavaFoamFrames[1].src,'пена4.png');
 // Existing water-foam animation is unchanged on the first four scenes.
 for(const [scene,count] of [[firstScene,2],[secondScene,3],[thirdScene,3],[fourthScene,1]]){
  setScene(scene);frame=0;calls.length=0;drawWaterfallFoam();
  assert.equal(calls.length,count);
  assert.ok(calls.every(call=>call.src.startsWith('sprites/foam_')));
 }
 setScene(fifthScene);frame=0;calls.length=0;drawWaterfallFoam();
 assert.equal(calls.length,4);
 assert.equal(calls.map(c=>c.src).join(','),'пена3.png,пена4.png,пена3.png,пена4.png');
 assert.equal(calls.map(c=>c.args.join(',')).join('|'),
   '300,674,150,118|940,754,150,118|1451,640,150,118|1451,780,150,118');
 frame=12;calls.length=0;drawWaterfallFoam();
 assert.equal(calls.map(c=>c.src).join(','),'пена4.png,пена3.png,пена4.png,пена3.png');
 // The background is followed by the four foam overlays and then the game objects.
 frame=0;calls.length=0;draw();assert.equal(calls[0].src,'уровень5-high.png?v=1');
 assert.equal(calls.slice(1,5).map(c=>c.src).join(','),'пена3.png,пена4.png,пена3.png,пена4.png');
 paused=true;frame=12;update();assert.equal(frame,12);
 calls.length=0;drawWaterfallFoam();assert.equal(calls[0].src,'пена4.png');paused=false;
 setScene(sixthScene);frame=0;calls.length=0;drawWaterfallFoam();
 assert.equal(calls.length,2);assert.equal(calls.map(c=>c.src).join(','),'пена3.png,пена4.png');
 assert.equal(calls.map(c=>c.args.join(',')).join('|'),'600,685,150,118|1160,416,150,118');
 frame=12;calls.length=0;drawWaterfallFoam();
 assert.equal(calls.map(c=>c.src).join(','),'пена4.png,пена3.png');
 lavaFoamFrames[1].complete=false;calls.length=0;drawWaterfallFoam();
 assert.equal(calls.length,1);assert.equal(calls[0].src,'пена3.png');
 lavaFoamFrames[1].complete=true;
 // Returning to a water level selects its own original frames again.
 setScene(firstScene);frame=0;calls.length=0;drawWaterfallFoam();
 assert.equal(calls.length,2);assert.ok(calls.every(call=>call.src.startsWith('sprites/foam_')));
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
for(const file of ['пена3.png','пена4.png']) {
 const png=fs.readFileSync(file);assert.equal(png.readUInt32BE(16),432);assert.equal(png.readUInt32BE(20),340);
 assert.equal(png[25],6,'provided frame must retain its alpha channel');
}
console.log('Lava foam: supplied frames, all waterfall positions, animation, pause and water levels verified.');
