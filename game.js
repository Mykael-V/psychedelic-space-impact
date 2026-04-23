const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score-value');
const finalScoreElement = document.getElementById('final-score-value');
const livesContainer = document.getElementById('lives-container');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');

// Game State
let gameState = 'START'; // START, PLAYING, GAME_OVER
let score = 0;
let lives = 3;
let hue = 0;
let lastTime = 0;
let enemies = [];
let bullets = [];
let particles = [];
let enemySpawnTimer = 0;
let enemySpawnInterval = 1500;
let keys = {};

// Resize canvas
function resize() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
}
window.addEventListener('resize', resize);
resize();

// Input handling
window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);

// Classes
class Particle {
    constructor(x, y, color, speed, size) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = size || Math.random() * 3 + 1;
        this.vx = (Math.random() - 0.5) * speed;
        this.vy = (Math.random() - 0.5) * speed;
        this.alpha = 1;
        this.decay = Math.random() * 0.02 + 0.01;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class Player {
    constructor() {
        this.width = 40;
        this.height = 25;
        this.x = 50;
        this.y = canvas.height / 2;
        this.speed = 5;
        this.shootTimer = 0;
        this.shootInterval = 200;
    }

    update(deltaTime) {
        if (keys['ArrowUp'] || keys['KeyW']) this.y -= this.speed;
        if (keys['ArrowDown'] || keys['KeyS']) this.y += this.speed;
        if (keys['ArrowLeft'] || keys['KeyA']) this.x -= this.speed;
        if (keys['ArrowRight'] || keys['KeyD']) this.x += this.speed;

        // Boundaries
        this.x = Math.max(0, Math.min(canvas.width - this.width, this.x));
        this.y = Math.max(0, Math.min(canvas.height - this.height, this.y));

        // Shooting
        if (this.shootTimer > 0) this.shootTimer -= deltaTime;
        if ((keys['Space'] || keys['Enter']) && this.shootTimer <= 0) {
            this.shoot();
            this.shootTimer = this.shootInterval;
        }

        // Engine particles
        if (Math.random() > 0.5) {
            particles.push(new Particle(this.x, this.y + this.height / 2, `hsl(${hue}, 100%, 50%)`, 2, 2));
        }
    }

    shoot() {
        bullets.push(new Bullet(this.x + this.width, this.y + this.height / 2, true));
    }

    draw() {
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = `hsl(${hue}, 100%, 50%)`;
        ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
        
        // Classic Nokia Ship Shape (abstracted)
        ctx.beginPath();
        ctx.moveTo(this.x, this.y + 5);
        ctx.lineTo(this.x + 30, this.y + 5);
        ctx.lineTo(this.x + 40, this.y + 12.5);
        ctx.lineTo(this.x + 30, this.y + 20);
        ctx.lineTo(this.x, this.y + 20);
        ctx.lineTo(this.x + 5, this.y + 12.5);
        ctx.closePath();
        ctx.fill();

        // Cockpit
        ctx.fillStyle = '#fff';
        ctx.fillRect(this.x + 15, this.y + 10, 10, 5);
        
        ctx.restore();
    }
}

class Bullet {
    constructor(x, y, isPlayer) {
        this.x = x;
        this.y = y;
        this.radius = 4;
        this.speed = isPlayer ? 10 : -7;
        this.isPlayer = isPlayer;
        this.color = isPlayer ? `hsl(${hue}, 100%, 50%)` : '#ff3366';
    }

    update() {
        this.x += this.speed;
    }

    draw() {
        ctx.save();
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class Enemy {
    constructor() {
        this.width = 40;
        this.height = 30;
        this.x = canvas.width + 50;
        this.y = Math.random() * (canvas.height - this.height);
        this.speed = Math.random() * 2 + 2;
        this.type = Math.random() > 0.8 ? 'SIN' : 'BASIC';
        this.startY = this.y;
        this.angle = 0;
    }

    update() {
        this.x -= this.speed;
        if (this.type === 'SIN') {
            this.angle += 0.05;
            this.y = this.startY + Math.sin(this.angle) * 50;
        }
    }

    draw() {
        ctx.save();
        const enemyHue = (hue + 180) % 360;
        ctx.shadowBlur = 15;
        ctx.shadowColor = `hsl(${enemyHue}, 100%, 50%)`;
        ctx.fillStyle = `hsl(${enemyHue}, 100%, 50%)`;
        
        // Alien/Ship shape
        ctx.beginPath();
        ctx.moveTo(this.x + this.width, this.y + this.height / 2);
        ctx.lineTo(this.x + this.width / 2, this.y);
        ctx.lineTo(this.x, this.y + this.height / 2);
        ctx.lineTo(this.x + this.width / 2, this.y + this.height);
        ctx.closePath();
        ctx.fill();

        // Eye
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 10, this.y + this.height / 2 - 2, 5, 4);
        
        ctx.restore();
    }
}

const player = new Player();

function createExplosion(x, y, color) {
    for (let i = 0; i < 20; i++) {
        particles.push(new Particle(x, y, color, 8, Math.random() * 4 + 1));
    }
}

function updateUI() {
    scoreElement.textContent = score.toString().padStart(6, '0');
    livesContainer.innerHTML = '';
    for (let i = 0; i < lives; i++) {
        const heart = document.createElement('span');
        heart.className = 'heart';
        heart.textContent = '♥';
        livesContainer.appendChild(heart);
    }
}

function resetGame() {
    score = 0;
    lives = 3;
    enemies = [];
    bullets = [];
    particles = [];
    player.x = 50;
    player.y = canvas.height / 2;
    updateUI();
}

function startGame() {
    resetGame();
    gameState = 'PLAYING';
    startScreen.classList.remove('active');
    gameOverScreen.classList.remove('active');
}

function gameOver() {
    gameState = 'GAME_OVER';
    finalScoreElement.textContent = score;
    gameOverScreen.classList.add('active');
}

// Main Loop
function loop(timestamp) {
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'; // Trail effect
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Background psychedelic effect
    hue = (hue + 1) % 360;
    
    if (gameState === 'PLAYING') {
        player.update(deltaTime);
        player.draw();

        // Spawn enemies
        enemySpawnTimer += deltaTime;
        if (enemySpawnTimer > enemySpawnInterval) {
            enemies.push(new Enemy());
            enemySpawnTimer = 0;
            // Gradually increase difficulty
            enemySpawnInterval = Math.max(500, 1500 - (score / 100));
        }

        // Update Bullets
        bullets.forEach((bullet, index) => {
            bullet.update();
            bullet.draw();
            if (bullet.x > canvas.width || bullet.x < -20) {
                bullets.splice(index, 1);
            }
        });

        // Update Enemies
        enemies.forEach((enemy, eIndex) => {
            enemy.update();
            enemy.draw();

            // Collision with player
            if (
                player.x < enemy.x + enemy.width &&
                player.x + player.width > enemy.x &&
                player.y < enemy.y + enemy.height &&
                player.y + player.height > enemy.y
            ) {
                createExplosion(player.x + player.width / 2, player.y + player.height / 2, '#fff');
                lives--;
                enemies.splice(eIndex, 1);
                updateUI();
                if (lives <= 0) gameOver();
            }

            // Collision with bullets
            bullets.forEach((bullet, bIndex) => {
                if (bullet.isPlayer) {
                    if (
                        bullet.x < enemy.x + enemy.width &&
                        bullet.x + bullet.radius > enemy.x &&
                        bullet.y < enemy.y + enemy.height &&
                        bullet.y + bullet.radius > enemy.y
                    ) {
                        createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, `hsl(${(hue + 180) % 360}, 100%, 50%)`);
                        enemies.splice(eIndex, 1);
                        bullets.splice(bIndex, 1);
                        score += 100;
                        updateUI();
                    }
                }
            });

            if (enemy.x < -50) enemies.splice(eIndex, 1);
        });
    }

    // Update Particles
    particles.forEach((particle, index) => {
        particle.update();
        particle.draw();
        if (particle.alpha <= 0) particles.splice(index, 1);
    });

    requestAnimationFrame(loop);
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

requestAnimationFrame(loop);
