const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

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
  ground: [{ x: 0, width: 180 }, { x: 220, width: 210 }, { x: 470, width: 230 }, { x: 740, width: 220 }],
  platforms: [
    { x: 177, y: 106, width: 42, height: 5, label: 'stage 1' },
    { x: 285, y: 92, width: 52, height: 5, label: 'stage 2' },
    { x: 395, y: 78, width: 58, height: 5, label: 'stage 3' },
    { x: 535, y: 100, width: 58, height: 5, label: 'stage 1' },
    { x: 670, y: 86, width: 64, height: 5, label: 'stage 2' },
    { x: 785, y: 70, width: 112, height: 5, label: 'final stage' },
  ],
  clouds: [],
  flag: { x: 930, poleTop: 69 },
  coins: [
    { x: 154, y: 101 }, { x: 198, y: 78 }, { x: 250, y: 92 }, { x: 300, y: 67 },
    { x: 350, y: 108 }, { x: 415, y: 53 }, { x: 475, y: 105 }, { x: 550, y: 73 },
    { x: 640, y: 88 }, { x: 705, y: 58 }, { x: 806, y: 50 }, { x: 885, y: 48 },
  ],
  enemies: [
    { x: 245, y: 107, width: 13, height: 20, left: 224, right: 330, speed: 0.65, direction: 1, big: false },
    { x: 485, y: 107, width: 13, height: 20, left: 474, right: 570, speed: 0.75, direction: -1, big: false },
    { x: 825, y: 50, width: 18, height: 20, left: 795, right: 875, speed: 0.4, direction: 1, big: true },
  ],
};
let coins = level1.coins.map((coin) => ({ ...coin, collected: false }));
const playAgain = document.querySelector('#play-again');

function rect(x, y, width, height, color) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), width, height); }
function activeLevel() { return currentLevel === 1 ? level1 : level2; }
function horizontalOverlap(item) { return hero.x + hero.width > item.x && hero.x < item.x + item.width; }
function fullyOverGround(ground) { return hero.x >= ground.x && hero.x + hero.width <= ground.x + ground.width; }

function drawCloud(x, y) {
  const cloud = '#f7fbf4';
  rect(x + 4, y + 4, 28, 7, cloud); rect(x + 9, y, 12, 5, cloud); rect(x + 16, y + 2, 12, 7, cloud); rect(x, y + 7, 36, 4, cloud);
}

function drawNeonCity() {
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#30366f');
  sky.addColorStop(0.56, '#252a62');
  sky.addColorStop(1, '#171b45');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // A few quiet lights keep the skyline cozy instead of visually noisy.
  rect(25, 18, 2, 2, '#ffe9a6'); rect(91, 20, 2, 2, '#8de9e0'); rect(191, 17, 2, 2, '#f4a6dc');
  rect(311, 27, 2, 2, '#ffe9a6');
  // The sketch's bright crescent moon.
  ctx.fillStyle = '#ffe36d'; ctx.beginPath(); ctx.arc(267, 28, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#171b4a'; ctx.beginPath(); ctx.arc(274, 23, 13, 0, Math.PI * 2); ctx.fill();
  rect(253, 44, 3, 3, '#f4a6dc'); rect(278, 50, 2, 2, '#72e7e4');
  const buildings = [
    { x: 18, y: 55, w: 42, h: 72, c: '#353875' }, { x: 73, y: 37, w: 38, h: 90, c: '#30346d' },
    { x: 121, y: 61, w: 48, h: 66, c: '#3a3c82' }, { x: 180, y: 44, w: 34, h: 83, c: '#30346d' },
    { x: 224, y: 60, w: 50, h: 67, c: '#3a3c82' }, { x: 282, y: 40, w: 38, h: 87, c: '#30346d' },
  ];
  const neonColors = ['#55e8df', '#f05cc2', '#ffe36d', '#8d7cff'];
  for (const [buildingIndex, building] of buildings.entries()) {
    rect(building.x, building.y, building.w, building.h, building.c);
    rect(building.x, building.y, 2, building.h, buildingIndex % 2 ? '#ef56ad' : '#55e8df');
    for (let wx = building.x + 7; wx < building.x + building.w - 4; wx += 13) {
      for (let wy = building.y + 8, row = 0; wy < groundTop - 8; wy += 14, row += 1) {
        rect(wx, wy, 5, 5, neonColors[(buildingIndex + row) % neonColors.length]);
      }
    }
  }
  rect(74, 34, 36, 3, '#55e8df'); rect(121, 58, 48, 2, '#f05cc2');
  rect(180, 41, 34, 3, '#ffe36d'); rect(225, 57, 49, 2, '#8d7cff');
  rect(0, 123, canvas.width, 4, '#5752a2');
}

function drawScene() {
  const level = activeLevel();
  if (currentLevel === 2) drawNeonCity();
  else {
    rect(0, 0, canvas.width, canvas.height, '#bde5ed');
    for (const cloud of level.clouds) { const x = cloud.x - cameraX * 0.35; if (x > -40 && x < canvas.width) drawCloud(x, cloud.y); }
    rect(0, 119, canvas.width, 8, '#d9eee0');
  }
  for (const ground of level.ground) {
    const x = ground.x - cameraX; if (x + ground.width < 0 || x > canvas.width) continue;
    rect(x, groundTop, ground.width, canvas.height - groundTop, currentLevel === 2 ? '#292a72' : '#a9d59e');
    rect(x, groundTop, ground.width, 4, currentLevel === 2 ? '#e457b2' : '#8fbe8a');
    rect(x, groundTop + 4, ground.width, 3, currentLevel === 2 ? '#6b55b9' : '#b9dda9');
  }
  for (const platform of level.platforms) {
    const x = platform.x - cameraX; if (x + platform.width < 0 || x > canvas.width) continue;
    const base = currentLevel === 2 ? '#4347a0' : '#8fbe8a';
    const edge = currentLevel === 2 ? '#ed65c0' : '#c5e2ae';
    rect(x, platform.y, platform.width, platform.height, base); rect(x + 2, platform.y + 1, platform.width - 4, 2, edge);
  }
  for (const coin of coins) {
      if (coin.collected) continue; const x = coin.x - cameraX; if (x < -10 || x > canvas.width) continue;
      rect(x + 2, coin.y, 4, 2, '#ffe69a'); rect(x, coin.y + 2, 8, 7, '#e9b94e'); rect(x + 2, coin.y + 2, 3, 5, '#fff0a9'); rect(x + 2, coin.y + 9, 4, 2, '#d99c36');
  }
  const flagX = level.flag.x - cameraX;
  rect(flagX, level.flag.poleTop, 3, groundTop - level.flag.poleTop, currentLevel === 2 ? '#d8d6ef' : '#806b83');
  rect(flagX + 3, level.flag.poleTop + 3, 19, 10, currentLevel === 2 ? '#ef56ad' : '#e58b83');
  rect(flagX + 3, level.flag.poleTop + 3, 14, 3, currentLevel === 2 ? '#ffe36d' : '#f4b09a');
  if (currentLevel === 2) for (const enemy of level.enemies) drawEnemy(enemy);
}

function drawEnemy(enemy) {
  const x = Math.round(enemy.x - cameraX); const y = Math.round(enemy.y); const color = enemy.big ? '#ef56ad' : '#d84a78';
  rect(x + 2, y, enemy.width - 4, 3, '#f5c2d4'); rect(x, y + 3, enemy.width, 10, color);
  rect(x + 2, y + 6, 3, 3, '#171b4a'); rect(x + enemy.width - 5, y + 6, 3, 3, '#171b4a');
  rect(x + 2, y + 13, 4, 7, '#592b70'); rect(x + enemy.width - 6, y + 13, 4, 7, '#592b70');
}

function drawHero() {
  const x = Math.round(hero.x - cameraX); const y = Math.round(hero.y);
  rect(x - 2, groundTop - 1, 16, 2, currentLevel === 2 ? '#1a174b' : '#86b77f');
  rect(x + 2, y, 8, 2, '#d95752'); rect(x + 1, y + 2, 10, 3, '#d95752'); rect(x + 3, y, 5, 1, '#f07868');
  if (hero.facing === 'right') rect(x + 8, y + 4, 5, 2, '#c74649'); else rect(x - 1, y + 4, 5, 2, '#c74649');
  rect(x + 1, y + 5, 10, 6, '#f2c6a5');
  if (hero.facing === 'right') { rect(x + 8, y + 5, 4, 3, '#f2c6a5'); rect(x + 8, y + 6, 2, 2, '#5c5363'); rect(x + 7, y + 8, 4, 2, '#754f4a'); rect(x + 10, y + 9, 2, 1, '#b8756a'); }
  else { rect(x - 1, y + 5, 4, 3, '#f2c6a5'); rect(x + 2, y + 6, 2, 2, '#5c5363'); rect(x + 1, y + 8, 4, 2, '#754f4a'); rect(x, y + 9, 2, 1, '#b8756a'); }
  rect(x + 2, y + 11, 8, 4, '#d95752'); rect(x + 3, y + 13, 6, 5, '#397fa1'); rect(x + 4, y + 13, 2, 2, '#f4cf5d'); rect(x + 8, y + 13, 2, 2, '#f4cf5d');
  rect(x, y + 12, 2, 4, '#f2c6a5'); rect(x + 10, y + 12, 2, 4, '#f2c6a5'); rect(x + 1, y + 16, 4, 4, '#7b4e3e'); rect(x + 7, y + 16, 4, 4, '#7b4e3e');
}

function drawHud() {
  const panel = currentLevel === 2 ? '#24245c' : '#fff8ed';
  const border = currentLevel === 2 ? '#ef56ad' : '#e4c9ad';
  const ink = currentLevel === 2 ? '#fff3a8' : '#5c5363';
  rect(6, 6, 128, 17, '#101334'); rect(7, 7, 126, 15, panel);
  rect(7, 7, 3, 15, border); rect(130, 7, 3, 15, border);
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
  const target = Math.max(0, Math.min(levelWidth - canvas.width, hero.x - 100)); cameraX += (target - cameraX) * 0.12;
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
  if (hero.y > canvas.height + 24) { loseLife(); return; }
  collectCoins();
  if (currentLevel === 2) updateEnemies();
  if (hero.x + hero.width >= level.flag.x) { if (currentLevel === 1) changeToLevel2(); else { won = true; playAgain.style.display = 'block'; } }
  updateCamera();
}

function drawOverlay(title, detail) {
  const panel = currentLevel === 2 ? '#24245c' : '#fff8ed';
  const border = currentLevel === 2 ? '#ef56ad' : '#e4c9ad';
  const ink = currentLevel === 2 ? '#ffe36d' : '#806b83';
  rect(75, 45, 170, 70, '#101334');
  rect(78, 48, 164, 64, panel);
  ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.strokeRect(78, 48, 164, 64);
  rect(84, 54, 152, 2, border); rect(84, 104, 152, 2, border);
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
