/* ===================================================================
   Extracting the Features — Chapter JS  (v2 — 1600×1200 viewBox)
   6 scroll-triggered visualization sections
   =================================================================== */
(function () {
    'use strict';

    const TRIGGER_OFFSET_RATIO = 0.6;
    const NUM_SECTIONS = 6;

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
        const navSection = document.getElementById('section-0');
        if (navSection) navSection.style.opacity = alpha;
    }

    function setupNavClicks() {
        const mapping = { 'nav-one': 'section1', 'nav-two': 'section2', 'nav-three': 'section5' };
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
        svg.append('text').attr('x', W / 2).attr('y', y || 60).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '34px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text(text);
    }

    function svgSubtitle(svg, W, text, y) {
        svg.append('text').attr('x', W / 2).attr('y', y || 100).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('fill', '#5A6D62').text(text);
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 1: 15 Aggregated Feature Circles (760×760 → 1600×1200)
    //  scaleX=2.105, scaleY=1.579, fontScale≈1.84
    // ═══════════════════════════════════════════════════════════════

    function createAggFeaturesViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#agg-features-svg', W, H);
        svgTitle(svg, W, '15 Aggregated Behavioral Features', 58);
        svgSubtitle(svg, W, 'Hover over each feature to learn what it captures', 96);

        const features = [
            { name: 'avg_rate_mean', domain: 'heart', label: 'HR Mean', desc: 'Average resting heart rate across the window — higher baseline rates can signal autonomic dysregulation in depression.' },
            { name: 'avg_rate_std', domain: 'heart', label: 'HR Std', desc: 'Day-to-day variability in heart rate — depressed individuals often show less heart rate variability.' },
            { name: 'avg_rate_min', domain: 'heart', label: 'HR Min', desc: 'Lowest recorded daily heart rate — unusually low values may indicate bradycardia or medication effects.' },
            { name: 'avg_rate_q1', domain: 'heart', label: 'HR Q1', desc: 'First quartile of heart rate — the lower range of a person\'s typical cardiovascular activity.' },
            { name: 'avg_rate_median', domain: 'heart', label: 'HR Median', desc: 'Middle value of heart rate — a robust center, less sensitive to outliers than the mean.' },
            { name: 'avg_rate_q3', domain: 'heart', label: 'HR Q3', desc: 'Third quartile of heart rate — captures the upper range of typical cardiovascular behavior.' },
            { name: 'avg_rate_max', domain: 'heart', label: 'HR Max', desc: 'Peak heart rate observed — may reflect exercise intensity or physiological stress responses.' },
            { name: 'steps_mean', domain: 'activity', label: 'Steps\nMean', desc: 'Average daily step count — a straightforward marker of physical activity, often reduced in depression.' },
            { name: 'steps_std', domain: 'activity', label: 'Steps\nStd', desc: 'Variability in daily steps — erratic patterns may signal inconsistent routines typical of depressive episodes.' },
            { name: 'steps_max', domain: 'activity', label: 'Steps\nMax', desc: 'Maximum step day — captures peak activity capacity; lower peaks may reflect withdrawal from physical activity.' },
            { name: 'sedentary_min_mean', domain: 'activity', label: 'Sedentary\nMin', desc: 'Average daily sedentary minutes — prolonged inactivity is strongly correlated with depressive symptoms.' },
            { name: 'very_active_min_mean', domain: 'activity', label: 'Active\nMin', desc: 'Average daily very-active minutes — vigorous exercise is a known protective factor against depression.' },
            { name: 'minute_in_bed_mean', domain: 'sleep', label: 'Bed Min\nMean', desc: 'Average time in bed per night — both too much and too little sleep time are depression markers.' },
            { name: 'minute_in_bed_tst_sd', domain: 'sleep', label: 'Bed Min\nStd', desc: 'Night-to-night variability in time in bed — irregular sleep schedules are a hallmark of mood disorders.' },
            { name: 'calories_bmr_mean', domain: 'sleep', label: 'BMR\nCal', desc: 'Average basal metabolic rate calories — reflects baseline energy expenditure driven by body composition.' }
        ];

        const domainColors = {
            heart:    { fill: '#E57373', stroke: '#C62828', bg: '#FFEBEE', labelColor: '#C62828', blockBg: '#FFF5F5' },
            activity: { fill: '#66BB6A', stroke: '#2E7D32', bg: '#E8F5E9', labelColor: '#2E7D32', blockBg: '#F2FBF3' },
            sleep:    { fill: '#64B5F6', stroke: '#1565C0', bg: '#E3F2FD', labelColor: '#1565C0', blockBg: '#F0F7FF' }
        };

        const domains = [
            { key: 'heart',    emoji: '❤️', title: 'Heart Rate',       count: 7 },
            { key: 'activity', emoji: '🚶', title: 'Activity',         count: 5 },
            { key: 'sleep',    emoji: '🛏️', title: 'Sleep & Energy',  count: 3 }
        ];

        const blockStartY = 130;
        const blockPadX = 60;
        const blockW = W - blockPadX * 2;
        const blockGap = 28;
        const circR = 66;
        const circGapX = 180;
        const headerH = 70;

        let tooltip = document.querySelector('.feature-tooltip');
        if (!tooltip) {
            tooltip = document.createElement('div');
            tooltip.className = 'feature-tooltip';
            tooltip.innerHTML = '<div class="tt-name"></div><div class="tt-desc"></div>';
            document.body.appendChild(tooltip);
        }

        let featureIdx = 0;
        let curY = blockStartY;

        domains.forEach((dom) => {
            const col = domainColors[dom.key];
            const circRowH = circR * 2 + 36;
            const totalBlockH = headerH + circRowH + 20;

            svg.append('rect')
                .attr('x', blockPadX).attr('y', curY)
                .attr('width', blockW).attr('height', totalBlockH)
                .attr('rx', 26).attr('fill', col.blockBg)
                .attr('stroke', col.stroke).attr('stroke-width', 2).attr('opacity', 0.5);

            svg.append('text')
                .attr('x', blockPadX + 40).attr('y', curY + 48)
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '30px')
                .attr('font-weight', '600').attr('fill', col.labelColor)
                .text(dom.emoji + '  ' + dom.title);

            svg.append('text')
                .attr('x', blockPadX + blockW - 40).attr('y', curY + 44)
                .attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('font-weight', '500').attr('fill', col.labelColor).attr('opacity', 0.6)
                .text(dom.count + ' features');

            const totalCircW = dom.count * circGapX;
            const circStartX = blockPadX + (blockW - totalCircW) / 2 + circGapX / 2;
            const circCY = curY + headerH + circR + 10;

            for (let c = 0; c < dom.count; c++) {
                const f = features[featureIdx++];
                const cx = circStartX + c * circGapX;
                const g = svg.append('g').style('cursor', 'pointer');

                g.append('circle')
                    .attr('cx', cx).attr('cy', circCY).attr('r', circR)
                    .attr('fill', col.bg).attr('stroke', col.stroke).attr('stroke-width', 3.5)
                    .attr('opacity', 0.88);

                const labelLines = f.label.split('\n');
                labelLines.forEach((line, li) => {
                    g.append('text')
                        .attr('x', cx).attr('y', circCY + (li - (labelLines.length - 1) / 2) * 24 + 7)
                        .attr('text-anchor', 'middle')
                        .attr('font-family', "'Inter', sans-serif").attr('font-size', '19px')
                        .attr('font-weight', '600').attr('fill', col.labelColor).text(line);
                });

                g.on('mouseenter', function () {
                    d3.select(this).select('circle')
                        .transition().duration(200)
                        .attr('r', circR + 14).attr('opacity', 1).attr('stroke-width', 5);
                    tooltip.querySelector('.tt-name').textContent = f.name;
                    tooltip.querySelector('.tt-desc').textContent = f.desc;
                    tooltip.classList.add('visible');
                })
                .on('mousemove', function (event) {
                    tooltip.style.left = (event.clientX + 16) + 'px';
                    tooltip.style.top = (event.clientY - 10) + 'px';
                })
                .on('mouseleave', function () {
                    d3.select(this).select('circle')
                        .transition().duration(200)
                        .attr('r', circR).attr('opacity', 0.88).attr('stroke-width', 3.5);
                    tooltip.classList.remove('visible');
                });
            }

            curY += totalBlockH + blockGap;
        });

        svg.append('text').attr('x', W / 2).attr('y', H - 40).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('fill', '#5A6D62').attr('font-style', 'italic')
            .text('Each circle = one feature summarizing behavior across the 4-month window');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 2: 9 Time Series Features (760×760 → 1600×1200)
    // ═══════════════════════════════════════════════════════════════

    function createTsFeaturesViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#ts-features-svg', W, H);
        svgTitle(svg, W, '9 Time Series Features', 58);
        svgSubtitle(svg, W, 'Daily signals tracked over the full observation window — hover to explore', 96);

        const tsFeatures = [
            { name: 'steps', domain: 'activity', label: 'Steps', desc: 'Daily step count — the most direct marker of physical activity.' },
            { name: 'sedentary_minutes', domain: 'activity', label: 'Sedentary\nMinutes', desc: 'Minutes spent inactive each day — prolonged sedentary behavior correlates with depression.' },
            { name: 'fairly_active_minutes', domain: 'activity', label: 'Fairly\nActive Min', desc: 'Minutes of moderate activity per day — everyday movement like brisk walking.' },
            { name: 'very_active_minutes', domain: 'activity', label: 'Very\nActive Min', desc: 'Minutes of vigorous exercise per day — a strong behavioral protective factor.' },
            { name: 'calories_bmr', domain: 'energy', label: 'BMR\nCalories', desc: 'Basal metabolic rate calories — energy burned at rest.' },
            { name: 'calories', domain: 'energy', label: 'Total\nCalories', desc: 'Total daily calories burned (BMR + activity).' },
            { name: 'marginal_calories', domain: 'energy', label: 'Marginal\nCalories', desc: 'Calories burned above basal rate — isolates activity energy cost.' },
            { name: 'avg_heart_rate', domain: 'physiology', label: 'Avg Heart\nRate', desc: 'Average heart rate for the day — elevated resting HR signals autonomic imbalance.' },
            { name: 'minutes_in_bed', domain: 'physiology', label: 'Minutes\nin Bed', desc: 'Time in bed each night — irregular or excessive bed time marks sleep disturbance.' }
        ];

        const domainColors = {
            activity:   { fill: '#66BB6A', stroke: '#2E7D32', bg: '#E8F5E9', labelColor: '#2E7D32', blockBg: '#F2FBF3' },
            energy:     { fill: '#FF8A65', stroke: '#D84315', bg: '#FBE9E7', labelColor: '#BF360C', blockBg: '#FFF8F5' },
            physiology: { fill: '#7E57C2', stroke: '#4527A0', bg: '#EDE7F6', labelColor: '#4527A0', blockBg: '#F8F5FF' }
        };

        const domains = [
            { key: 'activity',   emoji: '🚶', title: 'Activity',              count: 4 },
            { key: 'energy',     emoji: '🔥', title: 'Energy Expenditure',     count: 3 },
            { key: 'physiology', emoji: '❤️ 🛏️', title: 'Physiology & Sleep', count: 2 }
        ];

        const blockStartY = 130;
        const blockPadX = 60;
        const blockW = W - blockPadX * 2;
        const blockGap = 28;
        const circR = 78;
        const circGapX = 220;
        const headerH = 70;

        let tooltip = document.querySelector('.feature-tooltip');
        if (!tooltip) {
            tooltip = document.createElement('div');
            tooltip.className = 'feature-tooltip';
            tooltip.innerHTML = '<div class="tt-name"></div><div class="tt-desc"></div>';
            document.body.appendChild(tooltip);
        }

        let featureIdx = 0;
        let curY = blockStartY;

        domains.forEach((dom) => {
            const col = domainColors[dom.key];
            const circRowH = circR * 2 + 40;
            const totalBlockH = headerH + circRowH + 20;

            svg.append('rect')
                .attr('x', blockPadX).attr('y', curY)
                .attr('width', blockW).attr('height', totalBlockH)
                .attr('rx', 26).attr('fill', col.blockBg)
                .attr('stroke', col.stroke).attr('stroke-width', 2).attr('opacity', 0.5);

            svg.append('text')
                .attr('x', blockPadX + 40).attr('y', curY + 48)
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '30px')
                .attr('font-weight', '600').attr('fill', col.labelColor)
                .text(dom.emoji + '  ' + dom.title);

            svg.append('text')
                .attr('x', blockPadX + blockW - 40).attr('y', curY + 44)
                .attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('font-weight', '500').attr('fill', col.labelColor).attr('opacity', 0.6)
                .text(dom.count + (dom.count === 1 ? ' feature' : ' features'));

            const totalCircW = dom.count * circGapX;
            const circStartX = blockPadX + (blockW - totalCircW) / 2 + circGapX / 2;
            const circCY = curY + headerH + circR + 12;

            for (let c = 0; c < dom.count; c++) {
                const f = tsFeatures[featureIdx++];
                const cx = circStartX + c * circGapX;
                const g = svg.append('g').style('cursor', 'pointer');

                g.append('circle')
                    .attr('cx', cx).attr('cy', circCY).attr('r', circR)
                    .attr('fill', col.bg).attr('stroke', col.stroke).attr('stroke-width', 3.5)
                    .attr('opacity', 0.88);

                const labelLines = f.label.split('\n');
                labelLines.forEach((line, li) => {
                    g.append('text')
                        .attr('x', cx).attr('y', circCY + (li - (labelLines.length - 1) / 2) * 26 + 7)
                        .attr('text-anchor', 'middle')
                        .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                        .attr('font-weight', '600').attr('fill', col.labelColor).text(line);
                });

                g.on('mouseenter', function () {
                    d3.select(this).select('circle')
                        .transition().duration(200)
                        .attr('r', circR + 14).attr('opacity', 1).attr('stroke-width', 5);
                    tooltip.querySelector('.tt-name').textContent = f.name;
                    tooltip.querySelector('.tt-desc').textContent = f.desc;
                    tooltip.classList.add('visible');
                })
                .on('mousemove', function (event) {
                    tooltip.style.left = (event.clientX + 16) + 'px';
                    tooltip.style.top = (event.clientY - 10) + 'px';
                })
                .on('mouseleave', function () {
                    d3.select(this).select('circle')
                        .transition().duration(200)
                        .attr('r', circR).attr('opacity', 0.88).attr('stroke-width', 3.5);
                    tooltip.classList.remove('visible');
                });
            }

            curY += totalBlockH + blockGap;
        });

        svg.append('text').attr('x', W / 2).attr('y', H - 40).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
            .attr('fill', '#5A6D62').attr('font-style', 'italic')
            .text('These 9 daily features form the raw input for the temporal models (HMM & LSTM-VAE)');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 3: Gappy Time Series + 3-step Imputation (580×480 → 1600×1200)
    //  scaleX=2.759, scaleY=2.5, fontScale≈2.63
    // ═══════════════════════════════════════════════════════════════

    function createTsCleaningViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#ts-cleaning-svg', W, H);
        svgTitle(svg, W, 'Time Series Cleaning Pipeline');
        svgSubtitle(svg, W, 'Three imputation strategies applied sequentially');

        const mx = 165, my = 200, gw = 1270, gh = 750;

        svg.append('line').attr('x1', mx).attr('y1', my + gh).attr('x2', mx + gw).attr('y2', my + gh)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 3);
        svg.append('line').attr('x1', mx).attr('y1', my).attr('x2', mx).attr('y2', my + gh)
            .attr('stroke', '#C0C8C3').attr('stroke-width', 3);

        svg.append('text').attr('x', mx + gw / 2).attr('y', my + gh + 76).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px').attr('fill', '#5A6D62').text('Days (120-day window)');
        svg.append('text').attr('x', mx - 100).attr('y', my + gh / 2).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px').attr('fill', '#5A6D62')
            .attr('transform', `rotate(-90, ${mx - 100}, ${my + gh / 2})`).text('Steps');

        const days = 40;
        let seed = 88;
        function sRand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

        const rawData = [];
        let base = 6000;
        for (let i = 0; i < days; i++) {
            base += (sRand() - 0.5) * 1200;
            base = Math.max(3000, Math.min(9000, base));
            rawData.push(base);
        }
        rawData[8] = null; rawData[9] = null;
        rawData[18] = null; rawData[19] = null; rawData[20] = null;
        rawData[21] = null; rawData[22] = null; rawData[23] = null;
        rawData[32] = null; rawData[33] = null; rawData[34] = null;
        rawData[35] = null; rawData[36] = null; rawData[37] = null;

        const xScale = d3.scaleLinear().domain([0, days - 1]).range([mx + 28, mx + gw - 28]);
        const yScale = d3.scaleLinear().domain([2000, 10000]).range([my + gh - 25, my + 25]);

        const observed = rawData.map((v, i) => ({ i, v })).filter(d => d.v !== null);
        const line = d3.line().x(d => xScale(d.i)).y(d => yScale(d.v)).curve(d3.curveMonotoneX);

        let segment = [];
        rawData.forEach((v, i) => {
            if (v !== null) { segment.push({ i, v }); }
            else {
                if (segment.length > 1) {
                    svg.append('path').attr('d', line(segment))
                        .attr('fill', 'none').attr('stroke', '#2D7A4F').attr('stroke-width', 5).attr('opacity', 0.6);
                }
                segment = [];
            }
        });
        if (segment.length > 1) {
            svg.append('path').attr('d', line(segment))
                .attr('fill', 'none').attr('stroke', '#2D7A4F').attr('stroke-width', 5).attr('opacity', 0.6);
        }

        observed.forEach(d => {
            svg.append('circle').attr('cx', xScale(d.i)).attr('cy', yScale(d.v)).attr('r', 9)
                .attr('fill', '#2D7A4F').attr('opacity', 0.7);
        });

        const gapRegions = [
            { start: 7.5, end: 9.5, color: '#FFF9C4', label: '① Short gap', labelY: my + 40 },
            { start: 17.5, end: 23.5, color: '#FFECB3', label: '② Longer gap', labelY: my + 40 },
            { start: 31.5, end: 37.5, color: '#FFCCBC', label: '③ Near-complete', labelY: my + 40 }
        ];

        gapRegions.forEach(g => {
            svg.append('rect')
                .attr('x', xScale(g.start)).attr('y', my)
                .attr('width', xScale(g.end) - xScale(g.start)).attr('height', gh)
                .attr('fill', g.color).attr('opacity', 0.4).attr('rx', 10);
            svg.append('text')
                .attr('x', (xScale(g.start) + xScale(g.end)) / 2).attr('y', g.labelY)
                .attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                .attr('font-weight', '600').attr('fill', '#5A6D62').text(g.label);
        });

        const shortStart = rawData[7], shortEnd = rawData[10];
        const shortImputed = [
            { i: 8, v: shortStart + (shortEnd - shortStart) * (1/3) },
            { i: 9, v: shortStart + (shortEnd - shortStart) * (2/3) }
        ];
        const validVals = rawData.filter(v => v !== null);
        const personalMedian = d3.median(validVals);
        const longImputed = [18, 19, 20, 21, 22, 23].map(i => ({ i, v: personalMedian }));
        const cohortMedian = 5800;
        const nearImputed = [32, 33, 34, 35, 36, 37].map(i => ({ i, v: cohortMedian }));

        function animateImputation() {
            shortImputed.forEach((d, idx) => {
                svg.append('circle')
                    .attr('cx', xScale(d.i)).attr('cy', yScale(d.v)).attr('r', 11)
                    .attr('fill', '#4CAF50').attr('opacity', 0)
                    .attr('stroke', '#2E7D32').attr('stroke-width', 2.5)
                    .transition().delay(800 + idx * 200).duration(400).attr('opacity', 0.85);
            });
            svg.append('line')
                .attr('x1', xScale(7)).attr('y1', yScale(shortStart))
                .attr('x2', xScale(7)).attr('y2', yScale(shortStart))
                .attr('stroke', '#4CAF50').attr('stroke-width', 4).attr('stroke-dasharray', '10,6')
                .attr('opacity', 0)
                .transition().delay(800).duration(600).attr('opacity', 0.6)
                .attr('x2', xScale(10)).attr('y2', yScale(shortEnd));

            longImputed.forEach((d, idx) => {
                svg.append('circle')
                    .attr('cx', xScale(d.i)).attr('cy', yScale(d.v)).attr('r', 11)
                    .attr('fill', '#FF9800').attr('opacity', 0)
                    .attr('stroke', '#E65100').attr('stroke-width', 2.5)
                    .transition().delay(2000 + idx * 150).duration(400).attr('opacity', 0.85);
            });
            svg.append('line')
                .attr('x1', xScale(17.5)).attr('y1', yScale(personalMedian))
                .attr('x2', xScale(23.5)).attr('y2', yScale(personalMedian))
                .attr('stroke', '#FF9800').attr('stroke-width', 4).attr('stroke-dasharray', '14,6')
                .attr('opacity', 0).transition().delay(2000).duration(500).attr('opacity', 0.6);

            svg.append('text')
                .attr('x', xScale(20.5)).attr('y', yScale(personalMedian) - 24)
                .attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                .attr('fill', '#E65100').attr('font-weight', '600')
                .attr('opacity', 0).text('personal median')
                .transition().delay(2200).duration(400).attr('opacity', 0.8);

            nearImputed.forEach((d, idx) => {
                svg.append('circle')
                    .attr('cx', xScale(d.i)).attr('cy', yScale(d.v)).attr('r', 11)
                    .attr('fill', '#E57373').attr('opacity', 0)
                    .attr('stroke', '#C62828').attr('stroke-width', 2.5)
                    .transition().delay(3200 + idx * 150).duration(400).attr('opacity', 0.85);
            });
            svg.append('line')
                .attr('x1', xScale(31.5)).attr('y1', yScale(cohortMedian))
                .attr('x2', xScale(37.5)).attr('y2', yScale(cohortMedian))
                .attr('stroke', '#E57373').attr('stroke-width', 4).attr('stroke-dasharray', '14,6')
                .attr('opacity', 0).transition().delay(3200).duration(500).attr('opacity', 0.6);

            svg.append('text')
                .attr('x', xScale(34.5)).attr('y', yScale(cohortMedian) - 24)
                .attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '20px')
                .attr('fill', '#C62828').attr('font-weight', '600')
                .attr('opacity', 0).text('cohort median')
                .transition().delay(3400).duration(400).attr('opacity', 0.8);
        }
        setTimeout(animateImputation, 500);

        const ly = H - 70;
        const items = [
            { color: '#4CAF50', label: '① Interpolation' },
            { color: '#FF9800', label: '② Personal Median' },
            { color: '#E57373', label: '③ Cohort Median' }
        ];
        items.forEach((it, i) => {
            const lx = 300 + i * 380;
            svg.append('circle').attr('cx', lx).attr('cy', ly).attr('r', 10).attr('fill', it.color).attr('opacity', 0.85);
            svg.append('text').attr('x', lx + 20).attr('y', ly + 8)
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A6D62').text(it.label);
        });
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 4: Missingness Flags (560×480 → 1600×1200)
    //  scaleX=2.857, scaleY=2.5, fontScale≈2.68
    // ═══════════════════════════════════════════════════════════════

    function createMissFlagsViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#miss-flags-svg', W, H);
        svgTitle(svg, W, 'Missingness as Data');
        svgSubtitle(svg, W, 'Binary flags preserve the pattern of when devices were worn');

        const mx = 140, startY = 200, colW = 54, rowH = 56;
        const days = 20;
        const features = ['Heart Rate', 'Steps', 'Sleep'];

        let seed = 33;
        function sRand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

        const missingness = {};
        features.forEach(f => {
            missingness[f] = [];
            for (let d = 0; d < days; d++) missingness[f].push(sRand() > 0.7 ? 1 : 0);
        });

        const composite = [];
        for (let d = 0; d < days; d++) composite.push(features.some(f => missingness[f][d] === 1) ? 1 : 0);

        for (let d = 0; d < days; d++) {
            svg.append('text')
                .attr('x', mx + 280 + d * colW + colW / 2).attr('y', startY - 10)
                .attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '18px')
                .attr('fill', '#5A6D62').text('D' + (d + 1));
        }

        const allRows = [...features, 'Composite'];
        allRows.forEach((f, ri) => {
            const y = startY + ri * (rowH + 16);

            svg.append('text')
                .attr('x', mx + 270).attr('y', y + rowH / 2 + 8).attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                .attr('font-weight', ri === 3 ? '700' : '500')
                .attr('fill', ri === 3 ? '#1B4332' : '#5A6D62').text(f);

            for (let d = 0; d < days; d++) {
                const isMissing = ri < 3 ? missingness[allRows[ri]][d] : composite[d];

                svg.append('rect')
                    .attr('x', mx + 280 + d * colW + 2).attr('y', y)
                    .attr('width', colW - 4).attr('height', rowH)
                    .attr('rx', 8)
                    .attr('fill', isMissing ? '#E57373' : '#E8F5EC')
                    .attr('opacity', 0)
                    .attr('stroke', isMissing ? '#C62828' : '#A8D6B2')
                    .attr('stroke-width', 1.5)
                    .transition().delay(ri * 200 + d * 30).duration(300)
                    .attr('opacity', isMissing ? 0.65 : 0.5);

                svg.append('text')
                    .attr('x', mx + 280 + d * colW + colW / 2).attr('y', y + rowH / 2 + 10)
                    .attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px')
                    .attr('font-weight', '600')
                    .attr('fill', isMissing ? '#C62828' : '#2D7A4F')
                    .attr('opacity', 0).text(isMissing ? '1' : '0')
                    .transition().delay(ri * 200 + d * 30 + 100).duration(200).attr('opacity', 1);
            }
        });

        const sepY = startY + 3 * (rowH + 16) - 12;
        svg.append('line')
            .attr('x1', mx + 30).attr('y1', sepY).attr('x2', mx + 280 + days * colW).attr('y2', sepY)
            .attr('stroke', '#1B4332').attr('stroke-width', 2.5).attr('stroke-dasharray', '8,5');

        const ly = startY + 4 * (rowH + 16) + 100;
        svg.append('rect').attr('x', 400).attr('y', ly - 16).attr('width', 36).attr('height', 32).attr('rx', 8)
            .attr('fill', '#E57373').attr('opacity', 0.65);
        svg.append('text').attr('x', 446).attr('y', ly + 10)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A6D62').text('Missing (flag = 1)');

        svg.append('rect').attr('x', 820).attr('y', ly - 16).attr('width', 36).attr('height', 32).attr('rx', 8)
            .attr('fill', '#E8F5EC').attr('stroke', '#A8D6B2').attr('stroke-width', 1.5);
        svg.append('text').attr('x', 866).attr('y', ly + 10)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '22px').attr('fill', '#5A6D62').text('Valid (flag = 0)');

        svg.append('text').attr('x', W / 2).attr('y', ly + 80).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px').attr('font-style', 'italic')
            .attr('fill', '#5A6D62').text('Missingness patterns are retained as analytic variables, not erased by imputation');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 5: Funnel Diagram (540×520 → 1600×1200)
    //  scaleX=2.963, scaleY=2.308, fontScale≈2.64
    // ═══════════════════════════════════════════════════════════════

    function createFunnelViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#funnel-svg', W, H);
        svgTitle(svg, W, 'Time Series Analytic Sample');
        svgSubtitle(svg, W, 'Filtering steps narrow to 937 case individuals');

        const stages = [
            { label: 'All of Us Fitbit Users', n: '~230,000', width: 0.90, color: '#C8E6C9' },
            { label: 'Has depression dx + Fitbit data', n: '4,419', width: 0.72, color: '#A5D6A7' },
            { label: 'Passes exclusion criteria', n: '3,100', width: 0.58, color: '#81C784' },
            { label: 'Meets data-quality thresholds', n: '1,200', width: 0.44, color: '#66BB6A' },
            { label: 'After plausibility + imputation', n: '937', width: 0.30, color: '#43A047' }
        ];

        const funnelTop = 180, funnelH = 740;
        const stageH = funnelH / stages.length;
        const maxW = W - 260;

        stages.forEach((s, i) => {
            const y = funnelTop + i * stageH;
            const w = s.width * maxW;
            const xOff = (W - w) / 2;
            const nextW = (i < stages.length - 1) ? stages[i + 1].width * maxW : w * 0.8;
            const nextXOff = (W - nextW) / 2;

            svg.append('polygon')
                .attr('points', [
                    `${xOff},${y}`, `${xOff + w},${y}`,
                    `${nextXOff + nextW},${y + stageH}`, `${nextXOff},${y + stageH}`
                ].join(' '))
                .attr('fill', s.color).attr('opacity', 0)
                .attr('stroke', '#2E7D32').attr('stroke-width', 2.5).attr('stroke-opacity', 0.3)
                .transition().delay(i * 300).duration(500).attr('opacity', 0.75);

            svg.append('text')
                .attr('x', W / 2).attr('y', y + stageH / 2 - 8).attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px')
                .attr('font-weight', '500').attr('fill', '#1B4332')
                .attr('opacity', 0).text(s.label)
                .transition().delay(i * 300 + 200).duration(400).attr('opacity', 1);

            svg.append('text')
                .attr('x', W / 2).attr('y', y + stageH / 2 + 32).attr('text-anchor', 'middle')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '40px')
                .attr('font-weight', '700').attr('fill', '#1B4332')
                .attr('opacity', 0).text('n = ' + s.n)
                .transition().delay(i * 300 + 300).duration(400).attr('opacity', 1);
        });

        svg.append('text').attr('x', W / 2).attr('y', H - 100).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '26px').attr('font-style', 'italic')
            .attr('fill', '#5A6D62').text('No PSM needed — temporal models operate at the individual level');

        svg.append('text').attr('x', W / 2).attr('y', H - 58).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '24px')
            .attr('fill', '#5A6D62').text('937 cases  >  588 in aggregated analysis');
    }

    // ═══════════════════════════════════════════════════════════════
    //  VIZ 6: Transition — Summary (520×460 → 1600×1200)
    //  scaleX=3.077, scaleY=2.609, fontScale≈2.84
    // ═══════════════════════════════════════════════════════════════

    function createTransitionViz() {
        const W = 1600, H = 1200;
        const svg = svgSetup('#transition-svg', W, H);

        svg.append('text').attr('x', W / 2).attr('y', 310).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '170px')
            .attr('font-weight', '700').attr('fill', '#2D7A4F').attr('opacity', 0.15).text('?');

        const stats = [
            { label: 'Datasets', value: '2', y: 420 },
            { label: 'Summary Features', value: '15', y: 550 },
            { label: 'Daily Features', value: '9', y: 680 },
            { label: 'Individuals', value: '937', y: 810 }
        ];

        stats.forEach((s, i) => {
            svg.append('text')
                .attr('x', W / 2 - 30).attr('y', s.y).attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', '30px')
                .attr('fill', '#5A6D62').attr('opacity', 0).text(s.label)
                .transition().delay(i * 400).duration(500).attr('opacity', 1);

            svg.append('text')
                .attr('x', W / 2 + 30).attr('y', s.y).attr('text-anchor', 'start')
                .attr('font-family', "'Playfair Display', serif").attr('font-size', '60px')
                .attr('font-weight', '700').attr('fill', '#1B4332').attr('opacity', 0)
                .text(s.value)
                .transition().delay(i * 400 + 200).duration(500).attr('opacity', 1);
        });

        svg.append('text').attr('x', W / 2).attr('y', 1000).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '28px').attr('font-style', 'italic')
            .attr('fill', '#5A6D62').attr('opacity', 0)
            .text('Does any of this actually separate depressed from healthy?')
            .transition().delay(1800).duration(600).attr('opacity', 1);

        svg.append('text').attr('x', W / 2).attr('y', 1060).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '28px')
            .attr('font-weight', '600').attr('fill', '#2D7A4F').attr('opacity', 0)
            .text('→ Next: Comparing Healthy vs. Depressed')
            .transition().delay(2200).duration(600).attr('opacity', 1);
    }

    // ─── Initialize ──────────────────────────────────────────────

    window.addEventListener('DOMContentLoaded', () => {
        setupNavClicks();
        createAggFeaturesViz();
        createTsFeaturesViz();
        createTsCleaningViz();
        createMissFlagsViz();
        createFunnelViz();
        createTransitionViz();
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
