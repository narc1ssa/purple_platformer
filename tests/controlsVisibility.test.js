// Run with: node tests/controlsVisibility.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const css=fs.readFileSync('styles.css','utf8');
assert.match(html,/<div class="touch-controls"[^>]*\shidden>/);
assert.match(css,/\.touch-controls\[hidden\]\s*\{\s*display:\s*none\s*;/);
assert.match(html,/id="pauseButton"/);
const listeners={},elements={},noop=()=>{};
const element=id=>elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},
 addEventListener:noop,getContext:()=>new Proxy({}, {get:()=>noop})};
const env={document:{getElementById:element},window:{addEventListener:(type,fn)=>listeners[type]=fn},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert,listeners};
const tests=`
 const key=(type,code)=>listeners[type]({code,preventDefault(){},repeat:false});
 resetGame();enemies=[];
 const start=player.x;key('keydown','ArrowRight');update();key('keyup','ArrowRight');
 assert.ok(player.x>start);
 key('keydown','KeyA');assert.equal(keys.left,true);key('keyup','KeyA');assert.equal(keys.left,false);
 Object.assign(player,{x:105,y:453-player.h,vx:0,vy:0,onGround:true});
 key('keydown','Space');assert.equal(player.vy,-player.jump);
 projectiles=[];player.attackCooldown=0;key('keydown','KeyJ');assert.equal(projectiles.length,1);
 key('keydown','Escape');assert.equal(paused,true);key('keydown','Escape');assert.equal(paused,false);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
console.log('On-screen controls hidden; keyboard movement, jump, attack and pause verified.');
