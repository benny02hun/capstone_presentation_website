/* ===================================================================
   particles.js — Home page face-circle animation
   D3 v7 force simulation on HTML5 Canvas
   =================================================================== */
(function () {
    'use strict';

    const canvas = document.getElementById('particles-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width, height;

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * window.devicePixelRatio;
        canvas.height = height * window.devicePixelRatio;
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    }
    resize();

    /* ---------- Configuration ---------- */
    const FACE_TYPES = ['happy', 'sad', 'angry', 'neutral', 'worried', 'tired'];
    const FACE_COLORS = [
        '#A8D6B2',  // happy  — sage
        '#8FB8DE',  // sad    — blue
        '#E49AA2',  // angry  — muted red
        '#D0C8E8',  // neutral — lavender
        '#F0CCA0',  // worried — amber
        '#B0A4DA',  // tired  — purple
    ];

    const NUM = 200;
    const BASE_R = 10;
    const MAX_R = 32;

    /* ---------- Create Nodes ---------- */
    const circles = Array.from({ length: NUM }, (_, i) => ({
        radius: Math.random() * (MAX_R - BASE_R) + BASE_R,
        faceType: FACE_TYPES[i % FACE_TYPES.length],
        color: FACE_COLORS[i % FACE_COLORS.length],
    }));

    // Invisible mouse-repulsion node
    const mouseNode = { radius: 0, faceType: null, color: null };
    const allNodes = [mouseNode, ...circles];

    /* ---------- Force Simulation ---------- */
    const simulation = d3.forceSimulation(allNodes)
        .force('charge', d3.forceManyBody().strength((d, i) => (i === 0 ? -4000 : 0)))
        .force('x', d3.forceX(width / 2).strength(0.018))
        .force('y', d3.forceY(height / 2).strength(0.018))
        .force('collision', d3.forceCollide().radius(d => d.radius + 6).strength(0.85).iterations(2))
        .alphaDecay(0.004)
        .velocityDecay(0.28)
        .on('tick', render);

    // Pin mouse node to center initially
    mouseNode.fx = width / 2;
    mouseNode.fy = height / 2;

    /* ---------- Render Loop ---------- */
    function render() {
        ctx.clearRect(0, 0, width, height);

        for (let i = 1; i < allNodes.length; i++) {
            const d = allNodes[i];
            if (d.x == null || d.y == null) continue;

            // Circle fill
            ctx.globalAlpha = 0.65;
            ctx.fillStyle = d.color;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
            ctx.fill();

            // Face
            ctx.globalAlpha = 1;
            drawFace(ctx, d.x, d.y, d.radius, d.faceType);
        }
    }

    /* ---------- Draw Face ---------- */
    function drawFace(c, x, y, r, type) {
        if (r < 7) return; // too small

        const eyeR = Math.max(0.8, r * 0.08);
        const eyeY = y - r * 0.18;
        const es = r * 0.28; // eye spacing from center
        const mY = y + r * 0.15; // mouth center Y

        c.fillStyle = 'rgba(255,255,255,0.90)';
        c.strokeStyle = 'rgba(255,255,255,0.90)';
        c.lineWidth = Math.max(0.5, r * 0.055);
        c.lineCap = 'round';

        switch (type) {
            case 'happy':
                dot(c, x - es, eyeY, eyeR);
                dot(c, x + es, eyeY, eyeR);
                c.beginPath();
                c.arc(x, mY, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
                c.stroke();
                break;

            case 'sad':
                dot(c, x - es, eyeY, eyeR);
                dot(c, x + es, eyeY, eyeR);
                c.beginPath();
                c.arc(x, mY + r * 0.18, r * 0.18, 1.2 * Math.PI, 1.8 * Math.PI);
                c.stroke();
                break;

            case 'angry':
                // eyebrows
                c.beginPath();
                c.moveTo(x - es - r * 0.1, eyeY - r * 0.16);
                c.lineTo(x - es + r * 0.12, eyeY - r * 0.08);
                c.stroke();
                c.beginPath();
                c.moveTo(x + es + r * 0.1, eyeY - r * 0.16);
                c.lineTo(x + es - r * 0.12, eyeY - r * 0.08);
                c.stroke();
                dot(c, x - es, eyeY, eyeR);
                dot(c, x + es, eyeY, eyeR);
                // straight mouth
                c.beginPath();
                c.moveTo(x - r * 0.16, mY + r * 0.06);
                c.lineTo(x + r * 0.16, mY + r * 0.06);
                c.stroke();
                break;

            case 'neutral':
                dot(c, x - es, eyeY, eyeR);
                dot(c, x + es, eyeY, eyeR);
                c.beginPath();
                c.moveTo(x - r * 0.15, mY);
                c.lineTo(x + r * 0.15, mY);
                c.stroke();
                break;

            case 'worried':
                dot(c, x - es, eyeY, eyeR * 1.3);
                dot(c, x + es, eyeY, eyeR * 1.3);
                c.beginPath();
                c.moveTo(x - r * 0.15, mY);
                c.quadraticCurveTo(x - r * 0.05, mY + r * 0.09, x, mY);
                c.quadraticCurveTo(x + r * 0.05, mY - r * 0.09, x + r * 0.15, mY);
                c.stroke();
                break;

            case 'tired':
                // closed eyes
                c.beginPath();
                c.moveTo(x - es - r * 0.08, eyeY);
                c.lineTo(x - es + r * 0.08, eyeY);
                c.stroke();
                c.beginPath();
                c.moveTo(x + es - r * 0.08, eyeY);
                c.lineTo(x + es + r * 0.08, eyeY);
                c.stroke();
                // slight frown
                c.beginPath();
                c.arc(x, mY + r * 0.12, r * 0.13, 1.25 * Math.PI, 1.75 * Math.PI);
                c.stroke();
                break;
        }
    }

    function dot(c, x, y, r) {
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
    }

    /* ---------- Mouse / Touch Interaction ---------- */
    // Only respond to cursor when on the Home section
    function isOnHomeSection() {
        var homeSection = document.getElementById('home');
        if (!homeSection) return true;
        var rect = homeSection.getBoundingClientRect();
        // Home section is visible enough (at least half on-screen)
        return rect.bottom > height * 0.3 && rect.top < height * 0.5;
    }

    document.addEventListener('mousemove', function (e) {
        if (!isOnHomeSection()) return;
        mouseNode.fx = e.clientX;
        mouseNode.fy = e.clientY;
        simulation.alpha(0.35).restart();
    });

    document.addEventListener('mouseleave', function () {
        mouseNode.fx = width / 2;
        mouseNode.fy = height / 2;
        simulation.alpha(0.15).restart();
    });

    document.addEventListener('touchmove', function (e) {
        if (!isOnHomeSection()) return;
        const t = e.changedTouches[0];
        mouseNode.fx = t.clientX;
        mouseNode.fy = t.clientY;
        simulation.alpha(0.35).restart();
    }, { passive: true });

    // Reset mouse node to center when scrolling away from home
    window.addEventListener('scroll', function () {
        if (!isOnHomeSection()) {
            mouseNode.fx = width / 2;
            mouseNode.fy = height / 2;
        }
    }, { passive: true });

    /* ---------- Resize Handler ---------- */
    window.addEventListener('resize', function () {
        resize();
        simulation.force('x', d3.forceX(width / 2).strength(0.018));
        simulation.force('y', d3.forceY(height / 2).strength(0.018));
        simulation.alpha(0.4).restart();
    });
})();
