/* ===================================================================
   Summary — JS
   Scroll-reveal + Wanderer / Anchor animation
   =================================================================== */

(function () {
    'use strict';

    /* ---------- Scroll Reveal ---------- */
    const sections = document.querySelectorAll('.sum-section');

    const io = new IntersectionObserver(
        (entries) => {
            entries.forEach((e) => {
                if (e.isIntersecting) {
                    e.target.classList.add('visible');
                    io.unobserve(e.target);
                }
            });
        },
        { threshold: 0.12 }
    );

    sections.forEach((s) => io.observe(s));

    /* ---------- Wanderer / Anchor D3 Animation ---------- */
    const svgEl = document.getElementById('wanderer-svg');
    if (!svgEl) return;

    const W = 800;
    const H = 260;
    const svg = d3
        .select('#wanderer-svg')
        .attr('viewBox', `0 0 ${W} ${H}`)
        .attr('preserveAspectRatio', 'xMidYMid meet');

    const anchorCenter = { x: W * 0.3, y: H * 0.5 };
    const wandererCenter = { x: W * 0.7, y: H * 0.5 };

    // Labels
    svg.append('text')
        .attr('x', anchorCenter.x).attr('y', 28)
        .attr('text-anchor', 'middle')
        .attr('fill', '#AAAAAA')
        .attr('font-family', 'Inter, sans-serif')
        .attr('font-size', 12)
        .attr('letter-spacing', '0.08em')
        .text('ANCHOR');

    svg.append('text')
        .attr('x', wandererCenter.x).attr('y', 28)
        .attr('text-anchor', 'middle')
        .attr('fill', '#AAAAAA')
        .attr('font-family', 'Inter, sans-serif')
        .attr('font-size', 12)
        .attr('letter-spacing', '0.08em')
        .text('WANDERER');

    // Generate dots
    const N = 30;
    const anchorDots = d3.range(N).map(() => ({
        x: anchorCenter.x + (Math.random() - 0.5) * 30,
        y: anchorCenter.y + (Math.random() - 0.5) * 30,
    }));
    const wandererDots = d3.range(N).map(() => ({
        x: wandererCenter.x + (Math.random() - 0.5) * 30,
        y: wandererCenter.y + (Math.random() - 0.5) * 30,
    }));

    // Draw anchor dots
    const anchorG = svg.append('g');
    anchorG.selectAll('circle').data(anchorDots).join('circle')
        .attr('cx', d => d.x).attr('cy', d => d.y)
        .attr('r', 3.5).attr('fill', '#4CAF50').attr('opacity', 0.7);

    // Draw wanderer dots
    const wandererG = svg.append('g');
    wandererG.selectAll('circle').data(wandererDots).join('circle')
        .attr('cx', d => d.x).attr('cy', d => d.y)
        .attr('r', 3.5).attr('fill', '#FF6B6B').attr('opacity', 0.7);

    // Trails
    const trailG = svg.insert('g', ':first-child');
    const trails = wandererDots.map(() => []);

    function tick() {
        anchorG.selectAll('circle').each(function (d) {
            d.x += (anchorCenter.x - d.x) * 0.04 + (Math.random() - 0.5) * 1.8;
            d.y += (anchorCenter.y - d.y) * 0.04 + (Math.random() - 0.5) * 1.8;
            d3.select(this).attr('cx', d.x).attr('cy', d.y);
        });

        wandererG.selectAll('circle').each(function (d, i) {
            d.x += (wandererCenter.x - d.x) * 0.006 + (Math.random() - 0.5) * 4.5;
            d.y += (wandererCenter.y - d.y) * 0.006 + (Math.random() - 0.5) * 4.5;
            const mx = 130, my = 100;
            d.x = Math.max(wandererCenter.x - mx, Math.min(wandererCenter.x + mx, d.x));
            d.y = Math.max(wandererCenter.y - my, Math.min(wandererCenter.y + my, d.y));
            d3.select(this).attr('cx', d.x).attr('cy', d.y);
            trails[i].push({ x: d.x, y: d.y });
            if (trails[i].length > 18) trails[i].shift();
        });

        trailG.selectAll('path').remove();
        const line = d3.line().x(p => p.x).y(p => p.y).curve(d3.curveBasis);
        trails.forEach(pts => {
            if (pts.length < 2) return;
            trailG.append('path')
                .attr('d', line(pts))
                .attr('fill', 'none')
                .attr('stroke', '#FF6B6B')
                .attr('stroke-width', 1)
                .attr('opacity', 0.18);
        });

        requestAnimationFrame(tick);
    }

    const vizIO = new IntersectionObserver(
        (entries) => {
            entries.forEach(e => {
                if (e.isIntersecting) { tick(); vizIO.unobserve(e.target); }
            });
        },
        { threshold: 0.2 }
    );
    vizIO.observe(document.getElementById('wanderer-viz'));
})();
