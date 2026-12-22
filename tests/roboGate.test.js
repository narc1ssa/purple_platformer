// Run with: node tests/roboGate.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const draws=[],els={},noop=()=>{};
const ctx=new Proxy({drawImage:(im,...args)=>draws.push({src:im.src,args})},{get:(o,k)=>o[k]||noop});
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=170;this.naturalHeight=238;}},
 requestAnimationFrame:noop,assert,draws};
const checks=`
 resetGame();setScene(roboScene);enemies=[];
 assert.equal(roboGateFrames.length,11);
 assert.deepEqual([roboGate.x,roboGate.y,roboGate.width,roboGate.height],
  [3790*roboScale,414*roboScale,170*roboScale,238*roboScale]);
 assert.equal(roboGate.triggered,false);assert.equal(roboGate.frameIndex,0);
 // The closed sprite exactly covers the map's painted gate.
 draws.length=0;drawRoboGate();assert.equal(draws.length,1);
 assert.equal(draws[0].src,'sprites/robo_gate_0.png');
 assert.equal(draws[0].args.join(","),[roboGate.x,roboGate.y,roboGate.width,roboGate.height].join(","));
 const floor=roboPlatforms.find(p=>p.id==='finish');
 Object.assign(player,{x:roboGate.x-400*roboScale,y:floor.y-player.h,vx:0,vy:0,onGround:true});
 for(let i=0;i<100;i++)updateRoboGate();assert.equal(roboGate.triggered,false);assert.equal(roboGate.frameIndex,0);
 // Just above the doorway is not an approach to its entrance.
 Object.assign(player,{x:roboGate.x-100*roboScale,y:roboGate.y-200,vx:0,vy:0,onGround:false});
 updateRoboGate();assert.equal(roboGate.triggered,false);
 // A normal approach starts the animation once, at five simulation ticks per frame.
 Object.assign(player,{x:roboGate.x-180*roboScale,y:floor.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
 update();assert.equal(roboGate.triggered,true);assert.equal(roboGate.frameIndex,0);assert.equal(roboGate.ticks,1);
 for(let i=0;i<3;i++)update();assert.equal(roboGate.frameIndex,0);
 update();assert.equal(roboGate.frameIndex,1);
 draws.length=0;drawRoboGate();assert.equal(draws[0].src,'sprites/robo_gate_1.png');
 const previous=roboGate.frameIndex,oldTicks=roboGate.ticks;paused=true;
 for(let i=0;i<20;i++)update();assert.equal(roboGate.frameIndex,previous);assert.equal(roboGate.ticks,oldTicks);paused=false;
 // Once triggered, walking away does not reverse or restart the opening.
 Object.assign(player,{x:65,y:roboScene.spawnY,vx:0,vy:0,onGround:false});
 for(let i=0;i<60;i++)update();assert.equal(roboGate.frameIndex,10);
 assert.equal(roboGate.triggered,true);draws.length=0;drawRoboGate();
 assert.equal(draws[0].src,'sprites/robo_gate_10.png');
 for(let i=0;i<150;i++)update();assert.equal(roboGate.frameIndex,10);assert.equal(roboGate.ticks,0);
 // It is layered over the map, without replacing other machinery or pickups.
 draws.length=0;draw();assert.equal(draws[0].src,'карта2.png?v=2');
 const gateIndex=draws.findIndex(d=>d.src==='sprites/robo_gate_10.png');
 assert.ok(gateIndex>0);assert.ok(gateIndex<draws.findIndex(d=>d.src.startsWith('sprites/robo_coin_')));
 setScene(firstScene);draws.length=0;drawRoboGate();assert.equal(draws.length,0);
 assert.equal(roboGate.triggered,false);assert.equal(roboGate.frameIndex,0);
 // Standing at the middle while it opens cannot end the game early.
 setScene(roboScene);enemies=[];const middle=roboGate.x+roboGate.width/2;
 Object.assign(player,{x:middle-player.w/2,y:floor.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
 assert.ok(player.x+player.w<roboScene.width,'middle is inside the map');
 for(let i=0;i<49;i++){update();assert.equal(ended,false);}
 assert.equal(roboGate.frameIndex,9);update();assert.equal(roboGate.frameIndex,10);assert.equal(ended,true);
 // An already-open gate ends the level exactly when the player's centre passes its centre.
 resetGame();setScene(roboScene);enemies=[];roboGate.triggered=true;roboGate.frameIndex=10;
 Object.assign(player,{x:middle-player.w/2-2,y:floor.y-player.h,vx:0,vy:0,onGround:true,invincible:10000});
 update();assert.equal(ended,false);keys.right=true;update();keys.right=false;
 assert.equal(ended,true);assert.ok(player.x+player.w<roboScene.width,'no map boundary crossing');
 // Passing the same x position above the doorway is not an exit.
 resetGame();setScene(roboScene);enemies=[];roboGate.triggered=true;roboGate.frameIndex=10;
 Object.assign(player,{x:middle-player.w/2-2,y:roboGate.y-player.h-30,vx:0,vy:0,onGround:false,invincible:10000});
 keys.right=true;update();keys.right=false;assert.equal(ended,false);
 // Crossing through the actual opening in a jump also works.
 Object.assign(player,{x:middle-player.w/2-2,y:roboGate.y+roboGate.height*.55-player.h/2,vx:0,vy:0,onGround:false,invincible:10000});
 keys.right=true;update();keys.right=false;assert.equal(ended,true);assert.ok(player.x+player.w<roboScene.width);
 resetGame();assert.equal(roboGate.frameIndex,0);assert.equal(roboGate.triggered,false);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
// Verify all 11 whole frames are cut directly from the supplied sheet and that
// the open interior is opaque, covering the closed door already on the map.
execFileSync('python3',['-c',String.raw`
from PIL import Image
sheet=Image.open('sprites_icons/ворота_sprites.png').convert('RGBA')
assert sheet.size==(2236,238)
for i in range(11):
    expected=sheet.crop((31+200*i,0,201+200*i,238))
    actual=Image.open(f'sprites/robo_gate_{i}.png').convert('RGBA')
    assert actual.size==(170,238) and actual.tobytes()==expected.tobytes(),i
assert Image.open('sprites/robo_gate_10.png').convert('RGBA').getpixel((85,150))==(0,0,0,255)
`],{stdio:'inherit'});
console.log('Robo gate: supplied frames, proximity, one-shot opening, pause, persistence and exit verified.');
