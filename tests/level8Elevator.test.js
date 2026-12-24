// Run with: node tests/level8Elevator.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const noop=()=>{},draws=[],elements={};
const ctx=new Proxy({drawImage:(im,...args)=>draws.push({src:im.src,args})},{get:(o,k)=>o[k]||noop});
const element=id=>elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx};
const env={document:{getElementById:element},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=130;this.naturalHeight=150;}},
 requestAnimationFrame:noop,assert,draws};
const checks=`
 resetGame();setScene(level8Scene);enemies=[];player.invincible=10000;
 const p=level8Elevator,S=level8Scale;
 assert.equal(p,level8Scene.platforms.find(x=>x.id==='elevator'));
 assert.equal(p.y,1090*S);assert.equal(p.minY,1008*S);assert.equal(p.maxY,1250*S);
 const chain=level8ClimbChains.find(x=>x.id==='level8ElevatorChain');
 assert.equal(chain.bottom,p.y-102*S);
 // Carry a rider in the complete level, through both endpoints and both directions.
 Object.assign(player,{x:p.x+8,y:p.y-player.h,vx:0,vy:0,onGround:true});
 let up=false,down=false,min=p.y,max=p.y;
 for(let i=0;i<650;i++){
   const before=p.y;update();
   up ||= p.y<before; down ||= p.y>before;
   min=Math.min(min,p.y);max=Math.max(max,p.y);
   assert.ok(Math.abs(player.y+player.h-p.y)<1e-7,'rider remains on cabin floor');
   assert.equal(player.onGround,true);
   assert.equal(chain.bottom,p.y-102*S);
 }
 assert.equal(up,true);assert.equal(down,true);assert.equal(min,p.minY);assert.equal(max,p.maxY);
 const beforePause=p.y;paused=true;for(let i=0;i<20;i++)update();assert.equal(p.y,beforePause);paused=false;
 jump();const jumpY=player.y;update();assert.ok(player.y<jumpY);assert.equal(player.onGround,false);
 // At the lower endpoint, the hero can walk onto the neighbouring ledge.
 setScene(level8Scene);enemies=[];player.invincible=10000;
 p.y=p.maxY;p.previousY=p.y;p.dir=-1;
 Object.assign(player,{x:p.x+20,y:p.y-player.h,vx:0,vy:0,onGround:true});
 keys.right=true;for(let i=0;i<20;i++)update();keys.right=false;for(let i=0;i<15;i++)update();
 assert.ok(player.x>=660*S && player.x<788*S);assert.equal(player.onGround,true);
 assert.equal(player.y+player.h,1250*S);
 // Chain climbing tracks the cabin endpoint at any height.
 setScene(level8Scene);enemies=[];p.y=p.maxY;p.previousY=p.y;
 Object.assign(player,{x:chain.x-player.w/2,y:chain.bottom-50-player.h,climbing:null,vx:0,vy:0});
 upKeys.add('test');const y=player.y;assert.equal(updateClimbing(),true);assert.equal(player.climbing,chain);assert.ok(player.y<y);upKeys.clear();
 // The original cabin, backdrop and chain are drawn in sync with the support.
 setScene(level8Scene);draws.length=0;drawLevel8Elevator();
 assert.equal(draws[0].src,'sprites/level8_elevator_background.png');
 assert.equal(draws.at(-1).src,'sprites/level8_elevator.png');
 assert.equal(draws.at(-1).args[1],965*S);
 assert.ok(draws.filter(d=>d.src==='sprites/level8_elevator_chain.png').length>=1);
 p.y=p.maxY;draws.length=0;drawLevel8Elevator();
 assert.equal(draws.at(-1).args[1],965*S+(p.maxY-p.startY));
 const links=draws.filter(d=>d.src==='sprites/level8_elevator_chain.png');
 const last=links.at(-1);assert.ok(Math.abs(last.args[5]+last.args[7]-(969*S+p.maxY-p.startY))<1e-7);
 draws.length=0;draw();assert.equal(draws.filter(d=>d.src==='sprites/platform.png').length,0);
 // Missing art leaves the original map and stationary support in place.
 setScene(level8Scene);level8ElevatorImages[1].complete=false;draws.length=0;drawLevel8Elevator();assert.equal(draws.length,0);
 const initial=p.y;for(let i=0;i<10;i++)update();assert.equal(p.y,initial);
 level8ElevatorImages[1].complete=true;update();assert.ok(p.y>initial);
 setScene(firstScene);draws.length=0;drawLevel8Elevator();assert.equal(draws.length,0);
 setScene(level8Scene);assert.equal(p.y,p.startY);assert.equal(p.dir,p.startDir);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
execFileSync('python3',['-c',String.raw`
from PIL import Image
for name in ['level8_elevator','level8_elevator_chain']:
    im=Image.open(f'sprites/{name}.png')
    assert im.mode=='RGBA' and im.getchannel('A').getextrema()[0]<255
assert Image.open('sprites/level8_elevator_background.png').size==(126,300)
`],{stdio:'inherit'});
console.log('Level 8 elevator: original art, two-way movement, rider, chain climbing, pause, reset and fallback verified.');
