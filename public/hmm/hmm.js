/* ===================================================================
   Individual's States of Depression — HMM Chapter JS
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
        const offsets = [];
        for (let i = 1; i <= NUM_SECTIONS; i++) offsets.push(els['section' + i] ? els['section' + i].offsetTop : Infinity);
        const allViz = [];
        for (let i = 1; i <= NUM_SECTIONS; i++) allViz.push(els['viz' + i]);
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
        const lastSection = els['section' + NUM_SECTIONS] || els.section1;
        const sLast = lastSection.offsetTop;
        const scrollTop = window.scrollY - s1;
        const total = sLast - s1;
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
        const mapping = { 'nav-one': 'section2', 'nav-two': 'section6', 'nav-three': 'section9' };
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
    function randNorm(mean, std) {
        const u1 = sRand(), u2 = sRand();
        return mean + std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }

    function svgSetup(selector, W, H) {
        const svg = d3.select(selector)
            .attr('viewBox', `0 0 ${W} ${H}`)
            .attr('preserveAspectRatio', 'xMidYMid meet');
        svg.selectAll('*').remove();
        svg.append('rect').attr('width', W).attr('height', H).attr('rx', 40).attr('fill', '#F5F7FA');
        return svg;
    }

    function svgTitle(svg, W, text, y) {
        svg.append('text').attr('x', W / 2).attr('y', y || 60).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '36px')
            .attr('font-weight', '600').attr('fill', '#1E2D3D').text(text);
    }

    function svgSubtitle(svg, W, text, y) {
        svg.append('text').attr('x', W / 2).attr('y', y || 100).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('fill', '#5A6778').text(text);
    }

    /* State color palette */
    const STATE_COLORS = {
        active:    { fill: '#4CAF50', bg: '#E8F5E9', stroke: '#2E7D32', text: '#1B5E20' },
        agitated:  { fill: '#E57373', bg: '#FFEBEE', stroke: '#C62828', text: '#B71C1C' },
        lowAdhere: { fill: '#B0BEC5', bg: '#ECEFF1', stroke: '#78909C', text: '#455A64' }
    };

    /* ═══════════════════════════════════════════════════════════
       VIZ 1: Radar Phenotypes → Question Mark
       ═══════════════════════════════════════════════════════════ */

    function createQuestionViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#question-svg', W, H);
        svgTitle(svg, W, 'The Question PCA Couldn\'t Answer', 56);
        svgSubtitle(svg, W, 'Static phenotypes → Dynamic states?', 96);

        /* Two simplified radar shapes representing Resilient & Dysregulated */
        const cx1 = 520, cx2 = 1080, cy = 440, rMax = 180;
        const axes = 5;
        const angleStep = (2 * Math.PI) / axes;
        const labels = ['HR', 'Steps', 'Sleep', 'Sedentary', 'Active Min'];

        function radarPath(vals) {
            return vals.map((v, i) => {
                const a = i * angleStep - Math.PI / 2;
                return [Math.cos(a) * v * rMax, Math.sin(a) * v * rMax];
            }).map((p, i) => (i === 0 ? 'M' : 'L') + (p[0]) + ',' + (p[1])).join('') + 'Z';
        }

        /* Axis grid */
        [cx1, cx2].forEach(cx => {
            for (let ring = 0.25; ring <= 1; ring += 0.25) {
                const pts = [];
                for (let i = 0; i < axes; i++) {
                    const a = i * angleStep - Math.PI / 2;
                    pts.push([cx + Math.cos(a) * ring * rMax, cy + Math.sin(a) * ring * rMax]);
                }
                svg.append('polygon').attr('points', pts.map(p => p.join(',')).join(' '))
                    .attr('fill', 'none').attr('stroke', '#D0D8E0').attr('stroke-width', 1);
            }
            for (let i = 0; i < axes; i++) {
                const a = i * angleStep - Math.PI / 2;
                svg.append('line').attr('x1', cx).attr('y1', cy)
                    .attr('x2', cx + Math.cos(a) * rMax).attr('y2', cy + Math.sin(a) * rMax)
                    .attr('stroke', '#D0D8E0').attr('stroke-width', 1);
                svg.append('text')
                    .attr('x', cx + Math.cos(a) * (rMax + 30))
                    .attr('y', cy + Math.sin(a) * (rMax + 30) + 6)
                    .attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
                    .attr('fill', '#8A97A8').text(labels[i]);
            }
        });

        /* Resilient phenotype */
        const resilient = [0.4, 0.8, 0.75, 0.45, 0.7];
        const resilientG = svg.append('g').attr('transform', `translate(${cx1},${cy})`);
        resilientG.append('path').attr('d', radarPath(resilient))
            .attr('fill', '#4CAF50').attr('fill-opacity', 0.2).attr('stroke', '#2E7D32').attr('stroke-width', 2.5);
        svg.append('text').attr('x', cx1).attr('y', cy + rMax + 70).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px')
            .attr('font-weight', '600').attr('fill', '#2E7D32').text('Resilient');

        /* Dysregulated phenotype */
        const dysreg = [0.85, 0.35, 0.35, 0.85, 0.25];
        const dysregG = svg.append('g').attr('transform', `translate(${cx2},${cy})`);
        dysregG.append('path').attr('d', radarPath(dysreg))
            .attr('fill', '#E57373').attr('fill-opacity', 0.2).attr('stroke', '#C62828').attr('stroke-width', 2.5);
        svg.append('text').attr('x', cx2).attr('y', cy + rMax + 70).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px')
            .attr('font-weight', '600').attr('fill', '#C62828').text('Dysregulated');

        /* Animated fade to question mark */
        const fadeOverlay = svg.append('rect')
            .attr('x', 0).attr('y', 200).attr('width', W).attr('height', 700)
            .attr('fill', '#F5F7FA').attr('opacity', 0);

        const questionMark = svg.append('text')
            .attr('x', W / 2).attr('y', 640)
            .attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '260px')
            .attr('font-weight', '700').attr('fill', '#4A76A8').attr('opacity', 0);

        fadeOverlay.transition().delay(2000).duration(1500).attr('opacity', 0.85);
        questionMark.text('?').transition().delay(2800).duration(800).attr('opacity', 0.35);

        /* Bottom question */
        svg.append('text').attr('x', W / 2).attr('y', 920).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('font-style', 'italic').attr('fill', '#5A6778').attr('opacity', 0)
            .text('Are these permanent traits — or shifting states?')
            .transition().delay(3200).duration(600).attr('opacity', 1);

        svg.append('text').attr('x', W / 2).attr('y', 970).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('fill', '#5A6778').attr('opacity', 0)
            .text('Static snapshots can\'t answer this. We need sequences.')
            .transition().delay(3600).duration(600).attr('opacity', 0.7);
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 2: HMM Diagram — States + Transitions + Timeline
       ═══════════════════════════════════════════════════════════ */

    function createHmmDiagramViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#hmm-diagram-svg', W, H);
        svgTitle(svg, W, 'How a Hidden Markov Model Works', 56);

        /* Arrow marker */
        svg.append('defs').append('marker')
            .attr('id', 'hmm-arrow').attr('viewBox', '0 0 10 10')
            .attr('refX', 9).attr('refY', 5).attr('markerWidth', 8).attr('markerHeight', 8)
            .attr('orient', 'auto-start-reverse')
            .append('path').attr('d', 'M 0 0 L 10 5 L 0 10 z').attr('fill', '#78909C');

        /* Three hidden state circles */
        const states = [
            { label: 'State A', color: '#4CAF50', cx: 400, cy: 280 },
            { label: 'State B', color: '#E57373', cx: 1200, cy: 280 },
            { label: 'State C', color: '#B0BEC5', cx: 800, cy: 280 }
        ];
        const sr = 80;

        states.forEach((s, i) => {
            const g = svg.append('g').attr('opacity', 0);
            g.append('circle').attr('cx', s.cx).attr('cy', s.cy).attr('r', sr)
                .attr('fill', s.color).attr('fill-opacity', 0.18)
                .attr('stroke', s.color).attr('stroke-width', 3);
            g.append('text').attr('x', s.cx).attr('y', s.cy + 8).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '24px')
                .attr('font-weight', '600').attr('fill', s.color).text(s.label);
            g.transition().delay(300 + i * 200).duration(400).attr('opacity', 1);
        });

        /* "Hidden" label */
        svg.append('text').attr('x', 140).attr('y', 285).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
            .attr('fill', '#8A97A8').attr('font-style', 'italic').text('Hidden');

        /* Transition arrows between states */
        const transitions = [
            { x1: 480, y1: 260, x2: 720, y2: 260 },
            { x1: 720, y1: 300, x2: 480, y2: 300 },
            { x1: 880, y1: 260, x2: 1120, y2: 260 },
            { x1: 1120, y1: 300, x2: 880, y2: 300 }
        ];
        transitions.forEach((t, i) => {
            svg.append('line')
                .attr('x1', t.x1).attr('y1', t.y1).attr('x2', t.x2).attr('y2', t.y2)
                .attr('stroke', '#78909C').attr('stroke-width', 2)
                .attr('marker-end', 'url(#hmm-arrow)')
                .attr('opacity', 0)
                .transition().delay(900 + i * 100).duration(300).attr('opacity', 0.6);
        });

        /* Self-loops (simplified as curved text) */
        states.forEach((s) => {
            svg.append('text').attr('x', s.cx).attr('y', s.cy - sr - 20).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
                .attr('fill', '#8A97A8').text('↻ stay');
        });

        /* Divider line */
        svg.append('line').attr('x1', 200).attr('y1', 430).attr('x2', 1400).attr('y2', 430)
            .attr('stroke', '#D0D8E0').attr('stroke-width', 1.5).attr('stroke-dasharray', '8,5');
        svg.append('text').attr('x', 140).attr('y', 435).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
            .attr('fill', '#8A97A8').text('↓ emit');

        /* Observed data timeline at bottom */
        const tY = 550, tH = 220, tX = 200, tW = 1200;

        /* Colored state bands */
        seed = 55;
        const dayColors = [];
        let curState = 0;
        for (let d = 0; d < 60; d++) {
            if (sRand() < 0.12) curState = Math.floor(sRand() * 3);
            dayColors.push(curState);
        }

        const dayW = tW / 60;
        const stateColorsArr = ['#B0BEC5', '#E57373', '#4CAF50'];
        dayColors.forEach((s, d) => {
            svg.append('rect')
                .attr('x', tX + d * dayW).attr('y', tY - 30)
                .attr('width', dayW - 1).attr('height', 24).attr('rx', 3)
                .attr('fill', stateColorsArr[s]).attr('opacity', 0)
                .transition().delay(1200 + d * 20).duration(200).attr('opacity', 0.5);
        });

        svg.append('text').attr('x', tX - 10).attr('y', tY - 12).attr('text-anchor', 'end')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
            .attr('fill', '#8A97A8').text('State');

        /* Three observed feature lines */
        const features = [
            { label: '❤️ Heart Rate', yOff: 0, color: '#E57373' },
            { label: '🚶 Steps', yOff: 80, color: '#4CAF50' },
            { label: '🛏️ Sleep', yOff: 160, color: '#64B5F6' }
        ];

        features.forEach((f, fi) => {
            const y0 = tY + 20 + f.yOff;
            seed = 100 + fi * 37;
            const pts = [];
            for (let d = 0; d < 60; d++) {
                const stateOff = dayColors[d] === 1 ? 15 : dayColors[d] === 2 ? -10 : 0;
                pts.push({ x: tX + d * dayW + dayW / 2, y: y0 + 30 + stateOff + (sRand() - 0.5) * 24 });
            }
            const line = d3.line().x(d => d.x).y(d => d.y).curve(d3.curveBasis);
            svg.append('path').attr('d', line(pts))
                .attr('fill', 'none').attr('stroke', f.color).attr('stroke-width', 2.5).attr('opacity', 0.6);

            svg.append('text').attr('x', tX - 10).attr('y', y0 + 36).attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '15px')
                .attr('fill', '#5A6778').text(f.label);
        });

        svg.append('text').attr('x', W / 2).attr('y', tY + tH + 50).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#5A6778').text('Observable');

        /* X-axis */
        svg.append('text').attr('x', tX + tW / 2).attr('y', tY + tH + 90).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#8A97A8').text('Days →');

        /* Bottom annotation */
        svg.append('text').attr('x', W / 2).attr('y', H - 60).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('font-style', 'italic').attr('fill', '#5A6778')
            .text('The model infers hidden states from day-to-day patterns in observable data');
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 3: The Physiological Triangle
       ═══════════════════════════════════════════════════════════ */

    function createTriangleViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#triangle-svg', W, H);
        svgTitle(svg, W, 'The Physiological Triangle', 56);
        svgSubtitle(svg, W, 'Three independent features — each captures a different signal', 96);

        const features = [
            { label: 'Daily Steps', emoji: '🚶', desc: 'Activity', color: '#4CAF50', cx: 800, cy: 340 },
            { label: 'Minutes in Bed', emoji: '🛏️', desc: 'Sleep Opportunity', color: '#64B5F6', cx: 480, cy: 720 },
            { label: 'Avg Heart Rate', emoji: '❤️', desc: 'Cardiovascular Load', color: '#E57373', cx: 1120, cy: 720 }
        ];

        const cR = 120;

        /* Connecting lines first */
        for (let i = 0; i < features.length; i++) {
            const j = (i + 1) % features.length;
            svg.append('line')
                .attr('x1', features[i].cx).attr('y1', features[i].cy)
                .attr('x2', features[j].cx).attr('y2', features[j].cy)
                .attr('stroke', '#D0D8E0').attr('stroke-width', 2.5).attr('stroke-dasharray', '10,6');
        }

        /* Feature circles */
        features.forEach((f, i) => {
            const g = svg.append('g').attr('opacity', 0);

            g.append('circle').attr('cx', f.cx).attr('cy', f.cy).attr('r', cR)
                .attr('fill', f.color).attr('fill-opacity', 0.12)
                .attr('stroke', f.color).attr('stroke-width', 3);

            g.append('text').attr('x', f.cx).attr('y', f.cy - 16).attr('text-anchor', 'middle')
                .attr('font-size', '40px').text(f.emoji);

            g.append('text').attr('x', f.cx).attr('y', f.cy + 30).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '24px')
                .attr('font-weight', '600').attr('fill', f.color).text(f.label);

            g.append('text').attr('x', f.cx).attr('y', f.cy + 60).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
                .attr('fill', '#5A6778').text(f.desc);

            g.transition().delay(400 + i * 300).duration(500).attr('opacity', 1);
        });

        /* Center label */
        svg.append('text').attr('x', 800).attr('y', 600).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#8A97A8')
            .text('r ≈ 0 between all pairs');

        /* Correlation badges on edges */
        const edges = [
            { mx: 640, my: 510, r: '0.03' },
            { mx: 800, my: 740, r: '–0.01' },
            { mx: 960, my: 510, r: '0.05' }
        ];
        edges.forEach((e, i) => {
            svg.append('rect').attr('x', e.mx - 40).attr('y', e.my - 14).attr('width', 80).attr('height', 28)
                .attr('rx', 8).attr('fill', '#ECEFF1').attr('stroke', '#B0BEC5').attr('stroke-width', 1);
            svg.append('text').attr('x', e.mx).attr('y', e.my + 6).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
                .attr('font-weight', '600').attr('fill', '#78909C').text('r = ' + e.r);
        });

        /* Bottom */
        svg.append('text').attr('x', W / 2).attr('y', 920).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('font-weight', '600').attr('fill', '#1E2D3D')
            .text('937 case individuals · 120 days each · 2–6 states tested');

        svg.append('text').attr('x', W / 2).attr('y', 970).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#5A6778').attr('font-style', 'italic')
            .text('Low correlation means each feature contributes unique information');
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 4: Three State Cards
       ═══════════════════════════════════════════════════════════ */

    function createStatesViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#states-svg', W, H);
        svgTitle(svg, W, 'The Three Hidden States', 56);
        svgSubtitle(svg, W, 'Each state captures a distinct physiological mode', 96);

        const statesData = [
            {
                label: 'State 2 — Active / Healthy', icon: '🟢',
                color: '#4CAF50', bg: '#E8F5E9', stroke: '#2E7D32',
                steps: '6,604', bed: '7h 31min', hr: '70.9 bpm',
                pct: '38.5%', desc: 'High activity · Good sleep · Low resting HR'
            },
            {
                label: 'State 1 — Agitated / Sedentary', icon: '🔴',
                color: '#E57373', bg: '#FFEBEE', stroke: '#C62828',
                steps: '3,943', bed: '7h 15min', hr: '84.4 bpm',
                pct: '40.6%', desc: 'Low activity · High HR despite sedentary · Most common state'
            },
            {
                label: 'State 0 — Low Adherence', icon: '⬜',
                color: '#78909C', bg: '#ECEFF1', stroke: '#546E7A',
                steps: '5,328', bed: '7h 41min', hr: 'missing',
                pct: '20.9%', desc: '99.99% missing HR · Device non-wear days'
            }
        ];

        const cardW = 440, cardH = 280, gap = 40;
        const startX = (W - 3 * cardW - 2 * gap) / 2;
        const cardY = 180;

        statesData.forEach((s, i) => {
            const x = startX + i * (cardW + gap);
            const g = svg.append('g').attr('opacity', 0);

            /* Card background */
            g.append('rect').attr('x', x).attr('y', cardY)
                .attr('width', cardW).attr('height', cardH).attr('rx', 20)
                .attr('fill', s.bg).attr('stroke', s.stroke).attr('stroke-width', 2);

            /* Icon + Label */
            g.append('text').attr('x', x + 30).attr('y', cardY + 44)
                .attr('font-size', '28px').text(s.icon);
            g.append('text').attr('x', x + 65).attr('y', cardY + 44)
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '22px')
                .attr('font-weight', '600').attr('fill', s.stroke).text(s.label);

            /* Metrics */
            const metrics = [
                { label: '🚶 Steps', value: s.steps },
                { label: '🛏️ Bed', value: s.bed },
                { label: '❤️ HR', value: s.hr }
            ];
            metrics.forEach((m, mi) => {
                const my = cardY + 90 + mi * 42;
                g.append('text').attr('x', x + 40).attr('y', my)
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
                    .attr('fill', '#5A6778').text(m.label);
                g.append('text').attr('x', x + 200).attr('y', my)
                    .attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
                    .attr('font-weight', '700')
                    .attr('fill', m.value === 'missing' ? '#B0BEC5' : '#1E2D3D')
                    .text(m.value);
            });

            /* Occupancy badge */
            g.append('rect').attr('x', x + cardW - 110).attr('y', cardY + cardH - 50)
                .attr('width', 90).attr('height', 32).attr('rx', 8)
                .attr('fill', s.color).attr('opacity', 0.2);
            g.append('text').attr('x', x + cardW - 65).attr('y', cardY + cardH - 28)
                .attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
                .attr('font-weight', '700').attr('fill', s.stroke).text(s.pct);

            g.transition().delay(400 + i * 400).duration(500).attr('opacity', 1);
        });

        /* Description row */
        statesData.forEach((s, i) => {
            const x = startX + i * (cardW + gap);
            svg.append('text').attr('x', x + cardW / 2).attr('y', cardY + cardH + 40)
                .attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
                .attr('fill', '#5A6778').text(s.desc);
        });

        /* Transition matrix preview */
        const matY = 620;
        svg.append('text').attr('x', W / 2).attr('y', matY).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px')
            .attr('font-weight', '600').attr('fill', '#1E2D3D').text('Transition Probabilities');

        /* Simplified 3×3 grid */
        const matX = 440, cellS = 120;
        const fromLabels = ['From Active', 'From Agitated', 'From Low Adh.'];
        const toLabels = ['→ Active', '→ Agitated', '→ Low Adh.'];
        const probs = [
            [0.85, 0.05, 0.10],
            [0.04, 0.82, 0.14],
            [0.15, 0.18, 0.67]
        ];
        const matCols = ['#4CAF50', '#E57373', '#B0BEC5'];

        toLabels.forEach((l, c) => {
            svg.append('text').attr('x', matX + 160 + c * cellS + cellS / 2 - 10).attr('y', matY + 40)
                .attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '15px')
                .attr('fill', matCols[c]).attr('font-weight', '600').text(l);
        });

        fromLabels.forEach((l, r) => {
            const ry = matY + 60 + r * cellS;
            svg.append('text').attr('x', matX + 150).attr('y', ry + cellS / 2 + 6)
                .attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '15px')
                .attr('fill', matCols[r]).attr('font-weight', '600').text(l);

            probs[r].forEach((p, c) => {
                const cx = matX + 160 + c * cellS;
                const intensity = p;
                svg.append('rect')
                    .attr('x', cx).attr('y', ry).attr('width', cellS - 6).attr('height', cellS - 6).attr('rx', 10)
                    .attr('fill', matCols[c]).attr('opacity', intensity * 0.4);
                svg.append('text')
                    .attr('x', cx + (cellS - 6) / 2).attr('y', ry + (cellS - 6) / 2 + 8)
                    .attr('text-anchor', 'middle')
                    .attr('font-family', "'Playfair Display', serif").attr('font-size', '28px')
                    .attr('font-weight', '700').attr('fill', r === c ? '#1E2D3D' : '#5A6778')
                    .text((p * 100).toFixed(0) + '%');
            });
        });

        svg.append('text').attr('x', W / 2).attr('y', H - 50).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('font-style', 'italic').attr('fill', '#5A6778')
            .text('Diagonal dominance → States are "sticky" — people tend to stay where they are');
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 5: HR-Activity Decoupling
       ═══════════════════════════════════════════════════════════ */

    function createDecoupleViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#decouple-svg', W, H);
        svgTitle(svg, W, 'The Decoupling Signal', 56);
        svgSubtitle(svg, W, 'Heart rate and activity should move together — in the Agitated state, they don\'t', 96);

        const mx = 200, my = 180, gw = 540, gh = 520;

        /* Two panels side by side */
        const panels = [
            { title: 'Healthy Coupling', x: mx, color: '#4CAF50', coupled: true },
            { title: 'Agitated Decoupling', x: mx + gw + 120, color: '#E57373', coupled: false }
        ];

        panels.forEach((panel) => {
            /* Panel label */
            svg.append('text').attr('x', panel.x + gw / 2).attr('y', my - 10).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
                .attr('font-weight', '600').attr('fill', panel.color).text(panel.title);

            /* Axes */
            svg.append('line').attr('x1', panel.x).attr('y1', my + gh).attr('x2', panel.x + gw).attr('y2', my + gh)
                .attr('stroke', '#C0C8C3').attr('stroke-width', 2);
            svg.append('line').attr('x1', panel.x).attr('y1', my).attr('x2', panel.x).attr('y2', my + gh)
                .attr('stroke', '#C0C8C3').attr('stroke-width', 2);

            svg.append('text').attr('x', panel.x + gw / 2).attr('y', my + gh + 50).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px').attr('fill', '#5A6778').text('Steps per Day');
            svg.append('text').attr('x', panel.x - 60).attr('y', my + gh / 2).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px').attr('fill', '#5A6778')
                .attr('transform', `rotate(-90, ${panel.x - 60}, ${my + gh / 2})`).text('Heart Rate (bpm)');

            /* Generate data points */
            seed = panel.coupled ? 200 : 300;
            const points = [];
            for (let i = 0; i < 60; i++) {
                const steps = 2000 + sRand() * 8000;
                let hr;
                if (panel.coupled) {
                    hr = 60 + (steps / 10000) * 25 + (sRand() - 0.5) * 8;
                } else {
                    hr = 78 + (sRand() - 0.5) * 14;
                }
                points.push({ steps, hr });
            }

            const xScale = d3.scaleLinear().domain([0, 12000]).range([panel.x + 20, panel.x + gw - 20]);
            const yScale = d3.scaleLinear().domain([55, 100]).range([my + gh - 20, my + 20]);

            points.forEach((p, i) => {
                svg.append('circle')
                    .attr('cx', xScale(p.steps)).attr('cy', yScale(p.hr)).attr('r', 7)
                    .attr('fill', panel.color).attr('opacity', 0)
                    .transition().delay(i * 20).duration(200).attr('opacity', 0.5);
            });

            /* Trend line */
            if (panel.coupled) {
                svg.append('line')
                    .attr('x1', xScale(1000)).attr('y1', yScale(62))
                    .attr('x2', xScale(10000)).attr('y2', yScale(85))
                    .attr('stroke', panel.color).attr('stroke-width', 3).attr('stroke-dasharray', '10,5').attr('opacity', 0.6);
                svg.append('text').attr('x', xScale(7000)).attr('y', yScale(82) - 14)
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
                    .attr('fill', '#2E7D32').attr('font-weight', '600').text('r = 0.72');
            } else {
                svg.append('line')
                    .attr('x1', xScale(1000)).attr('y1', yScale(78))
                    .attr('x2', xScale(10000)).attr('y2', yScale(78))
                    .attr('stroke', panel.color).attr('stroke-width', 3).attr('stroke-dasharray', '10,5').attr('opacity', 0.6);
                svg.append('text').attr('x', xScale(7000)).attr('y', yScale(82) - 14)
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
                    .attr('fill', '#C62828').attr('font-weight', '600').text('r = 0.04');
            }
        });

        /* Annotation box at bottom */
        const bx = 300, by = 840, bw = 1000, bh = 110;
        svg.append('rect').attr('x', bx).attr('y', by).attr('width', bw).attr('height', bh)
            .attr('rx', 16).attr('fill', '#FFF3E0').attr('stroke', '#FF8F00').attr('stroke-width', 2);
        svg.append('text').attr('x', bx + bw / 2).attr('y', by + 40).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('font-weight', '600').attr('fill', '#E65100')
            .text('Autonomic Inflexibility');
        svg.append('text').attr('x', bx + bw / 2).attr('y', by + 74).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
            .attr('fill', '#5A6778')
            .text('Heart racing despite no movement — a stress signature, not an exercise response');

        svg.append('text').attr('x', W / 2).attr('y', H - 50).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('font-style', 'italic').attr('fill', '#5A6778')
            .text('+13.5 bpm higher in Agitated vs Active — the strongest signal in the entire study');
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 6: 120-Day Timeline
       ═══════════════════════════════════════════════════════════ */

    function createTimelineViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#timeline-svg', W, H);
        svgTitle(svg, W, 'Depression as a Timeline', 56);
        svgSubtitle(svg, W, 'Representative 120-day trajectories — green = Active, red = Agitated, gray = Low Adherence', 96);

        const mx = 140, tW = 1320, rowH = 110, startY = 170;
        const dayW = tW / 120;
        const stateColorsArr = ['#B0BEC5', '#E57373', '#4CAF50'];

        /* Three example trajectories */
        const trajectories = [
            { label: 'Mostly Active', pattern: 'active', desc: 'Burden: 12%' },
            { label: 'Oscillating', pattern: 'oscillate', desc: 'Burden: 48%' },
            { label: 'Chronic Agitated', pattern: 'chronic', desc: 'Burden: 91%' }
        ];

        trajectories.forEach((traj, ti) => {
            const y = startY + ti * (rowH + 80);

            svg.append('text').attr('x', mx - 10).attr('y', y + 20).attr('text-anchor', 'end')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '22px')
                .attr('font-weight', '600').attr('fill', '#1E2D3D').text(traj.label);
            svg.append('text').attr('x', mx - 10).attr('y', y + 48).attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
                .attr('fill', '#5A6778').text(traj.desc);

            /* Generate state sequence */
            seed = 500 + ti * 123;
            const days = [];
            let curSt = traj.pattern === 'chronic' ? 1 : 2;
            for (let d = 0; d < 120; d++) {
                if (traj.pattern === 'active') {
                    if (curSt === 2 && sRand() < 0.03) curSt = 1;
                    else if (curSt === 1 && sRand() < 0.15) curSt = 2;
                    if (sRand() < 0.06) curSt = 0;
                    else if (curSt === 0 && sRand() < 0.5) curSt = 2;
                } else if (traj.pattern === 'oscillate') {
                    if (curSt === 2 && sRand() < 0.08) curSt = 1;
                    else if (curSt === 1 && sRand() < 0.06) curSt = 2;
                    if (sRand() < 0.05) curSt = 0;
                    else if (curSt === 0 && sRand() < 0.4) curSt = sRand() < 0.5 ? 1 : 2;
                } else {
                    if (curSt === 1 && sRand() < 0.02) curSt = 2;
                    else if (curSt === 2 && sRand() < 0.2) curSt = 1;
                    if (sRand() < 0.07) curSt = 0;
                    else if (curSt === 0 && sRand() < 0.4) curSt = 1;
                }
                days.push(curSt);
            }

            days.forEach((s, d) => {
                svg.append('rect')
                    .attr('x', mx + d * dayW).attr('y', y)
                    .attr('width', dayW - 0.5).attr('height', rowH).attr('rx', 2)
                    .attr('fill', stateColorsArr[s]).attr('opacity', 0)
                    .transition().delay(ti * 300 + d * 5).duration(100).attr('opacity', 0.65);
            });
        });

        /* Metrics labels at bottom */
        const metricsY = startY + 3 * (rowH + 80) + 20;
        svg.append('text').attr('x', W / 2).attr('y', metricsY).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
            .attr('font-weight', '600').attr('fill', '#1E2D3D')
            .text('Three Metrics Computed Per Person');

        const metricCards = [
            { label: 'Burden', desc: '% of valid days\nin Agitated state', icon: '⚖️' },
            { label: 'Episode Duration', desc: 'Avg consecutive days\nin Agitated state', icon: '⏱️' },
            { label: 'Relapse Risk', desc: 'P(Agitated tomorrow |\nActive today)', icon: '🔄' }
        ];

        const mcW = 380, mcH = 100, mcGap = 40;
        const mcStartX = (W - 3 * mcW - 2 * mcGap) / 2;

        metricCards.forEach((mc, i) => {
            const x = mcStartX + i * (mcW + mcGap);
            const y = metricsY + 30;

            svg.append('rect').attr('x', x).attr('y', y).attr('width', mcW).attr('height', mcH)
                .attr('rx', 14).attr('fill', '#ECEFF1').attr('stroke', '#B0BEC5').attr('stroke-width', 1.5);
            svg.append('text').attr('x', x + 20).attr('y', y + 38)
                .attr('font-size', '28px').text(mc.icon);
            svg.append('text').attr('x', x + 60).attr('y', y + 40)
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '22px')
                .attr('font-weight', '600').attr('fill', '#1E2D3D').text(mc.label);
            const descLines = mc.desc.split('\n');
            descLines.forEach((line, li) => {
                svg.append('text').attr('x', x + 60).attr('y', y + 64 + li * 20)
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '15px')
                    .attr('fill', '#5A6778').text(line);
            });
        });

        /* Legend */
        const lgY = H - 60;
        const lgItems = [
            { color: '#4CAF50', label: 'Active / Healthy' },
            { color: '#E57373', label: 'Agitated / Sedentary' },
            { color: '#B0BEC5', label: 'Low Adherence' }
        ];
        lgItems.forEach((it, i) => {
            const lx = 440 + i * 340;
            svg.append('rect').attr('x', lx).attr('y', lgY - 10).attr('width', 20).attr('height', 20).attr('rx', 4).attr('fill', it.color).attr('opacity', 0.65);
            svg.append('text').attr('x', lx + 30).attr('y', lgY + 6)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
                .attr('fill', '#5A6778').text(it.label);
        });
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 7: Distribution Histograms (Burden, Duration, Relapse)
       ═══════════════════════════════════════════════════════════ */

    function createDistributionsViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#distributions-svg', W, H);
        svgTitle(svg, W, 'The Stickiness of Physiological States', 56);

        const panels = [
            {
                title: 'Burden (% in Agitated)',
                x: 100, y: 130, w: 420, h: 420,
                bimodal: true, xLabel: '% of Valid Days', yLabel: 'Count'
            },
            {
                title: 'Episode Duration (days)',
                x: 590, y: 130, w: 420, h: 420,
                bimodal: false, longTail: true, xLabel: 'Consecutive Days', yLabel: 'Count'
            },
            {
                title: 'Relapse Risk (daily P)',
                x: 1080, y: 130, w: 420, h: 420,
                bimodal: false, longTail: false, xLabel: 'Transition Probability', yLabel: 'Count'
            }
        ];

        panels.forEach((p, pi) => {
            /* Panel title */
            svg.append('text').attr('x', p.x + p.w / 2).attr('y', p.y + 8).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '22px')
                .attr('font-weight', '600').attr('fill', '#1E2D3D').text(p.title);

            const plotY = p.y + 40, plotH = p.h - 70;

            /* Axes */
            svg.append('line')
                .attr('x1', p.x + 40).attr('y1', plotY + plotH)
                .attr('x2', p.x + p.w - 10).attr('y2', plotY + plotH)
                .attr('stroke', '#C0C8C3').attr('stroke-width', 1.5);
            svg.append('line')
                .attr('x1', p.x + 40).attr('y1', plotY)
                .attr('x2', p.x + 40).attr('y2', plotY + plotH)
                .attr('stroke', '#C0C8C3').attr('stroke-width', 1.5);

            svg.append('text').attr('x', p.x + p.w / 2 + 10).attr('y', plotY + plotH + 36)
                .attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '15px')
                .attr('fill', '#5A6778').text(p.xLabel);

            /* Generate histogram data */
            seed = 800 + pi * 77;
            const bins = 20;
            const counts = new Array(bins).fill(0);

            if (p.bimodal) {
                for (let i = 0; i < 400; i++) {
                    let v;
                    if (sRand() < 0.45) v = Math.min(0.95, Math.max(0, randNorm(0.1, 0.12)));
                    else if (sRand() < 0.55) v = Math.min(0.99, Math.max(0.05, randNorm(0.9, 0.1)));
                    else v = sRand();
                    counts[Math.min(bins - 1, Math.floor(v * bins))]++;
                }
            } else if (p.longTail) {
                for (let i = 0; i < 400; i++) {
                    let v = Math.abs(randNorm(0, 30));
                    v = Math.min(119, v);
                    counts[Math.min(bins - 1, Math.floor(v / 120 * bins))]++;
                }
            } else {
                for (let i = 0; i < 400; i++) {
                    let v = Math.abs(randNorm(0.03, 0.04));
                    v = Math.min(0.25, v);
                    counts[Math.min(bins - 1, Math.floor(v / 0.25 * bins))]++;
                }
            }

            const maxCount = d3.max(counts);
            const barW = (p.w - 60) / bins;

            counts.forEach((c, bi) => {
                const barH = (c / maxCount) * (plotH - 10);
                const bx = p.x + 45 + bi * barW;
                const color = pi === 0 ? '#E57373' : pi === 1 ? '#FF8A65' : '#64B5F6';

                svg.append('rect')
                    .attr('x', bx).attr('y', plotY + plotH - barH)
                    .attr('width', barW - 2).attr('height', barH).attr('rx', 2)
                    .attr('fill', color).attr('opacity', 0)
                    .transition().delay(pi * 200 + bi * 20).duration(200).attr('opacity', 0.65);
            });
        });

        /* Key insight annotations */
        const annotY = 620;
        const annotations = [
            { x: 310, text: 'Bimodal — people cluster\nat extremes, not middle', color: '#C62828' },
            { x: 800, text: 'Long tail — some episodes\nlast the entire 120 days', color: '#D84315' },
            { x: 1290, text: 'Most < 5% daily risk,\nbut a fragile subgroup > 15%', color: '#1565C0' }
        ];

        annotations.forEach((a) => {
            const lines = a.text.split('\n');
            lines.forEach((line, li) => {
                svg.append('text').attr('x', a.x).attr('y', annotY + li * 24)
                    .attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '17px')
                    .attr('font-weight', '600').attr('fill', a.color).text(line);
            });
        });

        /* Bottom takeaway */
        const boxY = 720, boxW = 1200, boxH = 90;
        svg.append('rect').attr('x', (W - boxW) / 2).attr('y', boxY).attr('width', boxW).attr('height', boxH)
            .attr('rx', 16).attr('fill', '#FFF8E1').attr('stroke', '#FFB300').attr('stroke-width', 2);
        svg.append('text').attr('x', W / 2).attr('y', boxY + 36).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '24px')
            .attr('font-weight', '600').attr('fill', '#1E2D3D')
            .text('States are sticky: once you\'re in, you tend to stay');
        svg.append('text').attr('x', W / 2).attr('y', boxY + 66).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
            .attr('fill', '#5A6778')
            .text('The physiological substrate has strong inertia — daily mood fluctuations don\'t map to daily state changes');
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 8: Age Density Plot
       ═══════════════════════════════════════════════════════════ */

    function createDemographicsViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#demographics-svg', W, H);
        svgTitle(svg, W, 'Who Gets Stuck in the Agitated State?', 56);
        svgSubtitle(svg, W, 'Younger age and female sex predict chronic dysregulation', 96);

        /* Age density plot */
        const mx = 200, my = 170, gw = 1200, gh = 420;

        svg.append('line').attr('x1', mx).attr('y1', my + gh).attr('x2', mx + gw).attr('y2', my + gh)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 2);
        svg.append('line').attr('x1', mx).attr('y1', my).attr('x2', mx).attr('y2', my + gh)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 2);

        svg.append('text').attr('x', mx + gw / 2).attr('y', my + gh + 50).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px').attr('fill', '#5A6778').text('Age');

        svg.append('text').attr('x', mx - 70).attr('y', my + gh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px').attr('fill', '#5A6778')
            .attr('transform', `rotate(-90, ${mx - 70}, ${my + gh / 2})`).text('Density');

        /* Generate two density curves */
        const xScale = d3.scaleLinear().domain([18, 80]).range([mx + 20, mx + gw - 20]);

        seed = 900;
        function densityCurve(mean, std, n, color, label) {
            const pts = [];
            for (let age = 18; age <= 80; age += 0.5) {
                const z = (age - mean) / std;
                const density = Math.exp(-0.5 * z * z) / (std * Math.sqrt(2 * Math.PI));
                pts.push({ x: xScale(age), y: density });
            }
            const maxDen = d3.max(pts, d => d.y);
            const yScale = d3.scaleLinear().domain([0, maxDen]).range([my + gh, my + 20]);

            const area = d3.area()
                .x(d => d.x)
                .y0(my + gh)
                .y1(d => yScale(d.y))
                .curve(d3.curveBasis);

            svg.append('path').datum(pts).attr('d', area)
                .attr('fill', color).attr('opacity', 0.25).attr('stroke', color).attr('stroke-width', 3);

            /* Label */
            const peakX = xScale(mean);
            const peakY = yScale(maxDen);
            svg.append('text').attr('x', peakX).attr('y', peakY - 16).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
                .attr('font-weight', '600').attr('fill', color).text(label);

            return yScale;
        }

        densityCurve(42, 12, 300, '#E57373', 'Chronic (High Burden)');
        densityCurve(54, 14, 600, '#4CAF50', 'Episodic (Low Burden)');

        /* Age axis ticks */
        [20, 30, 40, 50, 60, 70, 80].forEach(age => {
            svg.append('text').attr('x', xScale(age)).attr('y', my + gh + 28).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
                .attr('fill', '#8A97A8').text(age);
        });

        /* Key finding cards */
        const cardY = my + gh + 100;
        const cards = [
            { icon: '📅', title: 'Age Effect', stat: 'OR = 0.55/SD', desc: '~45% less likely to be Chronic\nper SD increase in age', color: '#4A76A8' },
            { icon: '♀', title: 'Sex Effect', stat: 'OR = 0.55 (M)', desc: 'Males about half as likely\nto be classified Chronic', color: '#AB47BC' },
            { icon: '📱', title: 'Not Adherence', stat: 'p = n.s.', desc: 'Non-wear rates uniform\nacross age and sex', color: '#78909C' }
        ];

        const cW = 380, cGap = 40;
        const cStartX = (W - 3 * cW - 2 * cGap) / 2;

        cards.forEach((c, i) => {
            const x = cStartX + i * (cW + cGap);
            const g = svg.append('g').attr('opacity', 0);

            g.append('rect').attr('x', x).attr('y', cardY).attr('width', cW).attr('height', 170)
                .attr('rx', 14).attr('fill', 'white').attr('stroke', c.color).attr('stroke-width', 2);
            g.append('text').attr('x', x + 24).attr('y', cardY + 40).attr('font-size', '30px').text(c.icon);
            g.append('text').attr('x', x + 65).attr('y', cardY + 40)
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '22px')
                .attr('font-weight', '600').attr('fill', '#1E2D3D').text(c.title);
            g.append('text').attr('x', x + cW - 20).attr('y', cardY + 40).attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
                .attr('font-weight', '600').attr('fill', c.color).text(c.stat);

            const descLines = c.desc.split('\n');
            descLines.forEach((line, li) => {
                g.append('text').attr('x', x + 24).attr('y', cardY + 80 + li * 26)
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
                    .attr('fill', '#5A6778').text(line);
            });

            g.transition().delay(600 + i * 200).duration(400).attr('opacity', 1);
        });

        svg.append('text').attr('x', W / 2).attr('y', H - 50).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('font-style', 'italic').attr('fill', '#5A6778')
            .text('Younger adults with depression show more physiological dysregulation, not less');
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 9: Two-Path Clinical Diagram
       ═══════════════════════════════════════════════════════════ */

    function createClinicalViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#clinical-svg', W, H);
        svgTitle(svg, W, 'Clinical Implications', 56);
        svgSubtitle(svg, W, 'Two divergent courses — early detection could change the trajectory', 96);

        /* Diverging path from common start */
        const startX = 800, startY = 200;

        /* Starting node */
        svg.append('circle').attr('cx', startX).attr('cy', startY).attr('r', 50)
            .attr('fill', '#E8ECF3').attr('stroke', '#4A76A8').attr('stroke-width', 3);
        svg.append('text').attr('x', startX).attr('y', startY - 6).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
            .attr('font-weight', '600').attr('fill', '#1E2D3D').text('Depression');
        svg.append('text').attr('x', startX).attr('y', startY + 16).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '16px')
            .attr('fill', '#5A6778').text('Diagnosis');

        /* Branching paths */
        const leftX = 450, rightX = 1150, branchY = 420;

        /* Left path — Resilient Course */
        svg.append('path')
            .attr('d', `M ${startX} ${startY + 50} C ${startX - 100} ${startY + 150}, ${leftX + 100} ${branchY - 100}, ${leftX} ${branchY - 50}`)
            .attr('fill', 'none').attr('stroke', '#4CAF50').attr('stroke-width', 4).attr('opacity', 0.6);

        const resilientG = svg.append('g').attr('opacity', 0);
        resilientG.append('rect').attr('x', leftX - 200).attr('y', branchY - 50)
            .attr('width', 400).attr('height', 300).attr('rx', 20)
            .attr('fill', '#E8F5E9').attr('stroke', '#2E7D32').attr('stroke-width', 2);
        resilientG.append('text').attr('x', leftX).attr('y', branchY + 10).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
            .attr('font-weight', '600').attr('fill', '#2E7D32').text('🟢 Resilient Course');

        const resilientLines = [
            'Active state most days',
            'Short dips into Agitated',
            'Quick recovery (<5 days)',
            'Low relapse risk (<5%)',
            'Physiology supports recovery'
        ];
        resilientLines.forEach((line, i) => {
            resilientG.append('text').attr('x', leftX - 160).attr('y', branchY + 60 + i * 36)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
                .attr('fill', '#5A6778').text('• ' + line);
        });
        resilientG.transition().delay(800).duration(600).attr('opacity', 1);

        /* Right path — Chronic Course */
        svg.append('path')
            .attr('d', `M ${startX} ${startY + 50} C ${startX + 100} ${startY + 150}, ${rightX - 100} ${branchY - 100}, ${rightX} ${branchY - 50}`)
            .attr('fill', 'none').attr('stroke', '#E57373').attr('stroke-width', 4).attr('opacity', 0.6);

        const chronicG = svg.append('g').attr('opacity', 0);
        chronicG.append('rect').attr('x', rightX - 200).attr('y', branchY - 50)
            .attr('width', 400).attr('height', 300).attr('rx', 20)
            .attr('fill', '#FFEBEE').attr('stroke', '#C62828').attr('stroke-width', 2);
        chronicG.append('text').attr('x', rightX).attr('y', branchY + 10).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
            .attr('font-weight', '600').attr('fill', '#C62828').text('🔴 Chronic Course');

        const chronicLines = [
            'Agitated state most days',
            'HR-activity decoupled',
            'Episodes >100 days',
            'High relapse risk (>15%)',
            'Needs proactive monitoring'
        ];
        chronicLines.forEach((line, i) => {
            chronicG.append('text').attr('x', rightX - 160).attr('y', branchY + 60 + i * 36)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
                .attr('fill', '#5A6778').text('• ' + line);
        });
        chronicG.transition().delay(1100).duration(600).attr('opacity', 1);

        /* Wearable early warning concept */
        const ewY = 820;
        svg.append('line').attr('x1', 200).attr('y1', ewY - 20).attr('x2', 1400).attr('y2', ewY - 20)
            .attr('stroke', '#D0D8E0').attr('stroke-width', 1.5);

        svg.append('text').attr('x', W / 2).attr('y', ewY + 20).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
            .attr('font-weight', '600').attr('fill', '#1E2D3D')
            .text('The Wearable Early Warning Window');

        const ewText = [
            'Physiological transitions happen gradually over days, not overnight.',
            'Wearables could detect the shift before the patient reports feeling worse.',
            'Relapse Risk identifies high-vulnerability individuals who appear stable.'
        ];
        ewText.forEach((line, i) => {
            svg.append('text').attr('x', W / 2).attr('y', ewY + 60 + i * 30).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '19px')
                .attr('fill', '#5A6778').text(line);
        });
    }

    /* ═══════════════════════════════════════════════════════════
       VIZ 10: Transition
       ═══════════════════════════════════════════════════════════ */

    function createTransitionViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#transition-svg', W, H);

        /* Big question watermark */
        svg.append('text').attr('x', W / 2).attr('y', 380).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '280px')
            .attr('font-weight', '700').attr('fill', '#E8ECF3').text('?');

        /* Summary stats */
        const items = [
            { label: 'Hidden States Found', value: '3' },
            { label: 'Strongest Signal', value: 'HR-Activity Decoupling' },
            { label: 'State Character', value: 'Sticky — strong inertia' },
            { label: 'Demographic Risk', value: 'Younger + Female' }
        ];

        items.forEach((s, i) => {
            const y = 420 + i * 120;
            const g = svg.append('g').attr('opacity', 0);

            g.append('text').attr('x', W / 2 - 40).attr('y', y).attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('fill', '#5A6778').text(s.label);
            g.append('text').attr('x', W / 2 + 40).attr('y', y).attr('text-anchor', 'start')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '36px')
                .attr('font-weight', '700').attr('fill', '#1E2D3D').text(s.value);

            g.transition().delay(300 + i * 300).duration(500).attr('opacity', 1);
        });

        /* Bottom prompt */
        svg.append('text').attr('x', W / 2).attr('y', 980).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('fill', '#5A6778').attr('font-style', 'italic').attr('opacity', 0)
            .text('Is the physiological system just running at a different level — or is something more fundamental breaking down?')
            .transition().delay(1600).duration(600).attr('opacity', 0.8);

        svg.append('text').attr('x', W / 2).attr('y', 1030).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '26px')
            .attr('font-weight', '600').attr('fill', '#4A76A8').attr('opacity', 0)
            .text('→ Next: Do Physical Routines "Wander"? — LSTM Autoencoder')
            .transition().delay(2000).duration(600).attr('opacity', 1);
    }

    /* ═══════════════════════════════════════════════════════════
       INIT
       ═══════════════════════════════════════════════════════════ */

    document.addEventListener('DOMContentLoaded', () => {
        createQuestionViz();
        createHmmDiagramViz();
        createTriangleViz();
        createStatesViz();
        createDecoupleViz();
        createTimelineViz();
        createDistributionsViz();
        createDemographicsViz();
        createClinicalViz();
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
