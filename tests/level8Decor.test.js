// Run with: node tests/level8Decor.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const noop=()=>{},draws=[],elements={};
const ctx=new Proxy({drawImage:(im,...args)=>draws.push({src:im.src,args})},{get:(o,k)=>o[k]||noop});
const el=id=>elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx};
const env={document:{getElementById:el},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=300;this.naturalHeight=300;}},
 requestAnimationFrame:noop,assert,draws};
const checks=`
 resetGame();setScene(level8Scene);enemies=[];player.invincible=10000;
 assert.equal(level8FanFrames.length,10);assert.equal(level8GearFrames.length,12);assert.equal(level8Figure3Frames.length,8);
 draws.length=0;frame=0;drawLevel8Decor();
 assert.equal(draws.map(d=>d.src).join(','),'sprites/level8_fan_0.png,sprites/level8_gear_0.png,sprites/level8_figure3_0.png');
 frame=8;draws.length=0;drawLevel8Decor();assert.equal(draws[0].src,'sprites/level8_fan_1.png');assert.equal(draws[1].src,'sprites/level8_gear_1.png');assert.equal(draws[2].src,'sprites/level8_figure3_0.png');
 frame=120;draws.length=0;drawLevel8Decor();assert.equal(draws[2].src,'sprites/level8_figure3_1.png');
 setScene(firstScene);draws.length=0;drawLevel8Decor();drawLevel8Claws();assert.equal(draws.length,0);
 setScene(level8Scene);enemies=[];player.invincible=10000;
 assert.ok(level8ClimbChains.length>=14);
 // A visible hanging chain can be climbed in both directions and left by jumping.
 const chain=level8ClimbChains[0];
 Object.assign(player,{x:chain.x-player.w/2,y:(chain.top+chain.bottom)/2-player.h,vx:0,vy:0,climbing:null});
 upKeys.add('test');let y=player.y;assert.equal(updateClimbing(),true);assert.equal(player.climbing,chain);assert.ok(player.y<y);
 upKeys.clear();downKeys.add('test');y=player.y;updateClimbing();assert.ok(player.y>y);
 downKeys.clear();jump();assert.equal(player.climbing,null);assert.ok(player.vy<0);
 // The claws animate automatically, and their visible links follow their offset.
 player.x=0;player.y=0;player.grabbedBy=null;
 const claw=level8Claws[0];for(let i=0;i<60;i++)updateLevel8Claws();assert.ok(claw.offset>20);
 draws.length=0;drawLevel8Claws();assert.equal(draws.length,6);
 assert.equal(draws[0].src,'sprites/level8_claw_bg_0.png');assert.equal(draws[1].src,'sprites/robo_chain_0.png');
 const linkBottom=draws[1].args[5]+draws[1].args[7];assert.ok(Math.abs(linkBottom-(claw.jawTop+claw.offset+3*level8Scale))<0.0001);
 // A character under the claw is held and can jump out without immediate re-grab.
 const tip=level8ClawTip(claw);Object.assign(player,{x:claw.x-player.w/2,y:tip+10,climbing:null,grabBlockedChain:null,grabbedBy:null});
 tryLevel8ClawGrab();assert.equal(player.grabbedBy,claw);for(let i=0;i<30;i++)updateLevel8Claws();assert.equal(player.grabbedBy,claw);
 jump();assert.equal(player.grabbedBy,null);assert.equal(player.grabBlockedChain,claw);tryLevel8ClawGrab();assert.equal(player.grabbedBy,null);
 const f=frame,t=claw.ticks,o=claw.offset;paused=true;for(let i=0;i<20;i++)update();assert.equal(frame,f);assert.equal(claw.ticks,t);assert.equal(claw.offset,o);paused=false;
 setScene(firstScene);setScene(level8Scene);assert.equal(claw.offset,0);assert.equal(claw.ticks,0);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
execFileSync('python3',['-c',String.raw`
from PIL import Image
for name,count in [('fan',10),('gear',12),('figure3',8)]:
    for i in range(count):
        im=Image.open(f'sprites/level8_{name}_{i}.png')
        assert im.mode=='RGBA' and im.getchannel('A').getextrema()[0]<255 and im.getchannel('A').getextrema()[1]==255
for i in range(2): assert Image.open(f'sprites/level8_claw_bg_{i}.png').mode=='RGB'
`],{stdio:'inherit'});
console.log('Level 8: supplied decor frames, climbing chains, moving/grabbing claws, jump release and pause verified.');
