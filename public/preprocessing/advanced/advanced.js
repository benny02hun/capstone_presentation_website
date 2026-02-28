/* ===================================================================
   Advanced Preprocessing — Chapter JS  (v2 — 1600×1200 viewBox)
   8 scroll-triggered visualization sections
   =================================================================== */
(function () {
    'use strict';

    const TRIGGER_OFFSET_RATIO = 0.6;

    function getElements() {
        const sections = {}, vizSections = {};
        for (let i = 1; i <= 8; i++) {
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

    function scrollAndReveal() {
        const els = getElements();
        if (!els.section1) return;
        const scrollTop = window.scrollY, m = window.innerHeight * TRIGGER_OFFSET_RATIO;
        const offsets = [];
        for (let i = 1; i <= 8; i++) offsets.push(els['section' + i] ? els['section' + i].offsetTop : Infinity);
        const allViz = [];
        for (let i = 1; i <= 8; i++) allViz.push(els['viz' + i]);
        const hideAll = () => allViz.forEach(v => hideViz(v));

        if (scrollTop <= offsets[0] - m) {
            showViz(els.vizNav); hideAll();
            if (els.chapterTitle) els.chapterTitle.classList.remove('visible');
        } else {
            hideViz(els.vizNav); hideAll();
            if (els.chapterTitle) els.chapterTitle.classList.add('visible');
            let active = 0;
            for (let i = 0; i < 8; i++) { if (scrollTop > offsets[i] - m) active = i; }
            showViz(allViz[active]);
        }
    }

    function updateProgressBar() {
        const els = getElements();
        if (!els.section1 || !els.progressFill) return;
        const s1 = els.section1.offsetTop;
        const lastSection = els.section8 || els.section1;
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
        const navSection = document.getElementById('section-0');
        if (navSection) navSection.style.opacity = alpha;
    }

    function setupNavClicks() {
        const mapping = { 'nav-one': 'section1', 'nav-two': 'section5', 'nav-three': 'section8' };
        Object.entries(mapping).forEach(([navId, secId]) => {
            const navEl = document.getElementById(navId);
            if (navEl) navEl.addEventListener('click', () => {
                const sec = document.getElementById(secId);
                if (sec) window.scrollTo({ top: sec.offsetTop, behavior: 'smooth' });
            });
        });
        const scrollDown = document.getElementById('scroll-down');
        if (scrollDown) scrollDown.addEventListener('click', () => {
            const sec = document.getElementById('section1');
            if (sec) window.scrollTo({ top: sec.offsetTop, behavior: 'smooth' });
        });
    }

    // ═══════════════════════════════════════════════════════════════
    //  HELPERS
    // ═══════════════════════════════════════════════════════════════

    function svgSetup(selector, W, H) {
        const svg = d3.select(selector)
            .attr('viewBox', `0 0 ${W} ${H}`)
            .attr('preserveAspectRatio', 'xMidYMid meet');
        svg.selectAll('*').remove();
        svg.append('rect').attr('width', W).attr('height', H).attr('rx', 40).attr('fill', '#F8FBF9');
        return svg;
    }

    function svgTitle(svg, W, text, y) {
        svg.append('text').attr('x', W / 2).attr('y', y || 70)
            .attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '36px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text(text);
    }

    function svgSubtitle(svg, W, text, y) {
        svg.append('text').attr('x', W / 2).attr('y', y || 110)
            .attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('fill', '#5A6D62').text(text);
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 1: KNN Stratification Overview (640×540 → 1600×1200)
    // ═══════════════════════════════════════════════════════════════

    function createKnnOverviewViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#knn-overview-svg', W, H);
        svgTitle(svg, W, 'Stratified KNN Imputation');
        svgSubtitle(svg, W, 'Group by demographics first, then find nearest neighbors');

        const strata = [
            { label: 'Young ♂ High-Activity', color: '#81C784', x: 75,   y: 180, w: 440, h: 290 },
            { label: 'Young ♀ Med-Activity',  color: '#A5D6A7', x: 560,  y: 180, w: 440, h: 290 },
            { label: 'Older ♂ Low-Activity',   color: '#C8E6C9', x: 1050, y: 180, w: 440, h: 290 },
            { label: 'Older ♀ High-Activity',  color: '#81C784', x: 75,   y: 510, w: 440, h: 290 },
            { label: 'Middle ♂ Med-Activity',  color: '#A5D6A7', x: 560,  y: 510, w: 440, h: 290 },
            { label: 'Middle ♀ Low-Activity',  color: '#C8E6C9', x: 1050, y: 510, w: 440, h: 290 }
        ];

        let seed = 77;
        function sRand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

        const allLines = [];

        strata.forEach((s, si) => {
            svg.append('rect').attr('x', s.x).attr('y', s.y).attr('width', s.w).attr('height', s.h)
                .attr('rx', 30).attr('fill', s.color).attr('opacity', 0.2)
                .attr('stroke', s.color).attr('stroke-width', 4);

            svg.append('text').attr('x', s.x + s.w / 2).attr('y', s.y + 40).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('font-weight', '600').attr('fill', '#1B4332').text(s.label);

            const nDots = 8, dots = [];
            for (let i = 0; i < nDots; i++) {
                dots.push({ x: s.x + 60 + sRand() * (s.w - 120), y: s.y + 76 + sRand() * (s.h - 152) });
            }

            const missingIdx = Math.floor(sRand() * nDots);
            const missing = dots[missingIdx];
            const neighbors = dots
                .map((d, i) => ({ ...d, i, dist: Math.hypot(d.x - missing.x, d.y - missing.y) }))
                .filter(d => d.i !== missingIdx)
                .sort((a, b) => a.dist - b.dist)
                .slice(0, 5);

            neighbors.forEach((nb, ni) => {
                allLines.push({ x1: missing.x, y1: missing.y, x2: nb.x, y2: nb.y, stratum: si, idx: ni });
            });

            dots.forEach((d, i) => {
                svg.append('circle')
                    .attr('cx', d.x).attr('cy', d.y).attr('r', i === missingIdx ? 17 : 14)
                    .attr('fill', i === missingIdx ? '#E57373' : '#2D7A4F')
                    .attr('opacity', i === missingIdx ? 1 : 0.75)
                    .attr('stroke', i === missingIdx ? '#C62828' : 'none')
                    .attr('stroke-width', i === missingIdx ? 4 : 0);
            });
        });

        allLines.forEach((ln) => {
            const line = svg.append('line')
                .attr('x1', ln.x1).attr('y1', ln.y1)
                .attr('x2', ln.x1).attr('y2', ln.y1)
                .attr('stroke', '#4CAF50').attr('stroke-width', 4)
                .attr('stroke-dasharray', '12,8').attr('opacity', 0);

            const delay = ln.stratum * 500 + ln.idx * 120;
            line.transition().delay(delay).duration(0).attr('opacity', 0.65)
                .transition().duration(400).ease(d3.easeQuadOut)
                .attr('x2', ln.x2).attr('y2', ln.y2);
        });

        // Legend
        const ly = 890;
        svg.append('circle').attr('cx', 300).attr('cy', ly).attr('r', 17).attr('fill', '#E57373').attr('stroke', '#C62828').attr('stroke-width', 4);
        svg.append('text').attr('x', 325).attr('y', ly + 8).attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Missing value');

        svg.append('circle').attr('cx', 620).attr('cy', ly).attr('r', 14).attr('fill', '#2D7A4F').attr('opacity', 0.75);
        svg.append('text').attr('x', 645).attr('y', ly + 8).attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Valid observation');

        svg.append('line').attr('x1', 960).attr('y1', ly).attr('x2', 1020).attr('y2', ly)
            .attr('stroke', '#4CAF50').attr('stroke-dasharray', '12,8').attr('stroke-width', 4);
        svg.append('text').attr('x', 1035).attr('y', ly + 8).attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('k = 5 neighbors');

        svg.append('text').attr('x', W / 2).attr('y', 980).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('fill', '#5A6D62').attr('font-style', 'italic')
            .text('Each missing value borrows only from similar people — same age, sex, activity level');

        svg.append('text').attr('x', W / 2).attr('y', 1060).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '28px')
            .attr('font-weight', '600').attr('fill', '#2D7A4F')
            .text('→  Then 3 imputation strategies for different gap sizes  →');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 2: Short Gap — Linear Interpolation (520×400 → 1600×1200)
    // ═══════════════════════════════════════════════════════════════

    function createShortGapViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#short-gap-svg', W, H);
        svgTitle(svg, W, '① Short Gaps → Linear Interpolation');
        svgSubtitle(svg, W, 'Bridging 1–2 day gaps with a straight line');

        const mx = 185, my = 270, gw = 1230, gh = 660;

        svg.append('line').attr('x1', mx).attr('y1', my + gh).attr('x2', mx + gw).attr('y2', my + gh)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 3);
        svg.append('line').attr('x1', mx).attr('y1', my).attr('x2', mx).attr('y2', my + gh)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 3);

        svg.append('text').attr('x', mx + gw / 2).attr('y', my + gh + 80).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Days');
        svg.append('text').attr('x', mx - 110).attr('y', my + gh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62')
            .attr('transform', `rotate(-90, ${mx - 110}, ${my + gh / 2})`).text('Steps');

        const rawData = [5200, 6100, 5800, 7200, 6400, null, null, 5900, 6800, 7100, 5500, 6300, 7000, 6200];
        const xScale = d3.scaleLinear().domain([0, rawData.length - 1]).range([mx + 46, mx + gw - 46]);
        const yScale = d3.scaleLinear().domain([3000, 8500]).range([my + gh - 30, my + 30]);

        const observed = rawData.map((v, i) => ({ i, v })).filter(d => d.v !== null);
        const gapStart = observed.find(d => d.i === 4);
        const gapEnd = observed.find(d => d.i === 7);

        const line = d3.line().x(d => xScale(d.i)).y(d => yScale(d.v)).curve(d3.curveMonotoneX);
        svg.append('path').datum(observed).attr('d', line).attr('fill', 'none').attr('stroke', '#2D7A4F').attr('stroke-width', 5);

        if (gapStart && gapEnd) {
            svg.append('rect')
                .attr('x', xScale(4.5)).attr('y', my)
                .attr('width', xScale(6.5) - xScale(4.5)).attr('height', gh)
                .attr('fill', 'rgba(229, 115, 115, 0.08)').attr('rx', 16);

            svg.append('text').attr('x', xScale(5.5)).attr('y', my + 40).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('fill', '#E57373').attr('font-weight', '600').text('Gap (2 days)');

            svg.append('line')
                .attr('x1', xScale(gapStart.i)).attr('y1', yScale(gapStart.v))
                .attr('x2', xScale(gapEnd.i)).attr('y2', yScale(gapEnd.v))
                .attr('stroke', '#4CAF50').attr('stroke-width', 6)
                .attr('stroke-dasharray', '16,8');

            for (let gap = 5; gap <= 6; gap++) {
                const t = (gap - gapStart.i) / (gapEnd.i - gapStart.i);
                const interpV = gapStart.v + t * (gapEnd.v - gapStart.v);
                svg.append('circle')
                    .attr('cx', xScale(gap)).attr('cy', yScale(interpV)).attr('r', 14)
                    .attr('fill', '#4CAF50').attr('stroke', '#fff').attr('stroke-width', 4);
            }
        }

        observed.forEach(d => {
            svg.append('circle').attr('cx', xScale(d.i)).attr('cy', yScale(d.v)).attr('r', 11).attr('fill', '#2D7A4F');
        });

        const ly = my + gh + 140;
        svg.append('circle').attr('cx', 280).attr('cy', ly).attr('r', 11).attr('fill', '#2D7A4F');
        svg.append('text').attr('x', 300).attr('y', ly + 8).attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Observed');

        svg.append('circle').attr('cx', 560).attr('cy', ly).attr('r', 11).attr('fill', '#4CAF50').attr('stroke', '#fff').attr('stroke-width', 4);
        svg.append('text').attr('x', 580).attr('y', ly + 8).attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Interpolated');

        svg.append('line').attr('x1', 860).attr('y1', ly).attr('x2', 930).attr('y2', ly)
            .attr('stroke', '#4CAF50').attr('stroke-width', 5).attr('stroke-dasharray', '14,8');
        svg.append('text').attr('x', 945).attr('y', ly + 8).attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Bridge');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 3: Longer Gap — Personal Median (520×420 → 1600×1200)
    // ═══════════════════════════════════════════════════════════════

    function createLongGapViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#long-gap-svg', W, H);
        svgTitle(svg, W, '② Longer Gaps → Personal Median');
        svgSubtitle(svg, W, 'Personal baseline vs. population average');

        const mx = 185, my = 230, gw = 1230, gh = 570;

        svg.append('line').attr('x1', mx).attr('y1', my + gh).attr('x2', mx + gw).attr('y2', my + gh)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 3);
        svg.append('line').attr('x1', mx).attr('y1', my).attr('x2', mx).attr('y2', my + gh)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 3);

        svg.append('text').attr('x', mx + gw / 2).attr('y', my + gh + 80).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Days');

        const rawData = [4200, 3900, 4500, 4100, null, null, null, null, null, null, 3800, 4300, 4000, 4600, 4100];
        const xScale = d3.scaleLinear().domain([0, rawData.length - 1]).range([mx + 46, mx + gw - 46]);
        const yScale = d3.scaleLinear().domain([2000, 7000]).range([my + gh - 30, my + 30]);

        const observed = rawData.map((v, i) => ({ i, v })).filter(d => d.v !== null);
        const personalMedian = d3.median(observed, d => d.v);
        const popMean = 5800;

        svg.append('rect')
            .attr('x', xScale(3.5)).attr('y', my)
            .attr('width', xScale(9.5) - xScale(3.5)).attr('height', gh)
            .attr('fill', 'rgba(229, 115, 115, 0.08)').attr('rx', 16);

        svg.append('text').attr('x', xScale(6.5)).attr('y', my + 40).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('fill', '#E57373').attr('font-weight', '600').text('Gap (6 days)');

        svg.append('line')
            .attr('x1', xScale(4)).attr('y1', yScale(popMean))
            .attr('x2', xScale(9)).attr('y2', yScale(popMean))
            .attr('stroke', '#E57373').attr('stroke-width', 4)
            .attr('stroke-dasharray', '12,8').attr('opacity', 0.6);

        svg.append('text').attr('x', xScale(9) + 18).attr('y', yScale(popMean) + 10)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('fill', '#E57373').text('Population mean');

        svg.append('line')
            .attr('x1', xScale(4)).attr('y1', yScale(personalMedian))
            .attr('x2', xScale(9)).attr('y2', yScale(personalMedian))
            .attr('stroke', '#4CAF50').attr('stroke-width', 6)
            .attr('stroke-dasharray', '16,8');

        for (let gap = 4; gap <= 9; gap++) {
            svg.append('circle')
                .attr('cx', xScale(gap)).attr('cy', yScale(personalMedian)).attr('r', 14)
                .attr('fill', '#4CAF50').attr('stroke', '#fff').attr('stroke-width', 4);
        }

        svg.append('text').attr('x', xScale(9) + 18).attr('y', yScale(personalMedian) + 10)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('font-weight', '600').attr('fill', '#2D7A4F').text('Personal median ✓');

        const line = d3.line().x(d => xScale(d.i)).y(d => yScale(d.v)).curve(d3.curveMonotoneX);
        const beforeGap = observed.filter(d => d.i <= 3);
        const afterGap = observed.filter(d => d.i >= 10);

        svg.append('path').datum(beforeGap).attr('d', line).attr('fill', 'none').attr('stroke', '#2D7A4F').attr('stroke-width', 5);
        svg.append('path').datum(afterGap).attr('d', line).attr('fill', 'none').attr('stroke', '#2D7A4F').attr('stroke-width', 5);

        observed.forEach(d => {
            svg.append('circle').attr('cx', xScale(d.i)).attr('cy', yScale(d.v)).attr('r', 11).attr('fill', '#2D7A4F');
        });

        svg.append('text').attr('x', W / 2).attr('y', my + gh + 155).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('fill', '#5A6D62').attr('font-style', 'italic')
            .text('One person\'s "active day" might be another\'s "rest day"');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 4: Missingness Flags (520×430 → 1600×1200)
    // ═══════════════════════════════════════════════════════════════

    function createMissingnessViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#missingness-svg', W, H);
        svgTitle(svg, W, '③ Cohort Fallback + Missingness Flags');
        svgSubtitle(svg, W, 'Imputed values paired with a binary indicator track');

        const mx = 185, my = 230, gw = 1230;
        const tsH = 340, flagH = 110;

        svg.append('text').attr('x', mx).attr('y', my - 18)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text('Feature Values (e.g., Steps)');

        svg.append('line').attr('x1', mx).attr('y1', my + tsH).attr('x2', mx + gw).attr('y2', my + tsH)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 3);

        const days = 20;
        const xScale = d3.scaleLinear().domain([0, days - 1]).range([mx + 30, mx + gw - 30]);
        const yScale = d3.scaleLinear().domain([0, 8000]).range([my + tsH - 15, my + 15]);

        const observedDays = [0, 1, 7, 15, 18];
        const cohortMedian = 5200;
        const vals = {};
        observedDays.forEach(d => { vals[d] = 3000 + Math.floor(Math.random() * 4000); });

        svg.append('line')
            .attr('x1', mx).attr('y1', yScale(cohortMedian))
            .attr('x2', mx + gw).attr('y2', yScale(cohortMedian))
            .attr('stroke', '#FFB74D').attr('stroke-width', 4).attr('stroke-dasharray', '14,8').attr('opacity', 0.7);

        svg.append('text').attr('x', mx + gw + 12).attr('y', yScale(cohortMedian) + 10)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
            .attr('fill', '#FFB74D').text('Cohort median');

        for (let i = 0; i < days; i++) {
            const isObs = observedDays.includes(i);
            const val = isObs ? vals[i] : cohortMedian;
            svg.append('circle')
                .attr('cx', xScale(i)).attr('cy', yScale(val)).attr('r', isObs ? 11 : 10)
                .attr('fill', isObs ? '#2D7A4F' : '#FFB74D')
                .attr('opacity', isObs ? 1 : 0.6);
        }

        const flagY = my + tsH + 110;

        svg.append('text').attr('x', mx).attr('y', flagY - 18)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text('Missingness Flags');

        for (let i = 0; i < days; i++) {
            const isObs = observedDays.includes(i);
            svg.append('rect')
                .attr('x', xScale(i) - 22).attr('y', flagY)
                .attr('width', 44).attr('height', flagH)
                .attr('rx', 8)
                .attr('fill', isObs ? '#E8F5EC' : '#E57373')
                .attr('opacity', isObs ? 0.5 : 0.65)
                .attr('stroke', isObs ? '#A8D6B2' : '#C62828')
                .attr('stroke-width', 1.5);

            svg.append('text')
                .attr('x', xScale(i)).attr('y', flagY + flagH / 2 + 10)
                .attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
                .attr('font-weight', '600')
                .attr('fill', isObs ? '#2D7A4F' : '#C62828')
                .text(isObs ? '0' : '1');
        }

        const ly = flagY + flagH + 80;
        svg.append('rect').attr('x', 280).attr('y', ly - 16).attr('width', 34).attr('height', 34).attr('rx', 6)
            .attr('fill', '#E57373').attr('opacity', 0.65);
        svg.append('text').attr('x', 324).attr('y', ly + 10).attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Missing (flag = 1)');

        svg.append('rect').attr('x', 680).attr('y', ly - 16).attr('width', 34).attr('height', 34).attr('rx', 6)
            .attr('fill', '#E8F5EC').attr('stroke', '#A8D6B2').attr('stroke-width', 1.5);
        svg.append('text').attr('x', 724).attr('y', ly + 10).attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Valid (flag = 0)');

        svg.append('text').attr('x', W / 2).attr('y', ly + 70).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('fill', '#5A6D62').attr('font-style', 'italic')
            .text('When someone stops wearing their device is itself a behavioral signal');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 5: PSM Before — Overlaid Age Distributions (580×460 → 1600×1200)
    // ═══════════════════════════════════════════════════════════════

    function kernelDensityEstimator(kernel, X) {
        return function (V) { return X.map(x => [x, d3.mean(V, v => kernel(x - v))]); };
    }
    function kernelEpanechnikov(k) {
        return function (v) { v = v / k; return Math.abs(v) <= 1 ? 0.75 * (1 - v * v) / k : 0; };
    }

    function createPsmBeforeViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#psm-before-svg', W, H);
        svgTitle(svg, W, 'Demographic Imbalance Before Matching');
        svgSubtitle(svg, W, 'Age distributions differ between groups');

        let seed = 42;
        function sRand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
        function randNorm(mean, std) {
            const u1 = sRand(), u2 = sRand();
            return mean + std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        }

        const casesAges = [], controlsAges = [];
        for (let i = 0; i < 200; i++) { casesAges.push(Math.max(18, Math.min(80, randNorm(35, 11)))); }
        for (let i = 0; i < 200; i++) { controlsAges.push(Math.max(18, Math.min(80, randNorm(48, 14)))); }

        const mx = 190, my = 200, gw = 1240, gh = 700;

        const xScale = d3.scaleLinear().domain([18, 80]).range([mx, mx + gw]);
        const kde = kernelDensityEstimator(kernelEpanechnikov(5), xScale.ticks(60));
        const casesDensity = kde(casesAges), controlsDensity = kde(controlsAges);
        const maxY = Math.max(d3.max(casesDensity, d => d[1]), d3.max(controlsDensity, d => d[1]));
        const yScale = d3.scaleLinear().domain([0, maxY * 1.1]).range([my + gh, my]);

        svg.append('line').attr('x1', mx).attr('y1', my + gh).attr('x2', mx + gw).attr('y2', my + gh)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 3);
        svg.append('line').attr('x1', mx).attr('y1', my).attr('x2', mx).attr('y2', my + gh)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 3);

        [20, 30, 40, 50, 60, 70, 80].forEach(t => {
            svg.append('text').attr('x', xScale(t)).attr('y', my + gh + 40).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A6D62').text(t);
            svg.append('line').attr('x1', xScale(t)).attr('y1', my + gh).attr('x2', xScale(t)).attr('y2', my + gh + 10)
                .attr('stroke', '#C0C8C3');
        });

        svg.append('text').attr('x', mx + gw / 2).attr('y', my + gh + 90).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px').attr('fill', '#5A6D62').text('Age (years)');
        svg.append('text').attr('x', mx - 110).attr('y', my + gh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px').attr('fill', '#5A6D62')
            .attr('transform', `rotate(-90, ${mx - 110}, ${my + gh / 2})`).text('Density');

        const area = d3.area().x(d => xScale(d[0])).y0(my + gh).y1(d => yScale(d[1])).curve(d3.curveBasis);

        svg.append('path').datum(controlsDensity).attr('d', area)
            .attr('fill', '#64B5F6').attr('opacity', 0.35).attr('stroke', '#42A5F5').attr('stroke-width', 4);
        svg.append('path').datum(casesDensity).attr('d', area)
            .attr('fill', '#66BB6A').attr('opacity', 0.35).attr('stroke', '#43A047').attr('stroke-width', 4);

        const casesPeak = casesDensity.reduce((a, b) => b[1] > a[1] ? b : a);
        const controlsPeak = controlsDensity.reduce((a, b) => b[1] > a[1] ? b : a);

        svg.append('text').attr('x', xScale(casesPeak[0]) - 20).attr('y', yScale(casesPeak[1]) - 30).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('font-weight', '600')
            .attr('fill', '#2D7A4F').text('Cases peak ≈ 35');

        svg.append('text').attr('x', xScale(controlsPeak[0]) + 20).attr('y', yScale(controlsPeak[1]) - 30).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('font-weight', '600')
            .attr('fill', '#1565C0').text('Controls peak ≈ 48');

        const overlapX = xScale(41), overlapY = yScale(maxY * 0.45);
        svg.append('text').attr('x', overlapX).attr('y', overlapY).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('font-style', 'italic')
            .attr('fill', '#5A6D62').text('overlap');

        const ly = H - 50;
        svg.append('rect').attr('x', 400).attr('y', ly - 14).attr('width', 40).attr('height', 24).attr('rx', 6).attr('fill', '#66BB6A').attr('opacity', 0.5);
        svg.append('text').attr('x', 450).attr('y', ly + 6).attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Cases (n = 677)');

        svg.append('rect').attr('x', 850).attr('y', ly - 14).attr('width', 40).attr('height', 24).attr('rx', 6).attr('fill', '#64B5F6').attr('opacity', 0.5);
        svg.append('text').attr('x', 900).attr('y', ly + 6).attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Controls (n = 3,742)');

        svg.append('text').attr('x', W / 2).attr('y', my + gh + 140).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('font-style', 'italic')
            .attr('fill', '#5A6D62').text('Depressed individuals skew younger than controls');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 6: PSM Matching Animation (620×520 → 1600×1200)
    // ═══════════════════════════════════════════════════════════════

    function createPsmMatchingViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#psm-matching-svg', W, H);
        svgTitle(svg, W, 'Propensity Score Matching');
        svgSubtitle(svg, W, 'Each case matched to up to 3 similar controls');

        const axX = 180, axW = 1240, axY = 550;
        svg.append('line').attr('x1', axX).attr('y1', axY).attr('x2', axX + axW).attr('y2', axY)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 4);

        svg.append('text').attr('x', axX + axW / 2).attr('y', axY + 60).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '28px')
            .attr('fill', '#5A6D62').text('Propensity Score →');

        svg.append('text').attr('x', axX).attr('y', axY + 60)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('0');
        svg.append('text').attr('x', axX + axW).attr('y', axY + 60).attr('text-anchor', 'end')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('1');

        let seed = 99;
        function sRand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

        const cases = [];
        for (let i = 0; i < 12; i++) cases.push({ score: 0.2 + sRand() * 0.6, id: i });
        const controls = [];
        for (let i = 0; i < 40; i++) controls.push({ score: 0.1 + sRand() * 0.7, id: i });

        const scoreToX = s => axX + s * axW;

        controls.forEach((c, i) => {
            svg.append('circle').attr('class', 'psm-ctrl-' + i)
                .attr('cx', scoreToX(c.score)).attr('cy', axY + 120 + sRand() * 160)
                .attr('r', 15).attr('fill', '#64B5F6').attr('opacity', 0.55);
        });

        cases.forEach((c, i) => {
            svg.append('circle').attr('class', 'psm-case-' + i)
                .attr('cx', scoreToX(c.score)).attr('cy', axY - 100 - sRand() * 160)
                .attr('r', 17).attr('fill', '#66BB6A').attr('opacity', 0.85)
                .attr('stroke', '#43A047').attr('stroke-width', 3.5);
        });

        let matchIdx = 0;
        const caliper = 0.08;

        function animateMatch() {
            if (matchIdx >= cases.length) {
                setTimeout(() => {
                    svg.selectAll('.match-line').remove();
                    svg.selectAll('.unmatched-x').remove();
                    cases.forEach((c, i) => { svg.select('.psm-case-' + i).transition().duration(300).attr('opacity', 0.85); });
                    matchIdx = 0;
                    setTimeout(animateMatch, 500);
                }, 3000);
                return;
            }

            const c = cases[matchIdx];
            const nearControls = controls
                .filter(ctrl => Math.abs(ctrl.score - c.score) <= caliper)
                .sort((a, b) => Math.abs(a.score - c.score) - Math.abs(b.score - c.score))
                .slice(0, 3);

            const caseEl = svg.select('.psm-case-' + matchIdx);
            const cx = +caseEl.attr('cx'), cy = +caseEl.attr('cy');

            if (nearControls.length > 0) {
                nearControls.forEach(ctrl => {
                    const ctrlEl = svg.select('.psm-ctrl-' + ctrl.id);
                    svg.append('line').attr('class', 'match-line')
                        .attr('x1', cx).attr('y1', cy).attr('x2', cx).attr('y2', cy)
                        .attr('stroke', '#4CAF50').attr('stroke-width', 3.5).attr('opacity', 0)
                        .transition().duration(400).attr('opacity', 0.6)
                        .attr('x2', +ctrlEl.attr('cx')).attr('y2', +ctrlEl.attr('cy'));
                });
            } else {
                caseEl.transition().duration(400).attr('opacity', 0.15);
                svg.append('text').attr('class', 'unmatched-x')
                    .attr('x', cx).attr('y', cy + 8).attr('text-anchor', 'middle').attr('dominant-baseline', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '34px')
                    .attr('font-weight', '700').attr('fill', '#E57373').attr('opacity', 0).text('✕')
                    .transition().duration(300).attr('opacity', 1);
            }
            matchIdx++;
            setTimeout(animateMatch, 600);
        }

        setTimeout(animateMatch, 800);

        svg.append('text').attr('x', axX).attr('y', 190)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '28px')
            .attr('font-weight', '600').attr('fill', '#43A047').text('● Cases (above)');

        svg.append('text').attr('x', axX).attr('y', H - 110)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '28px')
            .attr('font-weight', '600').attr('fill', '#42A5F5').text('● Controls (below)');

        svg.append('text').attr('x', W / 2).attr('y', H - 50).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('fill', '#5A6D62').attr('font-style', 'italic')
            .text('Lines connect matched pairs; ✕ marks discarded cases');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 7: PSM Result — Ratio shift + balance (620×540 → 1600×1200)
    // ═══════════════════════════════════════════════════════════════

    function createPsmResultViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#psm-result-svg', W, H);
        svgTitle(svg, W, 'After Matching');

        const sectionY = 140;

        svg.append('text').attr('x', W * 0.25).attr('y', sectionY).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '30px')
            .attr('font-weight', '600').attr('fill', '#5A6D62').text('Before');
        svg.append('text').attr('x', W * 0.25).attr('y', sectionY + 80).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '72px')
            .attr('font-weight', '700').attr('fill', '#1B4332').text('677 : 3,742');
        svg.append('text').attr('x', W * 0.25).attr('y', sectionY + 120).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '28px')
            .attr('fill', '#E57373').text('1 : 5.5 ratio');

        svg.append('text').attr('x', W / 2).attr('y', sectionY + 80).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '64px')
            .attr('fill', '#4CAF50').text('→');

        svg.append('text').attr('x', W * 0.75).attr('y', sectionY).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '30px')
            .attr('font-weight', '600').attr('fill', '#5A6D62').text('After');
        svg.append('text').attr('x', W * 0.75).attr('y', sectionY + 80).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '72px')
            .attr('font-weight', '700').attr('fill', '#2D7A4F').text('588 : 1,760');
        svg.append('text').attr('x', W * 0.75).attr('y', sectionY + 120).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '28px')
            .attr('fill', '#4CAF50').text('1 : 3 ratio  ✓');

        // Animated Age Distribution
        const mx = 180, my = 340, gw = 1240, gh = 580;

        let seed = 42;
        function sRand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
        function randNorm(mean, std) {
            const u1 = sRand(), u2 = sRand();
            return mean + std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        }

        const casesBeforeAges = [], controlsBeforeAges = [];
        for (let i = 0; i < 200; i++) casesBeforeAges.push(Math.max(18, Math.min(80, randNorm(35, 11))));
        for (let i = 0; i < 200; i++) controlsBeforeAges.push(Math.max(18, Math.min(80, randNorm(48, 14))));

        seed = 101;
        const casesAfterAges = [], controlsAfterAges = [];
        for (let i = 0; i < 200; i++) casesAfterAges.push(Math.max(18, Math.min(80, randNorm(40, 12))));
        for (let i = 0; i < 200; i++) controlsAfterAges.push(Math.max(18, Math.min(80, randNorm(42, 12))));

        const xScale = d3.scaleLinear().domain([18, 80]).range([mx, mx + gw]);
        const kde = kernelDensityEstimator(kernelEpanechnikov(5), xScale.ticks(60));

        const casesBeforeDensity = kde(casesBeforeAges);
        const controlsBeforeDensity = kde(controlsBeforeAges);
        const casesAfterDensity = kde(casesAfterAges);
        const controlsAfterDensity = kde(controlsAfterAges);

        const allDensities = [...casesBeforeDensity, ...controlsBeforeDensity, ...casesAfterDensity, ...controlsAfterDensity];
        const maxDen = d3.max(allDensities, d => d[1]);
        const yScale = d3.scaleLinear().domain([0, maxDen * 1.15]).range([my + gh, my]);

        svg.append('line').attr('x1', mx).attr('y1', my + gh).attr('x2', mx + gw).attr('y2', my + gh)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 3);
        svg.append('line').attr('x1', mx).attr('y1', my).attr('x2', mx).attr('y2', my + gh)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 3);

        [20, 30, 40, 50, 60, 70, 80].forEach(t => {
            svg.append('text').attr('x', xScale(t)).attr('y', my + gh + 36).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A6D62').text(t);
        });
        svg.append('text').attr('x', mx + gw / 2).attr('y', my + gh + 80).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px').attr('fill', '#5A6D62').text('Age (years)');

        const area = d3.area().x(d => xScale(d[0])).y0(my + gh).y1(d => yScale(d[1])).curve(d3.curveBasis);

        const controlsPath = svg.append('path').datum(controlsBeforeDensity).attr('d', area)
            .attr('fill', '#64B5F6').attr('opacity', 0.35).attr('stroke', '#42A5F5').attr('stroke-width', 4);
        const casesPath = svg.append('path').datum(casesBeforeDensity).attr('d', area)
            .attr('fill', '#66BB6A').attr('opacity', 0.35).attr('stroke', '#43A047').attr('stroke-width', 4);

        const phaseLabel = svg.append('text').attr('x', W / 2).attr('y', my + 24).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px')
            .attr('font-weight', '600').attr('fill', '#E57373').text('Before Matching');

        function animateCycle() {
            setTimeout(() => {
                phaseLabel.transition().duration(300).attr('opacity', 0)
                    .transition().duration(0).text('After Matching').attr('fill', '#4CAF50')
                    .transition().duration(300).attr('opacity', 1);
                casesPath.datum(casesAfterDensity).transition().duration(1500).ease(d3.easeCubicInOut).attr('d', area);
                controlsPath.datum(controlsAfterDensity).transition().duration(1500).ease(d3.easeCubicInOut).attr('d', area);
            }, 2500);
            setTimeout(() => {
                phaseLabel.transition().duration(300).attr('opacity', 0)
                    .transition().duration(0).text('Before Matching').attr('fill', '#E57373')
                    .transition().duration(300).attr('opacity', 1);
                casesPath.datum(casesBeforeDensity).transition().duration(1500).ease(d3.easeCubicInOut).attr('d', area);
                controlsPath.datum(controlsBeforeDensity).transition().duration(1500).ease(d3.easeCubicInOut).attr('d', area);
            }, 7000);
            setTimeout(animateCycle, 10000);
        }
        animateCycle();

        const ly = H - 44;
        svg.append('rect').attr('x', 420).attr('y', ly - 14).attr('width', 40).attr('height', 24).attr('rx', 6).attr('fill', '#66BB6A').attr('opacity', 0.5);
        svg.append('text').attr('x', 470).attr('y', ly + 6).attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Cases');

        svg.append('rect').attr('x', 780).attr('y', ly - 14).attr('width', 40).attr('height', 24).attr('rx', 6).attr('fill', '#64B5F6').attr('opacity', 0.5);
        svg.append('text').attr('x', 830).attr('y', ly + 6).attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('fill', '#5A6D62').text('Controls');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 8: Final Population Characteristics Image
    // ═══════════════════════════════════════════════════════════════

    function createPopulationViz() {
        const container = document.getElementById('viz-population');
        if (!container) return;
        container.innerHTML = `
            <img src="../img/population_level_characteristics.png"
                 alt="Population-Level Characteristics"
                 class="population-img">
            <p class="population-caption">Age, sex, race, and ethnicity distributions after matching</p>
        `;
    }

    // ─── Initialize ──────────────────────────────────────────────

    window.addEventListener('DOMContentLoaded', () => {
        setupNavClicks();
        createKnnOverviewViz();
        createShortGapViz();
        createLongGapViz();
        createMissingnessViz();
        createPsmBeforeViz();
        createPsmMatchingViz();
        createPsmResultViz();
        createPopulationViz();
        scrollAndReveal();
        updateProgressBar();
        backgroundColorChange();
    });

    window.addEventListener('scroll', () => {
        scrollAndReveal();
        updateProgressBar();
        backgroundColorChange();
    }, { passive: true });

    window.addEventListener('resize', () => {
        updateProgressBar();
        backgroundColorChange();
    });

})();
