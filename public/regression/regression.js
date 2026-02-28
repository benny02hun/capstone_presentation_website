/* ===================================================================
   Between Group Comparison — Chapter JS
   10 scroll-triggered visualization sections with real data
   All SVGs use viewBox 1600×1200
   =================================================================== */
(function () {
    'use strict';

    const TRIGGER_OFFSET_RATIO = 0.6;
    const NUM_SECTIONS = 10;

    // ─── Elements Cache ──────────────────────────────────────────────

    function getElements() {
        const sections = {};
        const vizSections = {};
        for (let i = 1; i <= NUM_SECTIONS; i++) {
            sections['section' + i] = document.getElementById('section' + i);
            vizSections['viz' + i] = document.getElementById('section-' + i);
        }
        return {
            ...sections,
            ...vizSections,
            vizNav: document.getElementById('section-0'),
            progressFill: document.querySelector('.progress-bar-fill'),
            chapterTitle: document.getElementById('header-chapter-title')
        };
    }

    function showViz(el) { if (el) el.style.visibility = 'visible'; }
    function hideViz(el) { if (el) el.style.visibility = 'hidden'; }

    // ─── Scroll & Reveal ─────────────────────────────────────────────

    function scrollAndReveal() {
        const els = getElements();
        if (!els.section1) return;

        const scrollTop = window.scrollY;
        const m = window.innerHeight * TRIGGER_OFFSET_RATIO;

        const offsets = [];
        for (let i = 1; i <= NUM_SECTIONS; i++) {
            offsets.push(els['section' + i] ? els['section' + i].offsetTop : Infinity);
        }

        const allViz = [];
        for (let i = 1; i <= NUM_SECTIONS; i++) allViz.push(els['viz' + i]);
        const hideAll = () => allViz.forEach(v => hideViz(v));

        if (scrollTop <= offsets[0] - m) {
            showViz(els.vizNav);
            hideAll();
            if (els.chapterTitle) els.chapterTitle.classList.remove('visible');
        } else {
            hideViz(els.vizNav);
            hideAll();
            if (els.chapterTitle) els.chapterTitle.classList.add('visible');

            let active = 0;
            for (let i = 0; i < NUM_SECTIONS; i++) {
                if (scrollTop > offsets[i] - m) active = i;
            }
            showViz(allViz[active]);
        }
    }

    function updateProgressBar() {
        const els = getElements();
        if (!els.section1 || !els.progressFill) return;
        const s1 = els.section1.offsetTop;
        const lastSection = els['section' + NUM_SECTIONS] || els.section1;
        const sLast = lastSection.offsetTop;
        const scrollTop = window.scrollY - s1;
        const total = sLast - s1;
        let progress = total > 0 ? Math.min(Math.max(scrollTop / total, 0), 1) : 0;
        const maxWidth = window.innerWidth * 0.4;
        els.progressFill.style.width = (progress * maxWidth) + 'px';
    }

    function backgroundColorChange() {
        const xh = window.innerHeight * 0.45;
        const n = 0.1;
        const scrollTop = window.scrollY;
        let alpha;
        if (scrollTop >= xh) alpha = 0;
        else if (scrollTop >= n * xh) alpha = 1 - (scrollTop - n * xh) / ((1 - n) * xh);
        else alpha = 1;
        const navSection = document.getElementById('section-0');
        if (navSection) navSection.style.opacity = alpha;
    }

    // ─── Nav Tile Clicks ─────────────────────────────────────────────

    function setupNavClicks() {
        const mapping = { 'nav-one': 'section2', 'nav-two': 'section5', 'nav-three': 'section8' };
        Object.entries(mapping).forEach(([navId, secId]) => {
            const navEl = document.getElementById(navId);
            if (navEl) {
                navEl.addEventListener('click', () => {
                    const sec = document.getElementById(secId);
                    if (sec) window.scrollTo({ top: sec.offsetTop, behavior: 'smooth' });
                });
            }
        });
        const scrollDown = document.getElementById('scroll-down');
        if (scrollDown) {
            scrollDown.addEventListener('click', () => {
                const sec = document.getElementById('section1');
                if (sec) window.scrollTo({ top: sec.offsetTop, behavior: 'smooth' });
            });
        }
    }

    // ═══════════════════════════════════════════════════════════════════
    //  HELPERS
    // ═══════════════════════════════════════════════════════════════════

    let seed = 42;
    function sRand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function randNorm(mean, std) {
        const u1 = sRand(), u2 = sRand();
        return mean + std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }

    function svgSetup(selector, W, H) {
        const svg = d3.select(selector)
            .attr('viewBox', `0 0 ${W} ${H}`)
            .attr('preserveAspectRatio', 'xMidYMid meet');
        svg.selectAll('*').remove();
        svg.append('rect').attr('width', W).attr('height', H).attr('rx', 40).attr('fill', '#F8FBF9');
        return svg;
    }

    function svgTitle(svg, W, text, y) {
        svg.append('text').attr('x', W / 2).attr('y', y || 60).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '36px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text(text);
    }

    function svgSubtitle(svg, W, text, y) {
        svg.append('text').attr('x', W / 2).attr('y', y || 100).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('fill', '#5A6D62').text(text);
    }

    // Tooltip helper
    function ensureTooltip() {
        let tooltip = document.querySelector('.reg-tooltip');
        if (!tooltip) {
            tooltip = document.createElement('div');
            tooltip.className = 'reg-tooltip';
            tooltip.innerHTML = '<div class="tt-feat"></div><div class="tt-val"></div>';
            document.body.appendChild(tooltip);
        }
        return tooltip;
    }

    // KDE helpers
    function kernelDensityEstimator(kernel, X) {
        return function (V) { return X.map(x => [x, d3.mean(V, v => kernel(x - v))]); };
    }
    function kernelEpanechnikov(k) {
        return function (v) { v = v / k; return Math.abs(v) <= 1 ? 0.75 * (1 - v * v) / k : 0; };
    }

    // ═══════════════════════════════════════════════════════════════════
    //  REAL DATA — from the paper
    // ═══════════════════════════════════════════════════════════════════

    // 15 features: control mean, case mean, beta (adjusted), q-value, Cohen's d, domain
    const featureResults = [
        { name: 'avg_rate_mean',           label: 'HR Mean',        controlMean: 77.09, caseMean: 77.47, beta: 0.38,   q: 0.486,  d: 0.04,  domain: 'heart',    sig: false },
        { name: 'avg_rate_std',            label: 'HR Std',         controlMean: 4.27,  caseMean: 4.63,  beta: 0.36,   q: 0.001,  d: 0.24,  domain: 'heart',    sig: true  },
        { name: 'avg_rate_min',            label: 'HR Min',         controlMean: 67.40, caseMean: 67.09, beta: -0.31,  q: 0.621,  d: -0.03, domain: 'heart',    sig: false },
        { name: 'avg_rate_q1',             label: 'HR Q1',          controlMean: 72.36, caseMean: 72.45, beta: 0.09,   q: 0.893,  d: 0.01,  domain: 'heart',    sig: false },
        { name: 'avg_rate_median',         label: 'HR Median',      controlMean: 76.33, caseMean: 76.73, beta: 0.40,   q: 0.542,  d: 0.04,  domain: 'heart',    sig: false },
        { name: 'avg_rate_q3',             label: 'HR Q3',          controlMean: 80.89, caseMean: 81.40, beta: 0.51,   q: 0.421,  d: 0.05,  domain: 'heart',    sig: false },
        { name: 'avg_rate_max',            label: 'HR Max',         controlMean: 88.96, caseMean: 89.34, beta: 0.38,   q: 0.621,  d: 0.03,  domain: 'heart',    sig: false },
        { name: 'steps_mean',              label: 'Steps Mean',     controlMean: 6828,  caseMean: 6571,  beta: -256.8, q: 0.112,  d: -0.09, domain: 'activity', sig: false },
        { name: 'steps_std',               label: 'Steps Std',      controlMean: 3989,  caseMean: 3927,  beta: -62.4,  q: 0.742,  d: -0.03, domain: 'activity', sig: false },
        { name: 'steps_max',               label: 'Steps Max',      controlMean: 16892, caseMean: 16313, beta: -578.6, q: 0.189,  d: -0.07, domain: 'activity', sig: false },
        { name: 'sedentary_minutes_mean',  label: 'Sedentary Min',  controlMean: 783.2, caseMean: 819.8, beta: 36.63,  q: 0.001,  d: 0.23,  domain: 'activity', sig: true  },
        { name: 'very_active_minutes_mean',label: 'Active Min',     controlMean: 24.1,  caseMean: 21.8,  beta: -2.32,  q: 0.168,  d: -0.08, domain: 'activity', sig: false },
        { name: 'minute_in_bed_mean',      label: 'Bed Min Mean',   controlMean: 467.2, caseMean: 471.8, beta: 4.58,   q: 0.558,  d: 0.04,  domain: 'sleep',    sig: false },
        { name: 'minute_in_bed_tst_sd',    label: 'Bed Min Std',    controlMean: 76.8,  caseMean: 86.4,  beta: 9.55,   q: 0.001,  d: 0.23,  domain: 'sleep',    sig: true  },
        { name: 'calories_bmr_mean',       label: 'BMR Cal',        controlMean: 1562,  caseMean: 1548,  beta: -13.8,  q: 0.621,  d: -0.03, domain: 'sleep',    sig: false }
    ];

    const domainColor = { heart: '#E57373', activity: '#66BB6A', sleep: '#64B5F6' };
    const domainStroke = { heart: '#C62828', activity: '#2E7D32', sleep: '#1565C0' };

    // ═══════════════════════════════════════════════════════════════════
    //  VIZ 1: Two Silhouettes — Case vs Control
    //  820×700 → 1600×1200  (scaleX≈1.95, scaleY≈1.71)
    // ═══════════════════════════════════════════════════════════════════

    function createSilhouettesViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#silhouettes-svg', W, H);
        svgTitle(svg, W, 'Two Groups, Same Device, Four Months', 66);
        svgSubtitle(svg, W, 'Do their Fitbit streams tell a different story?', 107);

        // Simple silhouette as rounded-rect person icons
        function drawPerson(g, cx, cy, color, label, n) {
            // Head
            g.append('circle').attr('cx', cx).attr('cy', cy - 123).attr('r', 66)
                .attr('fill', color).attr('opacity', 0.22).attr('stroke', color).attr('stroke-width', 4.5);
            // Body
            g.append('rect').attr('x', cx - 55).attr('y', cy - 58).attr('width', 109).attr('height', 140)
                .attr('rx', 35).attr('fill', color).attr('opacity', 0.18).attr('stroke', color).attr('stroke-width', 4.5);
            // Label
            g.append('text').attr('x', cx).attr('y', cy + 130).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '44px')
                .attr('font-weight', '700').attr('fill', color).text(label);
            // Count
            g.append('text').attr('x', cx).attr('y', cy + 175).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '29px')
                .attr('fill', '#5A6D62').text('n = ' + n.toLocaleString());
        }

        const controlG = svg.append('g').attr('opacity', 0);
        drawPerson(controlG, W / 2 - 332, 429, '#1565C0', 'Control', 1760);
        controlG.transition().delay(300).duration(600).attr('opacity', 1);

        const caseG = svg.append('g').attr('opacity', 0);
        drawPerson(caseG, W / 2 + 332, 429, '#C62828', 'Case', 588);
        caseG.transition().delay(600).duration(600).attr('opacity', 1);

        // VS divider
        svg.append('text').attr('x', W / 2).attr('y', 446).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '55px')
            .attr('font-weight', '700').attr('fill', '#C0C8C3').attr('opacity', 0)
            .text('vs')
            .transition().delay(900).duration(400).attr('opacity', 0.6);

        // Fitbit streams flowing
        const streams = [
            { label: '❤️ Heart Rate',  y: 719 },
            { label: '🚶 Steps',       y: 805 },
            { label: '🛏️ Sleep',       y: 890 }
        ];

        streams.forEach((s, i) => {
            // Left stream
            seed = 200 + i * 10;
            const pts1 = [];
            for (let d = 0; d < 24; d++) { pts1.push({ x: W / 2 - 546 + d * 17.6, y: s.y + (sRand() - 0.5) * 31 }); }
            // Right stream
            seed = 300 + i * 10;
            const pts2 = [];
            for (let d = 0; d < 24; d++) { pts2.push({ x: W / 2 + 117 + d * 17.6, y: s.y + (sRand() - 0.5) * 31 }); }

            const line = d3.line().x(d => d.x).y(d => d.y).curve(d3.curveBasis);

            const g = svg.append('g').attr('opacity', 0);
            g.append('path').attr('d', line(pts1)).attr('fill', 'none')
                .attr('stroke', '#1565C0').attr('stroke-width', 3.5).attr('opacity', 0.5);
            g.append('path').attr('d', line(pts2)).attr('fill', 'none')
                .attr('stroke', '#C62828').attr('stroke-width', 3.5).attr('opacity', 0.5);
            g.append('text').attr('x', W / 2).attr('y', s.y + 9).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px')
                .attr('fill', '#5A6D62').text(s.label);
            g.transition().delay(1100 + i * 200).duration(500).attr('opacity', 1);
        });

        svg.append('text').attr('x', W / 2).attr('y', H - 51).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('fill', '#5A6D62').attr('font-style', 'italic')
            .text('PSM-matched on age, sex, and race — using 15 aggregated behavioral features');
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VIZ 2: Feature Comparison Table — animated row-by-row
    //  880×820 → 1600×1200  (scaleX≈1.82, scaleY≈1.46)
    // ═══════════════════════════════════════════════════════════════════

    function createTableViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#table-svg', W, H);
        svgTitle(svg, W, 'Feature-by-Feature Comparison', 58);
        svgSubtitle(svg, W, 'Regression-adjusted β with Benjamini-Hochberg FDR correction', 96);

        const tooltip = ensureTooltip();
        const mx = 73, my = 160;
        const colX = { feature: mx + 18, control: mx + 364, case_: mx + 600, beta: mx + 836, q: mx + 1073, sig: mx + 1292 };
        const rowH = 52;

        // Header
        const headers = [
            { text: 'Feature', x: colX.feature },
            { text: 'Control', x: colX.control },
            { text: 'Case', x: colX.case_ },
            { text: 'β (adj)', x: colX.beta },
            { text: 'q-value', x: colX.q },
            { text: '', x: colX.sig }
        ];
        headers.forEach(h => {
            svg.append('text').attr('x', h.x).attr('y', my).attr('text-anchor', 'start')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '21px')
                .attr('font-weight', '700').attr('fill', '#1B4332').text(h.text);
        });

        svg.append('line').attr('x1', mx).attr('y1', my + 12).attr('x2', W - mx).attr('y2', my + 12)
            .attr('stroke', '#1B4332').attr('stroke-width', 2.5);

        // Rows
        featureResults.forEach((f, i) => {
            const y = my + 44 + i * rowH;
            const g = svg.append('g').attr('opacity', 0).style('cursor', 'pointer');

            // Alternating row bg
            if (i % 2 === 0) {
                g.append('rect').attr('x', mx).attr('y', y - 20).attr('width', W - mx * 2).attr('height', rowH)
                    .attr('fill', '#F0F9F4').attr('rx', 6);
            }

            // Domain color indicator
            g.append('circle').attr('cx', colX.feature - 4).attr('cy', y + 3).attr('r', 9)
                .attr('fill', domainColor[f.domain]);

            // Feature name
            g.append('text').attr('x', colX.feature + 18).attr('y', y + 8)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '21px')
                .attr('font-weight', f.sig ? '700' : '400').attr('fill', '#1B4332').text(f.label);

            // Control mean
            g.append('text').attr('x', colX.control).attr('y', y + 8)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '21px')
                .attr('fill', '#1565C0').text(formatVal(f.controlMean));

            // Case mean
            g.append('text').attr('x', colX.case_).attr('y', y + 8)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '21px')
                .attr('fill', '#C62828').text(formatVal(f.caseMean));

            // Beta
            const betaStr = (f.beta > 0 ? '+' : '') + formatVal(f.beta);
            g.append('text').attr('x', colX.beta).attr('y', y + 8)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '21px')
                .attr('font-weight', f.sig ? '700' : '400')
                .attr('fill', f.beta > 0 ? '#C62828' : '#2E7D32').text(betaStr);

            // Q-value
            g.append('text').attr('x', colX.q).attr('y', y + 8)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '21px')
                .attr('fill', f.sig ? '#C62828' : '#5A6D62')
                .attr('font-weight', f.sig ? '700' : '400')
                .text(f.q < 0.01 ? '< .001' : f.q.toFixed(3));

            // Significance star
            if (f.sig) {
                g.append('text').attr('x', colX.sig).attr('y', y + 10)
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px')
                    .attr('font-weight', '700').attr('fill', '#FF6F00').text('★');
            }

            // Hover highlight
            g.on('mouseenter', function (event) {
                d3.select(this).select('rect').attr('fill', '#D4EDDA');
                tooltip.querySelector('.tt-feat').textContent = f.name;
                tooltip.querySelector('.tt-val').textContent =
                    'Control: ' + formatVal(f.controlMean) + '  |  Case: ' + formatVal(f.caseMean) +
                    '\nβ = ' + betaStr + '  |  Cohen\'s d = ' + f.d.toFixed(2);
                tooltip.classList.add('visible');
            })
            .on('mousemove', function (event) {
                tooltip.style.left = (event.clientX + 16) + 'px';
                tooltip.style.top = (event.clientY - 10) + 'px';
            })
            .on('mouseleave', function () {
                d3.select(this).select('rect').attr('fill', i % 2 === 0 ? '#F0F9F4' : 'transparent');
                tooltip.classList.remove('visible');
            });

            // Animate row in
            g.transition().delay(i * 80).duration(400).attr('opacity', 1);
        });

        // Legend
        svg.append('text').attr('x', mx + 18).attr('y', H - 41)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#5A6D62').attr('font-style', 'italic')
            .text('★ = survives FDR correction (q < 0.05)  •  β adjusted for age and sex');
    }

    function formatVal(v) {
        if (Math.abs(v) >= 1000) return v.toLocaleString('en-US', { maximumFractionDigits: 0 });
        if (Math.abs(v) >= 10) return v.toFixed(1);
        return v.toFixed(2);
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VIZ 3: FDR Correction Visual
    //  860×720 → 1600×1200  (scaleX≈1.86, scaleY≈1.67)
    // ═══════════════════════════════════════════════════════════════════

    function createFdrViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#fdr-svg', W, H);
        svgTitle(svg, W, 'Benjamini-Hochberg FDR Correction', 58);
        svgSubtitle(svg, W, 'Only 3 of 15 features survive the multiple-testing correction', 97);

        const sorted = [...featureResults].sort((a, b) => a.q - b.q);
        const mx = 223, my = 150, gw = W - 370, gh = H - 320;

        const xScale = d3.scaleLinear().domain([0, sorted.length - 1]).range([mx + 80, mx + gw]);
        const yScale = d3.scaleLog().domain([0.0005, 1]).range([my + gh, my]);

        // Threshold line at q = 0.05
        svg.append('line')
            .attr('x1', mx).attr('y1', yScale(0.05))
            .attr('x2', mx + gw).attr('y2', yScale(0.05))
            .attr('stroke', '#FF6F00').attr('stroke-width', 3.5).attr('stroke-dasharray', '14,7');

        svg.append('text').attr('x', mx + gw + 18).attr('y', yScale(0.05) + 8)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '23px')
            .attr('font-weight', '600').attr('fill', '#FF6F00').text('q = 0.05');

        // Y axis
        const yAxis = d3.axisLeft(yScale).tickValues([0.001, 0.01, 0.05, 0.1, 0.5, 1]).tickFormat(d => d < 0.01 ? '< .01' : d.toFixed(2));
        svg.append('g').attr('transform', `translate(${mx}, 0)`).call(yAxis)
            .selectAll('text').attr('font-family', "'Inter', sans-serif").attr('font-size', '21px').attr('fill', '#5A6D62');

        svg.append('text').attr('x', mx - 121).attr('y', my + gh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '23px').attr('fill', '#5A6D62')
            .attr('transform', `rotate(-90, ${mx - 121}, ${my + gh / 2})`).text('q-value (FDR-adjusted)');

        svg.append('text').attr('x', mx + gw / 2).attr('y', my + gh + 73).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '23px').attr('fill', '#5A6D62')
            .text('Features ranked by significance');

        // Points
        sorted.forEach((f, i) => {
            const cx = xScale(i);
            const cy = yScale(Math.max(0.0005, f.q));
            const color = f.sig ? '#FF6F00' : '#C0C8C3';

            const g = svg.append('g').attr('opacity', 0);

            g.append('circle').attr('cx', cx).attr('cy', cy).attr('r', f.sig ? 20 : 13)
                .attr('fill', color).attr('opacity', f.sig ? 0.9 : 0.5)
                .attr('stroke', f.sig ? '#BF360C' : '#999').attr('stroke-width', f.sig ? 3.5 : 1.8);

            if (f.sig) {
                // Stagger labels so the 3 sig features don't overlap
                const labelOffsets = [{ dx: -112, dy: -40 }, { dx: 0, dy: -47 }, { dx: 112, dy: -40 }];
                const sigIdx = sorted.filter(s => s.sig).indexOf(f);
                const off = labelOffsets[Math.min(sigIdx, 2)] || { dx: 0, dy: -40 };
                g.append('text').attr('x', cx + off.dx).attr('y', cy + off.dy).attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '23px')
                    .attr('font-weight', '700').attr('fill', '#BF360C').text(f.label);
                g.append('line').attr('x1', cx + off.dx).attr('y1', cy + off.dy + 7).attr('x2', cx).attr('y2', cy - 20)
                    .attr('stroke', '#BF360C').attr('stroke-width', 1.8).attr('opacity', 0.5);
            } else {
                g.append('text').attr('x', cx).attr('y', cy + 40).attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
                    .attr('fill', '#999').text(f.label);
            }

            g.transition().delay(i * 100).duration(400).attr('opacity', 1);
        });

        // Annotation
        svg.append('text').attr('x', W / 2).attr('y', H - 47).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#5A6D62').attr('font-style', 'italic')
            .text('3 features pass: HR Std, Sedentary Min, Bed Min Std — all with q < .001');
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VIZ 4: Age Subgroup Breakdown — Population Division
    //  840×700 → 1600×1200  (scaleX≈1.90, scaleY≈1.71)
    // ═══════════════════════════════════════════════════════════════════

    function createAgeGroupsViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#agegroups-svg', W, H);
        svgTitle(svg, W, 'Age Subgroup Stratification', 58);
        svgSubtitle(svg, W, 'The same analysis repeated within each demographic group', 99);

        const groups = [
            { name: 'Young\n18–35',         n: 412,  sigFeatures: 0, color: '#81D4FA' },
            { name: 'Early Middle\n36–49',   n: 587,  sigFeatures: 0, color: '#4FC3F7' },
            { name: 'Late Middle\n50–64',    n: 726,  sigFeatures: 2, color: '#29B6F6' },
            { name: 'Older\n65+',            n: 623,  sigFeatures: 3, color: '#0288D1' }
        ];

        const blockW = 295, blockH = 360, gap = 46;
        const totalW = groups.length * blockW + (groups.length - 1) * gap;
        const startX = (W - totalW) / 2;
        const startY = 154;

        // Full population at top
        svg.append('rect')
            .attr('x', startX).attr('y', startY)
            .attr('width', totalW).attr('height', 86)
            .attr('rx', 19).attr('fill', '#E3F2FD').attr('stroke', '#1565C0').attr('stroke-width', 2.7);
        svg.append('text').attr('x', W / 2).attr('y', startY + 38).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '29px')
            .attr('font-weight', '600').attr('fill', '#1565C0').text('Full Population');
        svg.append('text').attr('x', W / 2).attr('y', startY + 72).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('fill', '#5A6D62').text('n = 2,348  •  3 significant features');

        // Divider lines
        groups.forEach((g, i) => {
            const cx = startX + i * (blockW + gap) + blockW / 2;
            svg.append('line')
                .attr('x1', cx).attr('y1', startY + 86)
                .attr('x2', cx).attr('y2', startY + 154)
                .attr('stroke', '#C0C8C3').attr('stroke-width', 2.7).attr('stroke-dasharray', '7,5');
        });

        // Group blocks
        groups.forEach((grp, i) => {
            const x = startX + i * (blockW + gap);
            const y = startY + 154;

            const g = svg.append('g').attr('opacity', 0);

            g.append('rect').attr('x', x).attr('y', y)
                .attr('width', blockW).attr('height', blockH)
                .attr('rx', 23).attr('fill', grp.color).attr('opacity', 0.15)
                .attr('stroke', grp.color).attr('stroke-width', 3.5);

            // Name (multi-line)
            const lines = grp.name.split('\n');
            lines.forEach((line, li) => {
                g.append('text').attr('x', x + blockW / 2).attr('y', y + 58 + li * 38)
                    .attr('text-anchor', 'middle')
                    .attr('font-family', li === 0 ? "'Playfair Display', serif" : "'Inter', sans-serif")
                    .attr('font-size', li === 0 ? '27px' : '24px')
                    .attr('font-weight', li === 0 ? '600' : '400')
                    .attr('fill', '#1B4332').text(line);
            });

            // N
            g.append('text').attr('x', x + blockW / 2).attr('y', y + 171).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('fill', '#5A6D62').text('n = ' + grp.n.toLocaleString());

            // Sig features
            const sigColor = grp.sigFeatures > 0 ? '#FF6F00' : '#C0C8C3';
            g.append('text').attr('x', x + blockW / 2).attr('y', y + 240).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '62px')
                .attr('font-weight', '700').attr('fill', sigColor).text(grp.sigFeatures);
            g.append('text').attr('x', x + blockW / 2).attr('y', y + 281).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                .attr('fill', '#5A6D62').text('sig. features');

            // Status badge
            if (grp.sigFeatures === 0) {
                g.append('text').attr('x', x + blockW / 2).attr('y', y + blockH - 21).attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                    .attr('font-weight', '600').attr('fill', '#999').text('No signal');
            } else {
                g.append('text').attr('x', x + blockW / 2).attr('y', y + blockH - 21).attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                    .attr('font-weight', '600').attr('fill', '#2E7D32').text('Signal detected');
            }

            g.transition().delay(400 + i * 200).duration(500).attr('opacity', 1);
        });

        // Sex stratification
        const sexY = startY + 616;
        svg.append('line').attr('x1', 114).attr('y1', sexY).attr('x2', W - 114).attr('y2', sexY)
            .attr('stroke', '#E0E0E0').attr('stroke-width', 1.8);

        const sexData = [
            { label: 'Female', emoji: '♀', signal: 'Autonomic: HR variability, sleep variability, sedentary time', color: '#AB47BC' },
            { label: 'Male', emoji: '♂', signal: 'Activity: fewer steps, lower peak activity, sleep variability', color: '#42A5F5' }
        ];

        sexData.forEach((s, i) => {
            const x = W / 2 - 381 + i * 495;
            const y = sexY + 51;
            const g = svg.append('g').attr('opacity', 0);

            g.append('text').attr('x', x + 114).attr('y', y).attr('text-anchor', 'middle')
                .attr('font-size', '51px').text(s.emoji);
            g.append('text').attr('x', x + 114).attr('y', y + 48).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '29px')
                .attr('font-weight', '600').attr('fill', s.color).text(s.label);

            // Wrap text
            const words = s.signal.split(', ');
            words.forEach((w, wi) => {
                g.append('text').attr('x', x + 114).attr('y', y + 89 + wi * 31).attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                    .attr('fill', '#5A6D62').text(w);
            });

            g.transition().delay(1200 + i * 300).duration(500).attr('opacity', 1);
        });
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VIZ 5: Top 3 Significant Features — Big β bars + detail
    //  860×740 → 1600×1200  (scaleX≈1.86, scaleY≈1.62)
    // ═══════════════════════════════════════════════════════════════════

    function createTop3Viz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#top3-svg', W, H);
        svgTitle(svg, W, 'The Three That Mattered', 62);
        svgSubtitle(svg, W, 'Only 3 features survived FDR correction — all variability or sedentary measures', 103);

        const sigFeatures = [
            { label: 'Heart Rate Fluctuation',   controlMean: 4.27, caseMean: 4.63, unit: 'bpm/day', emoji: '❤️', color: '#E57373', stroke: '#C62828' },
            { label: 'Sleep Duration Variability', controlMean: 76.8, caseMean: 86.4, unit: 'min/night', emoji: '🛏️', color: '#64B5F6', stroke: '#1565C0' },
            { label: 'Sedentary Time',             controlMean: 783.2, caseMean: 819.8, unit: 'min/day', emoji: '🪑', color: '#66BB6A', stroke: '#2E7D32' }
        ];

        const cardH = 259, cardW = W - 149, gap = 39;
        const startY = 133;

        sigFeatures.forEach((f, i) => {
            const y = startY + i * (cardH + gap);
            const g = svg.append('g').attr('opacity', 0);

            // Card background
            g.append('rect').attr('x', 74).attr('y', y)
                .attr('width', cardW).attr('height', cardH).attr('rx', 25)
                .attr('fill', 'white').attr('stroke', f.stroke).attr('stroke-width', 2.7).attr('opacity', 0.7);

            // Emoji + Label
            g.append('text').attr('x', 134).attr('y', y + 55)
                .attr('font-size', '47px').text(f.emoji);
            g.append('text').attr('x', 197).attr('y', y + 55)
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '33px')
                .attr('font-weight', '700').attr('fill', '#1B4332').text(f.label);

            // Values section — Control and Case centered
            const valY = y + 120;
            const centerX = W / 2;

            // Control
            g.append('text').attr('x', centerX - 160).attr('y', valY).attr('text-anchor', 'center')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A6D62').text('Control');
            g.append('text').attr('x', centerX - 160).attr('y', valY + 48)
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '54px')
                .attr('font-weight', '700').attr('fill', '#1565C0').text(formatVal(f.controlMean));
            g.append('text').attr('x', centerX - 160).attr('y', valY + 78)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px').attr('fill', '#5A6D62').text(f.unit);

            // Arrow
            g.append('text').attr('x', centerX).attr('y', valY + 45).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '44px')
                .attr('fill', '#FF6F00').text('→');

            // Case
            g.append('text').attr('x', centerX + 160).attr('y', valY).attr('text-anchor', 'center')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A6D62').text('Case');
            g.append('text').attr('x', centerX + 160).attr('y', valY + 48)
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '54px')
                .attr('font-weight', '700').attr('fill', '#C62828').text(formatVal(f.caseMean));
            g.append('text').attr('x', centerX + 160).attr('y', valY + 78)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px').attr('fill', '#5A6D62').text(f.unit);

            g.transition().delay(i * 200).duration(500).attr('opacity', 1);
        });

        svg.append('text').attr('x', W / 2).attr('y', H - 36).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#5A6D62').attr('font-style', 'italic')
            .text('Variability and sedentary behavior — not averages — separate the groups');
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VIZ 6: Violin Plots — HR Std (Control vs Case)
    //  840×740 → 1600×1200  (scaleX≈1.90, scaleY≈1.62)
    // ═══════════════════════════════════════════════════════════════════

    function createViolinViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#violin-svg', W, H);
        svgTitle(svg, W, 'The Overlap Problem', 62);
        svgSubtitle(svg, W, 'Heart Rate Variability (avg_rate_std) — Control vs Case', 103);

        const mx = 229, my = 146, gw = 1105, gh = 810;

        // Generate distributions matching real stats
        seed = 777;
        const controlData = [];
        const caseData = [];
        for (let i = 0; i < 400; i++) {
            controlData.push(Math.max(0.5, randNorm(4.27, 1.5)));
            caseData.push(Math.max(0.5, randNorm(4.63, 1.6)));
        }

        const yScale = d3.scaleLinear().domain([0, 12]).range([my + gh, my]);
        const yAxis = d3.axisLeft(yScale).ticks(6);
        svg.append('g').attr('transform', `translate(${mx}, 0)`).call(yAxis)
            .selectAll('text').attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A6D62');

        svg.append('text').attr('x', mx - 124).attr('y', my + gh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62')
            .attr('transform', `rotate(-90, ${mx - 124}, ${my + gh / 2})`).text('HR Std (bpm/day)');

        // Violin function
        function drawViolin(data, cx, color, label, mean) {
            const ticks = d3.range(0, 12.1, 0.2);
            const kde = kernelDensityEstimator(kernelEpanechnikov(0.8), ticks);
            const density = kde(data);
            const maxDen = d3.max(density, d => d[1]);
            const wScale = d3.scaleLinear().domain([0, maxDen]).range([0, 190]);

            // Left half
            const areaLeft = d3.area()
                .y(d => yScale(d[0]))
                .x0(d => cx)
                .x1(d => cx - wScale(d[1]))
                .curve(d3.curveBasis);

            // Right half
            const areaRight = d3.area()
                .y(d => yScale(d[0]))
                .x0(d => cx)
                .x1(d => cx + wScale(d[1]))
                .curve(d3.curveBasis);

            svg.append('path').datum(density).attr('d', areaLeft)
                .attr('fill', color).attr('opacity', 0.3).attr('stroke', color).attr('stroke-width', 2.7);
            svg.append('path').datum(density).attr('d', areaRight)
                .attr('fill', color).attr('opacity', 0.3).attr('stroke', color).attr('stroke-width', 2.7);

            // Median line
            svg.append('line')
                .attr('x1', cx - 57).attr('y1', yScale(mean))
                .attr('x2', cx + 57).attr('y2', yScale(mean))
                .attr('stroke', color).attr('stroke-width', 5.5).attr('opacity', 0.8);

            // Label below
            svg.append('text').attr('x', cx).attr('y', my + gh + 52).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '33px')
                .attr('font-weight', '600').attr('fill', color).text(label);

            svg.append('text').attr('x', cx).attr('y', my + gh + 88).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('fill', '#5A6D62').text('μ = ' + mean.toFixed(2) + ' bpm');
        }

        drawViolin(controlData, mx + gw * 0.33, '#1565C0', 'Control', 4.27);
        drawViolin(caseData, mx + gw * 0.67, '#C62828', 'Case', 4.63);

        // Overlap annotation
        const overlapG = svg.append('g').attr('opacity', 0);
        overlapG.append('rect')
            .attr('x', W / 2 - 229).attr('y', my + gh / 2 - 71)
            .attr('width', 457).attr('height', 94).attr('rx', 19)
            .attr('fill', '#FFF3E0').attr('stroke', '#FF6F00').attr('stroke-width', 2.7);
        overlapG.append('text').attr('x', W / 2).attr('y', my + gh / 2 - 32).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px')
            .attr('font-weight', '600').attr('fill', '#E65100').text('Massive overlap');
        overlapG.append('text').attr('x', W / 2).attr('y', my + gh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('fill', '#5A6D62').text("Cohen's d = 0.24");
        overlapG.transition().delay(800).duration(500).attr('opacity', 1);
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VIZ 7: Mean HR — Nearly Identical
    //  820×680 → 1600×1200  (scaleX≈1.95, scaleY≈1.76)
    // ═══════════════════════════════════════════════════════════════════

    function createMeanHrViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#meanhr-svg', W, H);
        svgTitle(svg, W, 'What Didn\'t Work: Mean Values', 62);
        svgSubtitle(svg, W, 'Average resting heart rate — virtually identical between groups', 103);

        // Big number comparison
        const centerY = 388;

        // Control
        const controlG = svg.append('g').attr('opacity', 0);
        controlG.append('text').attr('x', W / 2 - 293).attr('y', centerY - 18).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px').attr('fill', '#5A6D62').text('Control');
        controlG.append('text').attr('x', W / 2 - 293).attr('y', centerY + 74).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '104px')
            .attr('font-weight', '700').attr('fill', '#1565C0').text('77.09');
        controlG.append('text').attr('x', W / 2 - 293).attr('y', centerY + 116).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px').attr('fill', '#5A6D62').text('bpm');
        controlG.transition().delay(300).duration(500).attr('opacity', 1);

        // ≈ sign
        svg.append('text').attr('x', W / 2).attr('y', centerY + 63).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '78px')
            .attr('fill', '#C0C8C3').attr('opacity', 0).text('≈')
            .transition().delay(600).duration(400).attr('opacity', 0.8);

        // Case
        const caseG = svg.append('g').attr('opacity', 0);
        caseG.append('text').attr('x', W / 2 + 293).attr('y', centerY - 18).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px').attr('fill', '#5A6D62').text('Case');
        caseG.append('text').attr('x', W / 2 + 293).attr('y', centerY + 74).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '104px')
            .attr('font-weight', '700').attr('fill', '#C62828').text('77.47');
        caseG.append('text').attr('x', W / 2 + 293).attr('y', centerY + 116).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px').attr('fill', '#5A6D62').text('bpm');
        caseG.transition().delay(300).duration(500).attr('opacity', 1);

        // Not significant badge
        const nsG = svg.append('g').attr('opacity', 0);
        nsG.append('rect').attr('x', W / 2 - 176).attr('y', centerY + 159).attr('width', 351).attr('height', 63)
            .attr('rx', 15).attr('fill', '#ECEFF1').attr('stroke', '#999').attr('stroke-width', 1.8);
        nsG.append('text').attr('x', W / 2).attr('y', centerY + 199).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('font-weight', '600').attr('fill', '#666').text('Not significant (q = 0.486)');
        nsG.transition().delay(900).duration(400).attr('opacity', 1);

        // Other non-significant features
        const nsFeatures = [
            { label: 'Steps Mean', control: '6,828', case_: '6,571', q: '0.112' },
            { label: 'Bed Min Mean', control: '467.2', case_: '471.8', q: '0.558' },
            { label: 'Active Min', control: '24.1', case_: '21.8', q: '0.168' }
        ];

        const tableY = 670;
        svg.append('text').attr('x', W / 2).attr('y', tableY).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text('Other means — same story:');

        nsFeatures.forEach((f, i) => {
            const y = tableY + 60 + i * 70;
            const g = svg.append('g').attr('opacity', 0);

            g.append('text').attr('x', 293).attr('y', y).attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('font-weight', '500').attr('fill', '#1B4332').text(f.label);
            g.append('text').attr('x', 449).attr('y', y)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('fill', '#1565C0').text(f.control);
            g.append('text').attr('x', W / 2).attr('y', y).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('fill', '#C0C8C3').text('vs');
            g.append('text').attr('x', 917).attr('y', y)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('fill', '#C62828').text(f.case_);
            g.append('text').attr('x', 1151).attr('y', y)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('fill', '#999').text('q = ' + f.q);

            g.transition().delay(1200 + i * 150).duration(400).attr('opacity', 1);
        });

        // Bottom takeaway
        svg.append('text').attr('x', W / 2).attr('y', H - 63).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '30px')
            .attr('font-weight', '600').attr('fill', '#1B4332')
            .text('Not slower hearts or less sleep — more erratic patterns of both');
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VIZ 8: Demographics Heatmap
    //  860×760 → 1600×1200  (scaleX≈1.86, scaleY≈1.58)
    // ═══════════════════════════════════════════════════════════════════

    function createDemographicsViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#demographics-svg', W, H);
        svgTitle(svg, W, 'Depression\'s Behavioral Fingerprint Varies', 58);
        svgSubtitle(svg, W, 'Significant features by age group and sex (FDR q < 0.05)', 97);

        const tooltip = ensureTooltip();

        // Heatmap: rows = features, cols = subgroups
        const subgroups = ['Young\n18–35', 'Early Mid\n36–49', 'Late Mid\n50–64', 'Older\n65+', 'Female', 'Male'];
        const features = ['HR Std', 'Bed Min Std', 'Sedentary Min', 'Steps Mean', 'Steps Max', 'Active Min'];

        // Significance matrix (1 = sig, 0 = not)
        const sigMatrix = [
            // Young, EarlyMid, LateMid, Older, Female, Male
            [0, 0, 1, 1, 1, 0],  // HR Std
            [0, 0, 1, 1, 1, 1],  // Bed Min Std
            [0, 0, 1, 1, 1, 0],  // Sedentary Min
            [0, 0, 0, 1, 0, 1],  // Steps Mean
            [0, 0, 0, 0, 0, 1],  // Steps Max
            [0, 0, 0, 1, 0, 1]   // Active Min
        ];

        const mx = 279, my = 260, cellW = 186, cellH = 114;

        // Column headers
        subgroups.forEach((sg, i) => {
            const x = mx + i * cellW + cellW / 2;
            const lines = sg.split('\n');
            lines.forEach((line, li) => {
                svg.append('text').attr('x', x).attr('y', my - 25 + li * 25).attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif")
                    .attr('font-size', li === 0 ? '24px' : '20px')
                    .attr('font-weight', li === 0 ? '600' : '400')
                    .attr('fill', '#1B4332').text(line);
            });
        });

        // Group labels
        svg.append('text').attr('x', mx + 2 * cellW).attr('y', my - 66).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('font-weight', '600').attr('fill', '#5A6D62').text('Age Strata');
        svg.append('text').attr('x', mx + 4.5 * cellW).attr('y', my - 66).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('font-weight', '600').attr('fill', '#5A6D62').text('Sex Strata');

        // Row headers and cells
        features.forEach((feat, r) => {
            const y = my + r * cellH;

            svg.append('text').attr('x', mx - 26).attr('y', y + cellH / 2 + 8).attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('font-weight', '500').attr('fill', '#1B4332').text(feat);

            subgroups.forEach((sg, c) => {
                const x = mx + c * cellW;
                const isSig = sigMatrix[r][c];

                const g = svg.append('g').style('cursor', 'pointer').attr('opacity', 0);

                g.append('rect').attr('x', x + 4).attr('y', y + 4)
                    .attr('width', cellW - 8).attr('height', cellH - 8).attr('rx', 15)
                    .attr('fill', isSig ? '#FF6F00' : '#F0F0F0')
                    .attr('opacity', isSig ? 0.22 : 0.5)
                    .attr('stroke', isSig ? '#FF6F00' : '#E0E0E0').attr('stroke-width', isSig ? 3.5 : 1.8);

                g.append('text').attr('x', x + cellW / 2).attr('y', y + cellH / 2 + 10).attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', isSig ? '37px' : '26px')
                    .attr('font-weight', '700').attr('fill', isSig ? '#E65100' : '#CCC')
                    .text(isSig ? '★' : '—');

                g.on('mouseenter', function (event) {
                    d3.select(this).select('rect').transition().duration(150).attr('opacity', isSig ? 0.4 : 0.7);
                    tooltip.querySelector('.tt-feat').textContent = feat + ' × ' + sg.replace('\n', ' ');
                    tooltip.querySelector('.tt-val').textContent = isSig ? 'Significant (q < 0.05)' : 'Not significant after FDR correction';
                    tooltip.classList.add('visible');
                })
                .on('mousemove', function (event) {
                    tooltip.style.left = (event.clientX + 16) + 'px';
                    tooltip.style.top = (event.clientY - 10) + 'px';
                })
                .on('mouseleave', function () {
                    d3.select(this).select('rect').transition().duration(150).attr('opacity', isSig ? 0.22 : 0.5);
                    tooltip.classList.remove('visible');
                });

                g.transition().delay(200 + r * 80 + c * 60).duration(300).attr('opacity', 1);
            });
        });

        // Legend
        const ly = my + features.length * cellH + 57;
        [
            { label: 'Significant (q < 0.05)', color: '#FF6F00', x: W / 2 - 260 },
            { label: 'Not significant', color: '#CCC', x: W / 2 + 112 }
        ].forEach(d => {
            svg.append('text').attr('x', d.x).attr('y', ly).attr('font-size', '26px')
                .attr('fill', d.color).text('★');
            svg.append('text').attr('x', d.x + 41).attr('y', ly + 2)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('fill', '#5A6D62').text(d.label);
        });

        svg.append('text').attr('x', W / 2).attr('y', H - 35).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('fill', '#5A6D62').attr('font-style', 'italic')
            .text('Depression\'s fingerprint is not the same in everyone');
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VIZ 9: Effect Size Summary — highlighted sig features
    //  820×720 → 1600×1200  (scaleX≈1.95, scaleY≈1.67)
    // ═══════════════════════════════════════════════════════════════════

    function createEffectSizeViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#effectsize-svg', W, H);
        svgTitle(svg, W, 'The Detection Problem', 62);
        svgSubtitle(svg, W, 'Statistically significant ≠ clinically useful', 103);

        // Cohen's d scale
        const mx = 195, my = 300, gw = W - 390;

        // Scale bar
        const scaleY = my + 100;
        const dScale = d3.scaleLinear().domain([0, 1]).range([mx, mx + gw]);

        // Threshold zones
        const zones = [
            { d0: 0, d1: 0.2, label: 'Negligible', color: '#E8F5E9' },
            { d0: 0.2, d1: 0.5, label: 'Small', color: '#FFF3E0' },
            { d0: 0.5, d1: 0.8, label: 'Medium', color: '#FFECB3' },
            { d0: 0.8, d1: 1, label: 'Large', color: '#FFCDD2' }
        ];

        zones.forEach(z => {
            svg.append('rect')
                .attr('x', dScale(z.d0)).attr('y', scaleY)
                .attr('width', dScale(z.d1) - dScale(z.d0)).attr('height', 83)
                .attr('fill', z.color).attr('rx', z.d0 === 0 ? 15 : 0);
            svg.append('text')
                .attr('x', (dScale(z.d0) + dScale(z.d1)) / 2).attr('y', scaleY + 53)
                .attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('fill', '#5A6D62').text(z.label);
        });

        // Our values
        const ourFeatures = [
            { label: 'HR Std', d: 0.24, color: '#E57373' },
            { label: 'Sedentary', d: 0.23, color: '#66BB6A' },
            { label: 'Sleep Std', d: 0.23, color: '#64B5F6' }
        ];

        ourFeatures.forEach((f, i) => {
            const cx = dScale(f.d);
            const cy = scaleY - 47 - i * 80;

            const g = svg.append('g').attr('opacity', 0);
            g.append('line').attr('x1', cx).attr('y1', cy + 20).attr('x2', cx).attr('y2', scaleY)
                .attr('stroke', f.color).attr('stroke-width', 3.5).attr('stroke-dasharray', '5,4');
            g.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 19)
                .attr('fill', f.color).attr('stroke', 'white').attr('stroke-width', 3.5);
            g.append('text').attr('x', cx + 31).attr('y', cy + 8)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('font-weight', '600').attr('fill', '#1B4332')
                .text(f.label + ' (d = ' + f.d.toFixed(2) + ')');
            g.transition().delay(600 + i * 250).duration(400).attr('opacity', 1);
        });

        // Axis label
        svg.append('text').attr('x', mx + gw / 2).attr('y', scaleY + 127).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('fill', '#5A6D62').text("Cohen's d (effect size)");

        // Takeaway cards at bottom
        const cardY = scaleY + 200;
        const cards = [
            { icon: '✓', text: 'Real differences exist', sub: 'Statistically robust after FDR', color: '#2E7D32' },
            { icon: '≈', text: 'But very small', sub: 'd ≈ 0.23 — massive overlap', color: '#E65100' },
            { icon: '?', text: 'Can\'t diagnose individuals', sub: 'Too much within-group variance', color: '#1565C0' }
        ];

        cards.forEach((c, i) => {
            const x = mx + i * (gw / 3);
            const cw = gw / 3 - 23;
            const g = svg.append('g').attr('opacity', 0);

            g.append('rect').attr('x', x).attr('y', cardY).attr('width', cw).attr('height', 167)
                .attr('rx', 19).attr('fill', 'white').attr('stroke', c.color).attr('stroke-width', 2.7);
            g.append('text').attr('x', x + cw / 2).attr('y', cardY + 47).attr('text-anchor', 'middle')
                .attr('font-size', '41px').attr('fill', c.color).text(c.icon);
            g.append('text').attr('x', x + cw / 2).attr('y', cardY + 90).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('font-weight', '600').attr('fill', '#1B4332').text(c.text);
            g.append('text').attr('x', x + cw / 2).attr('y', cardY + 124).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                .attr('fill', '#5A6D62').text(c.sub);

            g.transition().delay(1400 + i * 200).duration(400).attr('opacity', 1);
        });
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VIZ 10: Transition
    //  700×620 → 1600×1200  (scaleX≈2.29, scaleY≈1.94)
    // ═══════════════════════════════════════════════════════════════════

    function createTransitionViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#transition-svg', W, H);

        // Big question mark watermark
        svg.append('text').attr('x', W / 2).attr('y', H / 2 + 19).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '464px')
            .attr('font-weight', '700').attr('fill', '#E8F5E9').text('?');

        // Stats
        const items = [
            { label: 'Significant Features', value: '3 / 15' },
            { label: 'Strongest Signal', value: 'Variability' },
            { label: 'Effect Size', value: 'd ≈ 0.23' },
            { label: 'Implication', value: 'Depression isn\'t uniform' }
        ];

        items.forEach((s, i) => {
            const y = 290 + i * 151;
            const g = svg.append('g').attr('opacity', 0);

            g.append('text').attr('x', W / 2).attr('y', y).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '27px')
                .attr('fill', '#5A6D62').text(s.label);
            g.append('text').attr('x', W / 2).attr('y', y + 54).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '55px')
                .attr('font-weight', '700').attr('fill', '#1B4332').text(s.value);

            g.transition().delay(400 + i * 300).duration(500).attr('opacity', 1);
        });

        // Bottom prompt
        svg.append('text').attr('x', W / 2).attr('y', H - 116).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '27px')
            .attr('fill', '#5A6D62').attr('opacity', 0)
            .text('What if depression doesn\'t look the same in all of them?')
            .transition().delay(1800).duration(600).attr('opacity', 0.8);

        svg.append('text').attr('x', W / 2).attr('y', H - 66).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '34px')
            .attr('font-weight', '600').attr('fill', '#4CAF50').attr('opacity', 0)
            .text('Next: Unmasking Different Types of Depression — PCA')
            .transition().delay(2200).duration(600).attr('opacity', 1);
    }

    // ═══════════════════════════════════════════════════════════════════
    //  INIT
    // ═══════════════════════════════════════════════════════════════════

    document.addEventListener('DOMContentLoaded', () => {
        createSilhouettesViz();
        createTableViz();
        createFdrViz();
        createAgeGroupsViz();
        createTop3Viz();
        createViolinViz();
        createMeanHrViz();
        createDemographicsViz();
        createEffectSizeViz();
        createTransitionViz();

        setupNavClicks();
        window.addEventListener('scroll', () => {
            scrollAndReveal();
            updateProgressBar();
            backgroundColorChange();
        }, { passive: true });
        scrollAndReveal();
        updateProgressBar();
    });

})();
