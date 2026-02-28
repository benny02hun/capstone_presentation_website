/* ===================================================================
   stars.js — Cosmic starfield animation for the Introduction section
   Pure canvas animation with parallax, twinkle, and shooting stars
   =================================================================== */
(function () {
    'use strict';

    const canvas = document.getElementById('stars-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const section = document.getElementById('introduction');

    let width, height;
    let mouseX = 0, mouseY = 0;

    function resize() {
        width = section.clientWidth;
        height = section.clientHeight;
        canvas.width = width * window.devicePixelRatio;
        canvas.height = height * window.devicePixelRatio;
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    }
    resize();

    /* ---------- Stars ---------- */
    const NUM_STARS = 450;
    const stars = [];

    function createStar() {
        return {
            x: Math.random() * width,
            y: Math.random() * height,
            size: Math.random() * 2 + 0.3,
            speed: Math.random() * 0.25 + 0.03,
            opacity: Math.random() * 0.7 + 0.2,
            phase: Math.random() * Math.PI * 2,
            twinkleSpeed: Math.random() * 0.025 + 0.008,
            depth: Math.random(),               // 0 = far, 1 = close
            hue: Math.random() < 0.1 ? (Math.random() < 0.5 ? 220 : 30) : 0, // occasional blue/warm
        };
    }
    for (let i = 0; i < NUM_STARS; i++) stars.push(createStar());

    /* ---------- Nebula Spots ---------- */
    const nebulae = [
        { x: 0.25, y: 0.35, r: 220, color: [123, 111, 166] },
        { x: 0.72, y: 0.55, r: 260, color: [94, 129, 172] },
        { x: 0.50, y: 0.18, r: 180, color: [191, 122, 142] },
        { x: 0.15, y: 0.75, r: 150, color: [126, 168, 134] },
    ];

    /* ---------- Shooting Stars ---------- */
    const shootingStars = [];

    function maybeSpawnShootingStar() {
        if (Math.random() < 0.004 && shootingStars.length < 2) {
            shootingStars.push({
                x: Math.random() * width * 0.7 + width * 0.1,
                y: Math.random() * height * 0.3,
                length: Math.random() * 90 + 40,
                speed: Math.random() * 9 + 5,
                angle: Math.PI * 0.22 + Math.random() * 0.35,
                opacity: 1,
                life: 0,
                maxLife: 55 + Math.random() * 25,
            });
        }
    }

    /* ---------- Animation Loop ---------- */
    function animate() {
        ctx.clearRect(0, 0, width, height);

        // Nebula glow
        for (const n of nebulae) {
            const nx = n.x * width;
            const ny = n.y * height;
            const grad = ctx.createRadialGradient(nx, ny, 0, nx, ny, n.r);
            grad.addColorStop(0, `rgba(${n.color[0]},${n.color[1]},${n.color[2]},0.035)`);
            grad.addColorStop(1, 'transparent');
            ctx.fillStyle = grad;
            ctx.fillRect(nx - n.r, ny - n.r, n.r * 2, n.r * 2);
        }

        // Stars
        for (const s of stars) {
            s.phase += s.twinkleSpeed;
            const twinkle = 0.5 + 0.5 * Math.sin(s.phase);
            const alpha = s.opacity * twinkle;

            // Parallax from mouse
            const px = s.x + (mouseX - width / 2) * 0.025 * s.depth;
            const py = s.y + (mouseY - height / 2) * 0.025 * s.depth;

            // Slow downward drift
            s.y += s.speed;
            if (s.y > height + 10) {
                s.y = -10;
                s.x = Math.random() * width;
            }

            // Color
            let fill;
            if (s.hue === 0) {
                fill = `rgba(255,255,255,${alpha})`;
            } else {
                fill = `hsla(${s.hue},60%,80%,${alpha})`;
            }

            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.arc(px, py, s.size, 0, Math.PI * 2);
            ctx.fill();

            // Glow halo for bigger stars
            if (s.size > 1.4) {
                ctx.fillStyle = `rgba(255,255,255,${alpha * 0.15})`;
                ctx.beginPath();
                ctx.arc(px, py, s.size * 3.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Shooting stars
        maybeSpawnShootingStar();
        for (let i = shootingStars.length - 1; i >= 0; i--) {
            const ss = shootingStars[i];
            ss.life++;
            ss.x += Math.cos(ss.angle) * ss.speed;
            ss.y += Math.sin(ss.angle) * ss.speed;
            ss.opacity = 1 - ss.life / ss.maxLife;

            if (ss.life >= ss.maxLife) {
                shootingStars.splice(i, 1);
                continue;
            }

            const tx = ss.x - Math.cos(ss.angle) * ss.length;
            const ty = ss.y - Math.sin(ss.angle) * ss.length;

            const grad = ctx.createLinearGradient(tx, ty, ss.x, ss.y);
            grad.addColorStop(0, `rgba(255,255,255,0)`);
            grad.addColorStop(1, `rgba(255,255,255,${ss.opacity})`);

            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(ss.x, ss.y);
            ctx.stroke();
        }

        requestAnimationFrame(animate);
    }

    /* ---------- Mouse Parallax ---------- */
    section.addEventListener('mousemove', function (e) {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });

    /* ---------- Also render stars on the mental model section ---------- */
    const modelCanvas = document.getElementById('model-canvas');
    if (modelCanvas) {
        const modelSection = document.getElementById('mental-model');
        const mCtx = modelCanvas.getContext('2d');
        let mW, mH;

        function resizeModel() {
            mW = modelSection.clientWidth;
            mH = modelSection.clientHeight;
            modelCanvas.width = mW * window.devicePixelRatio;
            modelCanvas.height = mH * window.devicePixelRatio;
            modelCanvas.style.width = mW + 'px';
            modelCanvas.style.height = mH + 'px';
            mCtx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
        }
        resizeModel();

        const modelStars = Array.from({ length: 200 }, () => ({
            x: Math.random() * mW,
            y: Math.random() * mH,
            size: Math.random() * 1.5 + 0.3,
            opacity: Math.random() * 0.5 + 0.15,
            phase: Math.random() * Math.PI * 2,
            twinkleSpeed: Math.random() * 0.02 + 0.005,
        }));

        function animateModel() {
            mCtx.clearRect(0, 0, mW, mH);
            for (const s of modelStars) {
                s.phase += s.twinkleSpeed;
                const alpha = s.opacity * (0.5 + 0.5 * Math.sin(s.phase));
                mCtx.fillStyle = `rgba(255,255,255,${alpha})`;
                mCtx.beginPath();
                mCtx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
                mCtx.fill();
            }
            requestAnimationFrame(animateModel);
        }
        animateModel();

        window.addEventListener('resize', resizeModel);
    }

    /* ---------- Resize ---------- */
    window.addEventListener('resize', function () {
        resize();
        stars.forEach(s => {
            if (s.x > width) s.x = Math.random() * width;
            if (s.y > height) s.y = Math.random() * height;
        });
    });

    animate();
})();

/* ===================================================================
   Benny's Cosmic Starfield — deeper, more immersive space background
   =================================================================== */
(function () {
    'use strict';

    const canvas = document.getElementById('benny-stars-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const section = document.getElementById('bennys-thoughts');

    let w, h;

    function resize() {
        w = section.clientWidth;
        h = section.clientHeight;
        canvas.width = w * window.devicePixelRatio;
        canvas.height = h * window.devicePixelRatio;
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
        ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    }
    resize();

    /* ---------- Dense starfield ---------- */
    const NUM = 600;
    const stars = [];
    for (let i = 0; i < NUM; i++) {
        stars.push({
            x: Math.random() * w,
            y: Math.random() * h,
            size: Math.random() * 2.2 + 0.2,
            speed: Math.random() * 0.12 + 0.01,
            opacity: Math.random() * 0.7 + 0.15,
            phase: Math.random() * Math.PI * 2,
            twinkle: Math.random() * 0.02 + 0.006,
            depth: Math.random(),
            hue: Math.random() < 0.08 ? (Math.random() < 0.5 ? 220 : 40) : 0,
        });
    }

    /* ---------- Nebula clouds ---------- */
    const nebulae = [
        { x: 0.2, y: 0.4, r: 280, c: [100, 80, 180] },
        { x: 0.75, y: 0.3, r: 240, c: [80, 130, 200] },
        { x: 0.5, y: 0.8, r: 200, c: [160, 100, 140] },
    ];

    /* ---------- Shooting stars ---------- */
    const shooters = [];
    function maybeShoot() {
        if (Math.random() < 0.005 && shooters.length < 2) {
            shooters.push({
                x: Math.random() * w * 0.6 + w * 0.15,
                y: Math.random() * h * 0.25,
                len: Math.random() * 100 + 50,
                speed: Math.random() * 10 + 6,
                angle: Math.PI * 0.2 + Math.random() * 0.4,
                life: 0,
                maxLife: 50 + Math.random() * 30,
            });
        }
    }

    let mouseX = w / 2, mouseY = h / 2;

    function draw() {
        ctx.clearRect(0, 0, w, h);

        // Nebulae
        for (const n of nebulae) {
            const nx = n.x * w, ny = n.y * h;
            const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, n.r);
            g.addColorStop(0, `rgba(${n.c[0]},${n.c[1]},${n.c[2]},0.04)`);
            g.addColorStop(1, 'transparent');
            ctx.fillStyle = g;
            ctx.fillRect(nx - n.r, ny - n.r, n.r * 2, n.r * 2);
        }

        // Stars
        for (const s of stars) {
            s.phase += s.twinkle;
            const t = 0.5 + 0.5 * Math.sin(s.phase);
            const a = s.opacity * t;

            const px = s.x + (mouseX - w / 2) * 0.03 * s.depth;
            const py = s.y + (mouseY - h / 2) * 0.03 * s.depth;
            s.y += s.speed;
            if (s.y > h + 10) { s.y = -10; s.x = Math.random() * w; }

            let fill;
            if (s.hue === 0) fill = `rgba(255,255,255,${a})`;
            else fill = `hsla(${s.hue},60%,80%,${a})`;

            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.arc(px, py, s.size, 0, Math.PI * 2);
            ctx.fill();

            if (s.size > 1.5) {
                ctx.fillStyle = `rgba(255,255,255,${a * 0.12})`;
                ctx.beginPath();
                ctx.arc(px, py, s.size * 4, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Shooters
        maybeShoot();
        for (let i = shooters.length - 1; i >= 0; i--) {
            const ss = shooters[i];
            ss.life++;
            ss.x += Math.cos(ss.angle) * ss.speed;
            ss.y += Math.sin(ss.angle) * ss.speed;
            const op = 1 - ss.life / ss.maxLife;
            if (ss.life >= ss.maxLife) { shooters.splice(i, 1); continue; }
            const tx = ss.x - Math.cos(ss.angle) * ss.len;
            const ty = ss.y - Math.sin(ss.angle) * ss.len;
            const g = ctx.createLinearGradient(tx, ty, ss.x, ss.y);
            g.addColorStop(0, 'rgba(255,255,255,0)');
            g.addColorStop(1, `rgba(255,255,255,${op})`);
            ctx.strokeStyle = g;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(ss.x, ss.y);
            ctx.stroke();
        }

        requestAnimationFrame(draw);
    }

    section.addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; });
    window.addEventListener('resize', () => {
        resize();
        stars.forEach(s => { if (s.x > w) s.x = Math.random() * w; if (s.y > h) s.y = Math.random() * h; });
    });

    draw();
})();
