// script.js

// --- 添加调试信息 ---
console.log("Script started loading...");
// 调试开关：如需详细日志，将其设为 true
const DEBUG = false;
function debugLog(...args) { if (DEBUG) console.log(...args); }
// --- 结束调试信息 ---

// 获取 canvas 元素和绘图上下文
const canvas = document.getElementById('gameCanvas');
// --- 添加调试信息 ---
debugLog("Canvas element:", canvas);
if (!canvas) {
    console.error("Failed to get canvas element with ID 'gameCanvas'. Check your HTML.");
}
// --- 结束调试信息 ---
const ctx = canvas.getContext('2d');
// --- 添加调试信息 ---
debugLog("2D Context acquired:", !!ctx);
if (!ctx) {
    console.error("Failed to get 2D context. Canvas might be unsupported.");
}
// --- 结束调试信息 ---

// 游戏状态
let score = 0;
let gamePhase = 1; // 当前阶段，从1开始
let collectedThisPhase = 0; // 当前阶段已收集
const phaseGoal = 20; // 每阶段目标数量
let phaseComplete = false; // 阶段完成标记
let isGameOver = false; // 游戏结束标记
let asteroids = []; // 陨石数组

// 飞船对象
const ship = {
    x: 0, // 初始值，在 resizeCanvas 中更新
    y: 0, // 初始值，在 resizeCanvas 中更新
    vx: 0, // 水平速度
    vy: 0, // 垂直速度
    ax: 0, // 水平加速度
    ay: 0, // 垂直加速度
    size: 10, // 飞船大小
    // 绘制飞船
    draw: function () {
        ctx.save();
        ctx.translate(this.x, this.y);

        // 计算飞船朝向 (简化为基于速度方向)
        const angle = Math.atan2(this.vy, this.vx);

        ctx.rotate(angle);

        // 绘制一个简单的三角形飞船
        ctx.beginPath();
        ctx.moveTo(this.size, 0);
        ctx.lineTo(-this.size, -this.size / 2);
        ctx.lineTo(-this.size, this.size / 2);
        ctx.closePath();
        ctx.fillStyle = '#00ffff'; // 青色飞船
        ctx.fill();

        ctx.restore();
    }
};

// 星尘类
class Stardust {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 3;
    }

    draw() {
        ctx.beginPath();
        // 创建一个发光效果
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(1, 'rgba(200, 200, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

// 存储星尘的数组
let stardusts = [];

// 陨石类
class Asteroid {
    constructor(x, y, radius, driftVx, driftVy, spin) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.angle = Math.random() * Math.PI * 2;
        this.spin = spin; // 自转角速度
        this.vx = driftVx;
        this.vy = driftVy;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.angle += this.spin;
        // 环屏循环
        if (this.x < -this.radius) this.x = canvas.width + this.radius;
        if (this.x > canvas.width + this.radius) this.x = -this.radius;
        if (this.y < -this.radius) this.y = canvas.height + this.radius;
        if (this.y > canvas.height + this.radius) this.y = -this.radius;
    }
    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.fillStyle = '#666';
        ctx.beginPath();
        // 用多边形近似陨石形状
        const points = 8;
        for (let i = 0; i < points; i++) {
            const a = (i / points) * Math.PI * 2;
            const r = this.radius * (0.8 + Math.random() * 0.4);
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
}


// 存储引力奇点的数组
let singularities = [];

// 设置 canvas 尺寸为窗口大小
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    // 重置飞船位置到新画布中心
    ship.x = canvas.width / 2;
    ship.y = canvas.height / 2;
     // --- 添加调试信息 ---
     debugLog(`Canvas resized to ${canvas.width}x${canvas.height}. Ship positioned at (${ship.x}, ${ship.y}).`);
     // --- 结束调试信息 ---
}

// 生成指定数量的星尘
function generateStardust(count) {
    phaseComplete = false;
    collectedThisPhase = 0;
    // --- 添加调试信息 ---
    debugLog(`Attempting to generate ${count} stardusts. Canvas size: ${canvas.width}x${canvas.height}, Ship position: (${ship.x}, ${ship.y})`);
    // --- 结束调试信息 ---
    stardusts = [];
    const minDistanceFromShip = 100; // 星尘与飞船的最小距离

    let generatedCount = 0;
    for (let i = 0; i < count; i++) {
        let x, y;
        let isValidPosition = false;
        let attempts = 0;
        const maxAttempts = 1000; // 防止无限循环

        // 确保星尘不会生成在飞船附近
        while (!isValidPosition && attempts < maxAttempts) {
            x = Math.random() * canvas.width;
            y = Math.random() * canvas.height;
            const dx = x - ship.x;
            const dy = y - ship.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance > minDistanceFromShip) {
                isValidPosition = true;
            }
            attempts++;
        }

        if (isValidPosition) {
            stardusts.push(new Stardust(x, y));
            generatedCount++;
        } else {
            console.warn(`Failed to find a valid position for stardust ${i} after ${maxAttempts} attempts.`);
        }
    }
    // --- 添加调试信息 ---
    debugLog(`Successfully generated ${generatedCount} stardusts.`);
    // --- 结束调试信息 ---
}

// 生成陨石
function generateAsteroids() {
    asteroids = [];
    const n = Math.floor(5 + Math.random() * 4); // 5-8
    for (let i = 0; i < n; i++) {
        const radius = 20 + Math.random() * 35; // 20-55
        // 避开飞船初始位置附近
        let x = Math.random() * canvas.width;
        let y = Math.random() * canvas.height;
        let attempts = 0;
        while (attempts < 200 && Math.hypot(x - ship.x, y - ship.y) < 150) {
            x = Math.random() * canvas.width;
            y = Math.random() * canvas.height;
            attempts++;
        }
        const driftVx = (Math.random() - 0.5) * 0.5; // 慢速漂移
        const driftVy = (Math.random() - 0.5) * 0.5;
        const spin = (Math.random() - 0.5) * 0.01; // 慢速自转
        asteroids.push(new Asteroid(x, y, radius, driftVx, driftVy, spin));
    }
}

// 初始化游戏
function init() {
    // --- 添加调试信息 ---
    debugLog("Initializing game...");
    // --- 结束调试信息 ---
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // 监听鼠标点击事件
    canvas.addEventListener('click', (event) => {
        const rect = canvas.getBoundingClientRect();
        const clickX = event.clientX - rect.left;
        const clickY = event.clientY - rect.top;

        // 创建新的引力奇点
        singularities.push({
            x: clickX,
            y: clickY,
            radius: 5,
            life: 120, // 生命周期，以帧为单位 (假设60fps, 2秒 = 120帧)
            maxLife: 120,
            // 绘制奇点
            draw: function () {
                const alpha = this.life / this.maxLife;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 255, 0, ${alpha * 0.8})`; // 黄色，透明度随生命衰减
                ctx.fill();

                // 可选：添加脉动效果
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius + 2 * (1 - alpha), 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(255, 255, 200, ${alpha * 0.3})`;
                ctx.stroke();
            }
        });
    });

    // 初始化第一阶段
    startPhase();
    generateAsteroids();

    // 启动主循环
    rafId = requestAnimationFrame(gameLoop);
}

// 开始一个新阶段
function startPhase() {
    // --- 添加调试信息 ---
    debugLog(`Starting phase ${gamePhase}`);
    // --- 结束调试信息 ---
    phaseComplete = false;
    collectedThisPhase = 0;
    generateStardust(100); // 每个阶段生成100个星尘
}

// 更新游戏状态
function update() {
    if (isPaused || isGameOver) return;
    // 应用惯性：没有外力时加速度为0
    ship.ax = 0;
    ship.ay = 0;

    // 计算引力影响
    for (let i = 0; i < singularities.length; i++) {
        const singularity = singularities[i];
        const dx = singularity.x - ship.x;
        const dy = singularity.y - ship.y;
        const distanceSq = dx * dx + dy * dy;
        const minDistance = 5; // 避免除以零或过大的力

        if (distanceSq > minDistance * minDistance) {
            // 简化的引力公式: F = G * (m1*m2)/r^2
            // 这里我们假设质量和引力常数为1，只计算单位力向量
            const distance = Math.sqrt(distanceSq);
            // 降低引力系数，使运动更平滑
            const force = 100 / distanceSq; // 从 500 调整为 100
            const fx = force * (dx / distance);
            const fy = force * (dy / distance);

            ship.ax += fx;
            ship.ay += fy;
        }
    }

    // 更新飞船速度 (v = v0 + a * dt, 这里 dt 被合并到加速度系数中)
    ship.vx += ship.ax;
    ship.vy += ship.ay;
    // 添加速度阻尼，防止速度无限累积
    ship.vx *= 0.99;
    ship.vy *= 0.99;

    // 更新飞船位置 (x = x0 + v * dt, 这里 dt 被合并到速度中)
    ship.x += ship.vx;
    ship.y += ship.vy;

    // 更新陨石
    for (let i = 0; i < asteroids.length; i++) {
        asteroids[i].update();
    }

    // 更新奇点生命周期并移除已消失的
    for (let i = singularities.length - 1; i >= 0; i--) {
        singularities[i].life--;
        if (singularities[i].life <= 0) {
            singularities.splice(i, 1);
        }
    }

    // 检测星尘收集
    const collectionDistance = ship.size + 5; // 收集判定距离
    for (let i = stardusts.length - 1; i >= 0; i--) {
        const dx = stardusts[i].x - ship.x;
        const dy = stardusts[i].y - ship.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < collectionDistance) {
            // 收集成功
            stardusts.splice(i, 1);
            score += 10; // 增加得分
            collectedThisPhase++;
        }
    }

    // 检测飞船与陨石碰撞
    for (let i = 0; i < asteroids.length; i++) {
        const dx = asteroids[i].x - ship.x;
        const dy = asteroids[i].y - ship.y;
        const dist = Math.hypot(dx, dy);
        if (dist < asteroids[i].radius + ship.size * 0.8) {
            // 碰撞，游戏结束
            isGameOver = true;
            pauseGame();
            const restartBtn = document.getElementById('restartBtn');
            if (restartBtn) restartBtn.style.display = 'inline-block';
            break;
        }
    }

    // 检查阶段是否完成
    if (!phaseComplete && collectedThisPhase >= phaseGoal) {
        phaseComplete = true;
        // 1秒后进入下一阶段，并重新生成星尘与陨石
        setTimeout(() => {
            gamePhase++;
            generateStardust(100);
            generateAsteroids();
        }, 1000);
    }
}

// 绘制游戏画面
function draw() {
    // 清除画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 绘制所有奇点
    for (let i = 0; i < singularities.length; i++) {
        singularities[i].draw();
    }

    // 绘制所有星尘
    for (let i = 0; i < stardusts.length; i++) {
        stardusts[i].draw();
    }

    // 绘制飞船
    ship.draw();

    // 绘制陨石
    for (let i = 0; i < asteroids.length; i++) {
        asteroids[i].draw();
    }

    // 绘制得分
    ctx.fillStyle = 'white';
    ctx.font = '20px Arial';
    ctx.fillText(`得分: ${score}`, 20, 30);
    ctx.fillText(`阶段: ${gamePhase}`, 20, 60);
    ctx.fillText(`本阶段: ${collectedThisPhase}/${phaseGoal}`, 20, 90);

    // 阶段提示
    if (phaseComplete) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.font = '40px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('阶段完成！', canvas.width / 2, canvas.height / 2);
        ctx.textAlign = 'start';
        ctx.textBaseline = 'alphabetic';
    }

    // 游戏结束提示
    if (isGameOver) {
        ctx.fillStyle = 'rgba(255, 100, 100, 0.9)';
        ctx.font = '48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`游戏结束  得分:${score}`, canvas.width / 2, canvas.height / 2);
        ctx.textAlign = 'start';
        ctx.textBaseline = 'alphabetic';
    }
}

// 暂停控制
let isPaused = false;
let rafId = null;

function pauseGame() {
    isPaused = true;
    if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
    }
    const btn = document.getElementById('togglePauseBtn');
    if (btn) {
        btn.textContent = '继续';
        btn.classList.add('active');
    }
}
function resumeGame() {
    if (!isPaused) return;
    isPaused = false;
    rafId = requestAnimationFrame(gameLoop);
    const btn = document.getElementById('togglePauseBtn');
    if (btn) {
        btn.textContent = '暂停';
        btn.classList.remove('active');
    }
}

// 重置游戏
function resetGame() {
    isGameOver = false;
    phaseComplete = false;
    collectedThisPhase = 0;
    score = 0;
    gamePhase = 1;
    ship.x = canvas.width / 2;
    ship.y = canvas.height / 2;
    ship.vx = ship.vy = ship.ax = ship.ay = 0;
    singularities = [];
    generateStardust(100);
    generateAsteroids();
    resumeGame();
}

// 游戏主循环
function gameLoop() {
    // --- 添加调试信息 ---
    if (typeof DEBUG !== 'undefined' ? DEBUG : false) console.log("Entering gameLoop...");
    // --- 结束调试信息 ---
    try {
        update();
        // --- 添加调试信息 ---
        debugLog("update() completed.");
        // --- 结束调试信息 ---
    } catch (e) {
        console.error("Error in update():", e);
    }

    try {
        draw();
        // --- 添加调试信息 ---
        debugLog("draw() completed.");
        // --- 结束调试信息 ---
    } catch (e) {
        console.error("Error in draw():", e);
    }

    // 继续下一帧
    // --- 添加调试信息 ---
    debugLog("Scheduling next frame...");
    // --- 结束调试信息 ---
    rafId = requestAnimationFrame(gameLoop);
}

// --- 包裹在 DOMContentLoaded 中 ---
window.addEventListener('DOMContentLoaded', (event) => {
    debugLog("DOM fully loaded. Starting game init.");
    init();

    const toggleBtn = document.getElementById('togglePauseBtn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            if (isPaused) resumeGame(); else pauseGame();
        });
    }

    const restartBtn = document.getElementById('restartBtn');
    if (restartBtn) {
        restartBtn.addEventListener('click', () => {
            restartBtn.style.display = 'none';
            resetGame();
        });
    }

    // 键盘快捷键：空格键切换暂停/继续
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            e.preventDefault();
            if (isPaused) resumeGame(); else pauseGame();
        }
    });
});
// --- 结束包裹 ---