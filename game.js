const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const levelImage = new Image();
levelImage.src = "уровень.png";

const heroSheet = new Image();
heroSheet.src = "sprites_hero.png";

const heroFrames = {
  run: [],
  attack: [],
  idle: []
};

for (let i = 0; i < 7; i++) {
  heroFrames.run.push({ x: 16 + i * 160, y: 0, width: 160 });
  heroFrames.attack.push({ x: 16 + i * 160, y: 256, width: 160 });
}

for (let i = 0; i < 6; i++) {
  heroFrames.idle.push({ x: i * 192, y: 512, width: 192 });
}

const W = 1693;
const H = 929;

const platforms = [
  { x: 0, y: 448, w: 270, h: 55 },
  { x: 455, y: 454, w: 405, h: 48 },
  { x: 878, y: 454, w: 134, h: 38 },
  { x: 1000, y: 541, w: 292, h: 50 },
  { x: 1290, y: 454, w: 403, h: 65 },
  { x: 1500, y: 745, w: 193, h: 55 },
  { x: 410, y: 752, w: 185, h: 50 },
  { x: 892, y: 744, w: 155, h: 48 },
  { x: 1180, y: 744, w: 290, h: 48 },
  { x: 0, y: 646, w: 205, h: 55 },
  { x: 0, y: 830, w: 1693, h: 99 }
];

const collectibles = [
  { x: 515, y: 363, collected: false, kind: "coin" },
  { x: 575, y: 363, collected: false, kind: "coin" },
  { x: 630, y: 363, collected: false, kind: "coin" },
  { x: 961, y: 150, collected: false, kind: "coin" },
  { x: 1018, y: 150, collected: false, kind: "coin" },
  { x: 1075, y: 150, collected: false, kind: "coin" },
  { x: 1400, y: 385, collected: false, kind: "star" },
  { x: 1230, y: 665, collected: false, kind: "coin" },
  { x: 1568, y: 665, collected: false, kind: "coin" }
];

const player = {
  x: 105,
  y: 370,
  w: 64,
  h: 82,
  vx: 0,
  vy: 0,
  speed: 6.2,
  jump: 15,
  onGround: false,
  facing: 1,
  invincible: 0,
  spawnX: 105,
  spawnY: 370
};

const keys = { left: false, right: false };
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
  coinCountEl.textContent = `${coinCount} / ${collectibles.length}`;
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
    overlayText.textContent = `Собрано монет и звёзд: ${coinCount} из ${collectibles.length}`;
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
  lives = 3;
  coinCount = 0;
  paused = false;
  ended = false;
  player.x = player.spawnX;
  player.y = player.spawnY;
  player.vx = 0;
  player.vy = 0;
  player.invincible = 0;
  collectibles.forEach(item => item.collected = false);
  particles = [];
  updateHud();
  hideOverlay();
}

function loseLife() {
  if (player.invincible > 0) return;
  lives -= 1;
  updateHud();
  if (lives <= 0) {
    ended = true;
    showOverlay("lose");
  } else {
    player.x = player.spawnX;
    player.y = player.spawnY;
    player.vx = 0;
    player.vy = 0;
    player.invincible = 120;
  }
}

function togglePause() {
  if (ended) return;
  paused = !paused;
  if (paused) showOverlay("pause");
  else hideOverlay();
}

pauseButton.addEventListener("click", togglePause);
overlayButton.addEventListener("click", () => {
  if (ended || lives <= 0 || coinCount === collectibles.length && player.x > 1570) {
    resetGame();
  } else if (paused) {
    paused = false;
    hideOverlay();
  } else {
    resetGame();
  }
});

window.addEventListener("keydown", event => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space", "KeyA", "KeyD", "KeyW"].includes(event.code)) {
    event.preventDefault();
  }
  if (event.code === "ArrowLeft" || event.code === "KeyA") keys.left = true;
  if (event.code === "ArrowRight" || event.code === "KeyD") keys.right = true;
  if (event.code === "ArrowUp" || event.code === "KeyW" || event.code === "Space") jump();
  if (event.code === "Escape" || event.code === "KeyP") togglePause();
  if (event.code === "Enter" && ended) resetGame();
});

window.addEventListener("keyup", event => {
  if (event.code === "ArrowLeft" || event.code === "KeyA") keys.left = false;
  if (event.code === "ArrowRight" || event.code === "KeyD") keys.right = false;
});

window.addEventListener("blur", () => {
  keys.left = false;
  keys.right = false;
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
  jump();
});
jumpButton.addEventListener("pointerup", () => jumpButton.classList.remove("active"));
jumpButton.addEventListener("pointercancel", () => jumpButton.classList.remove("active"));

function jump() {
  if (!paused && !ended && player.onGround) {
    player.vy = -player.jump;
    player.onGround = false;
  }
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function update() {
  if (paused || ended) return;

  frame++;
  if (player.invincible > 0) player.invincible--;

  if (keys.left) {
    player.vx = -player.speed;
    player.facing = -1;
  } else if (keys.right) {
    player.vx = player.speed;
    player.facing = 1;
  } else {
    player.vx *= 0.72;
  }

  player.vy += 0.72;
  if (player.vy > 18) player.vy = 18;

  player.x += player.vx;
  resolveHorizontal();

  player.y += player.vy;
  player.onGround = false;
  resolveVertical();

  if (player.x < 0) player.x = 0;
  if (player.x + player.w > W) player.x = W - player.w;
  if (player.y > H + 80) loseLife();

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

  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.18;
    p.life--;
  });
  particles = particles.filter(p => p.life > 0);

  if (player.x > 1560 && player.y > 330 && player.y < 470) {
    ended = true;
    showOverlay("win");
  }
}

function resolveHorizontal() {
  platforms.forEach(p => {
    if (rectsOverlap(player, p)) {
      if (player.vx > 0) player.x = p.x - player.w;
      else if (player.vx < 0) player.x = p.x + p.w;
      player.vx = 0;
    }
  });
}

function resolveVertical() {
  platforms.forEach(p => {
    if (rectsOverlap(player, p)) {
      if (player.vy > 0) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
      } else if (player.vy < 0) {
        player.y = p.y + p.h;
        player.vy = 0;
      }
    }
  });
}

function drawCoin(item) {
  const bob = Math.sin(frame * 0.08 + item.x) * 4;
  const y = item.y + bob;
  ctx.save();
  ctx.translate(item.x, y);
  ctx.scale(Math.max(0.32, Math.abs(Math.cos(frame * 0.06))), 1);
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 25, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ffad20";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#dc7418";
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 18, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe34a";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#fff6a0";
  ctx.stroke();
  ctx.restore();
}

function drawStar(item) {
  const bob = Math.sin(frame * 0.07 + item.x) * 5;
  ctx.save();
  ctx.translate(item.x, item.y + bob);
  ctx.rotate(Math.sin(frame * 0.035) * 0.08);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 5;
    const radius = i % 2 === 0 ? 30 : 13;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = "#ffd85a";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#dc8d1d";
  ctx.stroke();
  ctx.restore();
}

function drawHero() {
  if (player.invincible > 0 && Math.floor(player.invincible / 5) % 2 === 0) return;

  let frameImage = heroFrames.idle[0];

  if (!player.onGround) {
    frameImage = heroFrames.attack[2];
  } else if (Math.abs(player.vx) > 0.5) {
    frameImage = heroFrames.run[Math.floor(frame / 8) % heroFrames.run.length];
  } else {
    frameImage = heroFrames.idle[Math.floor(frame / 18) % heroFrames.idle.length];
  }

  ctx.save();
  ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
  ctx.scale(player.facing, 1);
  if (heroSheet.complete && heroSheet.naturalWidth > 0) {
    ctx.drawImage(
      heroSheet,
      frameImage.x,
      frameImage.y,
      frameImage.width,
      256,
      -player.w / 2 - 8,
      -player.h / 2 - 18,
      player.w + 16,
      player.h + 36
    );
  }
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  if (levelImage.complete) ctx.drawImage(levelImage, 0, 0, W, H);
  else {
    ctx.fillStyle = "#70d0ee";
    ctx.fillRect(0, 0, W, H);
  }

  collectibles.forEach(item => {
    if (!item.collected) {
      if (item.kind === "star") drawStar(item);
      else drawCoin(item);
    }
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
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

let gameStarted = false;
function startGame() {
  if (gameStarted) return;
  gameStarted = true;
  updateHud();
  loop();
}

levelImage.addEventListener("load", startGame, { once: true });
levelImage.addEventListener("error", startGame, { once: true });
if (levelImage.complete) startGame();
