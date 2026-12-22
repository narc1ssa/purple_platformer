// Run with: node tests/level8.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const noop=()=>{},draws=[],translates=[],scales=[],handlers={},elements={};
const ctx=new Proxy({drawImage:(im,...args)=>draws.push({src:im.src,args}),
 translate:(...args)=>translates.push(args),scale:(...args)=>scales.push(args)},{get:(o,k)=>o[k]||noop});
const el=id=>elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx};
const env={document:{getElementById:el},window:{addEventListener:(n,f)=>handlers[n]=f},
 Image:class{constructor(){this.complete=true;this.naturalWidth=358;this.naturalHeight=221;}},
 requestAnimationFrame:noop,assert,draws,translates,scales,handlers};
const checks=`
 resetGame();setScene(level8Scene);
 assert.equal(scenes[7],level8Scene);assert.equal(level8Scene.image.src,'уровень8.png');
 assert.equal(level8Scene.width,1024*level8Scale);assert.equal(level8Scene.height,1536*level8Scale);
 assert.equal(enemies.length,5);assert.ok(enemies.every(e=>e.kind==='robot2'));
 assert.equal(mobFrames.robot2.walk.length,8);
 for(let i=0;i<400;i++){player.invincible=10000;update();for(const e of enemies){
   assert.ok(e.x>=e.platform.x&&e.x+e.w<=e.platform.x+e.platform.w);
   assert.equal(e.y+e.h,e.platform.y);
 }}
 let enemy=enemies[0];enemy.dir=1;enemy.animOffset=0;draws.length=0;scales.length=0;drawEnemy(enemy);
 assert.equal(draws[0].src,'sprites/robot2_walk_0.png');assert.equal(scales.length,0);
 enemy.dir=-1;enemy.animOffset=8;draws.length=0;scales.length=0;drawEnemy(enemy);
 assert.equal(draws[0].src,'sprites/robot2_walk_1.png');assert.equal(scales[0][0],-1);
 let old=enemy.animOffset;paused=true;update();assert.equal(enemy.animOffset,old);paused=false;
 damageEnemy(enemy);assert.equal(enemy.state,'dying');
 for(let i=0;i<50;i++)update();assert.equal(enemy.state,'dead');
 setScene(level8Scene);assert.equal(enemies[0].state,'patrol');
 // Vertical camera follows the hero, clamps to both ends, and centres the narrow map.
 draws.length=0;translates.length=0;draw();
 assert.equal(draws[0].src,'уровень8.png');
 assert.equal(draws[0].args.join(','),[0,0,level8Scene.width,level8Scene.height].join(','));
 assert.equal(translates[0][0],(W-level8Scene.width)/2);assert.ok(translates[0][1]===0);
 player.y=level8Scene.height-100;draws.length=0;translates.length=0;draw();
 assert.equal(translates[0][1],-(level8Scene.height-H));
 // Falling far below the old 929px canvas is normal, not an automatic death.
 enemies=[];player.invincible=0;const originalLives=lives;
 Object.assign(player,{x:850*level8Scale,y:1000*level8Scale,vx:0,vy:0,onGround:false});
 update();assert.equal(lives,originalLives);assert.ok(player.y>H);
 // Lava is dangerous and returns the player to a safe platform.
 Object.assign(player,{x:700*level8Scale,y:1400*level8Scale-player.h+1,vx:0,vy:0,onGround:false,invincible:0});
 update();assert.equal(lives,originalLives-1);assert.equal(player.x,level8Scene.spawnX);
 // Real keyboard shortcut for dropping through a platform, without moving a crate.
 setScene(level8Scene);enemies=[];lives=3;player.invincible=10000;
 for(let i=0;i<5;i++)update();assert.equal(player.onGround,true);
 const key=(type,code)=>handlers[type]({code,shiftKey:false,ctrlKey:false,altKey:false,metaKey:false,repeat:false,preventDefault(){}});
 key('keydown','ArrowDown');key('keydown','Space');assert.equal(player.onGround,false);assert.ok(player.vy>0);
 key('keyup','Space');key('keyup','ArrowDown');
 // Full continuous route, with real platforms, hazards and patrolling robots.
 resetGame();setScene(level8Scene);
 const S=level8Scale;
 function tick(){attack();update();}
 function wait(n){keys.left=keys.right=false;for(let i=0;i<n&&!ended;i++)tick();}
 function go(x){keys.right=player.x/S<x;keys.left=!keys.right;
  for(let i=0;i<400&&!ended&&Math.abs(player.x/S-x)>6;i++){
   if((keys.right&&player.x/S>x)||(keys.left&&player.x/S<x))break;tick();
  } keys.left=keys.right=false;
 }
 function drop(){assert.ok(dropThroughBridge(),'must be on a walkable platform');
  for(let i=0;i<50&&!ended;i++){tick();if(player.onGround)break;}
 }
 wait(5);go(400);wait(40);go(490);wait(10);drop();wait(30);
 assert.ok(player.onGround&&Math.abs(player.y+player.h-707*S)<.01);
 go(710);go(840);wait(30);go(900);wait(30);drop();wait(20);
 go(950);wait(80);assert.ok(player.onGround&&Math.abs(player.y+player.h-1196*S)<.01);
 drop();assert.equal(ended,true);assert.ok(lives>0);assert.equal(currentScene,level8Scene);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
execFileSync('python3',['-c',String.raw`
from PIL import Image
assert Image.open('уровень8.png').size==(1024,1536)
assert Image.open('sprite_robot2.png').size==(1774,887)
frames=[Image.open(f'sprites/robot2_walk_{i}.png').convert('RGBA') for i in range(8)]
assert len({im.tobytes() for im in frames})==8
assert len({im.size for im in frames})==1
for im in frames:
    assert im.getpixel((0,0))[3]==0 and im.getchannel('A').getextrema()==(0,255)
    box=im.getchannel('A').getbbox();assert box[2]-box[0]>250 and box[3]-box[1]>180
`],{stdio:'inherit'});
console.log('Level 8: vertical scrolling, supplied robots, hazards, platform descent and full route verified.');
