// Run with: node tests/level8Liquid.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const noop=()=>{},draws=[],elements={};
const ctx=new Proxy({drawImage:(im,...args)=>draws.push({src:im.src,args})},{get:(o,k)=>o[k]||noop});
const el=id=>elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx};
const env={document:{getElementById:el},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=266;this.naturalHeight=90;}},
 requestAnimationFrame:noop,assert,draws};
const checks=`
 resetGame();setScene(level8Scene);enemies=[];player.invincible=10000;
 assert.equal(level8LiquidFrames.length,9);
 // A supplied frame is placed over the liquid on the original map, not on other levels.
 frame=0;draws.length=0;drawLevel8Liquid();assert.equal(draws.length,1);
 assert.equal(draws[0].src,'sprites/level8_liquid_0.png');
 assert.equal(draws[0].args.join(','),[590,1370,266,90].map(n=>n*level8Scale).join(','));
 frame=8;draws.length=0;drawLevel8Liquid();assert.equal(draws[0].src,'sprites/level8_liquid_1.png');
 frame=64;draws.length=0;drawLevel8Liquid();assert.equal(draws[0].src,'sprites/level8_liquid_8.png');
 frame=72;draws.length=0;drawLevel8Liquid();assert.equal(draws[0].src,'sprites/level8_liquid_0.png');
 // The animation advances only during active simulation and pauses with the game.
 const f=frame;paused=true;for(let i=0;i<40;i++)update();assert.equal(frame,f);
 paused=false;for(let i=0;i<8;i++)update();assert.equal(frame,f+8);
 // Missing current frame uses another available image; with no frames the map is untouched.
 level8LiquidFrames[1].complete=false;draws.length=0;drawLevel8Liquid();assert.equal(draws[0].src,'sprites/level8_liquid_0.png');
 for(const image of level8LiquidFrames)image.complete=false;
 draws.length=0;drawLevel8Liquid();assert.equal(draws.length,0);
 for(const image of level8LiquidFrames)image.complete=true;
 setScene(firstScene);draws.length=0;drawLevel8Liquid();assert.equal(draws.length,0);
 // The damage boundary is unchanged and the lava remains non-walkable.
 setScene(level8Scene);enemies=[];assert.equal(level8Scene.waterY,1400*level8Scale);
 assert.equal(level8Scene.waterLeft,600*level8Scale);assert.equal(level8Scene.waterRight,875*level8Scale);
 const livesBefore=lives;Object.assign(player,{x:700*level8Scale,y:level8Scene.waterY-player.h+1,vx:0,vy:0,onGround:false,invincible:0});
 update();assert.equal(lives,livesBefore-1);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
execFileSync('python3',['-c',String.raw`
from PIL import Image, ImageChops
frames=[Image.open(f'sprites/level8_liquid_{i}.png') for i in range(9)]
assert all(im.mode=='RGBA' and im.size==(266,90) for im in frames)
for im in frames:
    a=im.getchannel('A')
    # The map's pillar, steel floor, black cell boundaries and frame labels stay visible.
    assert a.getpixel((170,50))==0 and a.getpixel((100,89))==0
    assert a.getpixel((0,5))==0 and a.getpixel((265,40))==0
    assert a.getpixel((80,50))==255 and a.getpixel((230,50))==255
assert len({im.tobytes() for im in frames})==9
`],{stdio:'inherit'});
console.log('Level 8 liquid: supplied frames, masking, timing, pause, fallback and lava damage verified.');
