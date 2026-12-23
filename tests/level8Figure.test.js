// Run with: node tests/level8Figure.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const noop=()=>{},draws=[],translates=[],elements={};
const ctx=new Proxy({drawImage:(im,...args)=>draws.push({src:im.src,args}),
 translate:(...args)=>translates.push(args)},{get:(o,k)=>o[k]||noop});
const el=id=>elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx};
const env={document:{getElementById:el},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=295;this.naturalHeight=300;}},
 requestAnimationFrame:noop,assert,draws,translates};
const checks=`
 resetGame();setScene(level8Scene);enemies=[];
 assert.equal(level8FigureFrames.length,15);
 // The animation is behind gameplay sprites, aligned to the original window.
 frame=0;draws.length=0;translates.length=0;draw();
 assert.equal(draws[0].src,'уровень8.png');
 const figure=draws.find(d=>d.src==='sprites/level8_figure_0.png');assert.ok(figure);
 assert.equal(figure.args.join(','),[504*level8Scale,30*level8Scale,130*level8Scale,132*level8Scale].join(','));
 const arrowIndex=draws.findIndex(d=>d.src.startsWith('sprites_icons/стрелка_'));
 assert.ok(draws.indexOf(figure)>0&&draws.indexOf(figure)<arrowIndex);
 assert.equal(translates[0][0],(W-level8Scene.width)/2);
 for(let i=0;i<15;i++){
  frame=i*120;draws.length=0;drawLevel8Figure();
  assert.equal(draws.length,1);assert.equal(draws[0].src,'sprites/level8_figure_'+i+'.png');
  frame=i*120+119;draws.length=0;drawLevel8Figure();assert.equal(draws[0].src,'sprites/level8_figure_'+i+'.png');
 }
 frame=1800;draws.length=0;drawLevel8Figure();assert.equal(draws[0].src,'sprites/level8_figure_0.png');
 frame=119;paused=true;update();draws.length=0;drawLevel8Figure();
 assert.equal(frame,119);assert.equal(draws[0].src,'sprites/level8_figure_0.png');
 paused=false;update();draws.length=0;drawLevel8Figure();assert.equal(draws[0].src,'sprites/level8_figure_1.png');
 // A loading frame falls back to a loaded one; a missing sheet never breaks drawing.
 level8FigureFrames[1].complete=false;draws.length=0;drawLevel8Figure();assert.equal(draws[0].src,'sprites/level8_figure_0.png');
 level8FigureFrames.forEach(i=>i.complete=false);draws.length=0;drawLevel8Figure();assert.equal(draws.length,0);
 level8FigureFrames.forEach(i=>i.complete=true);
 setScene(roboScene);draws.length=0;drawLevel8Figure();assert.equal(draws.length,0);
 // Figure is decorative: enemy roster and collisions are unchanged.
 setScene(level8Scene);assert.equal(enemies.length,5);assert.ok(enemies.every(e=>e.kind==='robot2'));
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
// All complete poses come from their own sheet cells, with the platform/chain masked.
execFileSync('python3',['-c',String.raw`
from PIL import Image
sheet=Image.open('sprites_icons/фигура1.png').convert('RGBA')
assert sheet.size==(1664,945)
cols=[(0,297),(303,599),(606,889),(896,1177),(1185,1434)]
rows=[(0,305),(310,611),(616,921)]
frames=[]
for i in range(15):
    l,r=cols[i%5];t,b=rows[i//5]
    source=sheet.crop((l,t,r,b)).resize((295,300),Image.Resampling.LANCZOS)
    frame=Image.open(f'sprites/level8_figure_{i}.png').convert('RGBA')
    assert frame.size==(295,300)
    for xy in [(100,100),(130,140),(100,200)]:
        assert frame.getpixel(xy)[:3]==source.getpixel(xy)[:3], (i,xy)
        assert frame.getpixel(xy)[3]==255
    assert frame.getpixel((0,0))[3]==0
    assert frame.getpixel((270,150))[3]==0  # map chain remains in front
    assert frame.getpixel((210,250))[3]==0  # map platform remains in front
    frames.append(frame.tobytes())
assert len(set(frames))==15
`],{stdio:'inherit'});
console.log('Level 8 upper figure: complete supplied poses, map alignment, looping, pause and masking verified.');
