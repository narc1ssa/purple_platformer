// Run with: node tests/level8StartArrow.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const noop=()=>{},draws=[],translates=[],elements={};
const ctx=new Proxy({drawImage:(im,...args)=>draws.push({src:im.src,args}),
 translate:(...args)=>translates.push(args)},{get:(o,k)=>o[k]||noop});
const el=id=>elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx};
const env={document:{getElementById:el},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=70;this.naturalHeight=70;}},
 requestAnimationFrame:noop,assert,draws,translates};
const checks=`
 resetGame();setScene(level8Scene);enemies=[];
 assert.equal(level8ArrowFrames.length,2);
 assert.equal(level8ArrowFrames[0].src,'sprites_icons/стрелка_вкл.png');
 assert.equal(level8ArrowFrames[1].src,'sprites_icons/стрелка_выкл.png');
 function arrow(){return draws.find(d=>d.src.startsWith('sprites_icons/стрелка_'));}
 // The two images exactly cover the original 70×70 button on the source map,
 // under the START sign and at the same scale and camera offset as the map.
 frame=0;draws.length=0;translates.length=0;draw();
 assert.equal(draws[0].src,'уровень8.png');assert.equal(arrow().src,level8ArrowFrames[0].src);
 assert.equal(arrow().args.join(','),[79*level8Scale,146*level8Scale,70*level8Scale,70*level8Scale].join(','));
 assert.ok(draws.indexOf(arrow())>0);assert.equal(translates[0][0],(W-level8Scene.width)/2);
 frame=29;draws.length=0;drawLevel8Arrow();assert.equal(arrow().src,level8ArrowFrames[0].src);
 frame=30;draws.length=0;drawLevel8Arrow();assert.equal(arrow().src,level8ArrowFrames[1].src);
 frame=60;draws.length=0;drawLevel8Arrow();assert.equal(arrow().src,level8ArrowFrames[0].src);
 // Pause freezes the simulation clock and therefore the blinking.
 frame=29;paused=true;update();draws.length=0;drawLevel8Arrow();
 assert.equal(frame,29);assert.equal(arrow().src,level8ArrowFrames[0].src);
 paused=false;update();draws.length=0;drawLevel8Arrow();assert.equal(arrow().src,level8ArrowFrames[1].src);
 // Missing image uses the other loaded frame rather than revealing the old arrow.
 level8ArrowFrames[1].complete=false;draws.length=0;drawLevel8Arrow();assert.equal(arrow().src,level8ArrowFrames[0].src);
 level8ArrowFrames[0].complete=false;draws.length=0;drawLevel8Arrow();assert.equal(draws.length,0);
 level8ArrowFrames.forEach(i=>i.complete=true);
 setScene(roboScene);draws.length=0;drawLevel8Arrow();assert.equal(draws.length,0);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
for(const name of ['стрелка_вкл.png','стрелка_выкл.png']){
 const data=fs.readFileSync('sprites_icons/'+name);
 assert.equal(data.readUInt32BE(16),70);assert.equal(data.readUInt32BE(20),70);
}
console.log('Level 8 start arrow: supplied frames, placement, blinking, loading and pause verified.');
