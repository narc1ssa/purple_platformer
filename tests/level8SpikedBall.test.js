// Run with: node tests/level8SpikedBall.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const noop=()=>{},draws=[],translates=[],elements={};
const ctx=new Proxy({drawImage:(im,...args)=>draws.push({src:im.src,args}),
 translate:(...args)=>translates.push(args)},{get:(o,k)=>o[k]||noop});
const el=id=>elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx};
const env={document:{getElementById:el},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=100;this.naturalHeight=100;}},
 requestAnimationFrame:noop,assert,draws,translates};
const checks=`
 resetGame();setScene(level8Scene);enemies=[];player.invincible=10000;
 const S=level8Scale, close=(a,b)=>Math.abs(a-b)<1e-8;
 assert.equal(level8Ball.ticks,0);assert.equal(level8BallOffset(),0);
 function ballDraws(){draws.length=0;drawLevel8Ball();return draws;}
 let d=ballDraws();assert.equal(d.length,3);
 assert.equal(d[0].src,'sprites/level8_ball_background.png');
 assert.equal(d[1].src,'sprites/level8_ball_chain.png');
 assert.equal(d[2].src,'sprites/level8_spiked_ball.png');
 assert.equal(d[0].args.join(','),[280*S,0,80*S,180*S].join(','));
 assert.equal(d[1].args.join(','),[303*S,0,18*S,111*S].join(','));
 assert.equal(d[2].args.join(','),[284*S,99*S,70*S,76*S].join(','));
 // The ceiling attachment is fixed; ball and chain extend together and reverse.
 for(let i=0;i<45;i++)update();assert.equal(level8Ball.ticks,45);
 assert.ok(close(level8BallOffset(),24));d=ballDraws();
 assert.ok(close(d[2].args[1],123*S));assert.ok(close(d[1].args[3],135*S));assert.equal(d[1].args[1],0);
 const lowY=d[2].args[1];for(let i=0;i<90;i++)update();
 assert.ok(close(level8BallOffset(),-24));d=ballDraws();assert.ok(close(d[2].args[1],75*S));
 assert.ok(d[2].args[1]<lowY);assert.ok(close(d[1].args[3],87*S));assert.equal(d[1].args[1],0);
 const oldTicks=level8Ball.ticks;paused=true;for(let i=0;i<180;i++)update();assert.equal(level8Ball.ticks,oldTicks);
 assert.ok(close(level8BallOffset(),-24));paused=false;
 for(let i=0;i<45;i++)update();assert.ok(close(level8BallOffset(),0));
 // Draw the background patch before the chain and ball, all under gameplay.
 draws.length=0;draw();const start=draws.findIndex(x=>x.src==='sprites/level8_ball_background.png');
 assert.ok(start>0);assert.equal(draws[start+1].src,'sprites/level8_ball_chain.png');
 assert.equal(draws[start+2].src,'sprites/level8_spiked_ball.png');
 assert.ok(start<draws.findIndex(x=>x.src.startsWith('sprites_icons/стрелка_')));
 // Contact follows the moving ball, not its original position.
 level8Ball.ticks=45;
 const sample={x:319*S,y:190*S,w:1,h:1};assert.equal(touchesLevel8Ball(sample),true);
 level8Ball.ticks=135;assert.equal(touchesLevel8Ball(sample),false);
 level8Ball.ticks=45;lives=3;player.invincible=0;
 Object.assign(player,{x:319*S-player.w/2,y:(137+24)*S-player.h/2,vx:0,vy:0,onGround:false});
 const before=player.x;update();assert.equal(lives,2);assert.equal(player.invincible,120);assert.equal(player.x,before);
 update();assert.equal(lives,2);assert.ok(player.invincible>0);
 // No half-rendered animation while loading; collisions remain on the static original.
 level8BallImages[0].complete=false;level8Ball.ticks=45;d=ballDraws();assert.equal(d.length,0);
 assert.equal(level8BallOffset(),0);assert.equal(touchesLevel8Ball(sample),false);
 level8BallImages[0].complete=true;
 setScene(firstScene);draws.length=0;drawLevel8Ball();assert.equal(draws.length,0);
 setScene(level8Scene);assert.equal(level8Ball.ticks,0);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
execFileSync('python3',['-c',String.raw`
from PIL import Image
original=Image.open('уровень8.png').convert('RGBA')
ball=Image.open('sprites/level8_spiked_ball.png').convert('RGBA')
chain=Image.open('sprites/level8_ball_chain.png').convert('RGBA')
background=Image.open('sprites/level8_ball_background.png').convert('RGBA')
assert ball.size==(70,76) and chain.size==(18,98) and background.size==(80,180)
assert ball.getpixel((0,0))[3]==0 and ball.getpixel((35,38))[3]==255
assert ball.getpixel((35,38))[:3]==original.getpixel((319,137))[:3]
assert chain.getpixel((9,30))[:3]==original.getpixel((312,30))[:3]
assert background.getpixel((39,137))[:3]!=original.getpixel((319,137))[:3]
# The patch leaves the nearby platform and unrelated artwork unchanged.
assert background.getpixel((0,110))[:3]==original.getpixel((280,110))[:3]
`],{stdio:'inherit'});
console.log('Level 8 spiked ball: original art, vertical motion, fixed chain, contact damage, pause and reset verified.');
