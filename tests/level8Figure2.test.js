// Run with: node tests/level8Figure2.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const noop=()=>{},draws=[],translates=[],elements={};
const ctx=new Proxy({drawImage:(im,...args)=>draws.push({src:im.src,args}),
 translate:(...args)=>translates.push(args)},{get:(o,k)=>o[k]||noop});
const el=id=>elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx};
const env={document:{getElementById:el},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=252;this.naturalHeight=336;}},
 requestAnimationFrame:noop,assert,draws,translates};
const checks=`
 resetGame();setScene(level8Scene);enemies=[];frame=0;
 assert.equal(level8FigureFrameTicks,120);assert.equal(level8Figure2Frames.length,18);
 draws.length=0;translates.length=0;draw();
 assert.equal(draws[0].src,'уровень8.png');
 const first=draws.find(d=>d.src==='sprites/level8_figure_0.png');
 const second=draws.find(d=>d.src==='sprites/level8_figure2_0.png');
 assert.ok(first&&second);assert.ok(draws.indexOf(first)>0&&draws.indexOf(second)>draws.indexOf(first));
 assert.ok(draws.indexOf(second)<draws.findIndex(d=>d.src.startsWith('sprites_icons/стрелка_')));
 assert.equal(second.args.join(','),[27*level8Scale,493*level8Scale,99*level8Scale,132*level8Scale].join(','));
 assert.equal(translates[0][0],(W-level8Scene.width)/2);
 // Both 60 Hz simulation clocks spend 120 updates, i.e. two seconds, on each pose.
 for(let i=0;i<119;i++)update();assert.equal(frame,119);
 draws.length=0;drawLevel8Figure();drawLevel8Figure2();
 assert.equal(draws[0].src,'sprites/level8_figure_0.png');assert.equal(draws[1].src,'sprites/level8_figure2_0.png');
 paused=true;for(let i=0;i<200;i++)update();assert.equal(frame,119);
 draws.length=0;drawLevel8Figure();drawLevel8Figure2();
 assert.equal(draws[0].src,'sprites/level8_figure_0.png');assert.equal(draws[1].src,'sprites/level8_figure2_0.png');
 paused=false;update();assert.equal(frame,120);
 draws.length=0;drawLevel8Figure();drawLevel8Figure2();
 assert.equal(draws[0].src,'sprites/level8_figure_1.png');assert.equal(draws[1].src,'sprites/level8_figure2_1.png');
 for(let i=0;i<18;i++){
  frame=i*120;draws.length=0;drawLevel8Figure2();assert.equal(draws[0].src,'sprites/level8_figure2_'+i+'.png');
  frame=i*120+119;draws.length=0;drawLevel8Figure2();assert.equal(draws[0].src,'sprites/level8_figure2_'+i+'.png');
 }
 frame=2160;draws.length=0;drawLevel8Figure2();assert.equal(draws[0].src,'sprites/level8_figure2_0.png');
 // Image-loading fallback and isolation from the other levels.
 frame=120;level8Figure2Frames[1].complete=false;draws.length=0;drawLevel8Figure2();assert.equal(draws[0].src,'sprites/level8_figure2_0.png');
 level8Figure2Frames.forEach(i=>i.complete=false);draws.length=0;drawLevel8Figure2();assert.equal(draws.length,0);
 level8Figure2Frames.forEach(i=>i.complete=true);
 setScene(roboScene);draws.length=0;drawLevel8Figure2();assert.equal(draws.length,0);
 setScene(level8Scene);assert.equal(enemies.length,5);assert.ok(enemies.every(e=>e.kind==='robot2'));
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
execFileSync('python3',['-c',String.raw`
from PIL import Image
sheet=Image.open('sprites_icons/фигура2.png').convert('RGBA')
assert sheet.size==(1536,1024)
rows=[(2,338),(343,679),(684,1021)]
frames=[]
for i in range(18):
    l=(i%6)*256+2;t,b=rows[i//6]
    source=sheet.crop((l,t,l+252,b)).resize((252,336),Image.Resampling.LANCZOS)
    frame=Image.open(f'sprites/level8_figure2_{i}.png').convert('RGBA')
    assert frame.size==(252,336)
    for xy in [(90,100),(130,170),(100,260)]:
        assert frame.getpixel(xy)[:3]==source.getpixel(xy)[:3],(i,xy)
        assert frame.getpixel(xy)[3]==255
    assert frame.getpixel((0,0))[3]<32
    frames.append(frame.tobytes())
assert len(set(frames))==18
`],{stdio:'inherit'});
console.log('Level 8 figures: two-second poses, pause, upper-left placement and 18 supplied frames verified.');
