// Run with: node tests/movingPlatforms.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const draws = [];
const noop = () => {};
const context = new Proxy({drawImage: (image,...args) => draws.push({src:image.src,args})}, {get: (obj, prop) => obj[prop] || noop});
const el = () => ({children: [],classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,getContext:()=>context});
const elements={};
const env={document:{getElementById:id=>elements[id] ||= el()},window:{addEventListener:noop},
  Image:class {constructor(){this.complete=true;this.naturalWidth=2060;this.naturalHeight=417;}},
  requestAnimationFrame:noop,assert,draws};
const tests=`
  resetGame();setScene(thirdScene);
  const movers=thirdScene.platforms.filter(p=>p.moving);
  assert.equal(movers.length,4);
  assert.equal(thirdScene.bridges.find(b=>b.id==='centerBridge'), movers.find(p=>p.id==='centerBridge'));
  assert.equal(thirdScene.bridges.find(b=>b.id==='rightBridge'), movers.find(p=>p.id==='rightBridge'));
  // All four lifts reverse at their limits without passing them.
  for(const p of movers){
    setScene(thirdScene);enemies=[];let minSeen=p.y,maxSeen=p.y;
    const ticks=Math.ceil(2*(p.maxY-p.minY)/p.speed)+10;
    for(let i=0;i<ticks;i++){
      update();
      assert.ok(p.y>=p.minY&&p.y<=p.maxY);
      minSeen=Math.min(minSeen,p.y);maxSeen=Math.max(maxSeen,p.y);
    }
    assert.equal(minSeen,p.minY);assert.equal(maxSeen,p.maxY);
  }
  // Standing passengers are carried smoothly in both directions.
  for(const p of movers){
    setScene(thirdScene);enemies=[];platforms=[p];
    // Isolate lift transport from the separate spike-damage mechanic.
    Object.assign(player,{x:p.x+5,y:p.y-player.h,vy:0,vx:0,onGround:true,invincible:10000});
    let up=false,down=false;
    const ticks=Math.ceil(2*(p.maxY-p.minY)/p.speed)+10;
    for(let i=0;i<ticks;i++){
      const before=p.y;update();
      assert.ok(Math.abs(player.y+player.h-p.y)<1e-7,p.id);
      assert.equal(player.onGround,true,p.id);
      up ||= p.y<before;down ||= p.y>before;
    }
    assert.equal(up,true,p.id);assert.equal(down,true,p.id);
  }
  setScene(thirdScene);const p=movers[0];platforms=[p];enemies=[];
  Object.assign(player,{x:p.x+5,y:p.y-player.h,vy:0,vx:0,onGround:true});
  const originalY=p.y;paused=true;update();assert.equal(p.y,originalY);paused=false;
  // Jumping detaches the rider; walking off no longer carries the player.
  jump();const jumpY=player.y;update();assert.ok(player.y<jumpY);assert.equal(player.onGround,false);
  Object.assign(player,{x:p.x+p.w+1,y:p.y-player.h,vy:0,vx:0,onGround:true});
  const beforeBottom=player.y+player.h;update();assert.equal(player.onGround,false);
  assert.ok(player.y+player.h>beforeBottom);
  // A rising lift catches someone falling onto it, but not someone below it.
  p.y=380;p.previousY=380;p.dir=-1;
  Object.assign(player,{x:p.x+5,y:p.y-player.h-0.4,vy:0,vx:0,onGround:false});
  update();assert.equal(player.onGround,true);assert.ok(Math.abs(player.y+player.h-p.y)<1e-7);
  p.y=380;p.previousY=380;p.dir=-1;
  Object.assign(player,{x:p.x+5,y:p.y-player.h+1,vy:0,vx:0,onGround:false});
  update();assert.equal(player.onGround,false);
  // Drop-through still works on the two lift-like bridges at their current height.
  setScene(thirdScene);
  for(const id of ['centerBridge','rightBridge']){
    const lift=platforms.find(q=>q.id===id);
    Object.assign(player,{x:lift.x+5,y:lift.y-player.h,vy:0,vx:0,onGround:true});
    assert.equal(dropThroughBridge(),true);update();
    assert.equal(player.onGround,false);assert.ok(player.y+player.h>lift.y);
  }
  // In the complete scene the second lift must carry a rider to the lower grassy island.
  for (const offset of [2, 16, 28]) {
    setScene(thirdScene); enemies=[];
    const lift=platforms.find(q=>q.id==='centerBridge');
    const lower=platforms.find(q=>q.id==='bottomCoin1');
    assert.equal(lift.maxY,lower.y);
    Object.assign(player,{x:lift.x+offset,y:lift.y-player.h,vy:0,vx:0,onGround:true});
    let detached=false;
    for(let i=0;i<500&&lift.y<lift.maxY;i++){
      update();
      if (!player.onGround || Math.abs(player.y+player.h-lift.y)>0.01) {detached=true; break;}
    }
    assert.equal(detached,false, 'rider detached, offset='+offset+' lift='+lift.y+' feet='+(player.y+player.h));
    assert.equal(lift.y,lower.y);assert.equal(lives,3);
    keys.right=true;
    for(let i=0;i<30&&player.x<lift.x+lift.w;i++)update();
    keys.right=false;
    for(let i=0;i<35;i++)update();
    assert.ok(player.x>=lift.x+lift.w && player.x<lower.x+lower.w);
    assert.equal(player.onGround,true);
    assert.equal(player.y+player.h,lower.y);
  }

  // The scene draws exactly four sprites and returning resets lift positions.
  setScene(thirdScene);draws.length=0;draw();
  assert.equal(draws.filter(d=>d.src==='sprites/platform.png').length,4);
  const spriteDraw=draws.find(d=>d.src==='sprites/platform.png');
  assert.equal(spriteDraw.args[0],movers[0].x);assert.equal(spriteDraw.args[1],movers[0].y);
  for(let i=0;i<20;i++)update();
  assert.notEqual(movers[0].y,movers[0].startY);
  setScene(firstScene);setScene(thirdScene);
  for(const lift of movers)assert.equal(lift.y,lift.startY);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
console.log('Moving platforms: bounds, rider transport, jumping, drops, pause and rendering verified.');
