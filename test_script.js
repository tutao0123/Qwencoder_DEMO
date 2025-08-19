// test_script.js - 用于测试 Canvas 和 JS 是否正常工作

console.log("Test script loaded.");

// 确保 DOM 加载完成后再执行
window.addEventListener('DOMContentLoaded', (event) => {
    console.log("DOM fully loaded and parsed.");

    const canvas = document.getElementById('gameCanvas');
    console.log("Canvas element found:", canvas);

    if (canvas && canvas.getContext) {
        const ctx = canvas.getContext('2d');
        console.log("2D Context acquired:", ctx);

        if (ctx) {
            // 设置 canvas 尺寸
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;

            // 清除画布并填充背景色
            ctx.fillStyle = '#0a0a1a';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // 绘制一个简单的红色矩形
            ctx.fillStyle = 'red';
            ctx.fillRect(50, 50, 100, 100);

            console.log("A red square should be visible on a dark background.");
        } else {
            console.error("Failed to get 2D rendering context.");
        }
    } else {
        console.error("Canvas element not found or getContext not available.");
    }
});