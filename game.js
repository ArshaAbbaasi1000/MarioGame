const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const levelWidth = 960;
const groundTop = 127;
const heroStart = { x: 18, y: groundTop - 20 };
const hero = { x: heroStart.x, y: heroStart.y, width: 12, height: 20, speed: 1.8, facing: 'right', velocityY: 0, onGround: true };
const keys = { left: false, right: false };
const gravity = 0.28;
const jumpStrength = -5.8;
let cameraX = 0;
let lives = 3;
let score = 0;
let won = false;
let gameOver = false;

// Level objects are stored in world coordinates.
const groundSegments = [
  { x: 0, width: 235 }, { x: 275, width: 265 }, { x: 575, width: 385 },
];
const platforms = [
  { x: 65, y: 99, width: 54, height: 5 },
  { x: 150, y: 76, width: 58, height: 5 },
  { x: 310, y: 103, width: 58, height: 5 },
  { x: 405, y: 82, width: 62, height: 5 },
  { x: 490, y: 59, width: 52, height: 5 },
  { x: 625, y: 98, width: 64, height: 5 },
  { x: 730, y: 73, width: 58, height: 5 },
  { x: 835, y: 101, width: 66, height: 5 },
];
const clouds = [
  { x: 35, y: 30 }, { x: 239, y: 20 }, { x: 355, y: 38 },
  { x: 530, y: 25 }, { x: 680, y: 34 }, { x: 850, y: 18 },
];
const startingCoins = [
  { x: 28, y: 86 }, { x: 78, y: 78 }, { x: 161, y: 54 }, { x: 190, y: 103 },
  { x: 292, y: 112 }, { x: 330, y: 82 }, { x: 410, y: 60 }, { x: 440, y: 45 },
  { x: 510, y: 37 }, { x: 522, y: 80 }, { x: 600, y: 111 }, { x: 650, y: 75 },
  { x: 705, y: 110 }, { x: 745, y: 51 }, { x: 772, y: 105 }, { x: 820, y: 112 },
  { x: 855, y: 78 }, { x: 882, y: 67 }, { x: 915, y: 112 }, { x: 938, y: 90 },
];
let coins = startingCoins.map((coin) => ({ ...coin, collected: false }));
const flag = { x: 930, poleTop: 70, poleBottom: groundTop };
const playAgain = document.querySelector('#play-again');

function rect(x, y, width, height, color) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), width, height); }

function drawCloud(x, y) {
  const cloud = '#f7fbf4';
  rect(x + 4, y + 4, 28, 7, cloud); rect(x + 9, y, 12, 5, cloud);
  rect(x + 16, y + 2, 12, 7, cloud); rect(x, y + 7, 36, 4, cloud);
}

function drawScene() {
  rect(0, 0, canvas.width, canvas.height, '#bde5ed');
  for (const cloud of clouds) {
    const x = cloud.x - cameraX * 0.35;
    if (x > -40 && x < canvas.width) drawCloud(x, cloud.y);
  }
  rect(0, 119, canvas.width, 8, '#d9eee0');
  for (const ground of groundSegments) {
    const x = ground.x - cameraX;
    if (x + ground.width < 0 || x > canvas.width) continue;
    rect(x, groundTop, ground.width, canvas.height - groundTop, '#a9d59e');
    rect(x, groundTop, ground.width, 4, '#8fbe8a');
    rect(x, groundTop + 4, ground.width, 3, '#b9dda9');
  }
  for (const platform of platforms) {
    const x = platform.x - cameraX;
    if (x + platform.width < 0 || x > canvas.width) continue;
    rect(x, platform.y, platform.width, platform.height, '#8fbe8a');
    rect(x + 2, platform.y + 1, platform.width - 4, 2, '#c5e2ae');
  }
  for (const coin of coins) {
    if (coin.collected) continue;
    const x = coin.x - cameraX;
    if (x < -10 || x > canvas.width) continue;
    rect(x + 2, coin.y, 4, 2, '#ffe69a'); rect(x, coin.y + 2, 8, 7, '#e9b94e');
    rect(x + 2, coin.y + 2, 3, 5, '#fff0a9'); rect(x + 2, coin.y + 9, 4, 2, '#d99c36');
  }
  const flagX = flag.x - cameraX;
  rect(flagX, flag.poleTop, 3, flag.poleBottom - flag.poleTop, '#806b83');
  rect(flagX + 3, flag.poleTop + 3, 19, 10, '#e58b83');
  rect(flagX + 3, flag.poleTop + 3, 14, 3, '#f4b09a');
}

function drawHero() {
  const x = Math.round(hero.x - cameraX); const y = Math.round(hero.y);
  rect(x - 2, groundTop - 1, 16, 2, '#86b77f');
  rect(x + 2, y, 8, 2, '#d95752'); rect(x + 1, y + 2, 10, 3, '#d95752'); rect(x + 3, y, 5, 1, '#f07868');
  if (hero.facing === 'right') rect(x + 8, y + 4, 5, 2, '#c74649'); else rect(x - 1, y + 4, 5, 2, '#c74649');
  rect(x + 1, y + 5, 10, 6, '#f2c6a5');
  if (hero.facing === 'right') {
    rect(x + 8, y + 5, 4, 3, '#f2c6a5'); rect(x + 8, y + 6, 2, 2, '#5c5363');
    rect(x + 7, y + 8, 4, 2, '#754f4a'); rect(x + 10, y + 9, 2, 1, '#b8756a');
  } else {
    rect(x - 1, y + 5, 4, 3, '#f2c6a5'); rect(x + 2, y + 6, 2, 2, '#5c5363');
    rect(x + 1, y + 8, 4, 2, '#754f4a'); rect(x, y + 9, 2, 1, '#b8756a');
  }
  rect(x + 2, y + 11, 8, 4, '#d95752'); rect(x + 3, y + 13, 6, 5, '#397fa1');
  rect(x + 4, y + 13, 2, 2, '#f4cf5d'); rect(x + 8, y + 13, 2, 2, '#f4cf5d');
  rect(x, y + 12, 2, 4, '#f2c6a5'); rect(x + 10, y + 12, 2, 4, '#f2c6a5');
  rect(x + 1, y + 16, 4, 4, '#7b4e3e'); rect(x + 7, y + 16, 4, 4, '#7b4e3e');
}

function drawHud() {
  rect(7, 7, 112, 15, '#fff8ed'); ctx.fillStyle = '#5c5363'; ctx.font = '8px monospace';
  ctx.fillText(`COINS: ${score} / 20`, 11, 17); ctx.fillText(`LIVES: ${lives}`, 72, 17);
}

function horizontalOverlap(item) { return hero.x + hero.width > item.x && hero.x < item.x + item.width; }
function collectCoins() {
  for (const coin of coins) {
    const touching = hero.x < coin.x + 8 && hero.x + hero.width > coin.x && hero.y < coin.y + 11 && hero.y + hero.height > coin.y;
    if (!coin.collected && touching) { coin.collected = true; score += 1; }
  }
}

function resetHeroToStart() {
  hero.x = heroStart.x; hero.y = heroStart.y; hero.velocityY = 0; hero.onGround = true; hero.facing = 'right'; cameraX = 0;
}

function loseLife() {
  lives -= 1;
  if (lives <= 0) { gameOver = true; playAgain.style.display = 'block'; } else resetHeroToStart();
}

function updateCamera() {
  const target = Math.max(0, Math.min(levelWidth - canvas.width, hero.x - 100));
  cameraX += (target - cameraX) * 0.12;
  if (Math.abs(target - cameraX) < 0.05) cameraX = target;
}

function update() {
  if (won || gameOver) return;
  if (keys.left) { hero.x -= hero.speed; hero.facing = 'left'; }
  if (keys.right) { hero.x += hero.speed; hero.facing = 'right'; }
  hero.x = Math.max(2, Math.min(levelWidth - hero.width - 2, hero.x));

  const previousBottom = hero.y + hero.height;
  hero.velocityY += gravity; hero.y += hero.velocityY;
  const currentBottom = hero.y + hero.height; const currentTop = hero.y;
  let landed = false;
  if (hero.velocityY < 0) {
    for (const platform of platforms) {
      if (horizontalOverlap(platform) && previousBottom >= platform.y + platform.height && currentTop <= platform.y + platform.height) {
        hero.y = platform.y + platform.height; hero.velocityY = 0; break;
      }
    }
  }
  if (hero.velocityY > 0) {
    for (const platform of platforms) {
      if (horizontalOverlap(platform) && previousBottom <= platform.y && currentBottom >= platform.y) {
        hero.y = platform.y - hero.height; hero.velocityY = 0; landed = true; break;
      }
    }
  }
  const onGround = !landed && hero.y >= groundTop - hero.height && hero.y + hero.height >= groundTop &&
    groundSegments.some((ground) => horizontalOverlap(ground));
  if (onGround) { hero.y = groundTop - hero.height; hero.velocityY = 0; }
  hero.onGround = landed || onGround;
  if (hero.y > canvas.height + 24) { loseLife(); return; }
  collectCoins();
  if (hero.x + hero.width >= flag.x) { won = true; playAgain.style.display = 'block'; }
  updateCamera();
}

function drawOverlay(title, detail) {
  rect(78, 48, 164, 64, '#fff8ed'); ctx.strokeStyle = '#e4c9ad'; ctx.lineWidth = 2; ctx.strokeRect(78, 48, 164, 64);
  ctx.fillStyle = '#806b83'; ctx.font = 'bold 18px monospace'; ctx.fillText(title, title === 'YOU WIN!' ? 113 : 99, 75);
  ctx.font = '8px monospace'; ctx.fillText(detail, 112, 91);
}
function render() {
  drawScene(); drawHero(); drawHud();
  if (won) drawOverlay('YOU WIN!', `COINS: ${score} / 20`);
  if (gameOver) drawOverlay('GAME OVER', `COINS: ${score} / 20`);
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (event.code === 'Space') {
    event.preventDefault();
    if (!won && !gameOver && hero.onGround) { hero.velocityY = jumpStrength; hero.onGround = false; }
    return;
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || key === 'a' || key === 'd') {
    event.preventDefault(); keys.left = event.key === 'ArrowLeft' || key === 'a' || keys.left; keys.right = event.key === 'ArrowRight' || key === 'd' || keys.right;
  }
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  if (event.key === 'ArrowLeft' || key === 'a') keys.left = false;
  if (event.key === 'ArrowRight' || key === 'd') keys.right = false;
});
playAgain.addEventListener('click', () => {
  lives = 3; score = 0; coins = startingCoins.map((coin) => ({ ...coin, collected: false })); won = false; gameOver = false;
  playAgain.style.display = 'none'; resetHeroToStart();
});

function gameLoop() { update(); render(); requestAnimationFrame(gameLoop); }
gameLoop();
