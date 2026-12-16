// Run with: node tests/altShoot.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const listeners={},elements={},noop=()=>{};
const element=id=>elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},
 addEventListener:noop,getContext:()=>new Proxy({}, {get:()=>noop})};
const env={document:{getElementById:element},window:{addEventListener:(type,fn)=>listeners[type]=fn},
 Image:class{constructor(){this.complete=false;}},requestAnimationFrame:noop,assert,listeners};
const checks=`
 function press(code,repeat=false){let prevented=false;
  listeners.keydown({code,repeat,preventDefault(){prevented=true;}});return prevented;}
 resetGame();enemies=[];projectiles=[];
 player.facing=1;assert.ok(press('AltLeft'));assert.equal(projectiles.length,1);
 assert.equal(projectiles[0].vx,11);assert.equal(player.attackTimer,24);
 assert.ok(press('AltLeft'));assert.equal(projectiles.length,1,'cooldown is preserved');
 player.attackCooldown=0;player.facing=-1;
 assert.ok(press('AltRight'));assert.equal(projectiles.length,2);assert.equal(projectiles[1].vx,-11);
 player.attackCooldown=0;paused=true;assert.ok(press('AltLeft'));assert.equal(projectiles.length,2);
 paused=false;ended=true;assert.ok(press('AltRight'));assert.equal(projectiles.length,2);
 ended=false;
 for(const code of ['KeyJ','KeyX','KeyF']){
  player.attackCooldown=0;const count=projectiles.length;assert.ok(press(code));
  assert.equal(projectiles.length,count+1,code+' still fires');
 }
 press('ArrowRight');assert.equal(keys.right,true);
 listeners.keyup({code:'ArrowRight'});assert.equal(keys.right,false);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+checks,env);
console.log('Alt shooting: both keys, facing, cooldown, pause, existing controls verified.');
