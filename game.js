const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const VIEW_WIDTH = 320;
const VIEW_HEIGHT = 180;
const RENDER_SCALE = 2;
ctx.imageSmoothingEnabled = true;

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW_WIDTH * RENDER_SCALE * ratio;
  canvas.height = VIEW_HEIGHT * RENDER_SCALE * ratio;
  ctx.setTransform(RENDER_SCALE * ratio, 0, 0, RENDER_SCALE * ratio, 0, 0);
  ctx.imageSmoothingEnabled = true;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const groundTop = 127;
const levelWidth = 960;
const gravity = 0.28;
const jumpStrength = -5.8;
const heroStart = { x: 18, y: groundTop - 20 };
const hero = { x: 18, y: 107, width: 12, height: 20, speed: 1.8, facing: 'right', velocityY: 0, onGround: true };
const keys = { left: false, right: false };
let cameraX = 0;
let currentLevel = 1;
let lives = 3;
let score = 0;
let won = false;
let gameOver = false;

const level1 = {
  ground: [{ x: 0, width: 235 }, { x: 275, width: 265 }, { x: 575, width: 385 }],
  platforms: [
    { x: 65, y: 99, width: 54, height: 5 }, { x: 150, y: 76, width: 58, height: 5 },
    { x: 310, y: 103, width: 58, height: 5 }, { x: 405, y: 82, width: 62, height: 5 },
    { x: 490, y: 59, width: 52, height: 5 }, { x: 625, y: 98, width: 64, height: 5 },
    { x: 730, y: 73, width: 58, height: 5 }, { x: 835, y: 101, width: 66, height: 5 },
  ],
  clouds: [{ x: 35, y: 30 }, { x: 239, y: 20 }, { x: 355, y: 38 }, { x: 530, y: 25 }, { x: 680, y: 34 }, { x: 850, y: 18 }],
  flag: { x: 930, poleTop: 70 },
  coins: [
    { x: 28, y: 86 }, { x: 78, y: 78 }, { x: 161, y: 54 }, { x: 190, y: 103 }, { x: 292, y: 112 },
    { x: 330, y: 82 }, { x: 410, y: 60 }, { x: 440, y: 45 }, { x: 510, y: 37 }, { x: 522, y: 80 },
    { x: 600, y: 111 }, { x: 650, y: 75 }, { x: 705, y: 110 }, { x: 745, y: 51 }, { x: 772, y: 105 },
    { x: 820, y: 112 }, { x: 855, y: 78 }, { x: 882, y: 67 }, { x: 915, y: 112 }, { x: 938, y: 90 },
  ],
};

// Level 2 follows the sketch: city building, moon, stages, villains, final stage, and flag.
const level2 = {
  // After the first stage the route is suspended over one continuous gap.
  ground: [{ x: 0, width: 180 }, { x: 740, width: 220 }],
  platforms: [
    { x: 177, y: 106, width: 42, height: 5, label: 'stage 1' },
    { x: 235, y: 94, width: 52, height: 5, label: 'stage 2' },
    { x: 305, y: 82, width: 58, height: 5, label: 'stage 3' },
    { x: 390, y: 100, width: 58, height: 5, label: 'stage 1' },
    { x: 480, y: 88, width: 64, height: 5, label: 'stage 2' },
    { x: 585, y: 76, width: 64, height: 5, label: 'stage 3' },
    { x: 700, y: 64, width: 112, height: 5, label: 'final stage' },
  ],
  clouds: [],
  flag: { x: 930, poleTop: 69 },
  coins: [
    { x: 154, y: 101 }, { x: 198, y: 78 }, { x: 250, y: 69 }, { x: 320, y: 57 },
    { x: 405, y: 75 }, { x: 500, y: 63 }, { x: 610, y: 51 }, { x: 725, y: 39 },
    { x: 775, y: 39 }, { x: 845, y: 105 }, { x: 885, y: 92 }, { x: 925, y: 108 },
  ],
  enemies: [
    { x: 246, y: 74, width: 13, height: 20, left: 238, right: 279, speed: 0.65, direction: 1, big: false },
    { x: 495, y: 68, width: 13, height: 20, left: 486, right: 535, speed: 0.75, direction: -1, big: false },
    { x: 735, y: 44, width: 18, height: 20, left: 710, right: 795, speed: 0.4, direction: 1, big: true },
  ],
};
let coins = level1.coins.map((coin) => ({ ...coin, collected: false }));
const playAgain = document.querySelector('#play-again');

function rect(x, y, width, height, color) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), width, height); }
function roundedRect(x, y, width, height, radius, color) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + width - r, y); ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r); ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height); ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.fill();
}
function glowCircle(x, y, radius, color, blur = 8) {
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function gradientRect(x, y, width, height, top, bottom) {
  const gradient = ctx.createLinearGradient(0, y, 0, y + height);
  gradient.addColorStop(0, top); gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient; ctx.fillRect(x, y, width, height);
}
function activeLevel() { return currentLevel === 1 ? level1 : level2; }
function horizontalOverlap(item) { return hero.x + hero.width > item.x && hero.x < item.x + item.width; }
function fullyOverGround(ground) { return hero.x >= ground.x && hero.x + hero.width <= ground.x + ground.width; }

function drawCloud(x, y) {
  ctx.save(); ctx.shadowColor = 'rgb(92 120 150 / 18%)'; ctx.shadowBlur = 5;
  roundedRect(x, y + 5, 36, 9, 5, '#f7fbf4');
  glowCircle(x + 12, y + 5, 7, '#fffdf7', 0); glowCircle(x + 23, y + 5, 8, '#fffdf7', 0);
  ctx.restore();
}

function drawMeadowBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sky.addColorStop(0, '#75c9e1'); sky.addColorStop(0.5, '#b7e4e4'); sky.addColorStop(1, '#f4dfbd');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  glowCircle(255, 35, 18, '#ffe2a0', 18);
  ctx.fillStyle = '#fff1c2'; ctx.beginPath(); ctx.arc(255, 35, 10, 0, Math.PI * 2); ctx.fill();

  // Layered hills make the quiet level feel like a place rather than a flat backdrop.
  ctx.fillStyle = '#9acfc0'; ctx.beginPath(); ctx.moveTo(0, 109);
  ctx.quadraticCurveTo(43, 73, 89, 108); ctx.quadraticCurveTo(137, 58, 193, 108);
  ctx.quadraticCurveTo(245, 76, 320, 105); ctx.lineTo(320, 127); ctx.lineTo(0, 127); ctx.fill();
  ctx.fillStyle = '#77b89f'; ctx.beginPath(); ctx.moveTo(0, 119);
  ctx.quadraticCurveTo(54, 91, 108, 119); ctx.quadraticCurveTo(168, 83, 224, 118);
  ctx.quadraticCurveTo(278, 94, 320, 115); ctx.lineTo(320, 127); ctx.lineTo(0, 127); ctx.fill();
}

function drawMeadowGroundDetails(x, width) {
  // Dirt layers, stones, roots, and little grass clusters stay decorative only.
  const dirt = ctx.createLinearGradient(0, groundTop + 4, 0, VIEW_HEIGHT);
  dirt.addColorStop(0, '#a97859'); dirt.addColorStop(0.35, '#8a5d4c'); dirt.addColorStop(1, '#674653');
  ctx.fillStyle = dirt; ctx.fillRect(x, groundTop + 5, width, VIEW_HEIGHT - groundTop - 5);
  for (let localX = 12; localX < width - 8; localX += 27) {
    const stoneX = x + localX;
    roundedRect(stoneX, 144 + (localX % 11), 5, 2, 1, '#b98868');
    roundedRect(stoneX + 10, 164 - (localX % 9), 3, 2, 1, '#5f4550');
    ctx.strokeStyle = '#5e8c68'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(stoneX + 18, groundTop + 5); ctx.quadraticCurveTo(stoneX + 15, groundTop + 10, stoneX + 19, groundTop + 14); ctx.stroke();
  }
  for (let grassX = x + 8; grassX < x + width; grassX += 31) {
    ctx.strokeStyle = '#5f9e72'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(grassX, groundTop + 1); ctx.lineTo(grassX - 2, groundTop - 4); ctx.moveTo(grassX, groundTop + 1); ctx.lineTo(grassX + 3, groundTop - 5); ctx.stroke();
  }
}

function drawNeonCity() {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sky.addColorStop(0, '#30366f');
  sky.addColorStop(0.56, '#252a62');
  sky.addColorStop(1, '#171b45');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // A few quiet lights keep the skyline cozy instead of visually noisy.
  rect(25, 18, 2, 2, '#ffe9a6'); rect(91, 20, 2, 2, '#8de9e0'); rect(191, 17, 2, 2, '#f4a6dc');
  rect(311, 27, 2, 2, '#ffe9a6');
  // The sketch's bright crescent moon.
  glowCircle(267, 28, 14, '#ffe36d', 12);
  ctx.fillStyle = '#30366f'; ctx.beginPath(); ctx.arc(274, 23, 13, 0, Math.PI * 2); ctx.fill();
  rect(253, 44, 3, 3, '#f4a6dc'); rect(278, 50, 2, 2, '#72e7e4');
  // Hazy distant skyline adds depth behind the brighter foreground buildings.
  ctx.fillStyle = '#3d427f';
  for (let x = 0; x < VIEW_WIDTH; x += 24) {
    const height = 18 + (x * 7 % 24); ctx.fillRect(x, 119 - height, 18, height);
  }
  const buildings = [
    { x: 18, y: 55, w: 42, h: 72, c: '#353875' }, { x: 73, y: 37, w: 38, h: 90, c: '#30346d' },
    { x: 121, y: 61, w: 48, h: 66, c: '#3a3c82' }, { x: 180, y: 44, w: 34, h: 83, c: '#30346d' },
    { x: 224, y: 60, w: 50, h: 67, c: '#3a3c82' }, { x: 282, y: 40, w: 38, h: 87, c: '#30346d' },
  ];
  const neonColors = ['#55e8df', '#f05cc2', '#ffe36d', '#8d7cff'];
  for (const [buildingIndex, building] of buildings.entries()) {
    gradientRect(building.x, building.y, building.w, building.h, building.c, '#202452');
    ctx.save(); ctx.shadowColor = buildingIndex % 2 ? '#ef56ad' : '#55e8df'; ctx.shadowBlur = 5;
    rect(building.x, building.y, 2, building.h, buildingIndex % 2 ? '#ef56ad' : '#55e8df'); ctx.restore();
    for (let wx = building.x + 7; wx < building.x + building.w - 4; wx += 13) {
      for (let wy = building.y + 8, row = 0; wy < groundTop - 8; wy += 14, row += 1) {
        roundedRect(wx, wy, 5, 5, 1, neonColors[(buildingIndex + row) % neonColors.length]);
      }
    }
  }
  rect(74, 34, 36, 3, '#55e8df'); rect(121, 58, 48, 2, '#f05cc2');
  rect(180, 41, 34, 3, '#ffe36d'); rect(225, 57, 49, 2, '#8d7cff');
  ctx.save(); ctx.shadowColor = '#f05cc2'; ctx.shadowBlur = 8;
  roundedRect(12, 78, 20, 8, 2, '#e94fa7'); roundedRect(17, 80, 10, 2, 1, '#ffe36d');
  roundedRect(237, 80, 25, 8, 2, '#4154bf'); roundedRect(241, 82, 17, 2, 1, '#55e8df'); ctx.restore();
  // Street-level reflections and lamps make the lower city readable.
  gradientRect(0, 116, VIEW_WIDTH, 7, '#252967', '#15183d');
  for (let lampX = 22; lampX < VIEW_WIDTH; lampX += 42) {
    rect(lampX, 105, 1, 14, '#6e76bd'); glowCircle(lampX + 1, 104, 2, '#ffe36d', 7);
  }
  gradientRect(0, 123, VIEW_WIDTH, 4, '#8177cf', '#45458d');
}

function drawScene() {
  const level = activeLevel();
  if (currentLevel === 2) drawNeonCity();
  else {
    drawMeadowBackground();
    for (const cloud of level.clouds) { const x = cloud.x - cameraX * 0.35; if (x > -40 && x < VIEW_WIDTH) drawCloud(x, cloud.y); }
    rect(0, 119, VIEW_WIDTH, 8, '#d9eee0');
  }
  for (const ground of level.ground) {
    const x = ground.x - cameraX; if (x + ground.width < 0 || x > VIEW_WIDTH) continue;
    if (currentLevel === 2) {
      gradientRect(x, groundTop, ground.width, VIEW_HEIGHT - groundTop, '#3c3d91', '#202355');
      roundedRect(x, groundTop - 1, ground.width, 6, 2, '#ec6bc3'); rect(x, groundTop + 3, ground.width, 2, '#7664c0');
    } else {
      drawMeadowGroundDetails(x, ground.width);
      roundedRect(x, groundTop - 1, ground.width, 6, 2, '#8fbe8a'); rect(x, groundTop + 3, ground.width, 2, '#cfe8b8');
    }
  }
  for (const platform of level.platforms) {
    const x = platform.x - cameraX; if (x + platform.width < 0 || x > VIEW_WIDTH) continue;
    const base = currentLevel === 2 ? '#4347a0' : '#8fbe8a';
    const edge = currentLevel === 2 ? '#ed65c0' : '#c5e2ae';
    ctx.save(); ctx.shadowColor = currentLevel === 2 ? '#ef56ad' : 'rgb(71 114 75 / 25%)'; ctx.shadowBlur = 5;
    roundedRect(x, platform.y, platform.width, platform.height + 2, 2, base); ctx.restore();
    roundedRect(x + 3, platform.y, platform.width - 6, 2, 1, edge);
  }
  for (const coin of coins) {
      if (coin.collected) continue; const x = coin.x - cameraX; if (x < -10 || x > VIEW_WIDTH) continue;
      glowCircle(x + 4, coin.y + 5, 5, '#f4bf4b', 5); glowCircle(x + 3, coin.y + 3, 2, '#fff4b2', 0);
  }
  const flagX = level.flag.x - cameraX;
  rect(flagX, level.flag.poleTop, 2, groundTop - level.flag.poleTop, currentLevel === 2 ? '#e9e8ff' : '#806b83');
  ctx.save(); ctx.shadowColor = currentLevel === 2 ? '#ef56ad' : '#e58b83'; ctx.shadowBlur = 5;
  roundedRect(flagX + 2, level.flag.poleTop + 3, 20, 11, 2, currentLevel === 2 ? '#ef56ad' : '#e58b83'); ctx.restore();
  rect(flagX + 4, level.flag.poleTop + 4, 12, 2, currentLevel === 2 ? '#ffe36d' : '#f4b09a');
  if (currentLevel === 2) for (const enemy of level.enemies) drawEnemy(enemy);
}

function drawEnemy(enemy) {
  const x = Math.round(enemy.x - cameraX); const y = Math.round(enemy.y); const color = enemy.big ? '#ef56ad' : '#d84a78';
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = enemy.big ? 8 : 4;
  roundedRect(x + 2, y, enemy.width - 4, 5, 2, '#f5c2d4'); roundedRect(x, y + 3, enemy.width, 11, 3, color); ctx.restore();
  rect(x + 2, y + 6, 3, 3, '#171b4a'); rect(x + enemy.width - 5, y + 6, 3, 3, '#171b4a');
  roundedRect(x + 2, y + 13, 4, 7, 2, '#592b70'); roundedRect(x + enemy.width - 6, y + 13, 4, 7, 2, '#592b70');
}

function drawHero() {
  const x = Math.round(hero.x - cameraX); const y = Math.round(hero.y);
  ctx.save(); ctx.shadowColor = currentLevel === 2 ? '#ef56ad' : 'rgb(66 100 72 / 30%)'; ctx.shadowBlur = 4;
  roundedRect(x - 2, groundTop - 1, 16, 3, 2, currentLevel === 2 ? '#1a174b' : '#86b77f'); ctx.restore();
  roundedRect(x + 2, y, 8, 3, 2, '#d95752'); roundedRect(x + 1, y + 2, 10, 4, 2, '#d95752'); rect(x + 3, y, 5, 1, '#f07868');
  if (hero.facing === 'right') rect(x + 8, y + 4, 5, 2, '#c74649'); else rect(x - 1, y + 4, 5, 2, '#c74649');
  rect(x + 1, y + 5, 10, 6, '#f2c6a5');
  if (hero.facing === 'right') { rect(x + 8, y + 5, 4, 3, '#f2c6a5'); rect(x + 8, y + 6, 2, 2, '#5c5363'); rect(x + 7, y + 8, 4, 2, '#754f4a'); rect(x + 10, y + 9, 2, 1, '#b8756a'); }
  else { rect(x - 1, y + 5, 4, 3, '#f2c6a5'); rect(x + 2, y + 6, 2, 2, '#5c5363'); rect(x + 1, y + 8, 4, 2, '#754f4a'); rect(x, y + 9, 2, 1, '#b8756a'); }
  roundedRect(x + 2, y + 11, 8, 5, 2, '#d95752'); roundedRect(x + 3, y + 13, 6, 5, 1, '#397fa1'); rect(x + 4, y + 13, 2, 2, '#f4cf5d'); rect(x + 8, y + 13, 2, 2, '#f4cf5d');
  rect(x, y + 12, 2, 4, '#f2c6a5'); rect(x + 10, y + 12, 2, 4, '#f2c6a5'); rect(x + 1, y + 16, 4, 4, '#7b4e3e'); rect(x + 7, y + 16, 4, 4, '#7b4e3e');
}

function drawHud() {
  const panel = currentLevel === 2 ? '#24245c' : '#fff8ed';
  const border = currentLevel === 2 ? '#ef56ad' : '#e4c9ad';
  const ink = currentLevel === 2 ? '#fff3a8' : '#5c5363';
  ctx.save(); ctx.shadowColor = 'rgb(12 15 45 / 35%)'; ctx.shadowBlur = 6;
  roundedRect(7, 7, 126, 16, 5, panel); ctx.restore();
  roundedRect(7, 7, 4, 16, 2, border); roundedRect(129, 7, 4, 16, 2, border);
  ctx.fillStyle = ink; ctx.font = 'bold 7px monospace';
  ctx.fillText(`WORLD ${currentLevel}`, 13, 16);
  ctx.fillText(`COINS ${String(score).padStart(2, '0')}`, 61, 16);
  ctx.fillText(`♥ ${lives}`, 106, 16);
}

function collectCoins() {
  for (const coin of coins) {
    const touching = hero.x < coin.x + 8 && hero.x + hero.width > coin.x && hero.y < coin.y + 11 && hero.y + hero.height > coin.y;
    if (!coin.collected && touching) { coin.collected = true; score += 1; }
  }
}

function resetHero(x = heroStart.x) {
  hero.x = x; hero.y = groundTop - hero.height; hero.velocityY = 0; hero.onGround = true; hero.facing = 'right'; cameraX = 0;
}

function resetLevel2Start() { resetHero(18); }
function loseLife() { lives -= 1; if (lives <= 0) { gameOver = true; playAgain.style.display = 'block'; } else resetHero(currentLevel === 1 ? heroStart.x : 18); }

function updateCamera() {
  const target = Math.max(0, Math.min(levelWidth - VIEW_WIDTH, hero.x - 100)); cameraX += (target - cameraX) * 0.12;
  if (Math.abs(target - cameraX) < 0.05) cameraX = target;
}

function changeToLevel2() {
  currentLevel = 2; coins = level2.coins.map((coin) => ({ ...coin, collected: false })); won = false; resetLevel2Start();
}

function updateEnemies() {
  for (const enemy of level2.enemies) {
    enemy.x += enemy.speed * enemy.direction;
    if (enemy.x <= enemy.left || enemy.x + enemy.width >= enemy.right) enemy.direction *= -1;
    const touching = hero.x < enemy.x + enemy.width && hero.x + hero.width > enemy.x && hero.y < enemy.y + enemy.height && hero.y + hero.height > enemy.y;
    if (touching) { loseLife(); return; }
  }
}

function update() {
  if (won || gameOver) return;
  if (keys.left) { hero.x -= hero.speed; hero.facing = 'left'; }
  if (keys.right) { hero.x += hero.speed; hero.facing = 'right'; }
  hero.x = Math.max(2, Math.min(levelWidth - hero.width - 2, hero.x));
  const level = activeLevel(); const previousBottom = hero.y + hero.height;
  hero.velocityY += gravity; hero.y += hero.velocityY;
  const currentBottom = hero.y + hero.height; const currentTop = hero.y; let landed = false;
  for (const platform of level.platforms) {
    if (hero.velocityY < 0 && horizontalOverlap(platform) && previousBottom >= platform.y + platform.height && currentTop <= platform.y + platform.height) { hero.y = platform.y + platform.height; hero.velocityY = 0; }
    if (hero.velocityY > 0 && horizontalOverlap(platform) && previousBottom <= platform.y && currentBottom >= platform.y) { hero.y = platform.y - hero.height; hero.velocityY = 0; landed = true; }
  }
  const onGround = !landed && hero.y >= groundTop - hero.height && hero.y + hero.height >= groundTop && level.ground.some((ground) => fullyOverGround(ground));
  if (onGround) { hero.y = groundTop - hero.height; hero.velocityY = 0; }
  hero.onGround = landed || onGround;
  if (hero.y > VIEW_HEIGHT + 24) { loseLife(); return; }
  collectCoins();
  if (currentLevel === 2) updateEnemies();
  if (hero.x + hero.width >= level.flag.x) { if (currentLevel === 1) changeToLevel2(); else { won = true; playAgain.style.display = 'block'; } }
  updateCamera();
}

function drawOverlay(title, detail) {
  const panel = currentLevel === 2 ? '#24245c' : '#fff8ed';
  const border = currentLevel === 2 ? '#ef56ad' : '#e4c9ad';
  const ink = currentLevel === 2 ? '#ffe36d' : '#806b83';
  ctx.save(); ctx.shadowColor = 'rgb(8 10 34 / 55%)'; ctx.shadowBlur = 14;
  roundedRect(78, 48, 164, 64, 8, panel); ctx.restore();
  ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.strokeRect(78, 48, 164, 64);
  roundedRect(88, 54, 144, 2, 1, border); roundedRect(88, 104, 144, 2, 1, border);
  ctx.fillStyle = ink; ctx.font = 'bold 17px monospace'; ctx.fillText(title, title === 'YOU WIN!' ? 111 : 97, 76);
  ctx.font = 'bold 7px monospace'; ctx.fillText(detail, 113, 92);
}
function render() { drawScene(); drawHero(); drawHud(); if (won) drawOverlay('YOU WIN!', `COINS: ${score}`); if (gameOver) drawOverlay('GAME OVER', `COINS: ${score}`); }

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (event.code === 'Space') { event.preventDefault(); if (!won && !gameOver && hero.onGround) { hero.velocityY = jumpStrength; hero.onGround = false; } return; }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || key === 'a' || key === 'd') { event.preventDefault(); keys.left = event.key === 'ArrowLeft' || key === 'a' || keys.left; keys.right = event.key === 'ArrowRight' || key === 'd' || keys.right; }
});
window.addEventListener('keyup', (event) => { const key = event.key.toLowerCase(); if (event.key === 'ArrowLeft' || key === 'a') keys.left = false; if (event.key === 'ArrowRight' || key === 'd') keys.right = false; });
playAgain.addEventListener('click', () => { currentLevel = 1; lives = 3; score = 0; coins = level1.coins.map((coin) => ({ ...coin, collected: false })); won = false; gameOver = false; playAgain.style.display = 'none'; resetHero(); });

function gameLoop() { update(); render(); requestAnimationFrame(gameLoop); }
gameLoop();
