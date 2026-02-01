const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const distElement = document.getElementById('dist');
const airElement = document.getElementById('air-display');
const airValue = document.getElementById('air');

let dsdPoints = 0;
let floatingTexts = []; // To hold the "+1" animations
const dsdElement = document.getElementById('dsd-points');

// Game State
let width, height, offset = 0, speed = 2, score = 0, airTicks = 0;
let lastSpawnOffset = 0;
let obstacles = [];
let particles = [];
let stars = [];
const keys = {};
let mouseDown = false;

const penguin = { x: 150, y: 0, vY: 0, rot: 0, isSliding: false, inAir: false };

for (let i = 0; i < 100; i++) {
    stars.push({ x: Math.random(), y: Math.random() * 0.5, size: Math.random() * 2 });
}

function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}

function getHeight(x) {
    let p = (x + offset) / 150;
    return Math.cos(p) * 60 + Math.cos(p * 0.5) * 100 + height / 1.5;
}

// Particle Logic
function createSnow(x, y, pSpeed) {
    for (let i = 0; i < 2; i++) {
        particles.push({ x, y, vX: -pSpeed * (Math.random() * 0.5), vY: -Math.random() * 2, size: Math.random() * 3 + 2, life: 1.0, isHeart: false });
    }
}
function createHeart(x, y) {
    for (let i = 0; i < 8; i++) {
        particles.push({ x, y, vX: (Math.random() - 0.5) * 6, vY: -Math.random() * 4 - 2, size: Math.random() * 6 + 6, life: 1.0, isHeart: true });
    }
}
function drawHeart(x, y, size) {
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.bezierCurveTo(x, y - size/2, x - size, y - size/2, x - size, y);
    ctx.bezierCurveTo(x - size, y + size/2, x, y + size, x, y + size);
    ctx.bezierCurveTo(x, y + size, x + size, y + size/2, x + size, y);
    ctx.bezierCurveTo(x, y + size, x + size, y + size/2, x + size, y);
    ctx.bezierCurveTo(x + size, y - size/2, x, y - size/2, x, y); ctx.fill();
}

function update() {
    penguin.isSliding = (keys[' '] || mouseDown);
    let currentY = getHeight(penguin.x);
    let nextY = getHeight(penguin.x + 5);
    let angle = Math.atan2(nextY - currentY, 5);

    if (penguin.y >= currentY) {
        if (penguin.inAir) {
            if (airTicks > 50) { createHeart(penguin.x, penguin.y); }
            airTicks = 0; penguin.inAir = false; airElement.style.opacity = 0;
        }
        penguin.y = currentY;
        let leanAngle = penguin.isSliding ? (45 * Math.PI / 180) : 0;
        penguin.rot = angle + leanAngle;

        if (penguin.isSliding) {
            speed -= Math.sin(angle) * 0.8;
            speed *= 0.99;
            createSnow(penguin.x, penguin.y, speed);
        } else {
            speed -= Math.sin(angle) * 0.1;
            speed *= 0.95;
        }
        penguin.vY = 0;
    } else {
        penguin.inAir = true; airTicks++; penguin.vY += 0.3;
        speed *= 0.999; penguin.rot += speed * 0.01; 
        if (airTicks > 20) { airElement.style.opacity = 1; airValue.innerText = (airTicks / 60).toFixed(1); }
    }

    penguin.y += penguin.vY;
    if (speed < 2.5) speed += 0.05; 
    offset += speed; 
    score = Math.floor(offset / 10);
    distElement.innerText = score;

}

function updateObstacles() {
    if (score - lastSpawnOffset > 100) {
        obstacles.push({ worldX: offset + width + 100, vY: 0, rot: 0, isFlying: false, yPos: 0 }); 
        lastSpawnOffset = score;
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
        let obs = obstacles[i];
        let screenX = obs.worldX - offset;
        let groundY = getHeight(screenX);

        if (!obs.isFlying) {
            let dx = penguin.x - screenX;
            let dy = penguin.y - groundY;
            let distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < 35) {
                obs.isFlying = true;
                obs.yPos = groundY;
                obs.vY = -12;
                
                // --- NEW POINT LOGIC ---
                dsdPoints += 1;
                dsdElement.innerText = dsdPoints;
                
                // Create floating text effect
                floatingTexts.push({
                    x: screenX,
                    y: groundY - 20,
                    opacity: 1,
                    text: "+1 Duniya se durr!"
                });

                createHeart(screenX, groundY);
            }
        } else {
            obs.vY += 0.4;
            obs.yPos += obs.vY;
            obs.worldX += 8;
            obs.rot += 0.15;
        }

        if (screenX < -200 || obs.yPos > height + 200) {
            obstacles.splice(i, 1);
        }
    }
  speed += 0.1; // A tiny speed boost for every successful high-five!

}

function draw() {
    ctx.clearRect(0, 0, width, height);

    // 1. Sky
    let cycle = (offset / 15000) % 1; 
    let darkness = cycle < 0.5 ? cycle * 2 : (1 - cycle) * 2;
    let skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (darkness < 0.5) { skyGrad.addColorStop(0, '#0077b6'); skyGrad.addColorStop(1, '#90e0ef'); }
    else { skyGrad.addColorStop(0, '#1a1a2e'); skyGrad.addColorStop(1, '#16213e'); }
    ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, width, height);

    // 2. Stars
    if (darkness > 0.4) {
        ctx.fillStyle = `rgba(255, 255, 255, ${darkness - 0.4})`;
        stars.forEach(s => { ctx.beginPath(); ctx.arc(s.x * width, s.y * height, s.size, 0, Math.PI * 2); ctx.fill(); });
    }

    // 3. Terrain
    ctx.fillStyle = darkness > 0.6 ? "#e0e0e0" : "white";
    ctx.beginPath(); ctx.moveTo(0, height);
    for (let i = 0; i < width; i += 5) ctx.lineTo(i, getHeight(i));
    ctx.lineTo(width, height); ctx.fill();

    // 4. Baby Penguins
    obstacles.forEach(obs => {
        let screenX = obs.worldX - offset;
        let drawY = obs.isFlying ? obs.yPos : getHeight(screenX);
        
        ctx.save();
        ctx.translate(screenX, drawY - 8);
        ctx.rotate(obs.rot);
        ctx.fillStyle = "#4a4e69"; ctx.beginPath(); ctx.ellipse(0, 0, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "white"; ctx.beginPath(); ctx.ellipse(0, 2, 7, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffb703"; ctx.fillRect(4, -2, 4, 2);
        ctx.restore();
    });

    // 5. Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i]; p.x += p.vX; p.y += p.vY; p.life -= 0.02;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.fillStyle = p.isHeart ? `rgba(255,105,180,${p.life})` : `rgba(255,255,255,${p.life})`;
        if (p.isHeart) drawHeart(p.x, p.y, p.size); else ctx.fillRect(p.x, p.y, p.size, p.size);
    }

    // Draw Floating Points
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        let ft = floatingTexts[i];
        ctx.fillStyle = `rgba(0, 242, 255, ${ft.opacity})`; // Neon Cyan
        ctx.font = "bold 20px 'Segoe UI'";
        ctx.fillText(ft.text, ft.x, ft.y);
        
        ft.y -= 1;        // Float up
        ft.opacity -= 0.02; // Fade out
        if (ft.opacity <= 0) floatingTexts.splice(i, 1);
    }

    // 6. Draw Hero
    ctx.save();
    ctx.translate(penguin.x, penguin.y - (penguin.isSliding ? 8 : 25));
    ctx.rotate(penguin.rot);
    let flap = penguin.inAir ? Math.sin(Date.now() * 0.02) * 20 : 0;
    ctx.fillStyle = "#2b2d42";
    ctx.save(); ctx.translate(-15, 0); ctx.rotate(0.5 - flap * 0.017); ctx.beginPath(); ctx.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(15, 0); ctx.rotate(-0.5 + flap * 0.017); ctx.beginPath(); ctx.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#2b2d42"; ctx.beginPath(); ctx.ellipse(0, 0, 22, penguin.isSliding ? 12 : 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "white"; ctx.beginPath(); ctx.ellipse(0, 4, 15, penguin.isSliding ? 8 : 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2b2d42";
    let eyeS = penguin.isSliding ? 1 : 3; ctx.beginPath(); ctx.arc(8, -8, eyeS, 0, Math.PI * 2); ctx.arc(-2, -8, eyeS, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255, 182, 193, 0.6)"; ctx.beginPath(); ctx.arc(12, -2, 4, 0, Math.PI * 2); ctx.arc(-6, -2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffb703"; ctx.beginPath(); ctx.moveTo(12, -5); ctx.lineTo(22, -2); ctx.lineTo(12, 1); ctx.fill();
    ctx.restore();
}

function loop() { update(); updateObstacles(); draw(); requestAnimationFrame(loop); }
window.addEventListener('keydown', e => keys[e.key] = true);
window.addEventListener('keyup', e => keys[e.key] = false);
window.addEventListener('mousedown', () => mouseDown = true);
window.addEventListener('mouseup', () => mouseDown = false);
window.addEventListener('resize', resize);
resize(); loop();

window.addEventListener('touchstart', (e) => {
    mouseDown = true;
    if(e.cancelable) e.preventDefault(); // Prevents zooming while playing
}, {passive: false});

window.addEventListener('touchend', () => mouseDown = false);

document.getElementById('play-btn').onclick = () => {
    document.getElementById('start-screen').style.display = 'none';
    loop(); // Only start the game when clicked
};