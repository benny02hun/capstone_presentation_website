/* ===================================================================
   Do Physical Routines "Wander"? — LSTM-VAE Chapter JS
   10 scroll-triggered visualization sections
   =================================================================== */
(function () {
    'use strict';

    const TRIGGER_OFFSET_RATIO = 0.6;
    const NUM_SECTIONS = 10;

    /* ─── Elements Cache ──────────────────────────────────────── */
    function getElements() {
        const sections = {}, vizSections = {};
        for (let i = 1; i <= NUM_SECTIONS; i++) {
            sections['section' + i] = document.getElementById('section' + i);
            vizSections['viz' + i] = document.getElementById('section-' + i);
        }
        return { ...sections, ...vizSections,
            vizNav: document.getElementById('section-0'),
            progressFill: document.querySelector('.progress-bar-fill'),
            chapterTitle: document.getElementById('header-chapter-title')
        };
    }
    function showViz(el) { if (el) el.style.visibility = 'visible'; }
    function hideViz(el) { if (el) el.style.visibility = 'hidden'; }

    /* ─── Scroll & Reveal ─────────────────────────────────────── */
    function scrollAndReveal() {
        const els = getElements();
        if (!els.section1) return;
        const scrollTop = window.scrollY, m = window.innerHeight * TRIGGER_OFFSET_RATIO;
        const offsets = [], allViz = [];
        for (let i = 1; i <= NUM_SECTIONS; i++) {
            offsets.push(els['section' + i] ? els['section' + i].offsetTop : Infinity);
            allViz.push(els['viz' + i]);
        }
        const hideAll = () => allViz.forEach(v => hideViz(v));
        if (scrollTop <= offsets[0] - m) {
            showViz(els.vizNav); hideAll();
            if (els.chapterTitle) els.chapterTitle.classList.remove('visible');
        } else {
            hideViz(els.vizNav); hideAll();
            if (els.chapterTitle) els.chapterTitle.classList.add('visible');
            let active = 0;
            for (let i = 0; i < NUM_SECTIONS; i++) { if (scrollTop > offsets[i] - m) active = i; }
            showViz(allViz[active]);
        }
    }

    function updateProgressBar() {
        const els = getElements();
        if (!els.section1 || !els.progressFill) return;
        const s1 = els.section1.offsetTop;
        const sLast = (els['section' + NUM_SECTIONS] || els.section1).offsetTop;
        const scrollTop = window.scrollY - s1, total = sLast - s1;
        let progress = total > 0 ? Math.min(Math.max(scrollTop / total, 0), 1) : 0;
        els.progressFill.style.width = (progress * window.innerWidth * 0.4) + 'px';
    }

    function backgroundColorChange() {
        const xh = window.innerHeight * 0.45, n = 0.1, scrollTop = window.scrollY;
        let alpha;
        if (scrollTop >= xh) alpha = 0;
        else if (scrollTop >= n * xh) alpha = 1 - (scrollTop - n * xh) / ((1 - n) * xh);
        else alpha = 1;
        const nav = document.getElementById('section-0');
        if (nav) nav.style.opacity = alpha;
    }

    function setupNavClicks() {
        const mapping = { 'nav-one': 'section3', 'nav-two': 'section6', 'nav-three': 'section8' };
        Object.entries(mapping).forEach(([navId, secId]) => {
            const navEl = document.getElementById(navId);
            if (navEl) navEl.addEventListener('click', () => {
                const sec = document.getElementById(secId);
                if (sec) window.scrollTo({ top: sec.offsetTop, behavior: 'smooth' });
            });
        });
        const sd = document.getElementById('scroll-down');
        if (sd) sd.addEventListener('click', () => {
            const sec = document.getElementById('section1');
            if (sec) window.scrollTo({ top: sec.offsetTop, behavior: 'smooth' });
        });
    }

    /* ═══════════════════════════════════════════════════════════
       HELPERS
       ═══════════════════════════════════════════════════════════ */
    let seed = 42;
    function sRand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function randNorm(mu, sd) {
        const u1 = sRand(), u2 = sRand();
        return mu + sd * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }

    const W = 1600, H = 1200;

    function svgSetup(selector, customH) {
        const h = customH || H;
        const svg = d3.select(selector)
            .attr('viewBox', `0 0 ${W} ${h}`)
            .attr('preserveAspectRatio', 'xMidYMid meet');
        svg.selectAll('*').remove();
        svg.append('rect').attr('width', W).attr('height', h).attr('rx', 40).attr('fill', '#FAF7F2');
        return svg;
    }

    function svgTitle(svg, text, y) {
        svg.append('text').attr('x', W / 2).attr('y', y || 56).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '34px')
            .attr('font-weight', '600').attr('fill', '#3D2E1E').text(text);
    }

    function svgSub(svg, text, y) {
        svg.append('text').attr('x', W / 2).attr('y', y || 96).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#7A6E60').text(text);
    }

    const PAL = {
        active:   '#4CAF50',
        agitated: '#E57373',
        gray:     '#B0BEC5',
        amber:    '#B8863A',
        amberDk:  '#8C5E2D',
        purple:   '#7E57C2',
        blue:     '#42A5F5',
        teal:     '#26A69A',
        warm:     '#D4A76A',
        warmLt:   '#F5E6CC'
    };

    /* ═══════════════════════════════════════════════════════════
       VIZ 1 — The Question HMM Left Out
       Bimodal burden distribution zooming out to "what's inside?"
       ═══════════════════════════════════════════════════════════ */
    function createQuestionViz() {
        const svg = svgSetup('#question-svg');
        svgTitle(svg, 'The HMM Told Us Who Gets Stuck');

        /* Bimodal burden histogram */
        const mx = 200, my = 140, gw = 1200, gh = 450;
        seed = 800;
        const bins = 30, counts = new Array(bins).fill(0);
        for (let i = 0; i < 500; i++) {
            let v;
            if (sRand() < 0.48) v = Math.max(0, Math.min(0.99, randNorm(0.08, 0.1)));
            else if (sRand() < 0.55) v = Math.max(0.01, Math.min(0.99, randNorm(0.9, 0.09)));
            else v = sRand();
            counts[Math.min(bins - 1, Math.floor(v * bins))]++;
        }
        const maxC = d3.max(counts);
        const barW = gw / bins;

        /* Axes */
        svg.append('line').attr('x1', mx).attr('y1', my + gh).attr('x2', mx + gw).attr('y2', my + gh)
            .attr('stroke', '#C0B8AA').attr('stroke-width', 2);
        svg.append('line').attr('x1', mx).attr('y1', my).attr('x2', mx).attr('y2', my + gh)
            .attr('stroke', '#C0B8AA').attr('stroke-width', 2);
        svg.append('text').attr('x', mx + gw / 2).attr('y', my + gh + 44).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px').attr('fill', '#7A6E60')
            .text('Agitated-State Burden (% of Valid Days)');

        counts.forEach((c, bi) => {
            const bh = (c / maxC) * (gh - 20);
            svg.append('rect')
                .attr('x', mx + bi * barW + 1).attr('y', my + gh - bh)
                .attr('width', barW - 2).attr('height', bh).attr('rx', 2)
                .attr('fill', bi < bins * 0.3 ? PAL.active : bi > bins * 0.7 ? PAL.agitated : PAL.warm)
                .attr('opacity', 0).transition().delay(bi * 20).duration(200).attr('opacity', 0.6);
        });

        /* Labels for low / high clusters */
        svg.append('text').attr('x', mx + gw * 0.12).attr('y', my + gh + 80).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '22px')
            .attr('font-weight', '600').attr('fill', PAL.active).text('Low Burden');
        svg.append('text').attr('x', mx + gw * 0.88).attr('y', my + gh + 80).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '22px')
            .attr('font-weight', '600').attr('fill', PAL.agitated).text('High Burden');

        /* The question overlay */
        const qY = 790;
        svg.append('rect').attr('x', 250).attr('y', qY).attr('width', 1100).attr('height', 110)
            .attr('rx', 20).attr('fill', '#FFF8E1').attr('stroke', PAL.amber).attr('stroke-width', 2)
            .attr('opacity', 0).transition().delay(900).duration(500).attr('opacity', 1);
        svg.append('text').attr('x', W / 2).attr('y', qY + 42).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
            .attr('font-weight', '600').attr('fill', '#3D2E1E')
            .attr('opacity', 0).text('But what happens within those states?')
            .transition().delay(1100).duration(500).attr('opacity', 1);
        svg.append('text').attr('x', W / 2).attr('y', qY + 78).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '19px')
            .attr('fill', '#7A6E60')
            .attr('opacity', 0).text('Two people with the same label could have completely different internal texture')
            .transition().delay(1300).duration(500).attr('opacity', 0.8);
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 2 — Same Label, Different Texture
       Two "Agitated" people: steady vs erratic
       ═══════════════════════════════════════════════════════════ */
    function createTextureViz() {
        const svg = svgSetup('#texture-svg');
        svgTitle(svg, "Same 'Agitated' Level, Different Day-to-Day Behaviors");

        const panels = [
            { title: 'Person A: Consistent Pattern', cx: 420, color: PAL.agitated, bandColor: PAL.agitated, erratic: false, variance: 0.15 },
            { title: 'Person B: Erratic Pattern', cx: 1180, color: PAL.purple, bandColor: PAL.purple, erratic: true, variance: 0.7 }
        ];
        const py = 140, pw = 560, ph = 800;
        const features = ['❤️ Heart Rate', '🚶 Steps', '🛏️ Sleep'];
        const baselines = [82, 3200, 430];
        const subH = 200, subGap = 40;

        /* Pre-generate all data so we can share y-scales */
        const allData = panels.map((p, pi) =>
            features.map((feat, fi) => {
                seed = 100 + pi * 500 + fi * 73;
                const pts = [];
                for (let d = 0; d < 28; d++) {
                    const val = baselines[fi] + (sRand() - 0.5) * baselines[fi] * p.variance;
                    pts.push(val);
                }
                return pts;
            })
        );

        /* Shared y-domain per feature (driven by erratic panel's range) */
        const sharedDomains = features.map((_, fi) => {
            const allPts = allData.flatMap(pd => pd[fi]);
            const ext = d3.extent(allPts);
            const pad = (ext[1] - ext[0]) * 0.15;
            return [ext[0] - pad, ext[1] + pad];
        });

        panels.forEach((p, pi) => {
            const px = p.cx - pw / 2;
            /* Panel box */
            svg.append('rect').attr('x', px).attr('y', py)
                .attr('width', pw).attr('height', ph).attr('rx', 18)
                .attr('fill', 'white').attr('stroke', p.color).attr('stroke-width', 2).attr('opacity', 0.4);
            svg.append('text').attr('x', p.cx).attr('y', py + 34).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '22px')
                .attr('font-weight', '600').attr('fill', p.color).text(p.title);

            /* HMM band at top */
            const bandY = py + 56;
            for (let d = 0; d < 28; d++) {
                const dw = (pw - 40) / 28;
                svg.append('rect')
                    .attr('x', px + 20 + d * dw).attr('y', bandY)
                    .attr('width', dw - 1).attr('height', 18).attr('rx', 3)
                    .attr('fill', PAL.agitated).attr('opacity', 0.45);
            }
            svg.append('text').attr('x', px + pw - 20).attr('y', bandY + 14).attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '13px')
                .attr('fill', '#7A6E60').text('HMM: Agitated');

            /* Three feature sparklines */
            features.forEach((feat, fi) => {
                const fy = py + 100 + fi * (subH + subGap);
                const fw = pw - 60, fh = subH - 30;

                svg.append('text').attr('x', px + 30).attr('y', fy + 16)
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
                    .attr('fill', '#7A6E60').text(feat);

                const pts = allData[pi][fi];
                const yS = d3.scaleLinear().domain(sharedDomains[fi]).range([fy + fh, fy + 28]);
                const xS = d3.scaleLinear().domain([0, 27]).range([px + 30, px + pw - 30]);

                /* Variance band */
                const mean = d3.mean(pts);
                const std = d3.deviation(pts) || 1;
                const bandMult = p.erratic ? 1.6 : 1.0;
                svg.append('rect')
                    .attr('x', px + 30).attr('y', yS(mean + std * bandMult))
                    .attr('width', fw)
                    .attr('height', Math.abs(yS(mean - std * bandMult) - yS(mean + std * bandMult)))
                    .attr('fill', p.bandColor).attr('opacity', p.erratic ? 0.12 : 0.06).attr('rx', 4);

                const line = d3.line().x((_, i) => xS(i)).y(d => yS(d)).curve(d3.curveCatmullRom);
                svg.append('path').datum(pts).attr('d', line)
                    .attr('fill', 'none').attr('stroke', p.color).attr('stroke-width', 2.5).attr('opacity', 0.7);
                pts.forEach((v, i) => {
                    svg.append('circle').attr('cx', xS(i)).attr('cy', yS(v)).attr('r', 3)
                        .attr('fill', p.color).attr('opacity', 0.5);
                });
            });

            /* Variance label */
            svg.append('text').attr('x', p.cx).attr('y', py + ph - 16).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                .attr('font-weight', '700').attr('fill', p.color)
                .text(p.erratic ? 'High variance ↑↓' : 'Low variance ——');
        });
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 3 — HMM Bands vs VAE Continuous Trajectory
       ═══════════════════════════════════════════════════════════ */
    function createComparisonViz() {
        const svg = svgSetup('#comparison-svg', 850);
        svgTitle(svg, 'Discrete Labels vs Continuous Landscape');

        /* Left: HMM bands */
        const lx = 120, ly = 160, lw = 600, lh = 420;
        svg.append('text').attr('x', lx + lw / 2).attr('y', ly - 20).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '24px')
            .attr('font-weight', '600').attr('fill', PAL.agitated).text('HMM: Discrete Categories');

        svg.append('rect').attr('x', lx).attr('y', ly).attr('width', lw).attr('height', lh)
            .attr('rx', 14).attr('fill', 'white').attr('stroke', '#D0C8BA').attr('stroke-width', 1.5);

        seed = 200;
        const dayW = lw / 90;
        let curState = 2;
        for (let d = 0; d < 90; d++) {
            if (curState === 2 && sRand() < 0.06) curState = 1;
            else if (curState === 1 && sRand() < 0.05) curState = 2;
            if (sRand() < 0.04) curState = 0;
            else if (curState === 0 && sRand() < 0.4) curState = sRand() < 0.5 ? 1 : 2;
            const col = curState === 2 ? PAL.active : curState === 1 ? PAL.agitated : PAL.gray;
            svg.append('rect')
                .attr('x', lx + d * dayW).attr('y', ly + 30)
                .attr('width', dayW - 0.5).attr('height', lh - 60).attr('rx', 1)
                .attr('fill', col).attr('opacity', 0.5);
        }
        svg.append('text').attr('x', lx + lw / 2).attr('y', ly + lh + 30).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '17px')
            .attr('fill', '#7A6E60').text('Each day = one label. No variation within states.');

        /* Right: VAE — clean trajectory with week labels */
        const rx = 880, ry = 160, rw = 600, rh = 420;
        svg.append('text').attr('x', rx + rw / 2).attr('y', ry - 20).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '24px')
            .attr('font-weight', '600').attr('fill', PAL.amber).text('LSTM-VAE: Continuous Space');

        svg.append('rect').attr('x', rx).attr('y', ry).attr('width', rw).attr('height', rh)
            .attr('rx', 14).attr('fill', 'white').attr('stroke', '#D0C8BA').attr('stroke-width', 1.5);

        /* Soft gradient background inside panel */
        const grd = svg.append('defs').append('radialGradient')
            .attr('id', 'vae-grad').attr('cx', '50%').attr('cy', '50%').attr('r', '50%');
        grd.append('stop').attr('offset', '0%').attr('stop-color', PAL.warmLt).attr('stop-opacity', 0.4);
        grd.append('stop').attr('offset', '100%').attr('stop-color', '#FFFFFF').attr('stop-opacity', 0);
        svg.append('ellipse').attr('cx', rx + rw / 2).attr('cy', ry + rh / 2)
            .attr('rx', rw * 0.4).attr('ry', rh * 0.35).attr('fill', 'url(#vae-grad)');

        /* Axis labels inside panel */
        svg.append('text').attr('x', rx + rw / 2).attr('y', ry + rh - 10).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '13px')
            .attr('fill', '#B0A89A').text('Latent Dimension 1');
        svg.append('text').attr('x', rx + 14).attr('y', ry + rh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '13px')
            .attr('fill', '#B0A89A').attr('transform', `rotate(-90, ${rx + 14}, ${ry + rh / 2})`).text('Latent Dimension 2');

        /* Clean trajectory with 8 weekly points */
        seed = 300;
        const trajPts = [];
        let tx = rx + rw * 0.35, ty = ry + rh * 0.55;
        for (let w = 0; w < 8; w++) {
            tx += (sRand() - 0.4) * 50 + 10;
            ty += (sRand() - 0.5) * 40;
            tx = Math.max(rx + 60, Math.min(rx + rw - 60, tx));
            ty = Math.max(ry + 50, Math.min(ry + rh - 50, ty));
            trajPts.push({ x: tx, y: ty });
        }
        const trajLine = d3.line().x(d => d.x).y(d => d.y).curve(d3.curveCatmullRom);
        svg.append('path').datum(trajPts).attr('d', trajLine)
            .attr('fill', 'none').attr('stroke', PAL.amber).attr('stroke-width', 3).attr('opacity', 0.5)
            .attr('stroke-dasharray', '8,4');

        trajPts.forEach((p, i) => {
            const t = i / (trajPts.length - 1);
            const col = d3.interpolateRgb(PAL.active, PAL.agitated)(t);
            svg.append('circle').attr('cx', p.x).attr('cy', p.y).attr('r', 10)
                .attr('fill', col).attr('stroke', 'white').attr('stroke-width', 2).attr('opacity', 0)
                .transition().delay(i * 150).duration(300).attr('opacity', 0.85);
            svg.append('text').attr('x', p.x).attr('y', p.y - 16).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '12px')
                .attr('font-weight', '600').attr('fill', col).attr('opacity', 0)
                .text('W' + (i + 1))
                .transition().delay(i * 150 + 100).duration(200).attr('opacity', 0.7);
        });

        svg.append('text').attr('x', rx + rw / 2).attr('y', ry + rh + 30).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '17px')
            .attr('fill', '#7A6E60').text('Each week = a position. The trajectory reveals texture.');

        /* Arrow */
        svg.append('text').attr('x', W / 2).attr('y', ly + lh / 2 + 5).attr('text-anchor', 'middle')
            .attr('font-size', '48px').attr('fill', PAL.amber).text('→');

        /* Bottom */
        svg.append('text').attr('x', W / 2).attr('y', 740).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '24px')
            .attr('font-weight', '600').attr('fill', '#3D2E1E')
            .text('From "what state are you in?" to "how does your body move through space?"');
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 4 — How Autoencoders Work (Dog metaphor)
       ═══════════════════════════════════════════════════════════ */
    function createAutoencoderViz() {
        const svg = svgSetup('#autoencoder-svg');
        svgTitle(svg, 'How Autoencoders Work');

        const centerY = 420;

        /* Arrow marker */
        svg.append('defs').append('marker')
            .attr('id', 'lstm-arrow').attr('viewBox', '0 0 10 10')
            .attr('refX', 9).attr('refY', 5).attr('markerWidth', 7).attr('markerHeight', 7)
            .attr('orient', 'auto-start-reverse')
            .append('path').attr('d', 'M 0 0 L 10 5 L 0 10 z').attr('fill', '#C0B8AA');

        /* ---- Blurred Dog (input) ---- */
        const dogInX = 200, dogW = 280, dogH = 320;
        const digIn = svg.append('g');
        digIn.append('rect').attr('x', dogInX - dogW / 2).attr('y', centerY - dogH / 2)
            .attr('width', dogW).attr('height', dogH).attr('rx', 20)
            .attr('fill', '#E8E2D8').attr('stroke', PAL.blue).attr('stroke-width', 2.5);

        /* Blurry dog silhouette */
        const defs = svg.select('defs');
        const filt = defs.append('filter').attr('id', 'blur-dog');
        filt.append('feGaussianBlur').attr('in', 'SourceGraphic').attr('stdDeviation', 6);

        const blurG = digIn.append('g').attr('filter', 'url(#blur-dog)');
        blurG.append('ellipse').attr('cx', dogInX).attr('cy', centerY - 50).attr('rx', 50).attr('ry', 45).attr('fill', '#8D6E4C');
        blurG.append('ellipse').attr('cx', dogInX).attr('cy', centerY + 40).attr('rx', 65).attr('ry', 50).attr('fill', '#A0845C');
        blurG.append('ellipse').attr('cx', dogInX - 38).attr('cy', centerY - 80).attr('rx', 18).attr('ry', 28)
            .attr('fill', '#7A5C3A').attr('transform', `rotate(-15, ${dogInX - 38}, ${centerY - 80})`);
        blurG.append('ellipse').attr('cx', dogInX + 38).attr('cy', centerY - 80).attr('rx', 18).attr('ry', 28)
            .attr('fill', '#7A5C3A').attr('transform', `rotate(15, ${dogInX + 38}, ${centerY - 80})`);
        blurG.append('rect').attr('x', dogInX - 45).attr('y', centerY + 60).attr('width', 20).attr('height', 45).attr('rx', 6).attr('fill', '#8D6E4C');
        blurG.append('rect').attr('x', dogInX + 25).attr('y', centerY + 60).attr('width', 20).attr('height', 45).attr('rx', 6).attr('fill', '#8D6E4C');

        digIn.append('text').attr('x', dogInX).attr('y', centerY + dogH / 2 + 36).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '22px')
            .attr('font-weight', '600').attr('fill', PAL.blue).text('Input (Blurred)');
        digIn.attr('opacity', 0).transition().delay(200).duration(400).attr('opacity', 1);

        /* Arrow 1 */
        svg.append('line').attr('x1', dogInX + dogW / 2 + 10).attr('y1', centerY)
            .attr('x2', 490).attr('y2', centerY)
            .attr('stroke', '#C0B8AA').attr('stroke-width', 2).attr('marker-end', 'url(#lstm-arrow)');

        /* Encoder */
        const encX = 540, encW = 120, encH = 220;
        const encG = svg.append('g').attr('opacity', 0);
        encG.append('rect').attr('x', encX).attr('y', centerY - encH / 2)
            .attr('width', encW).attr('height', encH).attr('rx', 16)
            .attr('fill', PAL.teal).attr('fill-opacity', 0.12)
            .attr('stroke', PAL.teal).attr('stroke-width', 2.5);
        encG.append('text').attr('x', encX + encW / 2).attr('y', centerY).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '17px')
            .attr('font-weight', '600').attr('fill', PAL.teal).text('Encoder');
        encG.append('text').attr('x', encX + encW / 2).attr('y', centerY + encH / 2 + 30).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '14px')
            .attr('fill', '#7A6E60').text('LSTM');
        encG.transition().delay(400).duration(400).attr('opacity', 1);

        /* Arrow 2 */
        svg.append('line').attr('x1', encX + encW + 10).attr('y1', centerY)
            .attr('x2', 730).attr('y2', centerY)
            .attr('stroke', '#C0B8AA').attr('stroke-width', 2).attr('marker-end', 'url(#lstm-arrow)');

        /* Bottleneck */
        const bnX = 780, bnR = 36;
        const bnG = svg.append('g').attr('opacity', 0);
        bnG.append('circle').attr('cx', bnX).attr('cy', centerY).attr('r', bnR)
            .attr('fill', PAL.amber).attr('fill-opacity', 0.2)
            .attr('stroke', PAL.amber).attr('stroke-width', 3);
        bnG.append('text').attr('x', bnX).attr('y', centerY + 5).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '18px')
            .attr('font-weight', '600').attr('fill', PAL.amberDk).text('z');
        bnG.append('text').attr('x', bnX).attr('y', centerY - bnR - 18).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '17px')
            .attr('font-weight', '600').attr('fill', PAL.amber).text('Bottleneck');
        bnG.append('text').attr('x', bnX).attr('y', centerY + bnR + 28).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '14px')
            .attr('fill', '#7A6E60').text('2D latent point');
        bnG.transition().delay(700).duration(400).attr('opacity', 1);

        /* Arrow 3 */
        svg.append('line').attr('x1', bnX + bnR + 10).attr('y1', centerY)
            .attr('x2', 890).attr('y2', centerY)
            .attr('stroke', '#C0B8AA').attr('stroke-width', 2).attr('marker-end', 'url(#lstm-arrow)');

        /* Decoder */
        const decX = 920, decW = 120, decH = 220;
        const decG = svg.append('g').attr('opacity', 0);
        decG.append('rect').attr('x', decX).attr('y', centerY - decH / 2)
            .attr('width', decW).attr('height', decH).attr('rx', 16)
            .attr('fill', PAL.teal).attr('fill-opacity', 0.12)
            .attr('stroke', PAL.teal).attr('stroke-width', 2.5);
        decG.append('text').attr('x', decX + decW / 2).attr('y', centerY).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '17px')
            .attr('font-weight', '600').attr('fill', PAL.teal).text('Decoder');
        decG.append('text').attr('x', decX + decW / 2).attr('y', centerY + decH / 2 + 30).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '14px')
            .attr('fill', '#7A6E60').text('LSTM');
        decG.transition().delay(1000).duration(400).attr('opacity', 1);

        /* Arrow 4 */
        svg.append('line').attr('x1', decX + decW + 10).attr('y1', centerY)
            .attr('x2', 1210).attr('y2', centerY)
            .attr('stroke', '#C0B8AA').attr('stroke-width', 2).attr('marker-end', 'url(#lstm-arrow)');

        /* Clear Dog (reconstructed) */
        const dogOutX = 1370, dogOutW = 280;
        const digOut = svg.append('g');
        digOut.append('rect').attr('x', dogOutX - dogOutW / 2).attr('y', centerY - dogH / 2)
            .attr('width', dogOutW).attr('height', dogH).attr('rx', 20)
            .attr('fill', '#FFF9F0').attr('stroke', PAL.active).attr('stroke-width', 2.5);

        const sharpG = digOut.append('g');
        sharpG.append('ellipse').attr('cx', dogOutX).attr('cy', centerY - 50).attr('rx', 50).attr('ry', 45).attr('fill', '#8D6E4C');
        sharpG.append('ellipse').attr('cx', dogOutX).attr('cy', centerY + 40).attr('rx', 65).attr('ry', 50).attr('fill', '#A0845C');
        sharpG.append('ellipse').attr('cx', dogOutX - 38).attr('cy', centerY - 80).attr('rx', 18).attr('ry', 28)
            .attr('fill', '#7A5C3A').attr('transform', `rotate(-15, ${dogOutX - 38}, ${centerY - 80})`);
        sharpG.append('ellipse').attr('cx', dogOutX + 38).attr('cy', centerY - 80).attr('rx', 18).attr('ry', 28)
            .attr('fill', '#7A5C3A').attr('transform', `rotate(15, ${dogOutX + 38}, ${centerY - 80})`);
        sharpG.append('rect').attr('x', dogOutX - 45).attr('y', centerY + 60).attr('width', 20).attr('height', 45).attr('rx', 6).attr('fill', '#8D6E4C');
        sharpG.append('rect').attr('x', dogOutX + 25).attr('y', centerY + 60).attr('width', 20).attr('height', 45).attr('rx', 6).attr('fill', '#8D6E4C');
        sharpG.append('circle').attr('cx', dogOutX - 18).attr('cy', centerY - 58).attr('r', 5).attr('fill', '#3D2E1E');
        sharpG.append('circle').attr('cx', dogOutX + 18).attr('cy', centerY - 58).attr('r', 5).attr('fill', '#3D2E1E');
        sharpG.append('ellipse').attr('cx', dogOutX).attr('cy', centerY - 36).attr('rx', 8).attr('ry', 5).attr('fill', '#3D2E1E');

        digOut.append('text').attr('x', dogOutX).attr('y', centerY + dogH / 2 + 36).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '22px')
            .attr('font-weight', '600').attr('fill', PAL.active).text('Output (Reconstructed)');
        digOut.attr('opacity', 0).transition().delay(1300).duration(400).attr('opacity', 1);

        /* Variational note */
        const vBox = svg.append('g').attr('opacity', 0);
        vBox.append('rect').attr('x', 450).attr('y', 730).attr('width', 700).attr('height', 90)
            .attr('rx', 14).attr('fill', PAL.warmLt).attr('stroke', PAL.amber).attr('stroke-width', 1.5);
        vBox.append('text').attr('x', W / 2).attr('y', 766).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
            .attr('font-weight', '600').attr('fill', PAL.amberDk).text('"Variational" = each week maps to a region,');
        vBox.append('text').attr('x', W / 2).attr('y', 798).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
            .attr('fill', PAL.amberDk).text('not a single fixed point. This captures uncertainty.');
        vBox.transition().delay(1700).duration(500).attr('opacity', 1);

        /* Bottom explanation */
        svg.append('text').attr('x', W / 2).attr('y', 900).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#7A6E60').attr('opacity', 0)
            .text('If reconstruction is good, the bottleneck learned the essential patterns.')
            .transition().delay(1900).duration(400).attr('opacity', 0.8);
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 5 — 7-Day Sliding Window
       ═══════════════════════════════════════════════════════════ */
    function createWindowViz() {
        const svg = svgSetup('#window-svg', 900);
        svgTitle(svg, 'Sliding 7-Day Window');
        svgSub(svg, '120 days carved into overlapping weekly snapshots');

        const tlX = 140, tlY = 200, tlW = 1320, tlH = 50;
        const days = 120, dayW = tlW / days;

        /* Full timeline bar */
        seed = 400;
        let st = 2;
        const stColors = [];
        for (let d = 0; d < days; d++) {
            if (st === 2 && sRand() < 0.06) st = 1;
            else if (st === 1 && sRand() < 0.04) st = 2;
            if (sRand() < 0.04) st = 0;
            else if (st === 0 && sRand() < 0.3) st = sRand() < 0.5 ? 1 : 2;
            stColors.push(st === 2 ? PAL.active : st === 1 ? PAL.agitated : PAL.gray);
        }

        stColors.forEach((c, d) => {
            svg.append('rect')
                .attr('x', tlX + d * dayW).attr('y', tlY)
                .attr('width', dayW - 0.5).attr('height', tlH).attr('rx', 1)
                .attr('fill', c).attr('opacity', 0.45);
        });

        svg.append('text').attr('x', tlX - 10).attr('y', tlY + 32).attr('text-anchor', 'end')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '15px')
            .attr('fill', '#7A6E60').text('Timeline');

        /* Animated window brackets */
        const windowPositions = [0, 14, 28, 42, 56, 70, 84, 98, 113];
        const winG = svg.append('g');

        function drawWindow(startDay) {
            winG.selectAll('*').remove();
            const x1 = tlX + startDay * dayW;
            const wW = 7 * dayW;
            winG.append('rect').attr('x', x1).attr('y', tlY - 8)
                .attr('width', wW).attr('height', tlH + 16).attr('rx', 6)
                .attr('fill', 'none').attr('stroke', PAL.amber).attr('stroke-width', 3);
            winG.append('text').attr('x', x1 + wW / 2).attr('y', tlY - 20).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '14px')
                .attr('font-weight', '600').attr('fill', PAL.amber).text('7d');
        }

        let wIdx = 0;
        drawWindow(0);
        function animateWindow() {
            wIdx = (wIdx + 1) % windowPositions.length;
            drawWindow(windowPositions[wIdx]);
        }
        setInterval(animateWindow, 800);

        /* Output grid of weekly snapshots */
        const gridY = 340, gridCols = 8, snapW = 150, snapH = 90, snapGap = 14;
        const gridStartX = (W - (gridCols * (snapW + snapGap) - snapGap)) / 2;

        for (let row = 0; row < 2; row++) {
            for (let col = 0; col < gridCols; col++) {
                const idx = row * gridCols + col;
                if (idx >= 16) break;
                const sx = gridStartX + col * (snapW + snapGap);
                const sy = gridY + row * (snapH + snapGap);

                const g = svg.append('g').attr('opacity', 0);
                g.append('rect').attr('x', sx).attr('y', sy).attr('width', snapW).attr('height', snapH)
                    .attr('rx', 8).attr('fill', 'white').attr('stroke', PAL.warm).attr('stroke-width', 1.2);

                /* Mini sparkline in each card */
                seed = 500 + idx * 17;
                const pts = [];
                for (let d = 0; d < 7; d++) pts.push(40 + (sRand() - 0.5) * 50);
                const mx = d3.scaleLinear().domain([0, 6]).range([sx + 10, sx + snapW - 10]);
                const my = d3.scaleLinear().domain([10, 70]).range([sy + snapH - 10, sy + 10]);
                const line = d3.line().x((_, i) => mx(i)).y(d => my(d)).curve(d3.curveCatmullRom);
                g.append('path').datum(pts).attr('d', line)
                    .attr('fill', 'none').attr('stroke', PAL.amber).attr('stroke-width', 1.5).attr('opacity', 0.6);

                g.append('text').attr('x', sx + snapW / 2).attr('y', sy + snapH + 16).attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '12px')
                    .attr('fill', '#7A6E60').text('Week ' + (idx + 1));

                g.transition().delay(idx * 60).duration(300).attr('opacity', 1);
            }
        }

        /* Arrow to latent point */
        svg.append('text').attr('x', W / 2).attr('y', 630).attr('text-anchor', 'middle')
            .attr('font-size', '36px').attr('fill', PAL.amber).text('↓');

        /* Tensor shape: (89,044, 7, 9) */
        const tsY = 690;
        svg.append('text').attr('x', W / 2).attr('y', tsY).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '48px')
            .attr('font-weight', '700').attr('fill', '#3D2E1E').text('(89,044, 7, 9)');

        /* Annotations below tensor shape */
        const annY = tsY + 42;
        const annItems = [
            { label: 'windows', x: W / 2 - 146 },
            { label: 'days', x: W / 2 + 62 },
            { label: 'features', x: W / 2 + 146 }
        ];
        annItems.forEach(a => {
            svg.append('text').attr('x', a.x).attr('y', annY).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '17px')
                .attr('fill', '#7A6E60').text(a.label);
        });

        svg.append('text').attr('x', W / 2).attr('y', annY + 46).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '19px')
            .attr('fill', '#7A6E60').text('937 individuals × 120 days of overlapping weekly windows');

        svg.append('text').attr('x', W / 2).attr('y', annY + 86).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
            .attr('fill', '#7A6E60').attr('font-style', 'italic')
            .text('Each window is compressed to a single 2D point in latent space');
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 6 — The Latent Landscape (Galaxy)
       ═══════════════════════════════════════════════════════════ */
    function createLandscapeViz() {
        const svg = svgSetup('#landscape-svg');
        svgTitle(svg, 'The Latent Space Landscape');

        /* Plot area with axes */
        const plotLeft = 200, plotRight = 1460, plotTop = 130, plotBottom = 1020;
        const plotW = plotRight - plotLeft, plotH = plotBottom - plotTop;
        const cx = plotLeft + plotW / 2, cy = plotTop + plotH / 2;
        const radius = 380;

        /* Axes */
        svg.append('line').attr('x1', plotLeft).attr('y1', plotBottom).attr('x2', plotRight).attr('y2', plotBottom)
            .attr('stroke', '#C0B8AA').attr('stroke-width', 2);
        svg.append('line').attr('x1', plotLeft).attr('y1', plotTop).attr('x2', plotLeft).attr('y2', plotBottom)
            .attr('stroke', '#C0B8AA').attr('stroke-width', 2);

        svg.append('text').attr('x', cx).attr('y', plotBottom + 50).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#7A6E60').text('Latent Dimension 1');
        svg.append('text').attr('x', plotLeft - 50).attr('y', cy).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#7A6E60')
            .attr('transform', `rotate(-90, ${plotLeft - 50}, ${cy})`).text('Latent Dimension 2');

        /* Tick marks on axes */
        for (let i = 0; i <= 4; i++) {
            const xPos = plotLeft + (plotW / 4) * i;
            svg.append('line').attr('x1', xPos).attr('y1', plotBottom).attr('x2', xPos).attr('y2', plotBottom + 8)
                .attr('stroke', '#C0B8AA').attr('stroke-width', 1.5);
            const yPos = plotTop + (plotH / 4) * i;
            svg.append('line').attr('x1', plotLeft - 8).attr('y1', yPos).attr('x2', plotLeft).attr('y2', yPos)
                .attr('stroke', '#C0B8AA').attr('stroke-width', 1.5);
        }

        /* Generate galaxy-like point cloud */
        seed = 600;
        const points = [];
        for (let i = 0; i < 1200; i++) {
            let px, py;
            const r1 = sRand();
            if (r1 < 0.6) {
                px = cx + randNorm(0, 70);
                py = cy + randNorm(0, 60);
            } else if (r1 < 0.75) {
                const t = sRand() * 200;
                px = cx + 60 + t * 0.8 + randNorm(0, 20);
                py = cy - 30 - t * 0.4 + randNorm(0, 15);
            } else if (r1 < 0.88) {
                const t = sRand() * 180;
                px = cx - 50 - t * 0.7 + randNorm(0, 18);
                py = cy + 20 + t * 0.5 + randNorm(0, 14);
            } else {
                const t = sRand() * 160;
                px = cx - 40 - t + randNorm(0, 16);
                py = cy + randNorm(0, 30);
            }
            const dist = Math.sqrt((px - cx) ** 2 + (py - cy) ** 2);
            /* Clamp to plot area */
            if (dist < radius && px > plotLeft + 10 && px < plotRight - 10 && py > plotTop + 10 && py < plotBottom - 10) {
                points.push({ x: px, y: py, dist });
            }
        }

        /* Background glow */
        const radGrad = svg.append('defs').append('radialGradient')
            .attr('id', 'galaxy-glow').attr('cx', '50%').attr('cy', '50%').attr('r', '40%');
        radGrad.append('stop').attr('offset', '0%').attr('stop-color', PAL.warmLt).attr('stop-opacity', 0.6);
        radGrad.append('stop').attr('offset', '100%').attr('stop-color', '#FAF7F2').attr('stop-opacity', 0);
        svg.append('ellipse').attr('cx', cx).attr('cy', cy).attr('rx', 300).attr('ry', 250)
            .attr('fill', 'url(#galaxy-glow)');

        /* Plot points — all start as amber, peripheral ones will animate to red */
        const pointEls = [];
        points.forEach((p, i) => {
            const distNorm = p.dist / radius;
            const el = svg.append('circle')
                .attr('cx', p.x).attr('cy', p.y)
                .attr('r', 3.5 - distNorm * 1.5)
                .attr('fill', PAL.amber).attr('opacity', 0)
                .transition().delay(i * 1).duration(300).attr('opacity', 0.45 - distNorm * 0.2);
            pointEls.push({ el: el, dist: p.dist, distNorm });
        });

        /* Color-changing animation: after initial fade-in, peripheral points shift to red */
        setTimeout(() => {
            points.forEach((p, i) => {
                const distNorm = p.dist / radius;
                if (distNorm > 0.35) {
                    const targetColor = d3.interpolateRgb(PAL.amber, PAL.agitated)(Math.min(distNorm * 1.5, 1));
                    d3.select(svg.node().querySelectorAll('circle')[i])
                        .transition().delay(i * 2).duration(800)
                        .attr('fill', targetColor);
                }
            });
        }, 2000);

        /* Bottom insight */
        svg.append('text').attr('x', W / 2).attr('y', plotBottom + 90).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('font-weight', '600').attr('fill', '#3D2E1E')
            .text('No sharp clusters. A continuous spectrum of stability.');
        svg.append('text').attr('x', W / 2).attr('y', plotBottom + 122).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
            .attr('fill', '#7A6E60')
            .text('Dense core = stable weeks · Peripheral arms = atypical weeks');
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 7 — Anchors vs Wanderers
       ═══════════════════════════════════════════════════════════ */
    function createWanderViz() {
        const svg = svgSetup('#wander-svg');
        svgTitle(svg, 'Anchors vs. Wanderers');

        const panels = [
            { title: 'Anchor', cx: 440, cy: 480, spread: 30, color: PAL.teal, score: '0.24' },
            { title: 'Wanderer', cx: 1160, cy: 480, spread: 120, color: PAL.agitated, score: '8.66' }
        ];

        /* Panel bounds */
        const frameTop = 150, frameH = 700, frameHalfW = 260;

        panels.forEach((panel) => {
            const frameLeft = panel.cx - frameHalfW;
            const frameRight = panel.cx + frameHalfW;
            const frameBottom = frameTop + frameH;

            seed = 700 + (panel.spread === 30 ? 0 : 100);
            const bgPts = [];
            for (let i = 0; i < 200; i++) {
                const bx = Math.max(frameLeft + 10, Math.min(frameRight - 10, panel.cx + randNorm(0, 100)));
                const by = Math.max(frameTop + 50, Math.min(frameBottom - 60, panel.cy + randNorm(0, 80)));
                bgPts.push({ x: bx, y: by });
            }
            bgPts.forEach(p => {
                svg.append('circle').attr('cx', p.x).attr('cy', p.y).attr('r', 2)
                    .attr('fill', '#D0C8BA').attr('opacity', 0.2);
            });

            /* Panel frame */
            svg.append('rect').attr('x', frameLeft).attr('y', frameTop)
                .attr('width', frameHalfW * 2).attr('height', frameH).attr('rx', 18)
                .attr('fill', 'none').attr('stroke', panel.color).attr('stroke-width', 2).attr('opacity', 0.3);

            svg.append('text').attr('x', panel.cx).attr('y', 190).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
                .attr('font-weight', '600').attr('fill', panel.color).text(panel.title);

            /* Trajectory points — clamped to frame */
            seed = 750 + (panel.spread === 30 ? 0 : 500);
            const trajPts = [];
            const margin = 30;
            for (let w = 0; w < 16; w++) {
                const rawX = panel.cx + randNorm(0, panel.spread);
                const rawY = panel.cy + randNorm(0, panel.spread * 0.7);
                trajPts.push({
                    x: Math.max(frameLeft + margin, Math.min(frameRight - margin, rawX)),
                    y: Math.max(frameTop + 60 + margin, Math.min(frameBottom - 80, rawY))
                });
            }

            /* Draw trajectory line */
            const line = d3.line().x(d => d.x).y(d => d.y).curve(d3.curveCatmullRom);
            svg.append('path').datum(trajPts).attr('d', line)
                .attr('fill', 'none').attr('stroke', panel.color).attr('stroke-width', 2.5)
                .attr('stroke-dasharray', '6,3').attr('opacity', 0.5);

            /* Points with time gradient */
            trajPts.forEach((p, i) => {
                const size = 5 + (i / trajPts.length) * 4;
                svg.append('circle').attr('cx', p.x).attr('cy', p.y).attr('r', size)
                    .attr('fill', panel.color).attr('opacity', 0)
                    .attr('stroke', 'white').attr('stroke-width', 1.5)
                    .transition().delay(i * 80).duration(250).attr('opacity', 0.7);
            });

            /* Variance hull (ellipse) — clamp to frame */
            const xVals = trajPts.map(p => p.x), yVals = trajPts.map(p => p.y);
            const xStd = d3.deviation(xVals) || 10, yStd = d3.deviation(yVals) || 10;
            const eMeanX = d3.mean(xVals), eMeanY = d3.mean(yVals);
            const eRx = Math.min(xStd * 2, frameHalfW - margin - Math.abs(eMeanX - panel.cx));
            const eRy = Math.min(yStd * 2, (frameH / 2) - margin - Math.abs(eMeanY - panel.cy));
            svg.append('ellipse')
                .attr('cx', eMeanX).attr('cy', eMeanY)
                .attr('rx', Math.max(10, eRx)).attr('ry', Math.max(10, eRy))
                .attr('fill', panel.color).attr('fill-opacity', 0.06)
                .attr('stroke', panel.color).attr('stroke-width', 1.5).attr('stroke-dasharray', '5,3');

            /* Score badge */
            svg.append('rect').attr('x', panel.cx - 90).attr('y', 760).attr('width', 180).attr('height', 56)
                .attr('rx', 12).attr('fill', panel.color).attr('fill-opacity', 0.1)
                .attr('stroke', panel.color).attr('stroke-width', 1.5);
            svg.append('text').attr('x', panel.cx).attr('y', 782).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '14px')
                .attr('fill', '#7A6E60').text('Latent Variance');
            svg.append('text').attr('x', panel.cx).attr('y', 808).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px')
                .attr('font-weight', '700').attr('fill', panel.color).text(panel.score);
        });

        /* Arrow + multiplier */
        svg.append('text').attr('x', W / 2).attr('y', 798).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px')
            .attr('font-weight', '700').attr('fill', '#3D2E1E').text('35×');

        svg.append('text').attr('x', W / 2).attr('y', H - 40).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
            .attr('fill', '#7A6E60')
            .text('Tight cluster = stable routines · Wide scatter = physiological system lost consistency');
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 8 — VAE vs HMM Agreement (Confusion Matrix)
       ═══════════════════════════════════════════════════════════ */
    function createAgreementViz() {
        const svg = svgSetup('#agreement-svg', 800);
        svgTitle(svg, 'Confusion Matrix');
        svgSub(svg, 'HMM (burden) vs VAE (instability)');

        /* Center the matrix */
        const mX = (W - 2 * 260) / 2, mY = 200, cellW = 260, cellH = 200;

        /* Column headers */
        svg.append('text').attr('x', mX + cellW * 0.5).attr('y', mY - 30).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '20px')
            .attr('font-weight', '600').attr('fill', PAL.active).text('VAE: Stable');
        svg.append('text').attr('x', mX + cellW * 1.5).attr('y', mY - 30).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '20px')
            .attr('font-weight', '600').attr('fill', PAL.agitated).text('VAE: Unstable');

        /* Row headers */
        svg.append('text').attr('x', mX - 20).attr('y', mY + cellH * 0.5 + 6).attr('text-anchor', 'end')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '20px')
            .attr('font-weight', '600').attr('fill', PAL.active).text('HMM: Episodic');
        svg.append('text').attr('x', mX - 20).attr('y', mY + cellH * 1.5 + 6).attr('text-anchor', 'end')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '20px')
            .attr('font-weight', '600').attr('fill', PAL.agitated).text('HMM: Chronic');

        /* Cells */
        const cells = [
            { r: 0, c: 0, pct: '35%', n: '~328', color: PAL.active, desc: 'Healthy & stable', opacity: 0.2 },
            { r: 0, c: 1, pct: '25%', n: '~234', color: PAL.purple, desc: 'Episodic but volatile', opacity: 0.15 },
            { r: 1, c: 0, pct: '24%', n: '~225', color: PAL.warm, desc: 'Chronic but steady', opacity: 0.15 },
            { r: 1, c: 1, pct: '16%', n: '~150', color: PAL.agitated, desc: 'Chronic & volatile', opacity: 0.25 }
        ];

        cells.forEach((cell, ci) => {
            const cx = mX + cell.c * cellW + cellW / 2;
            const cy = mY + cell.r * cellH + cellH / 2;
            const g = svg.append('g').attr('opacity', 0);

            g.append('rect').attr('x', mX + cell.c * cellW).attr('y', mY + cell.r * cellH)
                .attr('width', cellW).attr('height', cellH).attr('rx', 14)
                .attr('fill', cell.color).attr('fill-opacity', cell.opacity)
                .attr('stroke', cell.color).attr('stroke-width', 2);

            g.append('text').attr('x', cx).attr('y', cy - 16).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '42px')
                .attr('font-weight', '700').attr('fill', cell.color).text(cell.pct);

            g.append('text').attr('x', cx).attr('y', cy + 22).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
                .attr('fill', '#5A5048').text(cell.desc);

            g.append('text').attr('x', cx).attr('y', cy + 48).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '14px')
                .attr('fill', '#7A6E60').text('n = ' + cell.n);

            g.transition().delay(300 + ci * 200).duration(400).attr('opacity', 1);
        });

        /* Kappa badge */
        svg.append('text').attr('x', W / 2).attr('y', mY + 2 * cellH + 60).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('font-weight', '600').attr('fill', '#3D2E1E')
            .text("Cohen's \u03BA = 0.035 \u2014 poor agreement");

        svg.append('text').attr('x', W / 2).attr('y', mY + 2 * cellH + 96).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
            .attr('fill', '#7A6E60')
            .text('Chronicity and volatility are different dimensions of depression.');
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 9 — Age vs Latent Variance Scatter
       ═══════════════════════════════════════════════════════════ */
    function createAgeViz() {
        const svg = svgSetup('#age-svg');
        svgTitle(svg, 'Age Predicts Stability');

        const mx = 220, my = 160, gw = 1160, gh = 560;

        /* Axes */
        svg.append('line').attr('x1', mx).attr('y1', my + gh).attr('x2', mx + gw).attr('y2', my + gh)
            .attr('stroke', '#C0B8AA').attr('stroke-width', 2);
        svg.append('line').attr('x1', mx).attr('y1', my).attr('x2', mx).attr('y2', my + gh)
            .attr('stroke', '#C0B8AA').attr('stroke-width', 2);
        svg.append('text').attr('x', mx + gw / 2).attr('y', my + gh + 50).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px').attr('fill', '#7A6E60').text('Age');
        svg.append('text').attr('x', mx - 70).attr('y', my + gh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px').attr('fill', '#7A6E60')
            .attr('transform', `rotate(-90, ${mx - 70}, ${my + gh / 2})`).text('Latent Variance Sum');

        const xScale = d3.scaleLinear().domain([18, 80]).range([mx + 20, mx + gw - 20]);
        const yScale = d3.scaleLinear().domain([0, 10]).range([my + gh - 20, my + 20]);

        /* Generate scatter */
        seed = 900;
        const scatterPts = [];
        for (let i = 0; i < 300; i++) {
            const age = 20 + sRand() * 58;
            const baseLV = Math.max(0.05, 4.5 - age * 0.05 + randNorm(0, 1.8));
            const lv = Math.min(9.5, Math.abs(baseLV));
            scatterPts.push({ age, lv });
        }

        scatterPts.forEach((p, i) => {
            const lvNorm = p.lv / 9.5;
            const col = d3.interpolateRgb(PAL.teal, PAL.agitated)(lvNorm);
            svg.append('circle')
                .attr('cx', xScale(p.age)).attr('cy', yScale(p.lv))
                .attr('r', 5).attr('fill', col).attr('opacity', 0)
                .transition().delay(i * 3).duration(200).attr('opacity', 0.45);
        });

        /* Trend line */
        const x1 = 22, x2 = 76;
        const y1 = 3.8, y2 = 1.2;
        svg.append('line')
            .attr('x1', xScale(x1)).attr('y1', yScale(y1))
            .attr('x2', xScale(x2)).attr('y2', yScale(y2))
            .attr('stroke', PAL.amberDk).attr('stroke-width', 3).attr('stroke-dasharray', '12,6').attr('opacity', 0.7);

        svg.append('text').attr('x', xScale(60)).attr('y', yScale(1.8) - 12)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
            .attr('font-weight', '600').attr('fill', PAL.amberDk).text('β = −0.09, p = 0.001');

        /* Age ticks */
        [20, 30, 40, 50, 60, 70, 80].forEach(age => {
            svg.append('text').attr('x', xScale(age)).attr('y', my + gh + 28).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '15px')
                .attr('fill', '#A09888').text(age);
        });

        /* Y ticks */
        [0, 2, 4, 6, 8, 10].forEach(v => {
            svg.append('text').attr('x', mx - 14).attr('y', yScale(v) + 5).attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '15px')
                .attr('fill', '#A09888').text(v);
        });

        /* Finding cards at bottom */
        const cardY = my + gh + 90;
        const cards = [
            { icon: '📅', title: 'Age', stat: 'β = −0.09 ***', desc: 'Older = more stable routines', color: PAL.teal },
            { icon: '♀️', title: 'Sex', stat: 'p = 0.31', desc: 'No difference in volatility', color: '#78909C' }
        ];
        cards.forEach((c, i) => {
            const cx = W / 2 - 250 + i * 500;
            svg.append('rect').attr('x', cx - 180).attr('y', cardY).attr('width', 360).attr('height', 80)
                .attr('rx', 14).attr('fill', 'white').attr('stroke', c.color).attr('stroke-width', 2);
            svg.append('text').attr('x', cx - 140).attr('y', cardY + 36).attr('font-size', '24px').text(c.icon);
            svg.append('text').attr('x', cx - 104).attr('y', cardY + 36)
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '20px')
                .attr('font-weight', '600').attr('fill', '#3D2E1E').text(c.title);
            svg.append('text').attr('x', cx + 140).attr('y', cardY + 30).attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
                .attr('font-weight', '600').attr('fill', c.color).text(c.stat);
            svg.append('text').attr('x', cx).attr('y', cardY + 62).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
                .attr('fill', '#7A6E60').text(c.desc);
        });
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 10 — Honest Takeaway / Transition
       ═══════════════════════════════════════════════════════════ */
    function createTransitionViz() {
        const svg = svgSetup('#transition-svg');

        /* Two model icons and ≠ on the same row */
        const leftX = 440, rightX = 1160, iconY = 380;

        /* HMM circle */
        svg.append('circle').attr('cx', leftX).attr('cy', iconY).attr('r', 140)
            .attr('fill', '#E8ECF3').attr('stroke', '#4A76A8').attr('stroke-width', 3);
        svg.append('text').attr('x', leftX).attr('y', iconY - 6).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '32px')
            .attr('font-weight', '600').attr('fill', '#4A76A8').text('HMM');
        svg.append('text').attr('x', leftX).attr('y', iconY + 30).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#5A6778').text('Chronicity');

        /* ≠ symbol between circles */
        svg.append('text').attr('x', W / 2).attr('y', iconY + 28).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '120px')
            .attr('font-weight', '700').attr('fill', '#E0D8CC').text('≠');

        /* VAE circle */
        svg.append('circle').attr('cx', rightX).attr('cy', iconY).attr('r', 140)
            .attr('fill', PAL.warmLt).attr('stroke', PAL.amber).attr('stroke-width', 3);
        svg.append('text').attr('x', rightX).attr('y', iconY - 6).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '32px')
            .attr('font-weight', '600').attr('fill', PAL.amberDk).text('LSTM-VAE');
        svg.append('text').attr('x', rightX).attr('y', iconY + 30).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#7A6E60').text('Volatility');

        /* Summary stats */
        const items = [
            { label: 'Weekly Windows', value: '89,044' },
            { label: 'Latent Dimensions', value: '2' },
            { label: 'Variance Range', value: '0.24 – 8.66 (35×)' },
            { label: 'Model Agreement', value: 'κ = 0.035 — different axes' }
        ];

        items.forEach((s, i) => {
            const y = 600 + i * 70;
            const g = svg.append('g').attr('opacity', 0);
            g.append('text').attr('x', W / 2 - 30).attr('y', y).attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '19px')
                .attr('fill', '#7A6E60').text(s.label);
            g.append('text').attr('x', W / 2 + 30).attr('y', y).attr('text-anchor', 'start')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
                .attr('font-weight', '700').attr('fill', '#3D2E1E').text(s.value);
            g.transition().delay(400 + i * 200).duration(400).attr('opacity', 1);
        });

        /* Next chapter prompt */
        svg.append('text').attr('x', W / 2).attr('y', 980).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('font-style', 'italic').attr('fill', '#7A6E60').attr('opacity', 0)
            .text('Chronicity and volatility are different dimensions of depression.')
            .transition().delay(1500).duration(600).attr('opacity', 0.8);

        svg.append('text').attr('x', W / 2).attr('y', 1030).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '24px')
            .attr('font-weight', '600').attr('fill', PAL.amber).attr('opacity', 0)
            .text('→ Next: Summary')
            .transition().delay(1900).duration(600).attr('opacity', 1);
    }

    /* ═══════════════════════════════════════════════════════════
       INIT
       ═══════════════════════════════════════════════════════════ */
    document.addEventListener('DOMContentLoaded', () => {
        createQuestionViz();
        createTextureViz();
        createComparisonViz();
        createAutoencoderViz();
        createWindowViz();
        createLandscapeViz();
        createWanderViz();
        createAgreementViz();
        createAgeViz();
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
