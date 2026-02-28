/* ===================================================================
   Unmasking Different Types of Depression — PCA
   10 section scroll-driven D3 v7 visualisations  (v2 — LARGE)
   =================================================================== */
(function () {
    'use strict';

    const NUM_SECTIONS = 10;

    // ── helpers ──────────────────────────────────────────────────────
    let seed = 42;
    function sRand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function randNorm(mu, sigma) {
        let u, v, s;
        do { u = sRand() * 2 - 1; v = sRand() * 2 - 1; s = u * u + v * v; } while (s >= 1 || s === 0);
        return mu + sigma * u * Math.sqrt(-2 * Math.log(s) / s);
    }

    function svgSetup(sel, W, H) {
        return d3.select(sel)
            .attr('viewBox', `0 0 ${W} ${H}`)
            .attr('preserveAspectRatio', 'xMidYMid meet');
    }

    function svgTitle(svg, W, text, y) {
        svg.append('text').attr('x', W / 2).attr('y', y || 50)
            .attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif")
            .attr('font-size', '36px').attr('font-weight', '700')
            .attr('fill', '#2D1B4E').text(text);
    }

    function svgSubtitle(svg, W, text, y) {
        svg.append('text').attr('x', W / 2).attr('y', y || 86)
            .attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif")
            .attr('font-size', '20px').attr('fill', '#5A5472').text(text);
    }

    const purple = '#7E57C2';
    const deepPurple = '#4A148C';
    const C = { c0: '#43A047', c1: '#E53935', ctrl: '#78909C' };

    // ── scroll logic ────────────────────────────────────────────────
    function scrollAndReveal() {
        const scrollY = window.scrollY;
        for (let i = 1; i <= NUM_SECTIONS; i++) {
            const sec = document.getElementById('section' + i);
            const viz = document.getElementById('section-' + i);
            if (!sec || !viz) continue;
            viz.style.visibility = scrollY >= sec.offsetTop - (window.innerHeight * 0.6) ? 'visible' : 'hidden';
        }
        const nav = document.getElementById('section-0');
        const sec1 = document.getElementById('section1');
        if (nav && sec1) nav.style.visibility = window.scrollY < sec1.offsetTop - (window.innerHeight * 0.6) ? 'visible' : 'hidden';
    }

    function updateProgressBar() {
        const el = document.querySelector('.progress-bar-fill');
        if (!el) return;
        const h = document.documentElement.scrollHeight - window.innerHeight;
        el.style.width = h > 0 ? ((window.scrollY / h) * 100) + '%' : '0%';
    }

    function setupNavClicks() {
        const targets = ['section2', 'section6', 'section8'];
        ['nav-one', 'nav-two', 'nav-three'].forEach((id, i) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', () => {
                const t = document.getElementById(targets[i]);
                if (t) t.scrollIntoView({ behavior: 'smooth' });
            });
        });
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 1 — Recap: Violin overlap → question mark
    // ═══════════════════════════════════════════════════════════════

    function createRecapViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#recap-svg', W, H);
        svgTitle(svg, W, 'Where We Left Off', 52);
        svgSubtitle(svg, W, 'Small differences, massive overlap — is averaging the problem?', 92);

        const my = 150, gh = 550;
        const yScale = d3.scaleLinear().domain([0, 12]).range([my + gh, my]);

        seed = 777;
        function kde(data) {
            return d3.range(0, 12.1, 0.3).map(t => {
                let s = 0;
                data.forEach(d => { const u = (t - d) / 0.8; if (Math.abs(u) <= 1) s += 0.75 * (1 - u * u); });
                return [t, s / (data.length * 0.8)];
            });
        }

        const ctrlD = [], caseD = [];
        for (let i = 0; i < 300; i++) { ctrlD.push(Math.max(0.5, randNorm(4.27, 1.5))); caseD.push(Math.max(0.5, randNorm(4.63, 1.6))); }
        const cDen = kde(ctrlD), dDen = kde(caseD);
        const maxD = Math.max(d3.max(cDen, d => d[1]), d3.max(dDen, d => d[1]));
        const wScale = d3.scaleLinear().domain([0, maxD]).range([0, 200]);
        const cx = W / 2;

        function half(den, col, dir) {
            const a = d3.area().y(d => yScale(d[0])).x0(() => cx).x1(d => cx + dir * wScale(d[1])).curve(d3.curveBasis);
            return svg.append('path').datum(den).attr('d', a).attr('fill', col).attr('opacity', 0.35).attr('stroke', col).attr('stroke-width', 2.5);
        }
        const paths = [half(cDen, '#1565C0', -1), half(cDen, '#1565C0', 1), half(dDen, '#C62828', -1), half(dDen, '#C62828', 1)];

        const lCtrl = svg.append('text').attr('x', cx - 260).attr('y', my + gh + 60).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px').attr('font-weight', '600').attr('fill', '#1565C0').text('Control');
        const lCase = svg.append('text').attr('x', cx + 260).attr('y', my + gh + 60).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px').attr('font-weight', '600').attr('fill', '#C62828').text('Case');
        const lOvlp = svg.append('text').attr('x', cx).attr('y', my + gh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('font-weight', '600').attr('fill', '#E65100').text('d ≈ 0.24');

        setTimeout(() => {
            paths.forEach(p => p.transition().duration(1200).attr('opacity', 0));
            [lCtrl, lCase, lOvlp].forEach(l => l.transition().duration(1200).attr('opacity', 0));

            svg.append('text').attr('x', W / 2).attr('y', H / 2 + 60).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '400px')
                .attr('font-weight', '700').attr('fill', '#D0CCE0').attr('opacity', 0)
                .text('?').transition().delay(600).duration(800).attr('opacity', 0.7);

            svg.append('text').attr('x', W / 2).attr('y', H - 100).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '30px')
                .attr('font-weight', '600').attr('fill', '#2D1B4E').attr('opacity', 0)
                .text('What if the average is hiding something?')
                .transition().delay(1200).duration(600).attr('opacity', 1);
        }, 2200);
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 2 — PCA Concept: animated line connections
    // ═══════════════════════════════════════════════════════════════

    function createProjectionViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#projection-svg', W, H);
        svgTitle(svg, W, 'From 15 Features to 4 Axes', 52);
        svgSubtitle(svg, W, 'PCA finds the angles that preserve the most information', 92);

        const features = [
            'HR Mean', 'HR Min', 'HR 25th', 'HR 50th', 'HR 75th', 'HR Std',
            'Steps Mean', 'Steps Max', 'Active Min',
            'Sedentary Min', 'Bed Min Mean', 'Bed Min Std',
            'Light Min', 'Fairly Min', 'Very Min'
        ];
        const pcs = [
            { label: 'PC1', pct: '40%', color: '#7E57C2', features: [0,1,2,3,4,5] },
            { label: 'PC2', pct: '22%', color: '#42A5F5', features: [6,7,8,14] },
            { label: 'PC3', pct: '10%', color: '#66BB6A', features: [10,11] },
            { label: 'PC4', pct: '7%',  color: '#FFA726', features: [9,12,13] }
        ];

        const leftX = 80, rightX = W - 320;
        const ftY0 = 140, ftGap = 62;

        // Feature bullets (left)
        features.forEach((f, i) => {
            const y = ftY0 + i * ftGap;
            const g = svg.append('g').attr('opacity', 0);
            g.append('circle').attr('cx', leftX + 10).attr('cy', y).attr('r', 9).attr('fill', '#B39DDB');
            g.append('text').attr('x', leftX + 28).attr('y', y + 7)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('fill', '#2D1B4E').text(f);
            g.transition().delay(i * 50).duration(300).attr('opacity', 1);
        });

        // PC blocks (right)
        const pcY0 = 220, pcGap = 200;
        pcs.forEach((pc, pi) => {
            const y = pcY0 + pi * pcGap;
            const g = svg.append('g').attr('opacity', 0);

            g.append('rect').attr('x', rightX).attr('y', y - 38).attr('width', 260).attr('height', 80)
                .attr('rx', 16).attr('fill', pc.color).attr('opacity', 0.18)
                .attr('stroke', pc.color).attr('stroke-width', 3);
            g.append('text').attr('x', rightX + 130).attr('y', y + 6).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '32px')
                .attr('font-weight', '700').attr('fill', pc.color).text(pc.label);
            g.append('text').attr('x', rightX + 130).attr('y', y + 34).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                .attr('fill', '#5A5472').text(pc.pct + ' variance');

            g.transition().delay(800 + pi * 200).duration(500).attr('opacity', 1);

            // ANIMATED line connections — draw from feature dot to PC block in real-time
            pc.features.forEach((fi, li) => {
                const fy = ftY0 + fi * ftGap;
                const x1 = leftX + 220, y1 = fy;
                const x2 = rightX - 6, y2 = y;

                const line = svg.append('line')
                    .attr('x1', x1).attr('y1', y1)
                    .attr('x2', x1).attr('y2', y1)    // start collapsed at origin
                    .attr('stroke', pc.color).attr('stroke-width', 2)
                    .attr('opacity', 0.55).attr('stroke-dasharray', '8,5');

                // Animate endpoint from (x1,y1) → (x2,y2)
                const delay = 1400 + pi * 300 + li * 120;
                line.transition().delay(delay).duration(700).ease(d3.easeCubicOut)
                    .attr('x2', x2).attr('y2', y2);
            });
        });

        // Arrow in center
        svg.append('text').attr('x', W / 2 + 40).attr('y', H / 2 + 20).attr('text-anchor', 'middle')
            .attr('font-size', '72px').attr('fill', '#B39DDB').attr('opacity', 0).text('→')
            .transition().delay(1100).duration(400).attr('opacity', 0.6);

        svg.append('text').attr('x', W / 2).attr('y', H - 40).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#5A5472').attr('font-style', 'italic')
            .text('PCA run on 588 case individuals only — controls projected afterward');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 3 — Scree Plot
    // ═══════════════════════════════════════════════════════════════

    function createScreeViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#scree-svg', W, H);
        svgTitle(svg, W, 'Scree Plot — How Many Components?', 52);
        svgSubtitle(svg, W, 'Variance explained per component + cumulative threshold', 92);

        const vars = [40.0,22.0,10.0,7.3,5.0,4.0,3.0,2.5,2.0,1.5,1.0,0.7,0.5,0.3,0.2];
        const cum = []; let s = 0; vars.forEach(v => { s += v; cum.push(s); });

        const mx = 140, my = 130, gw = 1320, gh = 860;
        const xS = d3.scaleBand().domain(d3.range(vars.length)).range([mx, mx + gw]).padding(0.18);
        const yS = d3.scaleLinear().domain([0, 50]).range([my + gh, my]);
        const yC = d3.scaleLinear().domain([0, 100]).range([my + gh, my]);

        // Axes
        svg.append('g').attr('transform', `translate(0,${my + gh})`).call(d3.axisBottom(xS).tickFormat(i => 'PC' + (i + 1)))
            .selectAll('text').attr('font-family', "'Inter', sans-serif").attr('font-size', '18px').attr('fill', '#2D1B4E')
            .attr('transform', 'rotate(-30)').attr('text-anchor', 'end');
        svg.append('g').attr('transform', `translate(${mx},0)`).call(d3.axisLeft(yS).ticks(6).tickFormat(d => d + '%'))
            .selectAll('text').attr('font-family', "'Inter', sans-serif").attr('font-size', '18px').attr('fill', '#5A5472');
        svg.append('text').attr('x', mx - 90).attr('y', my + gh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A5472')
            .attr('transform', `rotate(-90,${mx - 90},${my + gh / 2})`).text('Variance Explained (%)');

        // 75% line
        svg.append('line').attr('x1', mx).attr('y1', yC(75)).attr('x2', mx + gw).attr('y2', yC(75))
            .attr('stroke', '#FF6F00').attr('stroke-width', 2.5).attr('stroke-dasharray', '12,6');
        svg.append('text').attr('x', mx + gw + 12).attr('y', yC(75) + 7)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('font-weight', '700').attr('fill', '#FF6F00').text('75%');

        // Bars (animated grow)
        vars.forEach((v, i) => {
            const kept = i < 4;
            svg.append('rect')
                .attr('x', xS(i)).attr('y', yS(0)).attr('width', xS.bandwidth()).attr('height', 0)
                .attr('rx', 6).attr('fill', kept ? purple : '#CFD8DC').attr('opacity', kept ? 0.85 : 0.5)
                .transition().delay(200 + i * 70).duration(600).ease(d3.easeCubicOut)
                .attr('y', yS(v)).attr('height', yS(0) - yS(v));

            svg.append('text')
                .attr('x', xS(i) + xS.bandwidth() / 2).attr('y', yS(v) - 12).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '17px')
                .attr('font-weight', kept ? '700' : '400').attr('fill', kept ? '#2D1B4E' : '#999')
                .attr('opacity', 0).text(v.toFixed(1) + '%')
                .transition().delay(500 + i * 70).duration(300).attr('opacity', 1);
        });

        // Cumulative line
        const cumLine = d3.line().x((d, i) => xS(i) + xS.bandwidth() / 2).y(d => yC(d)).curve(d3.curveMonotoneX);
        svg.append('path').datum(cum).attr('d', cumLine).attr('fill', 'none')
            .attr('stroke', '#FF6F00').attr('stroke-width', 3.5).attr('opacity', 0)
            .transition().delay(1400).duration(600).attr('opacity', 0.8);

        cum.forEach((c, i) => {
            svg.append('circle').attr('cx', xS(i) + xS.bandwidth() / 2).attr('cy', yC(c)).attr('r', 6)
                .attr('fill', '#FF6F00').attr('opacity', 0)
                .transition().delay(1500 + i * 50).duration(250).attr('opacity', i < 4 ? 1 : 0.35);
        });

        // Elbow
        const ex = xS(3) + xS.bandwidth() / 2, ey = yC(cum[3]);
        svg.append('circle').attr('cx', ex).attr('cy', ey).attr('r', 32)
            .attr('fill', 'none').attr('stroke', '#FF6F00').attr('stroke-width', 3)
            .attr('stroke-dasharray', '6,4').attr('opacity', 0)
            .transition().delay(2000).duration(400).attr('opacity', 0.8);
        svg.append('text').attr('x', ex + 44).attr('y', ey - 6)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('font-weight', '700').attr('fill', '#FF6F00').attr('opacity', 0)
            .text('79.3% — keep 4')
            .transition().delay(2200).duration(400).attr('opacity', 1);
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 4 — Bootstrap Validation
    // ═══════════════════════════════════════════════════════════════

    function createBootstrapViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#bootstrap-svg', W, H);
        svgTitle(svg, W, 'Bootstrap Validation — 500 Resamples', 52);
        svgSubtitle(svg, W, 'Are the PCA components stable or just noise?', 92);

        const data = [
            { pc: 'PC1', stab: 100, lbl: 'Cardio-Autonomic', col: '#7E57C2' },
            { pc: 'PC2', stab: 100, lbl: 'Activity Intensity', col: '#42A5F5' },
            { pc: 'PC3', stab: 97.2, lbl: 'Sleep Regulation', col: '#66BB6A' },
            { pc: 'PC4', stab: 96.1, lbl: 'Sedentary Patterns', col: '#FFA726' }
        ];

        const mx = 240, my = 140, gw = 1080, gh = 740;
        const xS = d3.scaleBand().domain(data.map(d => d.pc)).range([mx, mx + gw]).padding(0.28);
        const yS = d3.scaleLinear().domain([0, 100]).range([my + gh, my]);

        svg.append('g').attr('transform', `translate(0,${my + gh})`).call(d3.axisBottom(xS))
            .selectAll('text').attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
            .attr('font-weight', '600').attr('fill', '#2D1B4E');
        svg.append('g').attr('transform', `translate(${mx},0)`).call(d3.axisLeft(yS).ticks(5).tickFormat(d => d + '%'))
            .selectAll('text').attr('font-family', "'Inter', sans-serif").attr('font-size', '18px').attr('fill', '#5A5472');
        svg.append('text').attr('x', mx - 100).attr('y', my + gh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A5472')
            .attr('transform', `rotate(-90,${mx - 100},${my + gh / 2})`).text('Stability (% of 500 bootstrap runs)');

        // 95% threshold
        svg.append('line').attr('x1', mx).attr('y1', yS(95)).attr('x2', mx + gw).attr('y2', yS(95))
            .attr('stroke', '#E53935').attr('stroke-width', 2.5).attr('stroke-dasharray', '12,6');
        svg.append('text').attr('x', mx + gw + 14).attr('y', yS(95) + 7)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('font-weight', '600').attr('fill', '#E53935').text('95% threshold');

        data.forEach((d, i) => {
            const bx = xS(d.pc), bw = xS.bandwidth();
            svg.append('rect')
                .attr('x', bx).attr('y', yS(0)).attr('width', bw).attr('height', 0)
                .attr('rx', 8).attr('fill', d.col).attr('opacity', 0.8)
                .transition().delay(400 + i * 220).duration(800).ease(d3.easeCubicOut)
                .attr('y', yS(d.stab)).attr('height', yS(0) - yS(d.stab));

            svg.append('text')
                .attr('x', bx + bw / 2).attr('y', yS(d.stab) - 20).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '34px')
                .attr('font-weight', '700').attr('fill', d.col).attr('opacity', 0)
                .text(d.stab + '%')
                .transition().delay(900 + i * 220).duration(400).attr('opacity', 1);

            svg.append('text')
                .attr('x', bx + bw / 2).attr('y', my + gh + 66).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
                .attr('fill', '#5A5472').attr('opacity', 0).text(d.lbl)
                .transition().delay(1000 + i * 220).duration(300).attr('opacity', 1);
        });

        svg.append('text').attr('x', W / 2).attr('y', H - 50).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('font-weight', '600').attr('fill', '#2E7D32').attr('opacity', 0)
            .text('✓  All 4 components pass — retained for clustering')
            .transition().delay(2000).duration(500).attr('opacity', 1);
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 5 — Four Components (BIGGER cards)
    // ═══════════════════════════════════════════════════════════════

    function createComponentsViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#components-svg', W, H);
        svgTitle(svg, W, 'The Four Axes of Depression', 52);
        svgSubtitle(svg, W, 'What each principal component captures biologically', 92);

        const comps = [
            { l: 'PC1', t: 'Cardio-Autonomic Axis', p: '40%', col: '#7E57C2',
              f: ['HR Mean', 'HR Min', 'HR Quartiles', 'HR Std'],
              d: "How high or low someone's cardiovascular baseline sits" },
            { l: 'PC2', t: 'Activity Intensity', p: '22%', col: '#42A5F5',
              f: ['Steps Max', 'Very Active Min', 'Fairly Active Min'],
              d: 'Whether someone has bursts of vigorous physical activity' },
            { l: 'PC3', t: 'Sleep Regulation', p: '10%', col: '#66BB6A',
              f: ['Bed Min Mean', 'Bed Min Std', 'Light Active Min'],
              d: 'How much time in bed and night-to-night variability' },
            { l: 'PC4', t: 'Sedentary Patterns', p: '7%', col: '#FFA726',
              f: ['Sedentary Min', 'Steps Mean'],
              d: 'Daily sitting time vs. baseline walking' }
        ];

        const cW = 680, cH = 240, gapX = 50, gapY = 40;
        const sx = (W - 2 * cW - gapX) / 2;
        const sy = 120;

        comps.forEach((c, i) => {
            const col = i % 2, row = Math.floor(i / 2);
            const x = sx + col * (cW + gapX);
            const y = sy + row * (cH + gapY);

            const g = svg.append('g').attr('opacity', 0);

            // Card background
            g.append('rect').attr('x', x).attr('y', y).attr('width', cW).attr('height', cH)
                .attr('rx', 18).attr('fill', 'white').attr('stroke', c.col).attr('stroke-width', 3).attr('opacity', 0.85);

            // Accent bar
            g.append('rect').attr('x', x).attr('y', y).attr('width', 12).attr('height', cH)
                .attr('rx', 6).attr('fill', c.col);

            // PC label + title
            g.append('text').attr('x', x + 36).attr('y', y + 44)
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '32px')
                .attr('font-weight', '700').attr('fill', c.col).text(c.l);
            g.append('text').attr('x', x + 110).attr('y', y + 44)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('font-weight', '600').attr('fill', '#2D1B4E').text('— ' + c.t);

            // Percentage badge
            g.append('rect').attr('x', x + cW - 110).attr('y', y + 18).attr('width', 86).attr('height', 38)
                .attr('rx', 10).attr('fill', c.col).attr('opacity', 0.15);
            g.append('text').attr('x', x + cW - 67).attr('y', y + 44).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('font-weight', '700').attr('fill', c.col).text(c.p);

            // Feature pills
            c.f.forEach((f, fi) => {
                const pw = 150, ph = 34;
                const px = x + 36 + fi * (pw + 10);
                const py = y + 80;
                g.append('rect').attr('x', px).attr('y', py).attr('width', pw).attr('height', ph)
                    .attr('rx', 8).attr('fill', c.col).attr('opacity', 0.12);
                g.append('text').attr('x', px + pw / 2).attr('y', py + 23).attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '17px')
                    .attr('fill', c.col).text(f);
            });

            // Description
            g.append('text').attr('x', x + 36).attr('y', y + 170)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                .attr('fill', '#5A5472').attr('font-style', 'italic').text(c.d);

            g.transition().delay(300 + i * 300).duration(500).attr('opacity', 1);
        });

        // Total
        svg.append('text').attr('x', W / 2).attr('y', sy + 2 * (cH + gapY) + 50).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '30px')
            .attr('font-weight', '700').attr('fill', '#2D1B4E').attr('opacity', 0)
            .text('Total: 79.3% of variance captured')
            .transition().delay(1600).duration(500).attr('opacity', 1);

        svg.append('text').attr('x', W / 2).attr('y', H - 50).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#5A5472').attr('font-style', 'italic')
            .text("These four axes define each depressed individual's physiological profile");
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 6 — BIC + ARI (fixed axes, bars inside)
    // ═══════════════════════════════════════════════════════════════

    function createBicViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#bic-svg', W, H);
        svgTitle(svg, W, 'How Many Clusters?', 52);
        svgSubtitle(svg, W, 'BIC penalizes complexity — ARI measures stability across resamples', 92);

        const bd = [
            { k: 2, bic: 8763.7, ari: 0.614 },
            { k: 3, bic: 8797.1, ari: 0.355 },
            { k: 4, bic: 8852.0, ari: 0.220 },
            { k: 5, bic: 8920.0, ari: 0.150 },
            { k: 6, bic: 9005.0, ari: 0.098 }
        ];

        const mx = 120, my = 150, gw = 560, gh = 720;
        const gap = 180;

        // === LEFT: BIC ===
        const xB = d3.scaleBand().domain(bd.map(d => d.k)).range([mx, mx + gw]).padding(0.25);
        // Domain starts well below lowest value so bars stay inside
        const yB = d3.scaleLinear().domain([8700, 9050]).range([my + gh, my]);

        svg.append('text').attr('x', mx + gw / 2).attr('y', my - 20).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
            .attr('font-weight', '600').attr('fill', '#2D1B4E').text('BIC Score (lower = better)');

        svg.append('g').attr('transform', `translate(0,${my + gh})`).call(d3.axisBottom(xB).tickFormat(d => 'k=' + d))
            .selectAll('text').attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#2D1B4E');
        svg.append('g').attr('transform', `translate(${mx},0)`).call(d3.axisLeft(yB).ticks(5))
            .selectAll('text').attr('font-family', "'Inter', sans-serif").attr('font-size', '18px').attr('fill', '#5A5472');

        bd.forEach((d, i) => {
            const isMin = d.k === 2;
            // Bars grow upward from the axis baseline (8700)
            svg.append('rect')
                .attr('x', xB(d.k)).attr('y', yB(8700)).attr('width', xB.bandwidth()).attr('height', 0)
                .attr('rx', 8).attr('fill', isMin ? purple : '#CFD8DC').attr('opacity', isMin ? 0.85 : 0.5)
                .transition().delay(400 + i * 150).duration(700).ease(d3.easeCubicOut)
                .attr('y', yB(d.bic)).attr('height', yB(8700) - yB(d.bic));

            svg.append('text')
                .attr('x', xB(d.k) + xB.bandwidth() / 2).attr('y', yB(d.bic) - 14).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                .attr('font-weight', isMin ? '700' : '400').attr('fill', isMin ? '#2D1B4E' : '#999')
                .attr('opacity', 0).text(d.bic.toFixed(1))
                .transition().delay(800 + i * 150).duration(300).attr('opacity', 1);
        });

        // === RIGHT: ARI ===
        const mx2 = mx + gw + gap;
        const xA = d3.scaleBand().domain(bd.map(d => d.k)).range([mx2, mx2 + gw]).padding(0.25);
        const yA = d3.scaleLinear().domain([0, 0.7]).range([my + gh, my]);

        svg.append('text').attr('x', mx2 + gw / 2).attr('y', my - 20).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
            .attr('font-weight', '600').attr('fill', '#2D1B4E').text('ARI Stability (higher = better)');

        svg.append('g').attr('transform', `translate(0,${my + gh})`).call(d3.axisBottom(xA).tickFormat(d => 'k=' + d))
            .selectAll('text').attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#2D1B4E');
        svg.append('g').attr('transform', `translate(${mx2},0)`).call(d3.axisLeft(yA).ticks(5))
            .selectAll('text').attr('font-family', "'Inter', sans-serif").attr('font-size', '18px').attr('fill', '#5A5472');

        bd.forEach((d, i) => {
            const isMax = d.k === 2;
            svg.append('rect')
                .attr('x', xA(d.k)).attr('y', yA(0)).attr('width', xA.bandwidth()).attr('height', 0)
                .attr('rx', 8).attr('fill', isMax ? '#43A047' : '#CFD8DC').attr('opacity', isMax ? 0.85 : 0.5)
                .transition().delay(600 + i * 150).duration(700).ease(d3.easeCubicOut)
                .attr('y', yA(d.ari)).attr('height', yA(0) - yA(d.ari));

            svg.append('text')
                .attr('x', xA(d.k) + xA.bandwidth() / 2).attr('y', yA(d.ari) - 14).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('font-weight', isMax ? '700' : '400').attr('fill', isMax ? '#1B5E3B' : '#999')
                .attr('opacity', 0).text(d.ari.toFixed(3))
                .transition().delay(1000 + i * 150).duration(300).attr('opacity', 1);
        });

        // Winner badge
        const by = my + gh + 80;
        svg.append('rect').attr('x', W / 2 - 220).attr('y', by).attr('width', 440).attr('height', 64)
            .attr('rx', 16).attr('fill', purple).attr('opacity', 0.12)
            .attr('stroke', purple).attr('stroke-width', 3);
        svg.append('text').attr('x', W / 2).attr('y', by + 42).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px')
            .attr('font-weight', '700').attr('fill', purple).attr('opacity', 0)
            .text('k = 2  —  Two clusters it is.')
            .transition().delay(1700).duration(500).attr('opacity', 1);
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 7 — Radar Chart
    // ═══════════════════════════════════════════════════════════════

    function createRadarViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#radar-svg', W, H);
        svgTitle(svg, W, 'The Two Phenotypes', 52);
        svgSubtitle(svg, W, 'Radar profiles projected onto 8 behavioral dimensions', 92);

        const axes = ['HR Mean', 'HR Std', 'Steps\nMean', 'Steps\nMax', 'Active\nMin', 'Sedentary\nMin', 'Sleep\nDuration', 'Sleep\nStd'];
        const n = axes.length;
        const cx = W / 2, cy = 580;
        const maxR = 420;

        const profiles = [
            { name: 'Control', vals: [0.50,0.45,0.55,0.50,0.50,0.50,0.55,0.40], col: '#78909C', dash: '8,5' },
            { name: 'C0 — Resilient', vals: [0.44,0.43,0.60,0.55,0.52,0.46,0.54,0.42], col: '#43A047', dash: '' },
            { name: 'C1 — Dysregulated', vals: [0.78,0.72,0.28,0.24,0.22,0.88,0.32,0.78], col: '#E53935', dash: '' }
        ];

        // Concentric rings
        [0.25, 0.5, 0.75, 1.0].forEach(level => {
            const r = maxR * level;
            const pts = d3.range(n).map(i => {
                const a = (2 * Math.PI * i / n) - Math.PI / 2;
                return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
            });
            svg.append('polygon').attr('points', pts.map(p => p.join(',')).join(' '))
                .attr('fill', 'none').attr('stroke', '#E0DFEA').attr('stroke-width', 1.5);
        });

        // Axis lines + labels
        axes.forEach((a, i) => {
            const ang = (2 * Math.PI * i / n) - Math.PI / 2;
            svg.append('line').attr('x1', cx).attr('y1', cy)
                .attr('x2', cx + maxR * Math.cos(ang)).attr('y2', cy + maxR * Math.sin(ang))
                .attr('stroke', '#E0DFEA').attr('stroke-width', 1.5);

            const lx = cx + (maxR + 50) * Math.cos(ang);
            const ly = cy + (maxR + 50) * Math.sin(ang);
            a.split('\n').forEach((line, li) => {
                svg.append('text').attr('x', lx).attr('y', ly + li * 24).attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                    .attr('font-weight', li === 0 ? '600' : '400').attr('fill', '#2D1B4E').text(line);
            });
        });

        function drawProf(prof, delay) {
            const pts = prof.vals.map((v, i) => {
                const a = (2 * Math.PI * i / n) - Math.PI / 2;
                return [cx + maxR * v * Math.cos(a), cy + maxR * v * Math.sin(a)];
            });
            svg.append('polygon').attr('points', pts.map(p => p.join(',')).join(' '))
                .attr('fill', prof.col).attr('fill-opacity', 0.12)
                .attr('stroke', prof.col).attr('stroke-width', 3.5).attr('stroke-dasharray', prof.dash)
                .attr('opacity', 0).transition().delay(delay).duration(600).attr('opacity', 1);

            pts.forEach((p, i) => {
                svg.append('circle').attr('cx', p[0]).attr('cy', p[1]).attr('r', 7)
                    .attr('fill', prof.col).attr('opacity', 0)
                    .transition().delay(delay + 200 + i * 40).duration(200).attr('opacity', 0.85);
            });
        }

        drawProf(profiles[0], 400);
        drawProf(profiles[1], 1200);
        drawProf(profiles[2], 2000);

        // Legend
        const ly = H - 100;
        profiles.forEach((p, i) => {
            const lx = W / 2 - 380 + i * 320;
            svg.append('rect').attr('x', lx).attr('y', ly).attr('width', 32).attr('height', 6).attr('fill', p.col).attr('rx', 3);
            svg.append('text').attr('x', lx + 40).attr('y', ly + 6)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                .attr('font-weight', '600').attr('fill', p.col).text(p.name);
        });
        svg.append('text').attr('x', W / 2).attr('y', ly + 40).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px').attr('fill', '#5A5472')
            .text('Control: n = 1,760  •  C0: n = 444  •  C1: n = 144');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 8 — Masking Effect
    // ═══════════════════════════════════════════════════════════════

    function createMaskingViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#masking-svg', W, H);
        svgTitle(svg, W, 'The Masking Effect', 52);
        svgSubtitle(svg, W, 'Opposite phenotypes cancel each other out when averaged', 92);

        const mx = 100, my = 140, gw = 1400, gh = 460;
        const xS = d3.scaleLinear().domain([2000, 12000]).range([mx, mx + gw]);
        const yS = d3.scaleLinear().domain([0, 0.0006]).range([my + gh, my]);

        function gauss(mu, sig) {
            return d3.range(2000, 12001, 80).map(x => {
                const z = (x - mu) / sig;
                return [x, (1 / (sig * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z)];
            });
        }
        const c0C = gauss(7200, 1600), c1C = gauss(5000, 1400), ctC = gauss(6828, 1500);
        const combC = d3.range(2000, 12001, 80).map(x => {
            const z0 = (x - 7200) / 1600, z1 = (x - 5000) / 1400;
            return [x, (444 * Math.exp(-0.5 * z0 * z0) / (1600 * Math.sqrt(2 * Math.PI)) +
                        144 * Math.exp(-0.5 * z1 * z1) / (1400 * Math.sqrt(2 * Math.PI))) / 588];
        });

        const area = d3.area().x(d => xS(d[0])).y0(yS(0)).y1(d => yS(d[1])).curve(d3.curveBasis);
        const line = d3.line().x(d => xS(d[0])).y(d => yS(d[1])).curve(d3.curveBasis);

        svg.append('g').attr('transform', `translate(0,${my + gh})`).call(d3.axisBottom(xS).ticks(6).tickFormat(d => d.toLocaleString()))
            .selectAll('text').attr('font-family', "'Inter', sans-serif").attr('font-size', '18px').attr('fill', '#5A5472');
        svg.append('text').attr('x', mx + gw / 2).attr('y', my + gh + 56).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A5472').text('Daily Steps');

        const pC0 = svg.append('path').datum(c0C).attr('d', area).attr('fill', C.c0).attr('opacity', 0.35).attr('stroke', C.c0).attr('stroke-width', 3);
        const pC1 = svg.append('path').datum(c1C).attr('d', area).attr('fill', C.c1).attr('opacity', 0.35).attr('stroke', C.c1).attr('stroke-width', 3);

        const lC0 = svg.append('text').attr('x', xS(7200)).attr('y', my + 40).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px').attr('font-weight', '600').attr('fill', C.c0).text('C0 — Resilient');
        const lC1 = svg.append('text').attr('x', xS(5000)).attr('y', my + 40).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px').attr('font-weight', '600').attr('fill', C.c1).text('C1 — Dysregulated');

        const md = 2600;
        setTimeout(() => {
            [pC0, pC1].forEach(p => p.transition().duration(1000).attr('opacity', 0));
            [lC0, lC1].forEach(l => l.transition().duration(800).attr('opacity', 0));

            svg.append('path').datum(combC).attr('d', area).attr('fill', '#9E9E9E').attr('opacity', 0)
                .attr('stroke', '#616161').attr('stroke-width', 3)
                .transition().delay(800).duration(800).attr('opacity', 0.4);

            svg.append('text').attr('x', xS(6400)).attr('y', my + 20).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px')
                .attr('font-weight', '600').attr('fill', '#616161').attr('opacity', 0)
                .text('Combined Case Average')
                .transition().delay(1200).duration(500).attr('opacity', 1);

            svg.append('path').datum(ctC).attr('d', line).attr('fill', 'none')
                .attr('stroke', C.ctrl).attr('stroke-width', 3.5).attr('stroke-dasharray', '10,5')
                .attr('opacity', 0).transition().delay(1600).duration(500).attr('opacity', 0.8);

            svg.append('text').attr('x', xS(6828)).attr('y', my - 10).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('font-weight', '600').attr('fill', C.ctrl).attr('opacity', 0).text('Control')
                .transition().delay(1800).duration(400).attr('opacity', 1);

            svg.append('text').attr('x', W / 2).attr('y', my + gh + 130).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px')
                .attr('font-weight', '700').attr('fill', '#E65100').attr('opacity', 0)
                .text('"This is what the regression saw."')
                .transition().delay(2200).duration(600).attr('opacity', 1);
        }, md);

        // Bottom cards
        const cardY = my + gh + 200;
        const cards = [
            { icon: '↑', text: 'C0 active, low HR', col: C.c0 },
            { icon: '+', text: 'Average ≈ normal', col: '#616161' },
            { icon: '↓', text: 'C1 sedentary, high HR', col: C.c1 }
        ];
        cards.forEach((c, i) => {
            const x = mx + 60 + i * (gw / 3);
            const cw = gw / 3 - 80;
            const g = svg.append('g').attr('opacity', 0);
            g.append('rect').attr('x', x).attr('y', cardY).attr('width', cw).attr('height', 110)
                .attr('rx', 14).attr('fill', 'white').attr('stroke', c.col).attr('stroke-width', 2.5);
            g.append('text').attr('x', x + cw / 2).attr('y', cardY + 42).attr('text-anchor', 'middle')
                .attr('font-size', '36px').attr('fill', c.col).text(c.icon);
            g.append('text').attr('x', x + cw / 2).attr('y', cardY + 80).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                .attr('font-weight', '600').attr('fill', '#2D1B4E').text(c.text);
            g.transition().delay(md + 2600 + i * 200).duration(400).attr('opacity', 1);
        });
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 9 — Demographics: Age density overlay
    // ═══════════════════════════════════════════════════════════════

    function createDemographicsViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#demographics-svg', W, H);
        svgTitle(svg, W, 'Who Is More Likely to Be Dysregulated?', 52);
        svgSubtitle(svg, W, 'Age distributions of the two phenotypes', 92);

        const mx = 140, my = 150, gw = 1320, gh = 600;
        const xS = d3.scaleLinear().domain([18, 80]).range([mx, mx + gw]);
        const yS = d3.scaleLinear().domain([0, 0.04]).range([my + gh, my]);

        svg.append('g').attr('transform', `translate(0,${my + gh})`).call(d3.axisBottom(xS).ticks(10))
            .selectAll('text').attr('font-family', "'Inter', sans-serif").attr('font-size', '20px').attr('fill', '#2D1B4E');
        svg.append('text').attr('x', mx + gw / 2).attr('y', my + gh + 60).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A5472').text('Age');
        svg.append('g').attr('transform', `translate(${mx},0)`).call(d3.axisLeft(yS).ticks(5).tickFormat(d3.format('.3f')))
            .selectAll('text').attr('font-family', "'Inter', sans-serif").attr('font-size', '18px').attr('fill', '#5A5472');
        svg.append('text').attr('x', mx - 90).attr('y', my + gh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A5472')
            .attr('transform', `rotate(-90,${mx - 90},${my + gh / 2})`).text('Density');

        function gd(mu, sig) {
            return d3.range(18, 81, 1).map(x => {
                const z = (x - mu) / sig;
                return [x, Math.exp(-0.5 * z * z) / (sig * Math.sqrt(2 * Math.PI))];
            });
        }
        const c0D = gd(52, 14), c1D = gd(40, 12);
        const area = d3.area().x(d => xS(d[0])).y0(yS(0)).y1(d => yS(d[1])).curve(d3.curveBasis);

        svg.append('path').datum(c0D).attr('d', area).attr('fill', C.c0).attr('opacity', 0)
            .attr('stroke', C.c0).attr('stroke-width', 3)
            .transition().delay(400).duration(600).attr('opacity', 0.3);
        svg.append('path').datum(c1D).attr('d', area).attr('fill', C.c1).attr('opacity', 0)
            .attr('stroke', C.c1).attr('stroke-width', 3)
            .transition().delay(800).duration(600).attr('opacity', 0.3);

        // Mean lines
        [[52, C.c0, 'C0 mean ≈ 52'], [40, C.c1, 'C1 mean ≈ 40']].forEach(([mu, col, txt]) => {
            svg.append('line').attr('x1', xS(mu)).attr('y1', my).attr('x2', xS(mu)).attr('y2', my + gh)
                .attr('stroke', col).attr('stroke-width', 3).attr('stroke-dasharray', '8,5').attr('opacity', 0)
                .transition().delay(1200).duration(400).attr('opacity', 0.7);
            svg.append('text').attr('x', xS(mu)).attr('y', my - 12).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('font-weight', '600').attr('fill', col).attr('opacity', 0).text(txt)
                .transition().delay(1300).duration(300).attr('opacity', 1);
        });

        // Legend
        const ly = my + gh + 100;
        [{ l: 'C0 — Resilient (N = 444)', col: C.c0, x: W / 2 - 340 },
         { l: 'C1 — Dysregulated (N = 144)', col: C.c1, x: W / 2 + 60 }].forEach(d => {
            svg.append('rect').attr('x', d.x).attr('y', ly - 4).attr('width', 30).attr('height', 6).attr('fill', d.col).attr('rx', 3);
            svg.append('text').attr('x', d.x + 40).attr('y', ly + 4)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('font-weight', '600').attr('fill', d.col).text(d.l);
        });

        const fy = ly + 60;
        ['• Dysregulated phenotype more common in younger adults',
         '• Females overrepresented in C1 (Dysregulated) cluster',
         '• Older adults more likely to be Resilient — routines consolidate with age'].forEach((f, i) => {
            svg.append('text').attr('x', W / 2).attr('y', fy + i * 36).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                .attr('fill', '#2D1B4E').attr('opacity', 0).text(f)
                .transition().delay(1800 + i * 200).duration(400).attr('opacity', 1);
        });
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 10 — Transition Summary
    // ═══════════════════════════════════════════════════════════════

    function createTransitionViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#transition-svg', W, H);

        svg.append('text').attr('x', W / 2).attr('y', H / 2 + 40).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '440px')
            .attr('font-weight', '700').attr('fill', '#E8E4F0').text('2');

        const items = [
            { l: 'Phenotypes Found', v: '2' },
            { l: 'Resilient (C0)', v: '444 — physiologically normal' },
            { l: 'Dysregulated (C1)', v: '144 — multi-system strain' },
            { l: 'Key Insight', v: 'Masking effect hid the signal' }
        ];

        items.forEach((s, i) => {
            const y = 200 + i * 150;
            const g = svg.append('g').attr('opacity', 0);
            g.append('text').attr('x', W / 2).attr('y', y).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A5472').text(s.l);
            g.append('text').attr('x', W / 2).attr('y', y + 48).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '38px')
                .attr('font-weight', '700').attr('fill', '#2D1B4E').text(s.v);
            g.transition().delay(400 + i * 300).duration(500).attr('opacity', 1);
        });

        svg.append('text').attr('x', W / 2).attr('y', H - 120).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('fill', '#5A5472').attr('opacity', 0)
            .text('But these are still static snapshots — what happens day by day?')
            .transition().delay(1800).duration(600).attr('opacity', 0.8);

        svg.append('text').attr('x', W / 2).attr('y', H - 70).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px')
            .attr('font-weight', '600').attr('fill', '#7E57C2').attr('opacity', 0)
            .text('Next: Individual States of Depression — HMM')
            .transition().delay(2200).duration(600).attr('opacity', 1);
    }

    // ═══════════════════════════════════════════════════════════════
    //  INIT
    // ═══════════════════════════════════════════════════════════════

    document.addEventListener('DOMContentLoaded', () => {
        createRecapViz();
        createProjectionViz();
        createScreeViz();
        createBootstrapViz();
        createComponentsViz();
        createBicViz();
        createRadarViz();
        createMaskingViz();
        createDemographicsViz();
        createTransitionViz();

        setupNavClicks();
        window.addEventListener('scroll', () => {
            scrollAndReveal();
            updateProgressBar();
        }, { passive: true });
        scrollAndReveal();
        updateProgressBar();
    });

})();
