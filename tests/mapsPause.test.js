// Run with: node tests/mapsPause.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const handlers = {}, elements = {}, noop = () => {};
const draws = [];
const context = new Proxy({drawImage: (image, ...args) => draws.push({src:image.src,args})}, {get: (o, p) => o[p] || noop});
const el = id => elements[id] ||= {children:[],classList:{add:noop,remove:noop,toggle:noop},
 addEventListener:(event,fn)=>{handlers[id+':'+event]=fn;},getContext:()=>context};
const env = {document:{getElementById:el},window:{addEventListener:noop},
 Image:class {constructor(){this.complete=true;this.naturalWidth=1692;this.naturalHeight=929;}},
 requestAnimationFrame:noop,assert,handlers,draws};
const tests = `
 assert.equal(firstScene.image.src,'уровень_high.png?v=1');
 assert.equal(secondScene.image.src,'уровень2-high.png?v=1');
 assert.equal(thirdScene.image.src,'уровень3-high.png?v=1');
 assert.equal(fourthScene.image.src,'уровень4-high.png?v=1');
 assert.equal(totalCollectibles,84);
 // Every 2× source image is drawn at world size, keeping the platforms aligned.
 const images=['уровень_high.png?v=1','уровень2-high.png?v=1','уровень3-high.png?v=1',
  'уровень4-high.png?v=1','уровень5-high.png?v=1','sprites/level6_map-high.png?v=1','карта2.png?v=2','уровень8.png'];
 for (let i=0;i<scenes.length;i++) {
  setScene(scenes[i]);draws.length=0;draw();
  assert.equal(draws[0].src,images[i]);
  assert.equal(draws[0].args.join(','),[0,0,scenes[i].width ?? W,scenes[i].height ?? H].join(','));
 }
 setScene(firstScene);
 // A real click freezes and then resumes the game without resetting progress.
 resetGame();coinCount=2;lives=2;const previousScene=currentScene;
 handlers['pauseButton:click']();assert.equal(paused,true);
 const oldFrame=frame,oldX=player.x;keys.right=true;update();
 assert.equal(frame,oldFrame);assert.equal(player.x,oldX);
 handlers['pauseButton:click']();assert.equal(paused,false);update();
 assert.ok(frame>oldFrame);assert.ok(player.x>oldX);
 assert.equal(coinCount,2);assert.equal(lives,2);assert.equal(currentScene,previousScene);
`;
vm.runInNewContext(fs.readFileSync('game.js','utf8')+'\n'+tests,env);
const html=fs.readFileSync('index.html','utf8');
assert.match(html,/<button class="pause-button" id="pauseButton" type="button" aria-label="Пауза"><img src="pause\.png" alt="" \/><\/button>/);
assert.ok(html.includes('styles.css?v=7'));assert.ok(html.includes('game.js?v=73'));
// The visible image is 60% in each dimension; the larger button remains easy to tap.
const css=fs.readFileSync('styles.css','utf8');
assert.match(css,/\.pause-button img\s*\{[^}]*width:\s*60%;[^}]*height:\s*60%;/s);
assert.match(css,/\.pause-button\s*\{[^}]*width:\s*clamp\(58px,\s*7vw,\s*82px\)/s);
for(const [name,width,height] of [['уровень_high.png',3386,1858],
 ['уровень2-high.png',3384,1860],['уровень3-high.png',3384,1860],
 ['уровень4-high.png',3384,1858],['уровень5-high.png',3384,1858],
 ['уровень6_босс-high.png',3384,1858],['sprites/level6_map-high.png',3384,1858],
 ['карта2.png',3960,941],['уровень8.png',1024,1536],['pause.png',116,96]]) {
 const data=fs.readFileSync(name);assert.equal(data.readUInt32BE(16),width);assert.equal(data.readUInt32BE(20),height);
}
console.log('Updated level maps and image-based pause button verified.');
