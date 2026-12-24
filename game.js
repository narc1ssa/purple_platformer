const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const levelImage = new Image();
levelImage.src = "уровень_high.png?v=1";
const level2Image = new Image();
level2Image.src = "уровень2-high.png?v=1";
const level3Image = new Image();
level3Image.src = "уровень3-high.png?v=1";
const level4Image = new Image();
level4Image.src = "уровень4-high.png?v=1";
const level5Image = new Image();
level5Image.src = "уровень5-high.png?v=1";
const level6Image = new Image();
level6Image.src = "sprites/level6_map-high.png?v=1";
const roboImage = new Image();
roboImage.src = "карта2.png?v=2";
const level8Image = new Image();
level8Image.src = "уровень8.png";
const level8BallImages = ["level8_ball_background", "level8_ball_chain", "level8_spiked_ball"].map(name => {
  const img = new Image();
  img.src = `sprites/${name}.png`;
  return img;
});
const level8ArrowFrames = ["стрелка_вкл.png", "стрелка_выкл.png"].map(name => {
  const img = new Image();
  img.src = `sprites_icons/${name}`;
  return img;
});

// Кадры нарезаны из листов скриптом tools/slice_sprites.py в папку sprites/.
// hero: sprites_hero.png -> run (7), attack (7), idle (6)
// hero ladder: sprites_hero_ladder.webp -> up/down (8), idle (4)
// mob1: sprites_mob1.png -> idle/walk/squash/jump/hurt (по 6, синий слайм)
// mob2: sprites_mob2.png -> idle/walk/squash/expr/hurt (по 6, розовый слайм)
// mob3: sprites_mob3.png -> idle/walk/hurt (по 6), jump (7)
// mob4: sprites_mob4.png -> idle/left/back/right (по 6)
// mob5/mob6/mob7 и blood-предметы: отдельные кадры из файлов пятого уровня
// coin: готовые кадры sprites_icons/coin1..11.png
// star: sprites_star.png -> 32 кадра звезды
// foam: прозрачные кадры пены для водяных и лавовых водопадов
function loadFrames(prefix, count, version = "") {
  const frames = [];
  for (let i = 0; i < count; i++) {
    const img = new Image();
    img.src = `sprites/${prefix}_${i}.png${version}`;
    frames.push(img);
  }
  return frames;
}

function loadMobFrames(prefix, anims) {
  const set = {};
  anims.forEach(anim => { set[anim] = loadFrames(`${prefix}_${anim}`, 6); });
  return set;
}

const heroFrames = {
  run: loadFrames("hero_run", 7, "?v=2"),
  attack: loadFrames("hero_attack", 7, "?v=2"),
  idle: loadFrames("hero_idle", 6, "?v=2"),
  ladderUp: loadFrames("hero_ladder_up", 8),
  ladderDown: loadFrames("hero_ladder_down", 8),
  ladderIdle: loadFrames("hero_ladder_idle", 4)
};

const mobFrames = {
  mob1: loadMobFrames("mob1", ["idle", "walk", "squash", "jump", "hurt"]),
  mob2: loadMobFrames("mob2", ["idle", "walk", "squash", "expr", "hurt"]),
  mob3: {
    idle: loadFrames("mob3_idle", 6),
    walk: loadFrames("mob3_walk", 6),
    jump: loadFrames("mob3_jump", 7),
    hurt: loadFrames("mob3_hurt", 6)
  },
  mob4: loadMobFrames("mob4", ["idle", "left", "back", "right"]),
  mob5: loadMobFrames("mob5", ["left", "right"]),
  mob6: { idle: loadFrames("mob6_idle", 7), walk: loadFrames("mob6_walk", 7), hurt: loadFrames("mob6_hurt", 7) },
  mob7: { idle: loadFrames("mob7_idle", 8), walk: loadFrames("mob7_walk", 8), hurt: loadFrames("mob7_hurt", 8) },
  robot2: { walk: loadFrames("robot2_walk", 8) },
  robot1: { left: loadFrames("robot1_left", 9), right: loadFrames("robot1_right", 9), death: loadFrames("robot1_death", 9) },
  boss: { walk: loadFrames("boss_walk", 8), idle: loadFrames("boss_idle", 4), open: loadFrames("boss_open", 6) }
};

const level8LiquidFrames = loadFrames("level8_liquid", 9);
const level8FanFrames = loadFrames("level8_fan", 10);
const level8GearFrames = loadFrames("level8_gear", 12);
const level8Figure3Frames = loadFrames("level8_figure3", 8);
const level8ClawBackgrounds = loadFrames("level8_claw_bg", 2);
const level8LaserOffFrames = loadFrames("level8_laser_off", 4);
const level8FigureFrames = loadFrames("level8_figure", 15);
const level8Figure2Frames = loadFrames("level8_figure2", 18);
const roboGateFrames = loadFrames("robo_gate", 11);
const roboSpringFrames = loadFrames("robo_spring", 8);
const roboChainFrames = loadFrames("robo_chain", 3);
const roboCoinFrames = loadFrames("robo_coin", 22);
const roboStarFrames = loadFrames("robo_star", 24);
const bossBallFrames = loadFrames("boss_ball", 3);
const starFrames = loadFrames("star", 32);
const bloodStarFrames = loadFrames("star_blood", 24);
const bloodCoinFrames = loadFrames("coin_blood", 16);
const foamFrames = loadFrames("foam", 2);
const lavaFoamFrames = ["пена3.png", "пена4.png"].map(src => {
  const img = new Image();
  img.src = src;
  return img;
});
const healthPickupFrames = loadFrames("heart", 32);
const platformImage = new Image();
platformImage.src = "sprites/platform.png";
const level8ElevatorImages = ["level8_elevator_background", "level8_elevator_chain", "level8_elevator"].map(name => {
  const img = new Image();
  img.src = `sprites/${name}.png`;
  return img;
});
function level8ElevatorReady() {
  return level8ElevatorImages.every(img => img.complete && img.naturalWidth > 0);
}

const coinFrames = Array.from({ length: 11 }, (_, i) => {
  const img = new Image();
  img.src = `sprites_icons/coin${i + 1}.png`;
  return img;
});

const W = 1693;
const H = 929;

// Границы белых прямоугольников из «платформы.png» (координаты 1693×929).
// Верхние границы платформ; боковые грани каменных островков задаются отдельно.
let platforms = [
  { id: "start", x: 0, y: 453, w: 272 },
  { id: "leftBridge", x: 270, y: 472, w: 182 },
  { id: "main", x: 452, y: 469, w: 431 },
  { id: "crate", x: 651, y: 403, w: 62 },
  { id: "upperLeft", x: 646, y: 249, w: 135 },
  { id: "upperMiddle", x: 890, y: 232, w: 163 },
  { id: "upperRight", x: 1090, y: 236, w: 143 },
  { id: "upperStep", x: 1293, y: 322, w: 109 },
  { id: "finish", x: 1502, y: 372, w: 191 },
  { id: "middleStep", x: 879, y: 402, w: 126 },
  { id: "rightStep", x: 1179, y: 449, w: 109 },
  { id: "center", x: 994, y: 537, w: 320 },
  { id: "rightBridge", x: 1314, y: 543, w: 196 },
  { id: "rightBridgeLedge", x: 1500, y: 546, w: 152 },
  { id: "waterfallStep", x: 879, y: 560, w: 63 },
  { id: "leftUpperStep", x: 483, y: 609, w: 74 },
  { id: "leftLowerStep", x: 426, y: 668, w: 84 },
  { id: "leftLedge", x: 0, y: 691, w: 193 },
  { id: "rightLedge", x: 1617, y: 709, w: 76 },
  { id: "lowerRight", x: 1217, y: 762, w: 274 },
  { id: "lowerMiddle", x: 665, y: 779, w: 91 },
  { id: "lowerIsland", x: 1100, y: 780, w: 89 },
  { id: "rightLowerStep", x: 1501, y: 799, w: 98 }
];

// Мосты — отдельные опоры: вниз + пробел не проваливает соседнюю землю.
let bridges = [
  platforms.find(p => p.id === "leftBridge"),
  platforms.find(p => p.id === "rightBridge")
];

let collectibles = [
  { x: 515, y: 363, collected: false, kind: "coin" },
  { x: 575, y: 363, collected: false, kind: "coin" },
  { x: 630, y: 363, collected: false, kind: "coin" },
  { x: 961, y: 150, collected: false, kind: "coin" },
  { x: 1018, y: 150, collected: false, kind: "coin" },
  { x: 1075, y: 150, collected: false, kind: "coin" },
  { x: 1400, y: 385, collected: false, kind: "star" },
  { x: 1230, y: 665, collected: false, kind: "coin" },
  { x: 1568, y: 665, collected: false, kind: "coin" },
  // Звезда над маленьким нижним островком.
  { x: 710, y: 735, collected: false, kind: "star" }
];

const player = {
  x: 105,
  y: 371,
  w: 64,
  h: 82,
  vx: 0,
  vy: 0,
  speed: 6.2,
  jump: 17,
  onGround: false,
  climbing: null,
  climbDirection: 0,
  climbFrame: 0,
  ladderGrabBlocked: false,
  vineJumping: false,
  vineAutoHold: false,
  vineGrabBlocks: [],
  grabbedBy: null,
  grabBlockedChain: null,
  facing: 1,
  invincible: 0,
  attackTimer: 0,
  attackCooldown: 0,
  spawnX: 105,
  spawnY: 371
};

// Враги патрулируют платформы: mob1 — синий слайм, mob2 — розовый слайм.
// Каждый враг патрулирует только назначенную отмеченную платформу.
let enemyDefs = [
  { kind: "mob1", platformId: "main", startX: 700, dir: -1, speed: 1.4 },
  { kind: "mob2", platformId: "center", startX: 1100, dir: 1, speed: 1.2 },
  { kind: "mob1", platformId: "rightBridge", startX: 1450, dir: -1, speed: 1.5 }
];


// Верхние границы белых прямоугольников из «уровень2_платформы.png».
// Ящик оставлен отдельной односторонней опорой: на него можно запрыгнуть.
const secondPlatforms = [
  { id: "start", x: 0, y: 378, w: 172 },
  { id: "leftBridge", x: 166, y: 419, w: 233 },
  { id: "leftIsland", x: 330, y: 450, w: 157 },
  { id: "upperLeft", x: 463, y: 337, w: 135 },
  { id: "upperMiddle", x: 672, y: 267, w: 103 },
  { id: "centerLow", x: 571, y: 532, w: 218 },
  { id: "center", x: 789, y: 469, w: 227 },
  { id: "crate", x: 952, y: 405, w: 62 },
  { id: "upperRight", x: 930, y: 277, w: 159 },
  { id: "rightBridge", x: 1013, y: 509, w: 125 },
  { id: "rightIsland", x: 1131, y: 463, w: 168 },
  { id: "mushroom", x: 1317, y: 365, w: 106 },
  { id: "rightStep", x: 1290, y: 550, w: 98 },
  { id: "finish", x: 1473, y: 452, w: 219 },
  { id: "leftLedge", x: 72, y: 573, w: 166 },
  { id: "waterfallLedge", x: 304, y: 569, w: 57 },
  { id: "lowerLeftLedge", x: 0, y: 710, w: 80 },
  { id: "lowerLeft", x: 372, y: 777, w: 97 },
  { id: "lowerMiddle", x: 662, y: 791, w: 98 },
  // Соседние нижние островки образуют одну ровную поверхность для ходьбы.
  { id: "lowerRight", x: 1000, y: 763, w: 139 },
  { id: "lowerRight2", x: 1139, y: 763, w: 140 },
  { id: "rightLedge", x: 1491, y: 679, w: 201 }
];
const secondBridges = [
  secondPlatforms.find(p => p.id === "leftBridge"),
  secondPlatforms.find(p => p.id === "rightBridge")
];
const secondCollectibles = [
  { x: 250, y: 340, collected: false, kind: "coin" },
  { x: 310, y: 340, collected: false, kind: "coin" },
  { x: 640, y: 435, collected: false, kind: "coin" },
  { x: 700, y: 435, collected: false, kind: "coin" },
  { x: 1005, y: 190, collected: false, kind: "star" },
  { x: 1365, y: 270, collected: false, kind: "coin" },
  // Нижние островки: по монете над каждым маленьким и звезда над большим.
  { x: 420, y: 730, collected: false, kind: "coin" },
  { x: 710, y: 735, collected: false, kind: "coin" },
  { x: 1140, y: 705, collected: false, kind: "star" }
];
const secondEnemyDefs = [
  { kind: "mob2", platformId: "centerLow", startX: 680, dir: -1, speed: 1.2 },
  { kind: "mob1", platformId: "rightIsland", startX: 1185, dir: -1, speed: 1.4 }
];
const secondWaterfalls = [
  { x: 180, y: 690, phase: 0 },
  { x: 825, y: 700, phase: 1 },
  { x: 1340, y: 690, phase: 0 }
];


// Верхние границы белых прямоугольников из «уровень3_платформы.png».
// Ящики остаются односторонними опорами, а движущиеся платформы сохраняют свои маршруты.
const thirdPlatforms = [
  { id: "start", x: 0, y: 394, w: 227 },
  { id: "leftBridge", x: 225, y: 404, w: 98 },
  { id: "leftStep", x: 321, y: 400, w: 61 },
  { id: "leftUpper", x: 331, y: 315, w: 112 },
  { id: "flowerIsland", x: 439, y: 329, w: 79 },
  { id: "highLeft", x: 520, y: 162, w: 112 },
  { id: "upperMiddle", x: 654, y: 245, w: 143 },
  { id: "crystalIsland", x: 770, y: 284, w: 138 },
  { id: "upperBridge", x: 906, y: 279, w: 98 },
  { id: "upperTall", x: 996, y: 203, w: 135 },
  { id: "upperRight", x: 1092, y: 282, w: 168 },
  { id: "upperCrate", x: 1134, y: 238, w: 44 },
  { id: "rightUpperStep", x: 1385, y: 292, w: 84 },
  { id: "finish", x: 1510, y: 289, w: 165 },
  { id: "rightHighStep", x: 1639, y: 358, w: 53 },
  { id: "center", x: 613, y: 452, w: 248 },
  { id: "centerCrate", x: 718, y: 362, w: 48 },
  { id: "waterfallPlatform", x: 526, y: 379, w: 116, moving: true, minY: 315, maxY: 452, startY: 379, startDir: -1, speed: 0.9, dir: -1 },
  { id: "centerBridge", x: 850, y: 490, w: 96, moving: true, minY: 452, maxY: 824, startY: 490, startDir: 1, speed: 0.8, dir: 1 },
  { id: "middlePlatform", x: 1031, y: 401, w: 93, moving: true, minY: 282, maxY: 550, startY: 401, startDir: -1, speed: 1, dir: -1 },
  { id: "centerLow", x: 923, y: 550, w: 190 },
  { id: "rightIsland", x: 1125, y: 490, w: 140 },
  { id: "rightBridge", x: 1258, y: 478, w: 108, moving: true, minY: 449, maxY: 665, startY: 478, startDir: 1, speed: 0.9, dir: 1 },
  { id: "rightLedge", x: 1401, y: 449, w: 248 },
  { id: "leftLedge", x: 57, y: 519, w: 127 },
  { id: "waterfallLeft", x: 250, y: 527, w: 63 },
  { id: "lowerBridge", x: 344, y: 598, w: 114 },
  { id: "lowerLeftStep", x: 284, y: 610, w: 68 },
  { id: "lowerIsland", x: 450, y: 571, w: 100 },
  { id: "bottomLeft", x: 316, y: 739, w: 146 },
  { id: "bottomSlime", x: 459, y: 758, w: 101 },
  { id: "bottomWaterfall", x: 831, y: 746, w: 80 },
  { id: "bottomCenter", x: 732, y: 822, w: 123 },
  { id: "bottomCoin1", x: 892, y: 824, w: 90 },
  { id: "bottomCoin2", x: 1021, y: 805, w: 68 },
  { id: "bottomStep", x: 1096, y: 744, w: 85 },
  { id: "bottomRightStep", x: 1203, y: 798, w: 71 },
  { id: "bottomRightBridge", x: 1274, y: 822, w: 177 },
  { id: "rightLower", x: 1253, y: 665, w: 239 },
  { id: "rightBottom", x: 1466, y: 734, w: 226 },
  { id: "rightCrate", x: 1540, y: 675, w: 50 },
  { id: "leftBottomLedge", x: 0, y: 640, w: 132 }
];
const thirdBridges = [
  thirdPlatforms.find(p => p.id === "leftBridge"),
  thirdPlatforms.find(p => p.id === "upperBridge"),
  thirdPlatforms.find(p => p.id === "centerBridge"),
  thirdPlatforms.find(p => p.id === "rightBridge"),
  thirdPlatforms.find(p => p.id === "lowerBridge"),
  thirdPlatforms.find(p => p.id === "bottomRightBridge")
];
const thirdWaterfalls = [
  { x: 160, y: 705, w: 130, h: 70, phase: 0 },
  { x: 505, y: 490, w: 140, h: 70, phase: 1 },
  { x: 1230, y: 555, w: 120, h: 70, phase: 0 }
];

const firstScene = { image: levelImage, platforms, bridges, collectibles, enemyDefs,
  spawnX: 105, spawnY: 371, waterLeft: 187, waterRight: 1501 };
const secondScene = { image: level2Image, platforms: secondPlatforms,
  bridges: secondBridges, collectibles: secondCollectibles, enemyDefs: secondEnemyDefs,
  waterfalls: secondWaterfalls, spawnX: 45, spawnY: 275, waterLeft: 200, waterRight: 1490 };
// Монеты, звезда и враги существуют как игровые объекты поверх чистой карты.
const thirdCollectibles = [
  ...[[338, 271], [374, 271], [810, 185], [844, 185], [876, 185],
      [1436, 218], [1469, 218], [1501, 218], [1010, 454], [1010, 498],
      [1290, 443], [1335, 443], [948, 788], [997, 777], [1507, 612], [1566, 637]]
    .map(([x, y]) => ({ x, y, kind: "coin", collected: false })),
  { x: 1592, y: 162, kind: "star", collected: false }
];
// Враги патрулируют только свои травяные островки.
const thirdEnemyDefs = [
  { kind: "mob1", platformId: "bottomSlime", startX: 480, dir: -1, speed: 1.1 },
  { kind: "mob2", platformId: "rightIsland", startX: 1160, dir: -1, speed: 1.2 },
  { kind: "mob2", platformId: "rightLedge", startX: 1450, dir: 1, speed: 1.2 },
  { kind: "mob3", platformId: "center", startX: 680, dir: 1, speed: 1.1, w: 96, h: 70, visualHeight: 74 }
];

// Шипы, обращённые вниз, отмечены отдельно и не наносят урон.
const thirdSpikes = [
  { x: 1024, y: 334, w: 194, h: 28, orientation: "down" }, // нижняя сторона верхнего острова
  { x: 985, y: 615, w: 120, h: 26, orientation: "down" }, // нижняя сторона центрального острова
  { x: 1281, y: 624, w: 62, h: 24 }, // верхний край правого нижнего острова
  { x: 1320, y: 735, w: 96, h: 28, orientation: "down" }, // нижняя сторона правого острова
  { x: 1483, y: 694, w: 58, h: 27 }, // слева от нижнего ящика
  { x: 1587, y: 694, w: 58, h: 27 } // справа от нижнего ящика
];
// Видимые лестницы соединяют соседние травяные поверхности.
const thirdLadders = [
  { x: 1488, top: 289, bottom: 449 },
  { x: 1385, top: 449, bottom: 665 }
];
const thirdScene = { image: level3Image, platforms: thirdPlatforms,
  bridges: thirdBridges, collectibles: thirdCollectibles, enemyDefs: thirdEnemyDefs,
  healthPickups: [{x: 390, y: 690, collected: false}],
  ladders: thirdLadders, spikes: thirdSpikes, waterfalls: thirdWaterfalls,
  spawnX: 65, spawnY: 296, waterLeft: 165, waterRight: 1475, waterY: 850 };
// Четвёртый участок: поверхности нанесены по видимым островам, мостам и ящикам.
// Верхние границы белых прямоугольников из «уровень4_платформы.png».
// Ящики сохранены отдельными односторонними опорами.
const fourthPlatforms = [
  { id: "start", x: 0, y: 400, w: 278 },
  { id: "startBridge", x: 270, y: 416, w: 191 },
  { id: "highLeft", x: 449, y: 302, w: 111 },
  { id: "highConnector", x: 552, y: 335, w: 66 },
  { id: "highMain", x: 617, y: 340, w: 214 },
  { id: "highCrate", x: 660, y: 277, w: 52 },
  { id: "highSpikes", x: 828, y: 373, w: 122 },
  { id: "upperIsland", x: 927, y: 263, w: 170 },
  { id: "starIsland", x: 1103, y: 203, w: 106 },
  { id: "midRight", x: 1189, y: 370, w: 139 },
  { id: "finishBridge", x: 1328, y: 377, w: 72 },
  { id: "finish", x: 1400, y: 369, w: 292 },
  { id: "flagLedge", x: 1569, y: 207, w: 123 },
  { id: "leftLower", x: 405, y: 534, w: 227 },
  { id: "lowerBridge", x: 632, y: 541, w: 60 },
  { id: "lowerCenter", x: 685, y: 564, w: 294 },
  { id: "lowerCrate", x: 696, y: 505, w: 65 },
  { id: "rightLower", x: 1259, y: 572, w: 323 },
  { id: "rightLedge", x: 1582, y: 599, w: 110 },
  { id: "midStep", x: 1123, y: 453, w: 68 },
  { id: "crusherTop", x: 1046, y: 598, w: 75 },
  { id: "leftStep", x: 164, y: 678, w: 181 },
  { id: "leftBottom", x: 0, y: 740, w: 208 },
  { id: "lowLeft", x: 488, y: 783, w: 104 },
  { id: "woodStep", x: 588, y: 751, w: 108 },
  { id: "lowSpikes1", x: 749, y: 793, w: 137 },
  { id: "lowIsland", x: 987, y: 773, w: 79 },
  { id: "lowSpikes2", x: 1116, y: 796, w: 101 },
  { id: "rightStep", x: 1333, y: 706, w: 61 },
  { id: "rightBottom", x: 1372, y: 750, w: 103 },
  { id: "bottomBridge", x: 1471, y: 794, w: 111 }
];
const fourthBridges = ["startBridge", "highConnector", "lowerBridge", "finishBridge", "bottomBridge"]
  .map(id => fourthPlatforms.find(p => p.id === id));

const fourthCollectibles = [
  ...[[524,260],[575,260],[626,260],[970,215],[1022,215],[1073,215],
      [1236,327],[1290,327],[1325,519],[1371,519],[1028,725]]
    .map(([x,y]) => ({x,y,kind:"coin",collected:false})),
  { x: 1130, y: 120, kind: "star", collected: false }
];
const fourthEnemyDefs = [
  { kind: "mob4", platformId: "highMain", startX: 735, dir: -1, speed: 1.1, w: 96, h: 70, visualHeight: 74 },
  { kind: "mob3", platformId: "leftLower", startX: 500, dir: 1, speed: 1.1, w: 96, h: 70, visualHeight: 74 }
];
const fourthSpikes = [
  { x: 836, y: 310, w: 105, h: 53 }, { x: 852, y: 426, w: 72, h: 49, orientation: "down" },
  { x: 977, y: 337, w: 93, h: 55, orientation: "down" },
  { x: 897, y: 510, w: 68, h: 49 }, { x: 722, y: 650, w: 162, h: 50, orientation: "down" },
  { x: 758, y: 743, w: 115, h: 35 }, { x: 1125, y: 748, w: 80, h: 31 },
  { x: 1255, y: 782, w: 98, h: 40 },
  { x: 1042, y: 565, w: 80, h: 98, kind: "crusher" } // каменный противник на цепи — не шипы
];
const fourthLadders = [
  { x: 285, top: 520, bottom: 678 },
  { x: 1500, top: 369, bottom: 572 },
  { x: 1425, top: 572, bottom: 750 }
];
const fourthScene = { image: level4Image, platforms: fourthPlatforms, bridges: fourthBridges,
  collectibles: fourthCollectibles, enemyDefs: fourthEnemyDefs, spikes: fourthSpikes,
  ladders: fourthLadders, enemyBottomOffset: 0, waterfalls: [{ x: 315, y: 724, w: 140, h: 85, phase: 0 }],
  portal: { x: 1540, y: 245, w: 70, h: 110 },
  exit: { x: 1605, platformId: "flagLedge" },
  spawnX: 65, spawnY: 318, waterLeft: 335, waterRight: 1370, waterY: 855 };
// Верхние границы белых прямоугольников из «уровень5_платформы.png».
// Ящики сохранены отдельными односторонними опорами.
const fifthPlatforms = [
  { id: "start", x: 0, y: 554, w: 214 },
  { id: "startMiddle", x: 210, y: 572, w: 65 },
  { id: "startStep", x: 275, y: 563, w: 75 },
  { id: "startCrate", x: 275, y: 515, w: 52 },
  { id: "middleLeft", x: 441, y: 568, w: 299 },
  { id: "leftMidIsland", x: 228, y: 427, w: 107 },
  { id: "leftLadderTop", x: 348, y: 405, w: 188 },
  { id: "highLeft", x: 151, y: 171, w: 296 },
  { id: "upperLeftCorner", x: 63, y: 111, w: 85 },
  { id: "upperLeftLow", x: 122, y: 253, w: 73 },
  { id: "topRock1", x: 413, y: 58, w: 65 },
  { id: "topRock2", x: 473, y: 33, w: 70 },
  { id: "highBridge", x: 449, y: 206, w: 154 },
  { id: "highStep", x: 601, y: 222, w: 64 },
  { id: "topSpikes", x: 533, y: 105, w: 80 },
  { id: "topMiddle", x: 685, y: 104, w: 196 },
  { id: "topSmall", x: 1010, y: 168, w: 54 },
  { id: "middleIsland", x: 650, y: 317, w: 158 },
  { id: "upperCenter", x: 867, y: 272, w: 315 },
  { id: "center", x: 759, y: 442, w: 271 },
  { id: "centerBridge", x: 1063, y: 475, w: 135 },
  { id: "bridgeStep", x: 1007, y: 483, w: 69 },
  { id: "midRight", x: 1194, y: 425, w: 184 },
  { id: "rightMiddle", x: 1243, y: 582, w: 257 },
  { id: "rightUpper", x: 1405, y: 374, w: 257 },
  { id: "upperSmall", x: 1251, y: 242, w: 71 },
  { id: "upperBridge", x: 1308, y: 233, w: 108 },
  { id: "finish", x: 1447, y: 190, w: 220 },
  { id: "highSpikeIsland", x: 1073, y: 86, w: 190 },
  { id: "highSpikeRight", x: 1260, y: 105, w: 72 },
  { id: "lowBoss", x: 706, y: 658, w: 278 },
  { id: "lowerMiddle", x: 1059, y: 649, w: 174 },
  { id: "lowerCrate", x: 1080, y: 585, w: 60 },
  { id: "lowerLeft", x: 0, y: 759, w: 122 },
  { id: "lowerLeftStep", x: 119, y: 771, w: 152 },
  { id: "bottomLadder", x: 498, y: 736, w: 139 },
  { id: "bottomMiddle", x: 869, y: 784, w: 85 },
  { id: "bottomRight", x: 1152, y: 773, w: 225 },
  { id: "bottomCrate", x: 1275, y: 715, w: 55 },
  { id: "rightBottom", x: 1436, y: 744, w: 83 },
  { id: "rightEdge", x: 1604, y: 526, w: 54 }
];
const fifthBridges = ["highBridge", "centerBridge", "upperBridge"]
  .map(id => fifthPlatforms.find(p => p.id === id));
const fifthLadders = [
  { x: 460, top: 405, bottom: 568 },
  { x: 560, top: 568, bottom: 736 },
  { x: 960, top: 272, bottom: 442 },
  { x: 1300, top: 425, bottom: 582 },
  { x: 1530, top: 190, bottom: 374 },
  { x: 765, top: 104, bottom: 190 }
];

const fifthCollectibles = [
  ...[[758,60],[801,67],[844,60],[290,130],[335,129],[380,129],
      [281,389],[323,375],[365,364],[1239,380],[1281,366]]
    .map(([x,y]) => ({x,y,kind:"coin",collected:false})),
  {x:1337,y:350,kind:"star",collected:false}
];
const fifthEnemyDefs = [
  {kind:"mob5",platformId:"upperCenter",startX:905,dir:1,speed:1.1,w:105,h:80,visualHeight:92},
  {kind:"mob5",platformId:"lowBoss",startX:770,dir:-1,speed:1.1,w:105,h:80,visualHeight:92},
  {kind:"mob7",platformId:"center",startX:835,dir:-1,speed:1.2,w:68,h:55,visualHeight:64},
  {kind:"mob6",platformId:"rightMiddle",startX:1360,dir:-1,speed:1.2,w:68,h:55,visualHeight:64}
];
const fifthSpikes = [
  {x:1060,y:232,w:62,h:30}, {x:1335,y:390,w:27,h:28},
  {x:930,y:620,w:48,h:33}, {x:535,y:76,w:70,h:23},
  {x:1080,y:50,w:225,h:29},
  {x:780,y:473,w:170,h:55,orientation:"down"}, {x:1000,y:304,w:35,h:48,orientation:"down"},
  {x:1280,y:620,w:175,h:60,orientation:"down"}
];
const fifthScene = {image:level5Image,platforms:fifthPlatforms,bridges:fifthBridges,
  collectibles:fifthCollectibles,enemyDefs:fifthEnemyDefs,spikes:fifthSpikes,
  ladders:fifthLadders,enemyBottomOffset:0,foamFrames:lavaFoamFrames,
  waterfalls:[
    {x:300,y:674,w:150,h:118,phase:0}, // левый водопад
    {x:940,y:754,w:150,h:118,phase:1}, // центральный водопад
    {x:1451,y:640,w:150,h:118,phase:0}, // правый: верхний каскад
    {x:1451,y:780,w:150,h:118,phase:1}  // правый: нижний каскад
  ],itemStyle:"blood",
  spawnX:65,spawnY:472,waterLeft:0,waterRight:1693,waterY:790};
// Арена босса: односторонние поверхности по рисунку карты.
const sixthPlatforms = [
  {id:"start",x:0,y:500,w:300},
  {id:"bridge",x:300,y:560,w:215},
  {id:"leftIsland",x:515,y:540,w:205},
  {id:"finish",x:775,y:530,w:918},
  {id:"upperLeft",x:330,y:350,w:195},
  {id:"upperMiddle",x:535,y:370,w:195},
  {id:"upperStep",x:755,y:285,w:140},
  {id:"lowerLeft",x:325,y:680,w:160},
  {id:"lowerSpikeLeft",x:120,y:750,w:230},
  {id:"lowerSpikeMiddle",x:460,y:785,w:500},
  {id:"hangingLeft",x:980,y:680,w:135},
  {id:"lowerSpikeRight",x:1130,y:775,w:205},
  {id:"hangingRight",x:1360,y:700,w:140},
  {id:"lowerRight",x:1480,y:790,w:140}
];
const sixthSpikes = [
  {x:150,y:700,w:180,h:48}, {x:470,y:725,w:490,h:57},
  {x:1135,y:715,w:190,h:58}, {x:1490,y:740,w:120,h:47},
  {x:985,y:700,w:125,h:50,orientation:"down"}, {x:1365,y:720,w:130,h:45,orientation:"down"}
];
const sixthCollectibles = [
  {x:563,y:327,kind:"coin",collected:false},
  {x:624,y:327,kind:"coin",collected:false},
  {x:696,y:321,kind:"star",collected:false}
];
const sixthEnemyDefs = [
  {kind:"boss",platformId:"finish",startX:1200,dir:-1,speed:1.9,w:112,h:96,visualHeight:112}
];
const sixthScene = {image:level6Image,platforms:sixthPlatforms,
  bridges:[{x:300,y:560,w:215}],collectibles:sixthCollectibles,enemyDefs:sixthEnemyDefs,
  spikes:sixthSpikes,foamFrames:lavaFoamFrames,
  waterfalls:[
    {x:600,y:685,w:150,h:118,phase:0}, // левый водопад
    {x:1160,y:416,w:150,h:118,phase:1} // лава у входа в логово
  ],itemStyle:"blood",requiresBossDefeated:true,
  spawnX:65,spawnY:418,waterLeft:300,waterRight:1693,waterY:825};
// Roboworld map is wider than the viewport. All coordinates below are measured
// on the supplied 3960×941 image and scaled uniformly to the game's height.
const roboScale = 929 / 941;
const roboRect = (id, x, y, w) => ({id, x:x*roboScale, y:y*roboScale, w:w*roboScale});
const roboPlatforms = [
  roboRect("start",0,563,328), roboRect("startStep",328,575,182),
  roboRect("leftHigh",105,291,358), roboRect("coinLeft",535,434,196),
  roboRect("starLeft",688,254,241), roboRect("upper1",1156,194,265),
  // The walkway over the ladder continues onto the factory tower at the same height.
  roboRect("upperFactory",1421,194,259),
  roboRect("spikeLeft",962,458,244), roboRect("springLeft",1206,476,474),
  roboRect("centerLeft",638,634,458),
  roboRect("bottomLeft",130,807,525), roboRect("bottomCenter",1007,813,313),
  roboRect("bottomFactory",1320,834,464),
  roboRect("mid1",1358,618,458), roboRect("midStep",1816,643,158),
  roboRect("upper2",1680,240,262), roboRect("upper3",1991,259,238),
  roboRect("spikeMiddle",1890,488,212), roboRect("springMiddle",2102,506,195),
  roboRect("upperBridge",2229,309,190), roboRect("starBridge",2419,309,221),
  roboRect("conveyor1",2294,526,454), roboRect("lower1",2340,727,242),
  roboRect("midRight",2656,368,241), roboRect("rightCenter",2745,554,300),
  roboRect("bottomRight",2745,731,415), roboRect("highRight",3126,282,252),
  roboRect("conveyor2",3122,510,461), roboRect("lowerRight",3192,715,374),
  roboRect("rightLadderStep",3075,591,51),
  roboRect("upperBridge2",3486,354,160), roboRect("spikeRight",3646,306,213),
  roboRect("finish",3545,650,415)
];
// Crates and barrels are one-way surfaces: their tops support the player, but
// their sides stay passable just like the crates on the previous maps.
const roboObjectTops = [
  ["upperCrate",118,210,104], ["upperRedBarrel",239,205,68], ["upperBlueBarrel",327,213,59],
  ["startCrate",325,502,83], ["startMetalCrate",414,520,70],
  ["centerBlueBarrel",855,555,47], ["centerRedBarrel",900,555,70],
  ["springCrate",1395,415,85],
  ["bottomBlueBarrel",1272,747,62], ["bottomRedBarrel",1343,745,69], ["bottomCrate",1428,750,97],
  ["factoryUpperCrate",1692,155,82], ["factoryUpperRedBarrel",1784,170,64],
  ["factoryUpperBlueBarrel",1858,176,54],
  ["rightMetalCrate",2734,519,69], ["rightRedBarrel",2810,474,62],
  ["rightBlueBarrel",2877,474,55], ["rightCrate",2937,487,80]
].map(([id,x,y,w]) => roboRect(id,x,y,w));
roboPlatforms.push(...roboObjectTops);
const roboCollectibles = [
  ...[[602,402],[663,402],[1217,163],[1281,163],[1438,586],[1500,586],
      [2079,225],[2145,225],[2463,682],[2529,682],[2730,340],[2792,340],[2856,340],
      [3312,484],[3378,484],[3446,484]].map(([x,y])=>({x:x*roboScale,y:y*roboScale,kind:"coin",collected:false})),
  ...[[816,194],[1100,374],[2004,414],[2507,255],[3747,240]]
      .map(([x,y])=>({x:x*roboScale,y:y*roboScale,kind:"star",collected:false}))
];
const roboEnemyDefs = [
  {kind:"robot1",platformId:"coinLeft",startX:575*roboScale,dir:1,speed:1.3},
  {kind:"robot1",platformId:"centerLeft",startX:850*roboScale,dir:-1,speed:1.5},
  {kind:"robot1",platformId:"mid1",startX:1600*roboScale,dir:1,speed:1.4},
  {kind:"robot1",platformId:"conveyor1",startX:2400*roboScale,dir:1,speed:1.6},
  {kind:"robot1",platformId:"conveyor2",startX:3280*roboScale,dir:-1,speed:1.5},
  {kind:"robot1",platformId:"finish",startX:3750*roboScale,dir:-1,speed:1.4}
];
const roboSpikes = [
  [1000,414,191,44],[1915,445,175,43],[2815,677,210,54],
  [3372,672,160,43],[3675,269,170,37]
].map(([x,y,w,h])=>({x:x*roboScale,y:y*roboScale,w:w*roboScale,h:h*roboScale}));
// Visible ladders, measured on the source image. The ladder over lava ends
// just above the hazard; its unsupported end remains climbable in either direction.
const roboLadders = [
  {id:"hangingLeft",x:1440*roboScale,top:194*roboScale,bottom:415*roboScale},
  {id:"factory",x:1590*roboScale,top:618*roboScale,bottom:834*roboScale},
  {id:"lava",x:2570*roboScale,top:727*roboScale,bottom:850*roboScale},
  {id:"towerUpper",x:3055*roboScale,top:405*roboScale,bottom:554*roboScale},
  {id:"towerLower",x:3055*roboScale,top:554*roboScale,bottom:731*roboScale},
  {id:"towerRight",x:3100*roboScale,top:282*roboScale,bottom:591*roboScale}
];
// Animated springs and chains replace the matching static drawings on the map.
// The frame canvases are 218×444, bottom-aligned. Each value is the top of
// the visible orange cap, so collisions follow the artwork at every pose.
const roboSpringFrameTops = [297,258,220,181,140,106,54,6];
const roboSprings = [
  {center:1323*roboScale, bottom:476*roboScale, width:105*roboScale},
  {center:2197*roboScale, bottom:506*roboScale, width:85*roboScale}
].map((spring, i) => ({...spring, id:`roboSpring${i+1}`, isSpring:true,
  x:spring.center-spring.width/2, w:spring.width, frameIndex:0, ticks:0,
  y:spring.bottom-(444-roboSpringFrameTops[0])*spring.width/218}));
roboPlatforms.push(...roboSprings);
const roboChains = [508,2380,3724].map(x=>({x:x*roboScale,top:50*roboScale,
  width:124*roboScale,offset:0,targetOffset:0}));
// Ворота совпадают с нарисованными на карте (координаты исходника 3960×941).
const roboGate = {x:3790*roboScale, y:414*roboScale, width:170*roboScale,
  height:238*roboScale, triggered:false, frameIndex:0, ticks:0};
const roboScene = {image:roboImage,width:3960*roboScale,platforms:roboPlatforms,
  bridges:[roboPlatforms.find(p=>p.id==="upperBridge"),roboPlatforms.find(p=>p.id==="upperBridge2")],
  collectibles:roboCollectibles,enemyDefs:roboEnemyDefs,spikes:roboSpikes,waterfalls:[],
  ladders:roboLadders,
  itemStyle:"robo",enemyBottomOffset:0,spawnX:65,spawnY:563*roboScale-82,
  waterLeft:0,waterRight:3960*roboScale,waterY:865*roboScale};

// Вертикальная карта 1024×1536: координаты отмечают верх видимых площадок.
const level8Scale = 1.25;
const level8Rect = (id,x,y,w) => ({id,x:x*level8Scale,y:y*level8Scale,w:w*level8Scale});
const level8Platforms = [
  level8Rect("start",50,245,155), level8Rect("slope1",200,264,25),
  level8Rect("slope2",225,288,25), level8Rect("slope3",250,312,25),
  level8Rect("slope4",275,331,75), level8Rect("upperLeft",205,105,80),
  level8Rect("upperCenter",327,200,173), level8Rect("upperRight",575,130,110),
  level8Rect("upperCrate",680,67,100),
  // На скриншоте это две площадки разной высоты, а не одна поднятая над полом.
  level8Rect("rightHighStep",785,167,59), level8Rect("rightHigh",844,185,103),
  level8Rect("conveyor",355,298,257), level8Rect("upperStep",572,271,93),
  level8Rect("rightUpper",575,350,180), level8Rect("rightSpikes",765,345,105),
  level8Rect("rightStair",925,312,75), level8Rect("leftSpike",195,475,105),
  level8Rect("leftMiddle",300,493,230), level8Rect("laserMiddle",580,508,150),
  level8Rect("rightMiddle",750,508,115), level8Rect("rightStep",865,463,135),
  level8Rect("leftSmall",290,698,75), level8Rect("middle",495,707,242),
  level8Rect("leftStep",190,755,100), level8Rect("rightSmall",905,663,95),
  level8Rect("rightLower",800,808,190), level8Rect("centerLower",300,859,285),
  level8Rect("rightSpikeLower",750,976,174), level8Rect("leftBottom",30,1121,120),
  level8Rect("bottomCenter",200,1121,245), level8Rect("bottomStep",450,1137,98),
  level8Rect("bottomLeft",110,1250,175), level8Rect("bottomRight",660,1250,128),
  level8Rect("rightLanding",875,1196,115), level8Rect("lowerConveyor",270,1330,340),
  level8Rect("bottomFloor",15,1450,185), level8Rect("finish",875,1450,135),
  // Верх ящиков поддерживает героя, а их стороны остаются проходимыми.
  level8Rect("upperBox",500,228,55), level8Rect("middleBox",665,643,53),
  level8Rect("lowerBox",220,1051,55),
  {...level8Rect("elevator",600,1090,106), moving:true, minY:1008*level8Scale,
    maxY:1250*level8Scale, startY:1090*level8Scale, startDir:1, dir:1, speed:level8Scale,
    sprite:"level8Elevator", ready:level8ElevatorReady}
];
const level8Elevator = level8Platforms.find(p => p.id === "elevator");
const level8Ladders = [
  [970,185,312], [900,312,463], [555,508,707], [387,707,859],
  [940,808,1070], [172,1121,1250]
].map(([x,top,bottom],i)=>({id:`level8Ladder${i}`,x:x*level8Scale,top:top*level8Scale,bottom:bottom*level8Scale}));
const level8Spikes = [
  [195,450,105,25], [765,321,100,24], [425,835,60,24],
  [755,950,80,26], [285,1097,90,24], [320,1300,287,30]
].map(([x,y,w,h])=>({x:x*level8Scale,y:y*level8Scale,w:w*level8Scale,h:h*level8Scale}));
const level8EnemyDefs = [
  {kind:"robot2",platformId:"conveyor",startX:420*level8Scale,dir:1,speed:1.15,w:85,h:53,visualHeight:62},
  {kind:"robot2",platformId:"leftMiddle",startX:355*level8Scale,dir:-1,speed:1.05,w:85,h:53,visualHeight:62},
  {kind:"robot2",platformId:"middle",startX:610*level8Scale,dir:-1,speed:1.15,w:85,h:53,visualHeight:62},
  {kind:"robot2",platformId:"centerLower",startX:490*level8Scale,dir:1,speed:1.1,w:85,h:53,visualHeight:62},
  {kind:"robot2",platformId:"rightLanding",startX:890*level8Scale,dir:1,speed:1,w:75,h:48,visualHeight:56}
];
// Границы лучей и патчи выключенного состояния
// измерены на исходной карте. Все лазеры работают синхронно: 3 с нет луча,
// 2 с луч включён. Неподвижные корпуса излучателей остаются на фоне.
const level8Lasers = {
  ticks:0, offTicks:180, onTicks:120,
  beams: [
    {x:430,y:86,w:11,h:95}, {x:637,y:467,w:147,h:13},
    {x:783,y:718,w:98,h:13}, {x:316,y:1282,w:104,h:13}
  ].map(b => ({x:b.x*level8Scale,y:b.y*level8Scale,w:b.w*level8Scale,h:b.h*level8Scale})),
  patches: [[418,83,35,100],[635,454,151,39],[781,704,102,39],[314,1271,110,33]]
};
function level8LaserImagesReady() {
  return level8LaserOffFrames.every(img => img.complete && img.naturalWidth > 0);
}
function level8LasersActive() {
  // Пока изображения не загружены, оригинальные лучи видимы и остаются опасными.
  return !level8LaserImagesReady() || level8Lasers.ticks >= level8Lasers.offTicks;
}
function touchesLevel8Laser(rect) {
  return level8LasersActive() && level8Lasers.beams.some(beam => rectsOverlap(rect,beam));
}

// Шар перемещается по вертикали; цепь закреплена у верхнего края карты.
const level8Ball = {ticks:0, amplitude:24, period:180};
function level8BallReady() {
  return level8BallImages.every(img => img.complete && img.naturalWidth > 0);
}
function level8BallOffset() {
  return level8BallReady() ? level8Ball.amplitude * Math.sin(level8Ball.ticks * 2 * Math.PI / level8Ball.period) : 0;
}
function touchesLevel8Ball(rect) {
  const cx = 319 * level8Scale, cy = (137 + level8BallOffset()) * level8Scale;
  const rx = 31 * level8Scale, ry = 34 * level8Scale;
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  return ((nearestX-cx)/rx)**2 + ((nearestY-cy)/ry)**2 <= 1;
}
// Две клешни находятся под видимыми креплениями платформ. Они независимо
// опускаются и при приближении хватают героя, как захваты Робомира.
const level8Claws = [
  {x:375*level8Scale,top:565*level8Scale,jawTop:583*level8Scale,width:80*level8Scale,phase:0},
  {x:486*level8Scale,top:931*level8Scale,jawTop:950*level8Scale,width:80*level8Scale,phase:90}
].map(c => ({...c,offset:0,targetOffset:0,ticks:0}));
function level8ClawReady(i) {
  const image=roboChainFrames[0], background=level8ClawBackgrounds[i];
  return !!(image && image.complete && image.naturalWidth > 0 && background && background.complete && background.naturalWidth > 0);
}
function level8ClawTip(claw) { return claw.jawTop + claw.offset + 65*level8Scale; }
// Обычные цепи привязаны к видимым звеньям, их нижние концы учитывают
// положение рук героя. По ним можно лазить вверх/вниз и спрыгивать.
const level8ClimbChains = [
  [206,331,475], [340,399,493], [310,540,610], [690,553,640],
  [70,685,816], [237,831,918], [263,798,865],
  [777,1011,1064], [828,216,345], [630,0,130], [417,1161,1251], [469,1161,1243]
].map(([x,top,bottom],i)=>({id:`level8Chain${i}`,kind:"chain",x:x*level8Scale,top:top*level8Scale,bottom:bottom*level8Scale}));
level8ClimbChains.push({id:"level8ElevatorChain",kind:"chain",x:654*level8Scale,top:832*level8Scale,
  get bottom() { return level8Elevator.y - 102*level8Scale; }});
level8ClimbChains.push({id:"level8BallChain",kind:"chain",x:312*level8Scale,top:0,
  get bottom() { return (98 + level8BallOffset())*level8Scale; }});
for (let i=0;i<level8Claws.length;i++) {
  const claw=level8Claws[i];
  level8ClimbChains.push({id:`level8ClawChain${i}`,kind:"chain",x:claw.x,top:claw.top,
    get bottom() { return claw.jawTop + claw.offset + 28*level8Scale; }});
}
const level8Scene = {image:level8Image,width:1024*level8Scale,height:1536*level8Scale,
  platforms:level8Platforms,bridges:level8Platforms,collectibles:[],enemyDefs:level8EnemyDefs,
  spikes:level8Spikes,ladders:level8Ladders,chains:level8ClimbChains,waterfalls:[],enemyBottomOffset:0,
  spawnX:90*level8Scale,spawnY:245*level8Scale-82,
  waterLeft:600*level8Scale,waterRight:875*level8Scale,waterY:1400*level8Scale,
  exit:{platformId:"finish",x:930*level8Scale}};

// Лианы отмечены по видимым свисающим листьям на картах. Верх совпадает с
// поверхностью острова; за нижний кончик герой держится руками, а не ногами.
function addVines(scene, definitions) {
  scene.vines = definitions.map(([platformId,x,tip], index) => {
    const platform = scene.platforms.find(p => p.id === platformId);
    if (!platform || x < platform.x - 25 || x > platform.x + platform.w + 25) {
      throw new Error(`Лиана не совпадает с островом ${platformId}: ${x}`);
    }
    let bottom = tip + player.h;
    // Ближайшая поверхность под лианой — естественный конец спуска.
    for (const p of scene.platforms) {
      if (!p.moving && x >= p.x && x <= p.x + p.w && p.y > platform.y + 1 && p.y < bottom) bottom = p.y;
    }
    if (x > scene.waterLeft && x < scene.waterRight) bottom = Math.min(bottom, (scene.waterY ?? 810) - 2);
    return {id:`vine${index+1}`, kind:"vine", platformId, x, top:platform.y, bottom, tip};
  });
}
addVines(firstScene, [
  ["upperMiddle",910,338],["upperMiddle",1040,378],["middleStep",910,530],
  ["main",625,622],["main",755,635],["main",824,670],
  ["center",1050,605],["center",1245,700],["rightBridgeLedge",1535,700]
]);
addVines(secondScene, [
  ["start",125,510],["leftLedge",150,750],["leftIsland",417,640],
  ["upperLeft",560,485],["upperMiddle",765,398],["centerLow",612,730],
  ["center",810,700],["upperRight",944,400],["upperRight",1074,426],
  ["rightIsland",1166,680],["mushroom",1405,500],["rightLedge",1548,805]
]);
addVines(thirdScene, [
  ["start",204,488],["leftUpper",330,385],["highLeft",530,260],["highLeft",630,250],
  ["upperMiddle",665,350],["crystalIsland",890,385],["upperTall",1060,325],
  ["upperRight",1243,380],["center",690,610],["center",840,595],
  ["centerLow",970,680],["rightIsland",1128,635],["rightIsland",1205,655],
  ["rightLedge",1477,580],["finish",1545,440],["rightLower",1369,755],
  ["bottomLeft",402,870],["bottomLeft",437,870]
]);
addVines(fourthScene, [
  ["start",115,510],["highLeft",460,362],["highMain",636,480],["highSpikes",840,480],
  ["leftLower",418,680],["leftStep",223,825],["leftStep",278,810],
  ["upperIsland",940,360],["lowerCenter",900,740],
  ["rightLower",1260,725],["rightLower",1340,670],["rightLedge",1590,750],
  ["finish",1415,510],["finish",1575,490]
]);
addVines(fifthScene, [
  ["upperLeftCorner",118,210],["upperLeftLow",177,375],["highLeft",225,320],
  ["highLeft",330,335],["leftLadderTop",370,485],["start",42,655],
  ["start",150,685],["startMiddle",230,708],["middleLeft",655,660],
  ["middleIsland",725,400],["highSpikeIsland",1145,190],["upperCenter",1085,355],
  ["rightMiddle",1370,705],["rightUpper",1560,485]
]);
addVines(sixthScene, [
  ["start",82,700],["upperLeft",318,410],["upperLeft",440,495],
  ["upperMiddle",558,500],["leftIsland",515,675],["finish",1588,710]
]);

// Боковые грани островов. Высота задаёт видимую каменную часть у края;
// мосты, ящики и движущиеся платформы сюда не входят и остаются проходимыми сбоку.
// Для соседних частей одного острова внутренние грани отключены.
function markIslandSides(list, definitions) {
  for (const [id, depth, options = {}] of definitions) {
    const p = list.find(platform => platform.id === id);
    if (!p) throw new Error(`Не найдена платформа ${id}`);
    p.islandSides = {depth, ...options};
  }
}
markIslandSides(firstScene.platforms, [
  ["start", 260], ["main", 150, {left:false, right:false, stepUp:4}],
  ["upperLeft", 90], ["upperMiddle", 90],
  ["upperRight", 90], ["upperStep", 70], ["finish", 360], ["middleStep", 100],
  ["rightStep", 75], ["center", 130], ["rightBridgeLedge", 160, {leftX:1510, right:false}],
  ["waterfallStep", 65], ["leftUpperStep", 60],
  ["leftLowerStep", 70], ["leftLedge", 140], ["rightLedge", 120],
  ["lowerRight", 100], ["lowerMiddle", 90], ["lowerIsland", 80], ["rightLowerStep", 75]
]);
markIslandSides(secondPlatforms, [
  ["start", 210], ["leftIsland", 115], ["upperLeft", 80], ["upperMiddle", 85],
  ["centerLow", 60], ["center", 135], ["upperRight", 95], ["rightIsland", 135],
  // Верхний выход без боковых стен: под ним нужен прыжок к нижнему уступу.
  ["mushroom", 90], ["rightStep", 95], ["leftLedge", 135, {right:false}],
  ["waterfallLedge", 95], ["lowerLeftLedge", 150], ["lowerLeft", 95],
  ["lowerMiddle", 95], ["lowerRight", 100, {right:false}],
  ["lowerRight2", 100, {left:false}], ["rightLedge", 160]
]);
markIslandSides(thirdPlatforms, [
  ["start", 200], ["leftStep", 70], ["leftUpper", 95], ["flowerIsland", 70],
  ["highLeft", 90], ["upperMiddle", 100], ["crystalIsland", 95],
  ["upperTall", 150, {right:false}], ["upperRight", 110], ["rightUpperStep", 80], ["finish", 160],
  ["rightHighStep", 80], ["center", 140], ["centerLow", 110], ["rightIsland", 130],
  ["rightLedge", 190], ["leftLedge", 120], ["waterfallLeft", 90],
  ["lowerLeftStep", 90], ["lowerIsland", 95], ["bottomLeft", 100],
  ["bottomSlime", 95], ["bottomWaterfall", 65], ["bottomCenter", 100],
  ["bottomCoin1", 65], ["bottomCoin2", 65], ["bottomStep", 75],
  ["bottomRightStep", 65], ["rightLower", 110, {right:false}], ["rightBottom", 170], ["leftBottomLedge", 150]
]);
markIslandSides(fourthPlatforms, [
  ["start", 220], ["highLeft", 100], ["highMain", 140], ["highSpikes", 80],
  ["upperIsland", 110], ["starIsland", 80], ["midRight", 90], ["finish", 220, {stepUp:8}],
  ["flagLedge", 150], ["leftLower", 110], ["lowerCenter", 130], ["rightLower", 120],
  ["rightLedge", 120], ["midStep", 75], ["leftStep", 120], ["leftBottom", 160],
  ["lowLeft", 110], ["lowSpikes1", 100], ["lowIsland", 90], ["lowSpikes2", 95],
  ["rightStep", 75], ["rightBottom", 110]
]);
markIslandSides(fifthPlatforms, [
  ["start", 160, {stepUp:18}], ["startMiddle", 120], ["startStep", 120, {stepUp:9}], ["middleLeft", 145], ["leftMidIsland", 80],
  ["leftLadderTop", 110], ["highLeft", 130], ["upperLeftCorner", 110], ["upperLeftLow", 110],
  ["topRock1", 65], ["topRock2", 65], ["topSmall", 65], ["highStep", 75], ["topSpikes", 75],
  ["topMiddle", 110], ["middleIsland", 95],
  // С соседнего островка можно пройти под платформой и спуститься вниз.
  ["upperCenter", 125, {left:false}], ["center", 120],
  ["bridgeStep", 65], ["midRight", 110], ["rightMiddle", 120], ["rightUpper", 135],
  // Верхняя площадка над лестницей не загораживает проход по нижней.
  ["upperSmall", 70], ["finish", 190, {left:false}], ["highSpikeIsland", 100], ["highSpikeRight", 80], ["lowBoss", 130],
  ["lowerMiddle", 110], ["lowerLeft", 150], ["lowerLeftStep", 150], ["bottomLadder", 100], ["bottomMiddle", 90],
  ["bottomRight", 110], ["rightBottom", 100], ["rightEdge", 100]
]);
markIslandSides(sixthPlatforms, [
  ["start", 180], ["leftIsland", 130], ["finish", 170], ["upperLeft", 90],
  ["upperMiddle", 90], ["upperStep", 90], ["lowerLeft", 100], ["lowerSpikeLeft", 100],
  ["lowerSpikeMiddle", 100], ["lowerSpikeRight", 100], ["lowerRight", 100]
]);

const scenes = [firstScene, secondScene, thirdScene, fourthScene, fifthScene, sixthScene, roboScene, level8Scene];
let currentScene = firstScene;
const totalCollectibles = scenes.reduce((total, scene) => total + scene.collectibles.length, 0);

let enemies = [];
let projectiles = [];
let bossProjectiles = [];
let lastSafePosition = null;

function makeEnemies() {
  return enemyDefs.map((def, i) => {
    const p = platforms.find(platform => platform.id === def.platformId);
    const w = def.w ?? 56;
    const h = def.h ?? 48;
    return {
      kind: def.kind,
      x: def.startX,
      y: p.y - h,
      w,
      h,
      dir: def.dir,
      speed: def.speed,
      visualHeight: def.visualHeight ?? 56,
      ...(def.kind !== "boss" ? {health: ({mob3:2, mob4:2, mob5:3, mob6:3, mob7:3})[def.kind] ?? 1,
        hitFlash: 0} : {}),
      ...(def.kind === "boss" ? {health: 3, maxHealth: 3, vy: 0, onGround: true,
        hitCooldown: 0, hitStun: 0, shotCooldown: 0, shotWindup: 0, turnTimer: 0, jumpDir: 0, airTicks: 0, airReverse: 0, dropDir: 0, dropActive: false, nav: null} : {}),
      platform: p,
      state: "patrol", // patrol | dying | dead
      deathTimer: 0,
      animOffset: i * 37 // разная фаза анимации у каждого врага
    };
  });
}

enemies = makeEnemies();

const keys = { left: false, right: false };
const downKeys = new Set();
const upKeys = new Set();
let spaceJumpHeld = false;
let lives = 3;
let coinCount = 0;
let paused = false;
let ended = false;
let frame = 0;
let particles = [];

const heartsEl = document.getElementById("hearts");
const coinCountEl = document.getElementById("coinCount");
const pauseButton = document.getElementById("pauseButton");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayEyebrow = document.getElementById("overlayEyebrow");
const overlayText = document.getElementById("overlayText");
const overlayButton = document.getElementById("overlayButton");

function updateHud() {
  [...heartsEl.children].forEach((heart, i) => heart.classList.toggle("lost", i >= lives));
  heartsEl.ariaLabel = `Жизни: ${lives} из 3`;
  coinCountEl.textContent = String(coinCount);
  coinCountEl.ariaLabel = `Собрано предметов: ${coinCount} из ${totalCollectibles}`;
}

function showOverlay(type) {
  overlay.classList.remove("hidden");
  if (type === "pause") {
    overlayEyebrow.textContent = "Пауза";
    overlayTitle.textContent = "Отдохни";
    overlayText.textContent = "Продолжить приключение?";
    overlayButton.textContent = "Продолжить";
  } else if (type === "win") {
    overlayEyebrow.textContent = "Победа";
    overlayTitle.textContent = "Уровень пройден!";
    overlayText.textContent = `Собрано монет и звёзд: ${coinCount} из ${totalCollectibles}`;
    overlayButton.textContent = "Играть снова";
  } else {
    overlayEyebrow.textContent = "Попробуй снова";
    overlayTitle.textContent = "Путь продолжается";
    overlayText.textContent = "Герой готов к новой попытке.";
    overlayButton.textContent = "Начать заново";
  }
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

function resetGame() {
  setScene(firstScene);
  lives = 3;
  coinCount = 0;
  paused = false;
  ended = false;
  player.x = player.spawnX;
  player.y = player.spawnY;
  player.vx = 0;
  player.vy = 0;
  player.invincible = 0;
  player.attackTimer = 0;
  player.attackCooldown = 0;
  enemies = makeEnemies();
  projectiles = [];
  for (const scene of scenes) {
    scene.collectibles.forEach(item => item.collected = false);
    (scene.healthPickups || []).forEach(item => item.collected = false);
  }
  particles = [];
  updateHud();
  hideOverlay();
}

function loseLife() {
  if (ended || player.invincible > 0) return;
  lives -= 1;
  updateHud();
  if (lives <= 0) {
    ended = true;
    showOverlay("lose");
  } else {
    // Герой остаётся на месте и продолжает движение; защита длится 120 шагов (2 секунды).
    player.invincible = 120;
  }
}

// При падении в воду/лаву единственное исключение: вернуть на последнюю
// безопасную опору, иначе продолжить игру за границами карты невозможно.
function rememberSafePosition() {
  if (!player.onGround || player.climbing) return;
  const support = platforms.find(p => Math.abs(player.y + player.h - p.y) < 0.01 &&
    player.x + player.w / 2 >= p.x && player.x + player.w / 2 <= p.x + p.w);
  if (!support || support.isSpring || (currentScene.spikes || []).some(s => s.orientation !== "down" &&
      rectsOverlap(player, spikeHitbox(s))) || (currentScene === level8Scene && (touchesLevel8Ball(player) || touchesLevel8Laser(player))) ||
      enemies.some(e => e.state === "patrol" && rectsOverlap(player, e))) return;
  lastSafePosition = {platform: support, offset: player.x - support.x};
}

function rescueFromFall() {
  if (lastSafePosition && platforms.includes(lastSafePosition.platform)) {
    const p = lastSafePosition.platform;
    player.x = Math.max(0, Math.min((currentScene.width ?? W) - player.w, p.x + lastSafePosition.offset));
    player.y = p.y - player.h;
    player.onGround = true;
  } else {
    player.x = player.spawnX;
    player.y = player.spawnY;
    player.onGround = false;
  }
  player.vx = 0; player.vy = 0;
  player.climbing = null; player.climbDirection = 0; player.ladderGrabBlocked = false;
  if (player.grabbedBy) player.grabbedBy.targetOffset = 0;
  player.grabbedBy = null; player.grabBlockedChain = null;
  player.vineJumping = false; player.vineAutoHold = false; player.vineGrabBlocks = [];
}

function togglePause() {
  if (ended) return;
  paused = !paused;
  if (paused) showOverlay("pause");
  else hideOverlay();
}

pauseButton.addEventListener("click", togglePause);
overlayButton.addEventListener("click", () => {
  if (ended || lives <= 0) {
    resetGame();
  } else if (paused) {
    paused = false;
    hideOverlay();
  } else {
    resetGame();
  }
});

window.addEventListener("keydown", event => {
  // Чит разработчика: Shift + цифра карты 1–8 (верхний ряд или цифровой блок).
  const sceneKey = /^(?:Digit|Numpad)([1-8])$/.exec(event.code);
  if (event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && sceneKey) {
    event.preventDefault();
    if (!event.repeat) jumpToScene(Number(sceneKey[1]) - 1);
    return;
  }
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space", "KeyA", "KeyD", "KeyW", "KeyS", "KeyJ", "KeyX", "KeyF", "AltLeft", "AltRight"].includes(event.code)) {
    event.preventDefault();
  }
  if (event.code === "ArrowLeft" || event.code === "KeyA") keys.left = true;
  if (event.code === "ArrowRight" || event.code === "KeyD") keys.right = true;
  if (event.code === "ArrowDown" || event.code === "KeyS") downKeys.add(event.code);
  if (event.code === "ArrowUp" || event.code === "KeyW") {
    upKeys.add(event.code);
    if (!event.repeat && (player.grabbedBy || (!player.climbing && !findLadder(-1)))) jump();
  }
  if (event.code === "Space" && !event.repeat) {
    spaceJumpHeld = true;
    if (!downKeys.size || !dropThroughBridge()) jump();
  }
  if (["KeyJ", "KeyX", "KeyF", "AltLeft", "AltRight"].includes(event.code)) attack();
  if (event.code === "Escape" || event.code === "KeyP") togglePause();
  if (event.code === "Enter" && ended) resetGame();
});

window.addEventListener("keyup", event => {
  if (event.code === "ArrowLeft" || event.code === "KeyA") keys.left = false;
  if (event.code === "ArrowRight" || event.code === "KeyD") keys.right = false;
  if (event.code === "ArrowDown" || event.code === "KeyS") downKeys.delete(event.code);
  if (event.code === "ArrowUp" || event.code === "KeyW") upKeys.delete(event.code);
  if (event.code === "Space") spaceJumpHeld = false;
  // Короткое нажатие помогает попасть на ящики под нависающими платформами.
  if ((event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW") &&
      !spaceJumpHeld && !upKeys.size) shortenJump();
});

window.addEventListener("blur", () => {
  keys.left = false;
  keys.right = false;
  downKeys.clear();
  upKeys.clear();
  spaceJumpHeld = false;
});

function bindTouch(id, key) {
  const button = document.getElementById(id);
  const press = event => {
    event.preventDefault();
    button.classList.add("active");
    keys[key] = true;
  };
  const release = event => {
    event.preventDefault();
    button.classList.remove("active");
    keys[key] = false;
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("pointerleave", release);
}

bindTouch("leftButton", "left");
bindTouch("rightButton", "right");

const jumpButton = document.getElementById("jumpButton");
jumpButton.addEventListener("pointerdown", event => {
  event.preventDefault();
  jumpButton.classList.add("active");
  upKeys.add("touch");
  if (player.grabbedBy || (!player.climbing && !findLadder(-1))) jump();
});
function releaseTouchUp() {
  jumpButton.classList.remove("active");
  upKeys.delete("touch");
  if (!spaceJumpHeld && !upKeys.size) shortenJump();
}
jumpButton.addEventListener("pointerup", releaseTouchUp);
jumpButton.addEventListener("pointercancel", releaseTouchUp);
jumpButton.addEventListener("pointerleave", releaseTouchUp);

const downButton = document.getElementById("downButton");
if (downButton) {
  downButton.addEventListener("pointerdown", event => {
    event.preventDefault();
    downButton.classList.add("active");
    downKeys.add("touch");
  });
  const release = () => { downButton.classList.remove("active"); downKeys.delete("touch"); };
  downButton.addEventListener("pointerup", release);
  downButton.addEventListener("pointercancel", release);
  downButton.addEventListener("pointerleave", release);
}

const attackButton = document.getElementById("attackButton");
if (attackButton) {
  attackButton.addEventListener("pointerdown", event => {
    event.preventDefault();
    attackButton.classList.add("active");
    attack();
  });
  attackButton.addEventListener("pointerup", () => attackButton.classList.remove("active"));
  attackButton.addEventListener("pointercancel", () => attackButton.classList.remove("active"));
}

function dropThroughBridge() {
  if (paused || ended || !player.onGround) return false;
  const centerX = player.x + player.w / 2;
  const bridge = bridges.find(b => centerX >= b.x && centerX < b.x + b.w &&
    player.y + player.h === b.y);
  if (!bridge) return false;

  // Ноги оказываются чуть ниже поверхности, поэтому при падении мост не ловит игрока снова.
  rememberSafePosition();
  player.y += 1;
  player.vy = 1;
  player.onGround = false;
  return true;
}

// Короткий прыжок помогает попасть на объекты под нависающими платформами;
// удержание клавиши сохраняет обычный полный прыжок.
function shortenJump() {
  if (paused || ended || player.climbing) return;
  const feet = player.y + player.h;
  const candidates = currentScene === fifthScene ? fifthPlatforms.filter(p => /Crate$/.test(p.id))
    : currentScene === roboScene ? roboObjectTops : [];
  const minVelocity = currentScene === roboScene ? -13 : -11;
  if (player.vy >= minVelocity) return;
  const nearObject = candidates.some(p =>
    player.x + player.w > p.x - 12 && player.x < p.x + p.w + 12 &&
    feet > p.y - 45 && feet < p.y + (currentScene === roboScene ? 130 : 105));
  if (nearObject) player.vy = minVelocity;
}

function jump() {
  if (paused || ended) return;
  if (player.grabbedBy) {
    player.grabBlockedChain = player.grabbedBy;
    player.grabbedBy.targetOffset = 0;
    player.grabbedBy = null;
    player.vineJumping = true;
    player.vy = -player.jump;
    player.onGround = false;
    return;
  }
  if (player.onGround || player.climbing) {
    rememberSafePosition();
    if (player.climbing) player.ladderGrabBlocked = true;
    // Не цепляться за лиану, внутри которой начался прыжок, до выхода из неё.
    player.vineGrabBlocks = (currentScene.vines || []).filter(v =>
      v.x >= player.x - 8 && v.x <= player.x + player.w + 8 &&
      player.y + player.h >= v.top && player.y + player.h <= v.bottom);
    player.climbing = null;
    player.climbDirection = 0;
    player.vineAutoHold = false;
    player.vineJumping = true;
    player.vy = -player.jump;
    player.onGround = false;
  }
}

// Захват только возле видимой лестницы и в пределах её концов.
function findLadder(direction) {
  const feet = player.y + player.h;
  const center = player.x + player.w / 2;
  // Лестницы и лианы используют одинаковое управление; выбираем ближайшую.
  return [...(currentScene.ladders || []), ...(currentScene.vines || []), ...(currentScene.chains || [])]
    .filter(ladder => Math.abs(center - ladder.x) <= 32 &&
      (direction < 0 ? feet > ladder.top + 0.5 && feet <= ladder.bottom + 8
        : feet >= ladder.top - 4 && feet < ladder.bottom - 0.5))
    .sort((a,b) => Math.abs(center-a.x)-Math.abs(center-b.x))[0] || null;
}

function updateClimbing() {
  const direction = (downKeys.size ? 1 : 0) - (upKeys.size ? 1 : 0);
  if (!upKeys.size && !downKeys.size) player.ladderGrabBlocked = false;
  if (!keys.left && !keys.right) player.vineAutoHold = false;
  if ((keys.left || keys.right) && !player.vineAutoHold) {
    player.climbing = null;
    player.climbDirection = 0;
    return false;
  }
  if (!player.climbing && direction && !player.ladderGrabBlocked) {
    player.climbing = findLadder(direction);
    if (player.climbing) player.climbFrame = 0;
  }
  if (!player.climbing) return false;
  const ladder = player.climbing;
  player.vineJumping = false;
  player.x = ladder.x - player.w / 2;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.climbDirection = direction;
  if (direction) player.climbFrame++;
  const feet = Math.max(ladder.top, Math.min(ladder.bottom, player.y + player.h + direction * 3));
  player.y = feet - player.h;
  if ((direction < 0 && feet <= ladder.top) || (direction > 0 && feet >= ladder.bottom)) {
    const supported = platforms.some(p => Math.abs(p.y - feet) < 0.01 &&
      player.x < p.x + p.w && player.x + player.w > p.x);
    // Если верх лестницы заканчивается у стены без площадки, можно повиснуть и спрыгнуть.
    if (supported) {
      player.climbing = null;
      player.climbDirection = 0;
      player.vineAutoHold = false;
      player.onGround = true;
      // На площадке для перехода с лестницы на соседнюю лиану нужно заново
      // нажать направление; смежные секции лестниц по-прежнему связаны.
      const endNear = l => Math.abs(l.x-ladder.x) <= 32 &&
        Math.abs((direction > 0 ? l.top : l.bottom)-feet) < 0.01;
      if (!ladder.kind && (currentScene.vines || []).some(endNear) &&
          !(currentScene.ladders || []).some(l => l !== ladder && endNear(l))) {
        player.ladderGrabBlocked = true;
      }
    }
  }
  return true;
}

function attack() {
  if (paused || ended || player.attackCooldown > 0) return;
  player.attackTimer = 24;
  player.attackCooldown = 30;
  projectiles.push({
    x: player.x + player.w / 2 + player.facing * 34,
    y: player.y + player.h / 2 - 4,
    vx: player.facing * 11,
    life: 55
  });
}

// Каждый кристалл или допустимый прыжок считается одним попаданием.
function damageEnemy(enemy) {
  if (enemy.state !== "patrol") return;
  enemy.health--;
  if (enemy.health <= 0) killEnemy(enemy);
  else enemy.hitFlash = 12;
}

function killEnemy(enemy) {
  if (enemy.state !== "patrol") return;
  enemy.state = "dying";
  enemy.deathTimer = 0;
  if (enemy.kind === "boss") bossProjectiles = [];
  const color = enemy.kind === "mob1" ? "#5ec8ff" : enemy.kind === "mob3" ? "#b94dcc" : "#ff8fb5";
  for (let i = 0; i < 14; i++) {
    particles.push({
      x: enemy.x + enemy.w / 2,
      y: enemy.y + enemy.h / 2,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.8) * 8,
      life: 40,
      color
    });
  }
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Босс использует ту же одностороннюю физику, что и герой. Для поиска пути
// строим граф опорных точек на каждой платформе: рёбра — ходьба или реальные
// проверенные прыжки. Это позволяет преследовать героя за пределами острова.
const BOSS_GRAVITY = 0.65;
const BOSS_JUMP = 17.5;

function bossJumpLanding(boss, from, centerX, direction, reverseAt = 0) {
  let x = centerX - boss.w / 2;
  let bottom = from.y;
  let vy = -BOSS_JUMP;
  for (let step = 0; step < 90; step++) {
    const move = reverseAt && step >= reverseAt ? -direction : direction;
    x = Math.max(0, Math.min(W - boss.w, x + move * boss.speed));
    vy = Math.min(18, vy + BOSS_GRAVITY);
    const prev = bottom;
    bottom += vy;
    if (vy < 0) continue;
    const landing = platforms.filter(p => x < p.x + p.w && x + boss.w > p.x &&
      prev <= p.y && bottom >= p.y).sort((a,b) => a.y - b.y)[0];
    if (landing) return {platform: landing, x: x + boss.w / 2};
    if (bottom > H + 80) break;
  }
  return null;
}

// Сход с края и возвращение в воздухе к нижней платформе — без прохода сквозь пол.
function bossDropLanding(boss, from, centerX, direction) {
  let x = centerX - boss.w / 2, bottom = from.y, vy = 0, falling = false;
  for (let step = 0; step < 120; step++) {
    const move = falling ? -direction : direction;
    const nextX = Math.max(0, Math.min(W - boss.w, x + move * boss.speed));
    if (!falling && nextX === x) return null;
    x = nextX;
    if (!falling && x < from.x + from.w && x + boss.w > from.x) continue;
    falling = true;
    const previousBottom = bottom;
    vy = Math.min(18, vy + BOSS_GRAVITY);
    bottom += vy;
    const landing = platforms.filter(p => x < p.x + p.w && x + boss.w > p.x &&
      previousBottom <= p.y && bottom >= p.y).sort((a,b) => a.y-b.y)[0];
    if (landing) return {platform:landing, x:x + boss.w / 2};
    if (bottom > H + 80) break;
  }
  return null;
}

function buildBossNavigation(boss) {
  const nodes = [], byPlatform = new Map();
  for (const p of platforms) {
    if (p.moving || p.w < boss.w) continue;
    const left = p.x + boss.w / 2 + 0.5, right = p.x + p.w - boss.w / 2 - 0.5;
    const indices = [];
    for (const x of [left, (left + right) / 2, right]) {
      indices.push(nodes.length);
      nodes.push({platform:p, x, edges:[]});
    }
    byPlatform.set(p, indices);
  }
  for (const ids of byPlatform.values()) {
    for (const i of ids) for (const j of ids) if (i !== j) nodes[i].edges.push({to:j, jump:0});
  }
  for (const node of nodes) {
    for (const direction of [-1, 1]) {
      const landing = bossDropLanding(boss, node.platform, node.x, direction);
      if (landing && landing.platform !== node.platform && byPlatform.has(landing.platform)) {
        const ids = byPlatform.get(landing.platform);
        const to = ids.reduce((best,id) => Math.abs(nodes[id].x - landing.x) <
          Math.abs(nodes[best].x - landing.x) ? id : best, ids[0]);
        node.edges.push({to, drop:direction});
      }
    }
    for (const direction of [-1, 0, 1]) {
      // Поворот в воздухе после схода с края позволяет спуститься на опору ниже.
      for (const reverseAt of direction ? [0, 40, 42, 44, 46] : [0]) {
        const landing = bossJumpLanding(boss, node.platform, node.x, direction, reverseAt);
        if (!landing || landing.platform === node.platform || !byPlatform.has(landing.platform)) continue;
        const ids = byPlatform.get(landing.platform);
        const to = ids.reduce((best, id) => Math.abs(nodes[id].x - landing.x) <
          Math.abs(nodes[best].x - landing.x) ? id : best, ids[0]);
        node.edges.push({to, jump:direction || 2, reverseAt}); // 2 — вертикальный прыжок
      }
    }
  }
  return {nodes, byPlatform};
}

function bossTargetPlatform() {
  const feet = player.y + player.h;
  const center = player.x + player.w / 2;
  let best = null, bestScore = Infinity;
  for (const p of platforms) {
    const dx = center < p.x ? p.x - center : center > p.x + p.w ? center - p.x - p.w : 0;
    const score = Math.abs(p.y - feet) + dx * 0.8 + (p.y < feet - 3 ? 100 : 0);
    if (score < bestScore) { bestScore = score; best = p; }
  }
  return best;
}

function bossNextAction(boss) {
  if (!boss.nav) boss.nav = buildBossNavigation(boss);
  const {nodes, byPlatform} = boss.nav;
  const target = bossTargetPlatform();
  const fromIds = byPlatform.get(boss.platform), goalIds = byPlatform.get(target);
  if (!fromIds || !goalIds) return {move: Math.sign(player.x + player.w / 2 - boss.x - boss.w / 2)};
  const center = boss.x + boss.w / 2;
  if (boss.platform === target) {
    const targetX = Math.max(target.x + boss.w / 2, Math.min(target.x + target.w - boss.w / 2,
      player.x + player.w / 2));
    return {move: Math.abs(targetX - center) < 8 ? 0 : Math.sign(targetX - center)};
  }
  const start = fromIds.reduce((best,id) => Math.abs(nodes[id].x - center) <
    Math.abs(nodes[best].x - center) ? id : best, fromIds[0]);
  const queue = [start], previous = new Map([[start, null]]);
  for (let n=0; n<queue.length; n++) {
    const id = queue[n];
    if (nodes[id].platform === target) {
      let cursor = id;
      while (previous.get(cursor) && previous.get(cursor).from !== start) cursor = previous.get(cursor).from;
      const first = previous.get(cursor);
      if (!first) return {move:0};
      const source = nodes[start], destination = nodes[first.edge.to];
      if (first.edge.jump || first.edge.drop) {
        const delta = source.x - center;
        if (Math.abs(delta) > boss.speed) return {move:Math.sign(delta)};
        if (first.edge.drop) return {move:first.edge.drop, drop:true};
        return {move:first.edge.jump === 2 ? 0 : first.edge.jump, jump:true, reverseAt:first.edge.reverseAt};
      }
      return {move:Math.sign(destination.x - center)};
    }
    for (const edge of nodes[id].edges) if (!previous.has(edge.to)) {
      previous.set(edge.to, {from:id, edge});
      queue.push(edge.to);
    }
  }
  // Если цель висит над недоступной опорой, продолжаем движение к ней.
  return {move: Math.sign(player.x + player.w / 2 - center)};
}

function updateBoss(boss) {
  if (boss.hitCooldown > 0) boss.hitCooldown--;
  if (boss.hitStun > 0) boss.hitStun--;
  let action = {move:0};
  if (!boss.hitStun) action = boss.dropActive ? {move:boss.dropDir} : boss.onGround ? bossNextAction(boss) :
    {move:boss.airReverse && boss.airTicks >= boss.airReverse ? -boss.jumpDir : boss.jumpDir};
  let move = action.move;
  if (boss.onGround && move && move !== boss.dir) {
    // При развороте есть время обойти босса и выстрелить ему в спину.
    boss.turnTimer++;
    if (boss.turnTimer < 60) move = 0;
    else { boss.dir = action.move; boss.turnTimer = 0; }
  } else if (boss.onGround && move === boss.dir) boss.turnTimer = 0;
  if (boss.onGround && action.drop && !boss.hitStun && move !== 0) {
    boss.dropActive = true;
    boss.dropDir = action.move;
  }
  if (boss.onGround && action.jump && !boss.hitStun && (action.move === 0 || move !== 0)) {
    boss.vy = -BOSS_JUMP;
    boss.onGround = false;
    boss.jumpDir = action.move;
    boss.airTicks = 0;
    boss.airReverse = action.reverseAt || 0;
  }
  if (!boss.onGround) boss.airTicks++;
  boss.vx = move * boss.speed;
  boss.x = Math.max(0, Math.min(W - boss.w, boss.x + boss.vx));
  const previousBottom = boss.y + boss.h;
  boss.vy = Math.min(18, boss.vy + BOSS_GRAVITY);
  boss.y += boss.vy;
  boss.onGround = false;
  if (boss.vy >= 0) {
    const landing = platforms.filter(p => boss.x < p.x + p.w && boss.x + boss.w > p.x &&
      previousBottom <= p.y && boss.y + boss.h >= p.y).sort((a,b) => a.y-b.y)[0];
    if (landing) {
      boss.y = landing.y - boss.h;
      boss.vy = 0;
      boss.onGround = true;
      boss.platform = landing;
    }
  }
  if (boss.dropActive && !boss.onGround) {
    boss.dropActive = false;
    boss.jumpDir = -boss.dropDir;
    boss.airReverse = 0;
    boss.airTicks = 0;
  }
  // Если прерванный ударом прыжок закончился в пропасти, босс возвращается на арену.
  if (boss.y > H + 80) {
    const arena = platforms.find(p => p.id === "finish");
    boss.x = Math.max(arena.x, Math.min(arena.x + arena.w - boss.w, boss.x));
    boss.y = arena.y - boss.h;
    boss.vy = 0; boss.onGround = true; boss.platform = arena;
  }
}

// Платформы перекрывают обзор и полёт шара, даже при диагональном выстреле.
function crossesPlatform(x1, y1, x2, y2) {
  if (y1 === y2) return false;
  return platforms.some(p => {
    const t = (p.y - y1) / (y2 - y1);
    if (t < 0 || t > 1) return false;
    const x = x1 + (x2 - x1) * t;
    return x >= p.x && x <= p.x + p.w;
  });
}

function bossSeesPlayer(boss) {
  const x = boss.x + boss.w / 2 + boss.dir * boss.w / 2;
  const y = boss.y + boss.h * 0.4;
  const targetX = player.x + player.w / 2, targetY = player.y + player.h / 2;
  return (targetX - x) * boss.dir > 0 && !crossesPlatform(x, y, targetX, targetY);
}

function updateBossAttack(boss) {
  if (boss.shotCooldown > 0) boss.shotCooldown--;
  if (boss.hitStun || !bossSeesPlayer(boss)) { boss.shotWindup = 0; return; }
  if (boss.shotCooldown > 0) return;
  boss.shotWindup++;
  if (boss.shotWindup < 30) return;
  const x = boss.x + boss.w / 2 + boss.dir * boss.w / 2;
  const y = boss.y + boss.h * 0.4;
  const dx = player.x + player.w / 2 - x, dy = player.y + player.h / 2 - y;
  const distance = Math.hypot(dx, dy);
  bossProjectiles.push({x, y, vx: dx / distance * 7, vy: dy / distance * 7, life: 260});
  boss.shotCooldown = 120;
  boss.shotWindup = 0;
}

// Отрезок движения против расширенного прямоугольника: быстрый шар не пролетит сквозь героя.
function segmentHitsRect(x1, y1, x2, y2, rect, radius) {
  let start = 0, end = 1;
  for (const [origin, delta, min, max] of [
    [x1, x2 - x1, rect.x - radius, rect.x + rect.w + radius],
    [y1, y2 - y1, rect.y - radius, rect.y + rect.h + radius]
  ]) {
    if (delta === 0) { if (origin < min || origin > max) return false; continue; }
    let a = (min - origin) / delta, b = (max - origin) / delta;
    if (a > b) [a, b] = [b, a];
    start = Math.max(start, a); end = Math.min(end, b);
    if (start > end) return false;
  }
  return true;
}

function updateBossProjectiles() {
  for (const p of bossProjectiles) {
    const x = p.x, y = p.y;
    p.x += p.vx; p.y += p.vy; p.life--;
    if (crossesPlatform(x, y, p.x, p.y)) { p.life = 0; continue; }
    if (segmentHitsRect(x, y, p.x, p.y, player, 14)) {
      p.life = 0;
      loseLife();
      if (ended) break;
    }
  }
  bossProjectiles = bossProjectiles.filter(p => p.life > 0 &&
    p.x > -40 && p.x < W + 40 && p.y > -40 && p.y < H + 40);
}

function hitBossFromBehind(boss, projectile) {
  if (boss.hitCooldown > 0) return false;
  const before = projectile.x - projectile.vx;
  const fromBehind = boss.dir === 1
    ? projectile.vx > 0 && before < boss.x + boss.w / 2
    : projectile.vx < 0 && before > boss.x + boss.w / 2;
  if (!fromBehind) return false;
  boss.health--;
  boss.hitCooldown = 12;
  boss.hitStun = 38;
  boss.turnTimer = 0;
  if (boss.health <= 0) killEnemy(boss);
  return true;
}

function drawBossHealth() {
  const boss = enemies.find(e => e.kind === "boss" && e.state !== "dead");
  if (!boss) return;
  ctx.save();
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("БОСС — бейте в спину", W / 2, 42);
  ctx.fillStyle = "#35151d";
  ctx.fillRect(W / 2 - 150, 54, 300, 18);
  ctx.fillStyle = "#db3348";
  ctx.fillRect(W / 2 - 148, 56, 296 * Math.max(0, boss.health) / boss.maxHealth, 14);
  ctx.restore();
}

// Уменьшаем ширину и высоту шипов на 10%, сохраняя их центр.
// Каменный противник хранится в том же списке опасностей, но это не шипы.
function spikeHitbox(spike) {
  if (spike.kind === "crusher") return spike;
  return { x: spike.x + spike.w * 0.05, y: spike.y + spike.h * 0.05,
    w: spike.w * 0.9, h: spike.h * 0.9 };
}

// Горизонтальное столкновение только с внешней гранью острова. Ящики и мосты
// остаются односторонними, а пройти под островом ниже его каменного края можно.
function resolveIslandSides(previousX, nextY) {
  const dx = player.x - previousX;
  if (!dx) return;
  let limit = player.x;
  for (const p of platforms) {
    const sides = p.islandSides;
    if (!sides) continue;
    const movingRight = dx > 0;
    const sidePassable = movingRight ? sides.left === false : sides.right === false;
    const edge = movingRight ? (sides.leftX ?? p.x) : (sides.rightX ?? p.x + p.w);
    const start = movingRight ? previousX + player.w : previousX;
    const end = start + dx;
    if (movingRight ? !(start <= edge && end > edge) : !(start >= edge && end < edge)) continue;
    // Проверяем высоту ног в момент пересечения грани, а не только в конце кадра.
    // Это оставляет возможность запрыгнуть сверху или пройти ниже края острова.
    const t = (edge - start) / dx;
    // Небольшой перепад между соседними отмеченными поверхностями — не стена.
    const step = player.y + player.h - p.y;
    if (player.onGround && step > 0 && step <= (sides.stepUp ?? 0)) {
      player.y -= step;
      nextY -= step;
    }
    if (sidePassable) continue;
    const feet = player.y + player.h + (nextY - player.y) * t;
    if (player.y + player.h <= p.y || feet <= p.y || feet >= p.y + sides.depth) continue;
    limit = movingRight ? Math.min(limit, edge - player.w) : Math.max(limit, edge);
  }
  if (limit !== player.x) { player.x = limit; player.vx = 0; }
}

function update() {
  if (paused || ended) return;

  frame++;
  if (currentScene === level8Scene) {
    level8Ball.ticks++;
    if (level8LaserImagesReady()) {
      level8Lasers.ticks = (level8Lasers.ticks + 1) % (level8Lasers.offTicks + level8Lasers.onTicks);
    }
  }
  if (player.invincible > 0) player.invincible--;
  if (player.attackTimer > 0) player.attackTimer--;
  if (player.attackCooldown > 0) player.attackCooldown--;

  if (keys.left) {
    player.vx = -player.speed;
    player.facing = -1;
  } else if (keys.right) {
    player.vx = player.speed;
    player.facing = 1;
  } else {
    player.vx *= 0.72;
  }

  updateRoboSprings();
  updateRoboChains();
  updateLevel8Claws();
  const carriedPlatform = movePlatforms();
  if (player.grabbedBy) {
    player.x = player.grabbedBy.x - player.w / 2;
    player.vx = 0;
    player.vy = 0;
    player.onGround = false;
  } else if (!updateClimbing()) {
    player.vy += 0.72;
    if (player.vy > 18) player.vy = 18;
    const previousX = player.x;
    player.x += player.vx;
    resolveIslandSides(previousX, player.y + player.vy);
    const previousBottom = player.y + player.h;
    player.y += player.vy;
    player.onGround = false;
    resolveVertical(previousBottom, carriedPlatform);
    if (player.onGround) {
      player.vineJumping = false;
      player.vineGrabBlocks = [];
    } else if (player.vineJumping) {
      tryJumpVineGrab(previousX, previousBottom);
      player.vineGrabBlocks = player.vineGrabBlocks.filter(v =>
        player.x + player.w >= v.x - 8 && player.x <= v.x + 8);
    }
  }
  tryRoboChainGrab();
  tryLevel8ClawGrab();
  updateRoboGate();

  if (player.x < 0) player.x = 0;
  if (player.x + player.w > (currentScene.width ?? W)) player.x = (currentScene.width ?? W) - player.w;
  // Проверяем после приземления, чтобы не задеть опоры у воды.
  const overWater = player.x + player.w > currentScene.waterLeft && player.x < currentScene.waterRight;
  if ((!player.onGround && overWater && player.y + player.h >= (currentScene.waterY ?? 810)) || player.y > (currentScene.height ?? H) + 80) {
    loseLife();
    if (!ended) rescueFromFall();
    return;
  }
  rememberSafePosition();

  // Фиолетовый портал возвращает к началу, сохраняя жизни и собранные предметы.
  if (currentScene.portal && rectsOverlap(player, currentScene.portal)) {
    setScene(firstScene);
    return;
  }

  // Шипы снизу островов безопасны; остальные опасности снимают сердце.
  if (player.invincible <= 0 && ((currentScene.spikes || []).some(spike =>
    spike.orientation !== "down" && rectsOverlap(player, spikeHitbox(spike))) ||
    (currentScene === level8Scene && (touchesLevel8Ball(player) || touchesLevel8Laser(player))))) {
    loseLife();
    return;
  }

  // Враги: патруль по платформе, анимация, столкновения с игроком.
  enemies.forEach(enemy => {
    if (enemy.state === "dead") return;
    enemy.animOffset++;
    if (enemy.hitFlash > 0) enemy.hitFlash--;
    if (enemy.state === "dying") {
      enemy.deathTimer++;
      if (enemy.deathTimer > 48) enemy.state = "dead";
      return;
    }
    if (enemy.kind === "boss") {
      updateBoss(enemy);
      updateBossAttack(enemy);
      if (rectsOverlap(player, enemy)) loseLife(); // прыжком сверху босса не победить
      return;
    }
    enemy.x += enemy.dir * enemy.speed;
    if (enemy.x < enemy.platform.x + 6) {
      enemy.x = enemy.platform.x + 6;
      enemy.dir = 1;
    } else if (enemy.x + enemy.w > enemy.platform.x + enemy.platform.w - 6) {
      enemy.x = enemy.platform.x + enemy.platform.w - 6 - enemy.w;
      enemy.dir = -1;
    }
    if (rectsOverlap(player, enemy)) {
      const stomp = player.vy > 1 && (player.y + player.h - enemy.y) < 24;
      if (stomp && !["mob5", "mob6", "mob7"].includes(enemy.kind)) {
        damageEnemy(enemy);
        player.vy = -11;
        player.onGround = false;
      } else {
        loseLife();
      }
    }
  });

  if (ended) return;
  updateBossProjectiles();
  if (ended) return;

  // Снаряды кристалла: летят по направлению взгляда героя.
  projectiles.forEach(p => {
    p.x += p.vx;
    p.life--;
    enemies.forEach(enemy => {
      if (enemy.state !== "patrol" || p.life <= 0) return;
      const hit = { x: p.x - 11, y: p.y - 11, w: 22, h: 22 };
      if (rectsOverlap(hit, enemy)) {
        if (enemy.kind === "boss") hitBossFromBehind(enemy, p);
        else damageEnemy(enemy);
        p.life = 0;
      }
    });
  });
  projectiles = projectiles.filter(p => p.life > 0 && p.x > -30 && p.x < (currentScene.width ?? W) + 30);

  collectibles.forEach(item => {
    if (item.collected) return;
    const size = item.kind === "star" ? 52 : 44;
    const itemRect = { x: item.x - size / 2, y: item.y - size / 2, w: size, h: size };
    if (rectsOverlap(player, itemRect)) {
      item.collected = true;
      coinCount++;
      updateHud();
      for (let i = 0; i < 12; i++) {
        particles.push({
          x: item.x,
          y: item.y,
          vx: (Math.random() - 0.5) * 7,
          vy: (Math.random() - 0.8) * 7,
          life: 45,
          color: item.kind === "star" ? "#fff17a" : "#ffcf32"
        });
      }
    }
  });

  // Сердечки восстанавливают жизнь, но не расходуются при полном здоровье.
  for (const item of currentScene.healthPickups || []) {
    if (item.collected || lives >= 3) continue;
    const hit = {x: item.x - 21, y: item.y - 21, w: 42, h: 42};
    if (rectsOverlap(player, hit)) {
      item.collected = true;
      lives++;
      updateHud();
    }
  }

  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.18;
    p.life--;
  });
  particles = particles.filter(p => p.life > 0);

  const finish = currentScene.exit
    ? platforms.find(p => p.id === currentScene.exit.platformId)
    : platforms.find(p => p.id === "finish");
  // В Робомире выход находится в середине открытого проёма, а не за краем карты.
  const atGateExit = currentScene === roboScene &&
    player.x + player.w / 2 >= roboGate.x + roboGate.width / 2 &&
    player.x < roboGate.x + roboGate.width &&
    player.y + player.h > roboGate.y + roboGate.height * 0.4 &&
    player.y < roboGate.y + roboGate.height;
  const passedFinish = currentScene === roboScene ? atGateExit :
    currentScene.exit ? player.x >= currentScene.exit.x : player.x + player.w >= (currentScene.width ?? W);
  const bossDefeated = !currentScene.requiresBossDefeated || enemies.some(e => e.kind === "boss" && e.state === "dead");
  const canExit = bossDefeated && (currentScene !== roboScene || roboGate.frameIndex === roboGateFrames.length - 1);
  const atFinishHeight = currentScene === roboScene || (finish && player.onGround && player.y + player.h === finish.y);
  if (canExit && passedFinish && atFinishHeight) {
    const nextScene = scenes[scenes.indexOf(currentScene) + 1];
    if (nextScene) {
      setScene(nextScene);
    } else {
      ended = true;
      showOverlay("win");
    }
  }
}

// При приближении к выходу ворота открываются один раз и остаются открытыми.
function updateRoboGate() {
  if (currentScene !== roboScene) return;
  if (!roboGate.triggered && player.x + player.w >= roboGate.x - 280 * roboScale &&
      player.x <= roboGate.x + roboGate.width &&
      player.y + player.h >= roboGate.y + roboGate.height * 0.55 &&
      player.y < roboGate.y + roboGate.height) {
    roboGate.triggered = true;
  }
  if (roboGate.triggered && roboGate.frameIndex < roboGateFrames.length - 1 && ++roboGate.ticks >= 5) {
    roboGate.ticks = 0;
    roboGate.frameIndex++;
  }
}

// Захватываем первую лиану, пересечённую за физический шаг прыжка, даже
// если при движении за один кадр герой успел бы пролететь мимо её центра.
function tryJumpVineGrab(previousX, previousBottom) {
  const vines = currentScene.vines || [];
  const dx = player.x - previousX;
  const dy = player.y + player.h - previousBottom;
  const interval = (origin, delta, min, max) => {
    if (!delta) return origin >= min && origin <= max ? [0,1] : null;
    const a=(min-origin)/delta, b=(max-origin)/delta;
    return [Math.max(0,Math.min(a,b)), Math.min(1,Math.max(a,b))];
  };
  let selected = null, first = Infinity;
  for (const vine of vines) {
    if (player.vineGrabBlocks.includes(vine)) continue;
    const horizontal = interval(previousX + player.w/2, dx, vine.x-6, vine.x+6);
    const vertical = interval(previousBottom, dy, vine.top+0.5, vine.bottom);
    if (!horizontal || !vertical) continue;
    const enter = Math.max(horizontal[0],vertical[0]);
    const exit = Math.min(horizontal[1],vertical[1]);
    if (enter <= exit && enter < first) { selected=vine; first=enter; }
  }
  if (!selected) return;
  player.x = selected.x - player.w / 2;
  player.y = Math.max(selected.top, Math.min(selected.bottom, previousBottom+dy*first)) - player.h;
  player.vx = 0; player.vy = 0;
  player.onGround = false;
  player.climbing = selected;
  player.climbDirection = 0;
  player.climbFrame = 0;
  player.vineJumping = false;
  // Кнопку направления, удержанную при прыжке, надо отпустить перед сходом.
  player.vineAutoHold = !!(keys.left || keys.right);
}

// Each claw can reach a nearby player below it, but not through a platform.
// The descending claw holds the player in place until a fresh jump press.
function roboChainTip(chain) {
  return chain.top + chain.width * 265 / 130;
}

function updateRoboChains() {
  if (currentScene !== roboScene) return;
  for (const chain of roboChains) {
    const delta = chain.targetOffset - chain.offset;
    chain.offset += Math.sign(delta) * Math.min(Math.abs(delta), 12 * roboScale);
  }
  const blocked = player.grabBlockedChain;
  if (blocked && (Math.abs(player.x + player.w / 2 - blocked.x) > blocked.width / 2 + player.w / 2 ||
      player.y > roboChainTip(blocked) + 290 * roboScale)) player.grabBlockedChain = null;
}

function tryRoboChainGrab() {
  if (currentScene !== roboScene || player.grabbedBy) return;
  for (const chain of roboChains) {
    if (chain === player.grabBlockedChain || chain.offset > 0) continue;
    const tip = roboChainTip(chain);
    const center = player.x + player.w / 2;
    if (Math.abs(center - chain.x) > chain.width * 0.32 ||
        player.y + player.h < tip - 40 * roboScale || player.y > tip + 260 * roboScale) continue;
    const blocked = platforms.some(p =>
      chain.x > p.x && chain.x < p.x + p.w && p.y > tip && p.y < player.y);
    if (blocked) continue;
    chain.targetOffset = Math.max(0, player.y + 25 * roboScale - tip);
    player.grabbedBy = chain;
    player.climbing = null;
    player.climbDirection = 0;
    player.x = chain.x - player.w / 2;
    player.vx = 0;
    player.vy = 0;
    player.onGround = false;
    return;
  }
}

// Клешни плавно двигаются сами; при захвате тянутся к игроку и удерживают
// его до прыжка. Платформы не позволяют схватить через пол.
function updateLevel8Claws() {
  if (currentScene !== level8Scene) return;
  for (let i=0;i<level8Claws.length;i++) {
    const claw=level8Claws[i];
    if (!level8ClawReady(i)) continue;
    claw.ticks++;
    const automatic = (1 - Math.cos((claw.ticks+claw.phase)*2*Math.PI/240))*20*level8Scale;
    const target = player.grabbedBy === claw ? claw.targetOffset : automatic;
    const delta=target-claw.offset;
    claw.offset += Math.sign(delta)*Math.min(Math.abs(delta), (player.grabbedBy === claw ? 8 : 2)*level8Scale);
  }
  const blocked=player.grabBlockedChain;
  if (blocked && level8Claws.includes(blocked) &&
      (Math.abs(player.x+player.w/2-blocked.x)>blocked.width/2+player.w/2 ||
       player.y>level8ClawTip(blocked)+160*level8Scale)) player.grabBlockedChain=null;
}
function tryLevel8ClawGrab() {
  if (currentScene !== level8Scene || player.grabbedBy || player.climbing?.kind === "chain") return;
  for (let i=0;i<level8Claws.length;i++) {
    const claw=level8Claws[i];
    if (!level8ClawReady(i) || claw === player.grabBlockedChain) continue;
    const tip=level8ClawTip(claw), center=player.x+player.w/2;
    if (Math.abs(center-claw.x)>claw.width*.32 || player.y+player.h<tip-25*level8Scale ||
        player.y>tip+120*level8Scale) continue;
    if (platforms.some(p=>claw.x>p.x && claw.x<p.x+p.w && p.y>tip && p.y<player.y)) continue;
    claw.targetOffset=Math.max(0,player.y+25*level8Scale-(claw.jawTop+65*level8Scale));
    player.grabbedBy=claw;player.climbing=null;player.climbDirection=0;
    player.x=claw.x-player.w/2;player.vx=0;player.vy=0;player.onGround=false;
    return;
  }
}

// A spring extends only while the hero stands on its cap. The player follows
// the cap each time the pose changes; leaving it lets the spring compress again.
function updateRoboSprings() {
  if (currentScene !== roboScene) return;
  for (const spring of roboSprings) {
    const riding = player.onGround && !player.climbing &&
      Math.abs(player.y + player.h - spring.y) < 0.01 &&
      player.x < spring.x + spring.w && player.x + player.w > spring.x;
    const target = riding ? roboSpringFrameTops.length - 1 : 0;
    if (spring.frameIndex === target) { spring.ticks = 0; continue; }
    if (++spring.ticks < 4) continue;
    spring.ticks = 0;
    const oldY = spring.y;
    spring.frameIndex += Math.sign(target - spring.frameIndex);
    spring.y = spring.bottom - (444 - roboSpringFrameTops[spring.frameIndex]) * spring.width / 218;
    if (riding) player.y += spring.y - oldY;
  }
}

// Перемещение платформ происходит в физических шагах и при паузе останавливается.
function movePlatforms() {
  let carried = null;
  for (const p of platforms) {
    if (!p.moving) continue;
    p.previousY = p.y;
    // Не двигать опору, пока на карте виден неподвижный оригинал лифта.
    if (p.ready && !p.ready()) continue;
    const next = p.y + p.dir * p.speed;
    if (next <= p.minY) {
      p.y = p.minY;
      p.dir = 1;
    } else if (next >= p.maxY) {
      p.y = p.maxY;
      p.dir = -1;
    } else {
      p.y = next;
    }
    if (!carried && player.onGround && Math.abs(player.y + player.h - p.previousY) < 0.01 &&
        player.x < p.x + p.w && player.x + player.w > p.x) {
      player.y += p.y - p.previousY;
      carried = p;
    }
  }
  return carried;
}

function resolveVertical(previousBottom, carriedPlatform = null) {
  if (player.vy < 0) return;
  // Среди пересечённых за кадр поверхностей выбираем самую верхнюю.
  const landing = platforms
    .filter(p => player.x < p.x + p.w && player.x + player.w > p.x &&
      previousBottom <= (p === carriedPlatform ? p.y : (p.moving ? p.previousY ?? p.y : p.y)) &&
      player.y + player.h >= p.y)
    .sort((a, b) => a.y - b.y)[0];
  if (landing) {
    player.y = landing.y - player.h;
    player.vy = 0;
    player.onGround = true;
  }
}

function drawCoin(item) {
  const bob = Math.sin(frame * 0.08 + item.x) * 4;
  const y = item.y + bob;
  const frames = currentScene.itemStyle === "robo" ? roboCoinFrames : currentScene.itemStyle === "blood" ? bloodCoinFrames : coinFrames;
  const frameImage = frames[Math.floor(frame / 5) % frames.length];
  if (frameImage && frameImage.complete && frameImage.naturalWidth > 0) {
    const dh = 48;
    const dw = dh * (frameImage.naturalWidth / frameImage.naturalHeight);
    ctx.drawImage(frameImage, item.x - dw / 2, y - dh / 2, dw, dh);
  }
}

function drawHealthPickup(item) {
  const image = healthPickupFrames[Math.floor(frame / 5) % healthPickupFrames.length];
  if (!image || !image.complete || image.naturalWidth === 0) return;
  const height = 42;
  const width = height * image.naturalWidth / image.naturalHeight;
  const bob = Math.sin(frame * 0.07 + item.x) * 5;
  ctx.drawImage(image, item.x - width / 2, item.y + bob - height / 2, width, height);
}

function drawStar(item) {
  const bob = Math.sin(frame * 0.07 + item.x) * 5;
  const frames = currentScene.itemStyle === "robo" ? roboStarFrames : currentScene.itemStyle === "blood" ? bloodStarFrames : starFrames;
  const frameImage = frames[Math.floor(frame / 5) % frames.length];
  if (frameImage && frameImage.complete && frameImage.naturalWidth > 0) {
    const height = 60;
    const width = height * frameImage.naturalWidth / frameImage.naturalHeight;
    ctx.drawImage(frameImage, item.x - width / 2, item.y + bob - height / 2, width, height);
  }
}

// Рисует кадр с сохранением пропорций: высота dh, ширина по пропорциям кадра.
// Кадры выровнены по низу-центру, поэтому рисуем от низа (bottomY) и центра (cx).
function drawFrameBottomCenter(frameImage, cx, bottomY, dh, flip) {
  if (!frameImage || !frameImage.complete || frameImage.naturalWidth === 0) return;
  const dw = dh * (frameImage.naturalWidth / frameImage.naturalHeight);
  ctx.save();
  ctx.translate(cx, bottomY);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(frameImage, -dw / 2, -dh, dw, dh);
  ctx.restore();
}

function drawHero() {
  if (player.invincible > 0 && Math.floor(player.invincible / 5) % 2 === 0) return;

  let frameImage = heroFrames.idle[0];

  if (player.climbing) {
    const frames = player.climbDirection < 0 ? heroFrames.ladderUp
      : player.climbDirection > 0 ? heroFrames.ladderDown : heroFrames.ladderIdle;
    const step = player.climbDirection ? player.climbFrame : frame;
    frameImage = frames[Math.floor(step / (player.climbDirection ? 6 : 18)) % frames.length];
  } else if (player.attackTimer > 0) {
    // Все кадры атаки равномерно распределены по прежним 24 шагам.
    const idx = Math.min(heroFrames.attack.length - 1, Math.floor((24 - player.attackTimer) * heroFrames.attack.length / 24));
    frameImage = heroFrames.attack[idx];
  } else if (!player.onGround) {
    // В воздухе — беговая поза, чуть медленнее
    frameImage = heroFrames.run[Math.floor(frame / 10) % heroFrames.run.length];
  } else if (Math.abs(player.vx) > 0.5) {
    frameImage = heroFrames.run[Math.floor(frame / 7) % heroFrames.run.length];
  } else {
    frameImage = heroFrames.idle[Math.floor(frame / 18) % heroFrames.idle.length];
  }

  // Размер сохраняем прежним, но опираем нижний край кадра на ноги хитбокса.
  // Тогда персонаж стоит на верхней границе платформы, а не проваливается в неё.
  const dh = player.h + 36;
  if (frameImage && frameImage.complete && frameImage.naturalWidth > 0) {
    const dw = dh * (frameImage.naturalWidth / frameImage.naturalHeight);
    ctx.save();
    ctx.translate(player.x + player.w / 2, player.y + player.h);
    ctx.scale(player.climbing ? 1 : player.facing, 1);
    ctx.drawImage(frameImage, -dw / 2, -dh, dw, dh);
    ctx.restore();
  }
}

function drawEnemy(enemy) {
  if (enemy.state === "dead") return;
  const set = mobFrames[enemy.kind];
  const cx = enemy.x + enemy.w / 2;
  const bottomY = enemy.y + enemy.h + (currentScene.enemyBottomOffset ?? 6);
  const dh = enemy.visualHeight ?? 56;
  // Исходные кадры mob3 направлены вправо, в отличие от mob1 и mob2.
  const mob3Flip = enemy.kind === "mob3" && enemy.dir === -1;

  if (enemy.kind === "robot2") {
    const index = Math.floor(enemy.animOffset / 8) % set.walk.length;
    drawFrameBottomCenter(set.walk[index], cx, bottomY, dh, enemy.dir === -1);
    return;
  }
  if (enemy.kind === "robot1") {
    const frames = enemy.state === "dying" ? set.death : enemy.dir < 0 ? set.left : set.right;
    const index = enemy.state === "dying" ? Math.min(frames.length-1, Math.floor(enemy.deathTimer * frames.length / 49)) : Math.floor(enemy.animOffset / 8) % frames.length;
    drawFrameBottomCenter(frames[index], cx, bottomY, dh, false);
    return;
  }
  if (enemy.kind === "boss") {
    const frames = enemy.state === "dying" || enemy.hitStun > 0 || enemy.shotWindup > 0 ? set.open
      : Math.abs(enemy.vx ?? 0) > 0.1 || !enemy.onGround ? set.walk : set.idle;
    const index = enemy.state === "dying" ? Math.min(frames.length - 1, Math.floor(enemy.deathTimer / 8))
      : Math.floor(enemy.animOffset / 8) % frames.length;
    drawFrameBottomCenter(frames[index], cx, bottomY, dh, enemy.dir === -1);
    return;
  }
  if (enemy.state === "dying") {
    // Анимация смерти: hurt-кадры по порядку (боль -> головокружение -> лужа)
    const hurtFrames = set.hurt ?? set.idle ?? (enemy.dir < 0 ? set.left : set.right);
    const idx = Math.min(hurtFrames.length - 1, hurtFrames.length > 6
      ? Math.floor(enemy.deathTimer * hurtFrames.length / 49) : Math.floor(enemy.deathTimer / 8));
    const flip = mob3Flip || ((enemy.kind === "mob6" || enemy.kind === "mob7") && enemy.dir === 1);
    drawFrameBottomCenter(hurtFrames[idx], cx, bottomY, dh, flip);
    return;
  }

  if (enemy.kind === "mob5" || enemy.kind === "mob4") {
    const frames = enemy.dir < 0 ? set.left : set.right;
    drawFrameBottomCenter(frames[Math.floor(enemy.animOffset / 8) % frames.length], cx, bottomY, dh, false);
    return;
  }

  if (enemy.kind === "mob6" || enemy.kind === "mob7") {
    const frames = set.walk;
    drawFrameBottomCenter(frames[Math.floor(enemy.animOffset / 8) % frames.length], cx, bottomY, dh, enemy.dir === 1);
    return;
  }

  // Патруль: цикл 100 кадров — сначала присед (squash), потом ходьба (walk).
  // Для mob3 отражаем кадры при движении влево, для других — вправо.
  const cycle = enemy.animOffset % 100;
  if (cycle < 20) {
    const idleFrames = set.squash ?? set.idle;
    const idx = set.squash ? Math.floor(cycle / 4) % idleFrames.length
      : Math.floor(cycle * idleFrames.length / 20);
    drawFrameBottomCenter(idleFrames[idx], cx, bottomY, dh, mob3Flip);
  } else {
    const idx = Math.floor((cycle - 20) / 8) % set.walk.length;
    const flip = enemy.kind === "mob3" ? mob3Flip : enemy.dir === 1;
    drawFrameBottomCenter(set.walk[idx], cx, bottomY, dh, flip);
  }
}

function drawProjectile(p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.shadowColor = "#7ee7ff";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 13);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.fillStyle = "#6ee7ff";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#d9fbff";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(0, 13);
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.stroke();
  ctx.restore();
}

// Пена находится в фоне карты, поэтому прозрачные кадры рисуются поверх него.
let waterfalls = [
  { x: 228, y: 668, phase: 0 },
  { x: 885, y: 710, phase: 1 }
];
firstScene.waterfalls = waterfalls;

// При переходе сохраняются жизни и собранные предметы, меняется только участок карты.
function setScene(scene) {
  level8Ball.ticks = 0;
  level8Lasers.ticks = 0;
  roboGate.triggered = false; roboGate.frameIndex = 0; roboGate.ticks = 0;
  for (const chain of roboChains) { chain.offset = 0; chain.targetOffset = 0; }
  for (const claw of level8Claws) { claw.offset = 0; claw.targetOffset = 0; claw.ticks = 0; }
  player.grabbedBy = null;
  player.grabBlockedChain = null;
  player.vineJumping = false;
  player.vineAutoHold = false;
  player.vineGrabBlocks = [];
  for (const spring of roboSprings) {
    spring.frameIndex = 0;
    spring.ticks = 0;
    spring.y = spring.bottom - (444 - roboSpringFrameTops[0]) * spring.width / 218;
  }
  currentScene = scene;
  platforms = scene.platforms;
  for (const p of platforms) {
    if (p.moving) {
      p.y = p.startY;
      p.previousY = p.y;
      p.dir = p.startDir;
    }
  }
  bridges = scene.bridges;
  collectibles = scene.collectibles;
  enemyDefs = scene.enemyDefs;
  waterfalls = scene.waterfalls;
  player.spawnX = scene.spawnX;
  player.spawnY = scene.spawnY;
  player.x = scene.spawnX;
  player.y = scene.spawnY;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.climbing = null;
  player.climbDirection = 0;
  player.climbFrame = 0;
  player.ladderGrabBlocked = false;
  player.attackTimer = 0;
  player.attackCooldown = 0;
  enemies = makeEnemies();
  projectiles = [];
  bossProjectiles = [];
  lastSafePosition = null;
  particles = [];
}

// Переход доступен также во время паузы и после завершения игры.
function jumpToScene(index) {
  const scene = scenes[index];
  if (!scene) return;
  paused = false;
  ended = false;
  if (lives <= 0) lives = 3;
  keys.left = false;
  keys.right = false;
  downKeys.clear();
  upKeys.clear();
  spaceJumpHeld = false;
  setScene(scene);
  player.invincible = 0;
  hideOverlay();
  updateHud();
}

function drawWaterfallFoam() {
  const frames = currentScene.foamFrames ?? foamFrames;
  for (const waterfall of waterfalls) {
    const image = frames[(Math.floor(frame / 12) + waterfall.phase) % frames.length];
    if (image && image.complete && image.naturalWidth > 0) {
      ctx.drawImage(image, waterfall.x, waterfall.y, waterfall.w ?? 171, waterfall.h ?? 90);
    }
  }
}

// Frames share a bottom anchor for springs and a top anchor for chains, so the
// compression/extension animation stays attached to the existing structures.
function drawRoboMachinery() {
  if (currentScene !== roboScene) return;
  const chainCycle = Math.floor(frame / 14) % 4;
  const chainIndex = chainCycle < 3 ? chainCycle : 1;
  for (const object of roboSprings) {
    const spring = roboSpringFrames[object.frameIndex];
    if (spring && spring.complete && spring.naturalWidth > 0) {
      const height=object.width*spring.naturalHeight/spring.naturalWidth;
      ctx.drawImage(spring,object.x,object.bottom-height,object.width,height);
    }
  }
  for (const object of roboChains) {
    const chain = roboChainFrames[object.offset > 0 || player.grabbedBy === object ? 2 : chainIndex];
    if (!chain || !chain.complete || !chain.naturalWidth) continue;
    const unit = object.width / chain.naturalWidth;
    const left = object.x - object.width / 2;
    if (object.offset <= 0) {
      ctx.drawImage(chain,left,object.top,object.width,chain.naturalHeight*unit);
      continue;
    }
    // Keep the ceiling mount fixed and tile links as the claw descends.
    ctx.drawImage(chain,0,0,130,24,left,object.top,object.width,24*unit);
    const linkHeight = 42 * unit;
    for (let y=0; y<object.offset; y+=linkHeight) {
      const height=Math.min(linkHeight,object.offset-y);
      ctx.drawImage(chain,43,30,44,height/unit,left+43*unit,object.top+24*unit+y,44*unit,height);
    }
    ctx.drawImage(chain,0,24,130,244,left,object.top+24*unit+object.offset,object.width,244*unit);
  }
}

// Непрозрачные кадры перекрывают старый нарисованный на карте затвор;
// последний показывает тёмный открытый проём, а не прежнюю закрытую дверь.
function drawRoboGate() {
  if (currentScene !== roboScene) return;
  const image = roboGateFrames[roboGate.frameIndex];
  if (image && image.complete && image.naturalWidth > 0) {
    ctx.drawImage(image,roboGate.x,roboGate.y,roboGate.width,roboGate.height);
  }
}

// Оригинальная кабина движется вместе с опорой. Звенья повторяются без
// растягивания; цепь прикреплена к потолку и следует за кабиной.
function drawLevel8Elevator() {
  if (currentScene !== level8Scene || !level8ElevatorReady()) return;
  const [background,chain,cabin] = level8ElevatorImages;
  const scale=level8Scale, offset=level8Elevator.y-level8Elevator.startY;
  ctx.drawImage(background,590*scale,825*scale,126*scale,300*scale);
  const top=831*scale, bottom=969*scale+offset, length=121*scale;
  for (let y=top;y<bottom;y+=length) {
    const height=Math.min(length,bottom-y);
    ctx.drawImage(chain,0,0,19,height/scale,645*scale,y,19*scale,height);
  }
  ctx.drawImage(cabin,598*scale,965*scale+offset,110*scale,150*scale);
}

// Подменяем старые нарисованные клешни на кадры из «цепь.png»;
// верхний металл остаётся на фоне, подвижная цепь всегда присоединена к нему.
function drawLevel8Claws() {
  if (currentScene !== level8Scene) return;
  const boxes=[[332,563,87,92],[443,929,89,93]];
  for (let i=0;i<level8Claws.length;i++) {
    if (!level8ClawReady(i)) continue;
    const c=level8Claws[i], [x,y,w,h]=boxes[i], chain=roboChainFrames[0];
    ctx.drawImage(level8ClawBackgrounds[i],x*level8Scale,y*level8Scale,w*level8Scale,h*level8Scale);
    ctx.drawImage(chain,43,25,44,82,c.x-13.5*level8Scale,c.top,27*level8Scale,c.jawTop-c.top+c.offset+3*level8Scale);
    ctx.drawImage(chain,0,105,130,106,c.x-c.width/2,c.jawTop+c.offset,c.width,65*level8Scale);
  }
}

// Когда лучи выключены, закрываем нарисованные на карте светящиеся полосы;
// при включении виден исходный рисунок, а координаты урона совпадают с ним.
function drawLevel8Lasers() {
  if (currentScene !== level8Scene || level8LasersActive()) return;
  level8Lasers.patches.forEach(([x,y,w,h],i) =>
    ctx.drawImage(level8LaserOffFrames[i],x*level8Scale,y*level8Scale,w*level8Scale,h*level8Scale));
}

// Сначала восстанавливаем фон на месте прежнего неподвижного шара,
// затем рисуем цепь и шар в текущем положении. При загрузке остаётся оригинал карты.
function drawLevel8Ball() {
  if (currentScene !== level8Scene || !level8BallReady()) return;
  const offset = level8BallOffset();
  ctx.drawImage(level8BallImages[0],280*level8Scale,0,80*level8Scale,180*level8Scale);
  ctx.drawImage(level8BallImages[1],303*level8Scale,0,18*level8Scale,(111+offset)*level8Scale);
  ctx.drawImage(level8BallImages[2],284*level8Scale,(99+offset)*level8Scale,70*level8Scale,76*level8Scale);
}

// Фигуры за решёткой и красным окном — часть фона, без столкновений.
// Маски сохраняют нарисованные на переднем плане цепь, платформу и трубы.
// Физика работает с частотой 60 Гц: 120 шагов — две секунды на кадр.
const level8FigureFrameTicks = 120;
function drawLevel8FigureFrame(frames, x, y, w, h, ticksPerFrame=level8FigureFrameTicks) {
  const ready = img => img && img.complete && img.naturalWidth > 0;
  const current = frames[Math.floor(frame / ticksPerFrame) % frames.length];
  const image = ready(current) ? current : frames.find(ready);
  if (image) ctx.drawImage(image,x*level8Scale,y*level8Scale,w*level8Scale,h*level8Scale);
}
function drawLevel8Figure() {
  if (currentScene !== level8Scene) return;
  drawLevel8FigureFrame(level8FigureFrames,504,30,130,132);
}
function drawLevel8Figure2() {
  if (currentScene !== level8Scene) return;
  drawLevel8FigureFrame(level8Figure2Frames,27,493,99,132);
}

// Красная жидкость использует готовые кадры из «жижа.png»; маска кадров
// оставляет переднюю трубу и металлический пол неподвижными.
function drawLevel8Liquid() {
  if (currentScene !== level8Scene) return;
  drawLevel8FigureFrame(level8LiquidFrames,590,1370,266,90,8);
}

function drawLevel8Decor() {
  if (currentScene !== level8Scene) return;
  drawLevel8FigureFrame(level8FanFrames,841,870,66,67,8);
  drawLevel8FigureFrame(level8GearFrames,464,1398,88,84,8);
  drawLevel8FigureFrame(level8Figure3Frames,36,914,90,170);
}

// Два непрозрачных кадра точно совпадают с табличкой, нарисованной на карте.
// Полсекунды светится стрелка вправо, полсекунды экран погашен.
function drawLevel8Arrow() {
  if (currentScene !== level8Scene) return;
  const ready = img => img && img.complete && img.naturalWidth > 0;
  const frameImage = level8ArrowFrames[Math.floor(frame / 30) % level8ArrowFrames.length];
  const image = ready(frameImage) ? frameImage : level8ArrowFrames.find(ready);
  if (image) ctx.drawImage(image,79*level8Scale,146*level8Scale,70*level8Scale,70*level8Scale);
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  const sceneWidth = currentScene.width ?? W, sceneHeight = currentScene.height ?? H;
  const cameraX = sceneWidth < W ? (sceneWidth - W) / 2 : Math.max(0, Math.min(sceneWidth - W, player.x + player.w / 2 - W / 2));
  const cameraY = Math.max(0, Math.min(sceneHeight - H, player.y + player.h / 2 - H / 2));
  ctx.translate(-cameraX, -cameraY);
  if (currentScene.image.complete && currentScene.image.naturalWidth > 0) ctx.drawImage(currentScene.image, 0, 0, sceneWidth, sceneHeight);
  else {
    ctx.fillStyle = "#70d0ee";
    ctx.fillRect(0, 0, W, H);
  }

  drawWaterfallFoam();
  drawRoboMachinery();
  drawRoboGate();
  drawLevel8Ball();
  drawLevel8Lasers();
  drawLevel8Elevator();
  drawLevel8Claws();
  drawLevel8Liquid();
  drawLevel8Decor();
  drawLevel8Figure();
  drawLevel8Figure2();
  drawLevel8Arrow();
  if (platformImage.complete && platformImage.naturalWidth > 0) {
    for (const p of platforms) {
      if (p.moving && p.sprite !== "level8Elevator") ctx.drawImage(platformImage, p.x, p.y, p.w,
        p.w * platformImage.naturalHeight / platformImage.naturalWidth);
    }
  }

  collectibles.forEach(item => {
    if (!item.collected) {
      if (item.kind === "star") drawStar(item);
      else drawCoin(item);
    }
  });

  for (const item of currentScene.healthPickups || []) {
    if (!item.collected) drawHealthPickup(item);
  }

  enemies.forEach(enemy => {
    ctx.save();
    if (enemy.hitFlash > 0 && Math.floor(enemy.hitFlash / 3) % 2 === 0) ctx.globalAlpha = 0.45;
    drawEnemy(enemy);
    ctx.restore();
  });

  projectiles.forEach(drawProjectile);
  bossProjectiles.forEach(p => {
    const image = bossBallFrames[Math.floor(frame / 7) % bossBallFrames.length];
    drawFrameBottomCenter(image, p.x, p.y + 18, 36, p.vx < 0);
  });

  particles.forEach(p => {
    ctx.globalAlpha = Math.min(1, p.life / 20);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  drawHero();
  ctx.restore();
  drawBossHealth();
}

// Физика и анимация рассчитываются с прежней скоростью 60 шагов в секунду,
// независимо от частоты обновления экрана.
const FIXED_STEP = 1000 / 60;
let lastFrameTime;
let accumulatedTime = 0;
let gameStarted = false;

function loop(timestamp) {
  if (lastFrameTime === undefined) lastFrameTime = timestamp;
  accumulatedTime += Math.min(Math.max(timestamp - lastFrameTime, 0), 100);
  lastFrameTime = timestamp;
  while (accumulatedTime + 1e-7 >= FIXED_STEP) {
    update();
    accumulatedTime -= FIXED_STEP;
  }
  draw();
  requestAnimationFrame(loop);
}

function startGame() {
  if (gameStarted) return;
  gameStarted = true;
  updateHud();
  requestAnimationFrame(loop);
}

levelImage.onload = startGame;
levelImage.onerror = startGame;
if (levelImage.complete) startGame();
