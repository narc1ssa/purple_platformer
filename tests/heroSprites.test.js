// Run with: node tests/heroSprites.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const calls=[],els={},noop=()=>{};
const ctx=new Proxy({drawImage:im=>calls.push(im.src)},{get:(o,k)=>o[k]||noop});
const el=()=>({children:[],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>ctx});
const env={document:{getElementById:id=>els[id] ||= el()},window:{addEventListener:noop},
 Image:class{constructor(){this.complete=true;this.naturalWidth=180;this.naturalHeight=220;}},
 requestAnimationFrame:noop,assert,calls};
const checks=`
 for(const [name,count] of [['run',7],['attack',7],['idle',6]]) {
  assert.equal(heroFrames[name].length,count);
  for(let i=0;i<count;i++)assert.equal(heroFrames[name][i].src,'sprites/hero_'+name+'_'+i+'.png?v=2');
 }
 resetGame();player.invincible=0;player.onGround=true;player.climbing=null;
 // Every supplied attack frame is shown in order during the original 24-step attack.
 const seen=[];
 for(let timer=24;timer>=1;timer--){player.attackTimer=timer;calls.length=0;drawHero();seen.push(calls[0]);}
 assert.equal(new Set(seen).size,7);
 for(let i=0;i<7;i++)assert.ok(seen.includes('sprites/hero_attack_'+i+'.png?v=2'));
 assert.deepEqual(seen,seen.slice().sort());
 assert.equal(player.attackTimer,1);
 assert.equal(heroFrames.ladderUp.length,8);assert.equal(heroFrames.ladderDown.length,8);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
assert.ok(!fs.existsSync('sprites/hero_attack_7.png'),'obsolete eighth frame removed');
// Independently reconstruct each frame directly from the new source. This also
// checks every separate crystal particle survives and no neighboring frame leaks in.
execFileSync('python3',['-c',String.raw`
from PIL import Image
import numpy as np
from pathlib import Path
source=Image.open('sprites_hero.png').convert('RGBA')
assert source.size==(1536,1024)
for name,y0,y1,count in [('run',0,350,7),('attack',350,700,7),('idle',700,1024,6)]:
    band=source.crop((0,y0,source.width,y1))
    occupied=np.any(np.asarray(band)[:,:,3]>0,axis=0)
    edges=np.diff(np.r_[False,occupied,False].astype(int))
    starts=np.flatnonzero(edges==1);ends=np.flatnonzero(edges==-1)
    assert len(starts)==len(ends)==count
    crops=[]
    for x0,x1 in zip(starts,ends):
        cell=band.crop((int(x0),0,int(x1),band.height))
        crops.append(cell.crop(cell.getchannel('A').getbbox()))
    width=max(c.width for c in crops);height=max(c.height for c in crops)
    for i,crop in enumerate(crops):
        expected=Image.new('RGBA',(width,height),(0,0,0,0))
        expected.alpha_composite(crop,((width-crop.width)//2,height-crop.height))
        actual=Image.open(Path('sprites')/f'hero_{name}_{i}.png').convert('RGBA')
        assert actual.size==expected.size and actual.tobytes()==expected.tobytes(),f'{name} frame {i}'
`],{stdio:'inherit'});
console.log('Hero sprites: complete source frames, transparent gaps, effects, cache versions and animation verified.');
