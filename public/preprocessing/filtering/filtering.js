/* ===================================================================
   Preliminary Subject Filtering — Chapter JS
   Scroll-triggered viz: exclusion dots, inclusion circle, blocks, window
   =================================================================== */
(function () {
    'use strict';

    const TRIGGER_OFFSET_RATIO = 0.6;

    // ─── Data ────────────────────────────────────────────────────────

    const EXCLUSIONS = [
        { category: 'Manic / Schizophrenic', name: 'Bipolar Disorder', code: 'SNOMED 13746004' },
        { category: 'Manic / Schizophrenic', name: 'Bipolar Disorder — Current Episode Depression', code: 'SNOMED 767631007' },
        { category: 'Manic / Schizophrenic', name: 'Bipolar Disorder in Remission', code: 'SNOMED 85248005' },
        { category: 'Manic / Schizophrenic', name: 'Psychotic Disorder', code: 'SNOMED 69322001' },
        { category: 'Manic / Schizophrenic', name: 'Schizoaffective Disorder (Depressive)', code: 'SNOMED 72670001' },
        { category: 'Drug-Related', name: 'Drug-Related Disorder', code: 'SNOMED 191416008' },
        { category: 'Drug-Related', name: 'Substance Abuse', code: 'SNOMED 66214007' },
        { category: 'Drug-Related', name: 'Misuses Drugs', code: 'SNOMED 428659002' },
        { category: 'Drug-Related', name: 'Hallucinosis Caused by Drug', code: 'SNOMED 28368009' },
        { category: 'Drug-Related', name: 'Drug-Induced Anaphylaxis', code: 'SNOMED 241947002' },
        { category: 'Neurodegenerative / Physiological', name: "Alzheimer's Disease", code: 'SNOMED 26929004' },
        { category: 'Neurodegenerative / Physiological', name: "Parkinson's Disease", code: 'SNOMED 49049000' },
        { category: 'Neurodegenerative / Physiological', name: 'Parkinsonism', code: 'SNOMED 32798002' },
        { category: 'Neurodegenerative / Physiological', name: 'PTSD', code: 'SNOMED 47505003' },
        { category: 'Neurodegenerative / Physiological', name: 'Pregnancy', code: 'SNOMED 77386006' }
    ];

    const INCLUSIONS = [
        { name: 'Depressive Disorder', code: 'SNOMED 35489007' },
        { name: 'Single Episode Major Depression', code: 'SNOMED 36923009' },
        { name: 'Dysthymia', code: 'SNOMED 78667006' },
        { name: 'Recurrent Major Depression', code: 'SNOMED 66344007' },
        { name: 'Recurrent Major Depressive Episode — Mild', code: 'SNOMED 191610000' },
        { name: 'Recurrent Major Depressive Episode — Moderate', code: 'SNOMED 191611001' },
        { name: 'Persistent Depressive Disorder', code: 'SNOMED 1153575004' }
    ];

    // ─── Tooltip ─────────────────────────────────────────────────────

    let tooltip;

    function createTooltip() {
        tooltip = document.createElement('div');
        tooltip.className = 'viz-tooltip';
        document.body.appendChild(tooltip);
    }

    function showTooltip(evt, html) {
        tooltip.innerHTML = html;
        tooltip.classList.add('visible');
        const x = evt.clientX + 14;
        const y = evt.clientY - 10;
        tooltip.style.left = x + 'px';
        tooltip.style.top = y + 'px';
    }

    function hideTooltip() {
        tooltip.classList.remove('visible');
    }

    // ─── Elements Cache ──────────────────────────────────────────────

    function getElements() {
        return {
            section1: document.getElementById('section1'),
            section2: document.getElementById('section2'),
            section3: document.getElementById('section3'),
            section4: document.getElementById('section4'),
            vizNav:   document.getElementById('section-0'),
            viz1:     document.getElementById('section-1'),
            viz2:     document.getElementById('section-2'),
            viz3:     document.getElementById('section-3'),
            viz4:     document.getElementById('section-4'),
            progressFill: document.querySelector('.progress-bar-fill'),
            chapterTitle: document.getElementById('header-chapter-title')
        };
    }

    function showViz(el) { if (el) el.style.visibility = 'visible'; }
    function hideViz(el) { if (el) el.style.visibility = 'hidden'; }

    // ─── Scroll & Reveal ─────────────────────────────────────────────

    let blocksAnimated = false;

    function scrollAndReveal() {
        const els = getElements();
        if (!els.section1) return;

        const scrollTop = window.scrollY;
        const m = window.innerHeight * TRIGGER_OFFSET_RATIO;

        const s1 = els.section1.offsetTop;
        const s2 = els.section2 ? els.section2.offsetTop : Infinity;
        const s3 = els.section3 ? els.section3.offsetTop : Infinity;
        const s4 = els.section4 ? els.section4.offsetTop : Infinity;

        // Transition for section3: first half shows grey blocks, second half shows colored
        const s3Mid = s3 + (s4 - s3) * 0.45;

        const allViz = [els.viz1, els.viz2, els.viz3, els.viz4];
        const hideAll = () => allViz.forEach(v => hideViz(v));

        if (scrollTop <= s1 - m) {
            // Intro
            showViz(els.vizNav);
            hideAll();
            if (els.chapterTitle) els.chapterTitle.classList.remove('visible');
        } else if (scrollTop <= s2 - m) {
            // Section 1: Exclusion
            hideViz(els.vizNav);
            hideAll();
            showViz(els.viz1);
            if (els.chapterTitle) els.chapterTitle.classList.add('visible');
        } else if (scrollTop <= s3 - m) {
            // Section 2: Inclusion
            hideViz(els.vizNav);
            hideAll();
            showViz(els.viz2);
        } else if (scrollTop <= s3Mid - m) {
            // Section 3 first half: grey blocks
            hideViz(els.vizNav);
            hideAll();
            showViz(els.viz3);
            blocksAnimated = false;
            resetBlocks();
        } else if (scrollTop <= s4 - m) {
            // Section 3 second half: animate blocks
            hideViz(els.vizNav);
            hideAll();
            showViz(els.viz3);
            if (!blocksAnimated) {
                animateBlocks();
                blocksAnimated = true;
            }
        } else {
            // Section 4: Observation window
            hideViz(els.vizNav);
            hideAll();
            showViz(els.viz4);
            blocksAnimated = false;
        }
    }

    function updateProgressBar() {
        const els = getElements();
        if (!els.section1 || !els.progressFill) return;

        const s1 = els.section1.offsetTop;
        const lastSection = els.section4 || els.section3 || els.section2 || els.section1;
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
        const mapping = { 'nav-one': 'section1', 'nav-two': 'section3', 'nav-three': 'section4' };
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
    //  VISUALIZATION 1: Exclusion Criteria (3 rows by category)
    //  Original 520×440 → 1600×1200
    //  scaleX ≈ 3.077, scaleY ≈ 2.727, fontScale ≈ 2.90
    // ═══════════════════════════════════════════════════════════════════

    let exclusionDots = [];
    let exclusionPositions = [];
    let exclusionCycleInterval = null;

    function createExclusionViz() {
        const W = 1600, H = 1200;
        const svg = d3.select('#exclusion-svg')
            .attr('viewBox', `0 0 ${W} ${H}`)
            .attr('preserveAspectRatio', 'xMidYMid meet');
        svg.selectAll('*').remove();

        // Background
        svg.append('rect').attr('width', W).attr('height', H).attr('rx', 46).attr('fill', '#F8FBF9');

        // Title
        svg.append('text').attr('x', W / 2).attr('y', 82).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '49px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text('Exclusion Criteria');

        const categoryColors = {
            'Manic / Schizophrenic': '#E57373',
            'Drug-Related': '#FFB74D',
            'Neurodegenerative / Physiological': '#BA68C8'
        };

        const categoryLabels = {
            'Manic / Schizophrenic': 'Manic / Schizophrenic',
            'Drug-Related': 'Drug-Related',
            'Neurodegenerative / Physiological': 'Neurodegenerative / Physiological'
        };

        // Group exclusions by category
        const grouped = {};
        const catOrder = ['Manic / Schizophrenic', 'Drug-Related', 'Neurodegenerative / Physiological'];
        catOrder.forEach(cat => { grouped[cat] = []; });
        EXCLUSIONS.forEach(exc => { grouped[exc.category].push(exc); });

        const dotRadius = 52;
        const rowHeight = 273;
        const startY = 150;
        const labelW = 400;
        const padRight = 62;
        const circleAreaLeft = labelW + 31;
        const circleAreaW = W - circleAreaLeft - padRight;

        exclusionPositions = [];
        exclusionDots = [];

        catOrder.forEach((cat, rowIdx) => {
            const items = grouped[cat];
            const rowCenterY = startY + rowIdx * rowHeight + 109;
            const color = categoryColors[cat];

            // Row label on the LEFT
            const labelLines = categoryLabels[cat].split(' / ');
            if (labelLines.length > 1) {
                svg.append('text')
                    .attr('x', labelW - 12).attr('y', rowCenterY - 16)
                    .attr('text-anchor', 'end')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '28px')
                    .attr('font-weight', '600').attr('fill', color)
                    .text(labelLines[0] + ' /');
                svg.append('text')
                    .attr('x', labelW - 12).attr('y', rowCenterY + 22)
                    .attr('text-anchor', 'end')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '28px')
                    .attr('font-weight', '600').attr('fill', color)
                    .text(labelLines[1]);
            } else {
                svg.append('text')
                    .attr('x', labelW - 12).attr('y', rowCenterY + 8)
                    .attr('text-anchor', 'end')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '28px')
                    .attr('font-weight', '600').attr('fill', color)
                    .text(categoryLabels[cat]);
            }

            // Equally space circles in the row
            const spacing = circleAreaW / (items.length + 1);

            items.forEach((exc, colIdx) => {
                const x = circleAreaLeft + spacing * (colIdx + 1);
                const y = rowCenterY;

                exclusionPositions.push({ x, y, ...exc });

                const g = svg.append('g').attr('class', 'exc-dot').attr('opacity', 0);

                g.append('circle')
                    .attr('cx', x).attr('cy', y).attr('r', dotRadius)
                    .attr('fill', color).attr('opacity', 0.72)
                    .attr('stroke', '#fff').attr('stroke-width', 4.4)
                    .attr('cursor', 'pointer');

                g.append('text')
                    .attr('x', x).attr('y', y + 3)
                    .attr('text-anchor', 'middle').attr('dominant-baseline', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', '32px')
                    .attr('font-weight', '700').attr('fill', '#fff')
                    .attr('pointer-events', 'none')
                    .text('✕');

                // Hover events
                g.on('mouseenter', function (event) {
                    d3.select(this).raise();
                    d3.select(this).select('circle')
                        .transition().duration(150)
                        .attr('r', dotRadius + 17).attr('opacity', 1);
                    showTooltip(event,
                        `<div class="tooltip-category">${exc.category}</div>` +
                        `<div class="tooltip-name">${exc.name}</div>` +
                        `<div class="tooltip-code">${exc.code}</div>`
                    );
                })
                .on('mousemove', function (event) {
                    showTooltip(event,
                        `<div class="tooltip-category">${exc.category}</div>` +
                        `<div class="tooltip-name">${exc.name}</div>` +
                        `<div class="tooltip-code">${exc.code}</div>`
                    );
                })
                .on('mouseleave', function () {
                    d3.select(this).select('circle')
                        .transition().duration(150)
                        .attr('r', dotRadius).attr('opacity', 0.72);
                    hideTooltip();
                });

                exclusionDots.push(g);
            });
        });

        // Animate in one at a time (staggered pop-up)
        exclusionDots.forEach((g, i) => {
            g.transition()
                .delay(i * 200)
                .duration(350)
                .attr('opacity', 1);
        });

        // After all appear, cycle highlight every 3 seconds
        let highlightIdx = 0;
        const totalAnimTime = EXCLUSIONS.length * 200 + 600;

        if (exclusionCycleInterval) clearInterval(exclusionCycleInterval);

        setTimeout(() => {
            exclusionCycleInterval = setInterval(() => {
                // De-highlight all
                exclusionDots.forEach(g => {
                    g.select('circle')
                        .transition().duration(300)
                        .attr('r', dotRadius).attr('opacity', 0.72)
                        .attr('stroke-width', 4.4);
                });
                svg.selectAll('.cycle-label').remove();

                // Highlight current
                const current = exclusionPositions[highlightIdx];
                const currentDot = exclusionDots[highlightIdx];
                currentDot.raise();
                currentDot.select('circle')
                    .transition().duration(300)
                    .attr('r', dotRadius + 23).attr('opacity', 1)
                    .attr('stroke-width', 7);

                // Floating label
                const labelY = current.y - dotRadius - 33;
                svg.append('text')
                    .attr('class', 'cycle-label')
                    .attr('x', current.x)
                    .attr('y', labelY)
                    .attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif")
                    .attr('font-size', '26px')
                    .attr('font-weight', '600')
                    .attr('fill', categoryColors[current.category])
                    .attr('opacity', 0)
                    .text(current.name)
                    .transition().duration(300).attr('opacity', 1);

                highlightIdx = (highlightIdx + 1) % EXCLUSIONS.length;
            }, 3000);
        }, totalAnimTime);

        // Build the summary toggle
        buildExclusionSummary();
    }

    function buildExclusionSummary() {
        const container = document.getElementById('summary-content');
        if (!container) return;

        const categoryColors = {
            'Manic / Schizophrenic': '#E57373',
            'Drug-Related': '#FFB74D',
            'Neurodegenerative / Physiological': '#BA68C8'
        };

        const grouped = {};
        EXCLUSIONS.forEach(exc => {
            if (!grouped[exc.category]) grouped[exc.category] = [];
            grouped[exc.category].push(exc);
        });

        let html = '';
        Object.entries(grouped).forEach(([cat, items]) => {
            html += `<div class="summary-cat">`;
            html += `<h5 style="color:${categoryColors[cat]}">${cat}</h5>`;
            html += `<ul>`;
            items.forEach(item => {
                html += `<li>${item.name} <span class="summary-code">${item.code}</span></li>`;
            });
            html += `</ul></div>`;
        });
        container.innerHTML = html;

        const btn = document.getElementById('summary-toggle');
        if (btn) {
            btn.addEventListener('click', () => {
                const isHidden = container.style.display === 'none' || container.style.display === '';
                container.style.display = isHidden ? 'flex' : 'none';
                btn.textContent = isHidden ? 'Hide Summary' : 'View Summary';
            });
        }
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VISUALIZATION 2: Inclusion Criteria (table)
    //  Non-SVG — HTML table sized by CSS, no changes needed
    // ═══════════════════════════════════════════════════════════════════

    function createInclusionViz() {
        const container = document.getElementById('inclusion-table-container');
        if (!container) return;

        let html = `
            <div class="inclusion-table-wrapper">
                <h3 class="table-title">Inclusion Criteria — Depression</h3>
                <p class="table-subtitle">Conditions used to define the depression case group</p>
                <table class="inclusion-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Condition</th>
                            <th>Code</th>
                        </tr>
                    </thead>
                    <tbody>`;

        INCLUSIONS.forEach((inc, i) => {
            html += `
                        <tr>
                            <td class="row-num">${i + 1}</td>
                            <td class="row-name">${inc.name}</td>
                            <td class="row-code">${inc.code}</td>
                        </tr>`;
        });

        html += `
                    </tbody>
                </table>
            </div>`;

        container.innerHTML = html;
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VISUALIZATION 3: Valid Days Blocks
    //  Original 520×500 → 1600×1200
    //  scaleX ≈ 3.077, scaleY = 2.4, fontScale ≈ 2.74
    // ═══════════════════════════════════════════════════════════════════

    const CASE_COUNT = 120, CONTROL_COUNT = 120;
    const CASE_VALID = 30, CONTROL_VALID = 60;

    function createBlocksViz() {
        const W = 1600, H = 1200;
        const svg = d3.select('#blocks-svg')
            .attr('viewBox', `0 0 ${W} ${H}`)
            .attr('preserveAspectRatio', 'xMidYMid meet');
        svg.selectAll('*').remove();

        svg.append('rect').attr('width', W).attr('height', H).attr('rx', 44).attr('fill', '#F8FBF9');

        svg.append('text').attr('x', W / 2).attr('y', 77).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '47px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text('Valid Day Requirements');

        // Cases section
        const caseStartY = 144;
        svg.append('text').attr('x', 92).attr('y', caseStartY)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '36px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text('Cases (Depression)');

        svg.append('text').attr('x', 92).attr('y', caseStartY + 38)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '27px')
            .attr('fill', '#5A6D62').text('120 days shown — need ≥ 30 valid');

        drawBlocks(svg, 92, caseStartY + 72, CASE_COUNT, 'case');

        // Controls section
        const controlStartY = 696;
        svg.append('text').attr('x', 92).attr('y', controlStartY)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '36px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text('Controls (Healthy)');

        svg.append('text').attr('x', 92).attr('y', controlStartY + 38)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '27px')
            .attr('fill', '#5A6D62').text('120 days shown — need ≥ 60 valid');

        drawBlocks(svg, 92, controlStartY + 72, CONTROL_COUNT, 'control');
    }

    function drawBlocks(svg, startX, startY, count, prefix) {
        const cols = 15;
        const blockW = 86, blockH = 48, gap = 6;

        for (let i = 0; i < count; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            svg.append('rect')
                .attr('class', `block-${prefix}`)
                .attr('x', startX + col * (blockW + gap))
                .attr('y', startY + row * (blockH + gap))
                .attr('width', blockW)
                .attr('height', blockH)
                .attr('rx', 8)
                .attr('fill', '#D6DDD9')
                .attr('stroke', '#C0C8C3')
                .attr('stroke-width', 1.4);
        }
    }

    function animateBlocks() {
        // Animate case blocks: first 30 → green
        d3.selectAll('.block-case').each(function (d, i) {
            if (i < CASE_VALID) {
                d3.select(this).transition()
                    .delay(i * 20)
                    .duration(300)
                    .attr('fill', '#66BB6A')
                    .attr('stroke', '#43A047');
            }
        });

        // Animate control blocks: first 60 → blue
        d3.selectAll('.block-control').each(function (d, i) {
            if (i < CONTROL_VALID) {
                d3.select(this).transition()
                    .delay(i * 15)
                    .duration(300)
                    .attr('fill', '#64B5F6')
                    .attr('stroke', '#42A5F5');
            }
        });
    }

    function resetBlocks() {
        d3.selectAll('.block-case, .block-control')
            .attr('fill', '#D6DDD9')
            .attr('stroke', '#C0C8C3');
    }

    // ═══════════════════════════════════════════════════════════════════
    //  VISUALIZATION 4: Observation Window
    //  Original 540×480 → 1600×1200
    //  scaleX ≈ 2.963, scaleY = 2.5, fontScale ≈ 2.73
    // ═══════════════════════════════════════════════════════════════════

    function createWindowViz() {
        const W = 1600, H = 1200;
        const svg = d3.select('#window-svg')
            .attr('viewBox', `0 0 ${W} ${H}`)
            .attr('preserveAspectRatio', 'xMidYMid meet');
        svg.selectAll('*').remove();

        svg.append('rect').attr('width', W).attr('height', H).attr('rx', 44).attr('fill', '#F8FBF9');

        svg.append('text').attr('x', W / 2).attr('y', 85).attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', serif").attr('font-size', '46px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text('How Long is Enough?');

        svg.append('text').attr('x', W / 2).attr('y', 135).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '30px')
            .attr('fill', '#5A6D62').text('4-month observation window around diagnosis');

        // Timeline
        const tlY = 400;
        const tlLeft = 178, tlRight = W - 178;
        const tlWidth = tlRight - tlLeft;
        const diagnosisX = tlLeft + tlWidth * 0.75; // 3 months before = 75% of span

        // Full timeline bar
        svg.append('rect')
            .attr('x', tlLeft).attr('y', tlY - 30)
            .attr('width', tlWidth).attr('height', 60)
            .attr('rx', 11).attr('fill', '#E8F0EB');

        // Pre-diagnosis (3 months)
        svg.append('rect')
            .attr('x', tlLeft).attr('y', tlY - 30)
            .attr('width', diagnosisX - tlLeft).attr('height', 60)
            .attr('rx', 11).attr('fill', 'rgba(76, 175, 80, 0.2)')
            .attr('stroke', '#4CAF50').attr('stroke-width', 3);

        // Post-diagnosis (1 month)
        svg.append('rect')
            .attr('x', diagnosisX).attr('y', tlY - 30)
            .attr('width', tlRight - diagnosisX).attr('height', 60)
            .attr('rx', 11).attr('fill', 'rgba(229, 115, 115, 0.2)')
            .attr('stroke', '#E57373').attr('stroke-width', 3);

        // Diagnosis marker
        svg.append('line')
            .attr('x1', diagnosisX).attr('y1', tlY - 75)
            .attr('x2', diagnosisX).attr('y2', tlY + 75)
            .attr('stroke', '#1B4332').attr('stroke-width', 7)
            .attr('stroke-dasharray', '11,8');

        svg.append('text').attr('x', diagnosisX).attr('y', tlY - 95).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '30px')
            .attr('font-weight', '700').attr('fill', '#1B4332').text('Diagnosis');

        // Labels
        const preCenter = tlLeft + (diagnosisX - tlLeft) / 2;
        const postCenter = diagnosisX + (tlRight - diagnosisX) / 2;

        svg.append('text').attr('x', preCenter).attr('y', tlY + 10).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '33px')
            .attr('font-weight', '600').attr('fill', '#2D7A4F').text('3 months before');

        svg.append('text').attr('x', postCenter).attr('y', tlY + 10).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '33px')
            .attr('font-weight', '600').attr('fill', '#C62828').text('1 month after');

        // Annotation boxes
        const boxY1 = 550;

        // Pre-diagnosis box
        const preBoxW = 593, preBoxH = 250;
        const preBoxX = preCenter - preBoxW / 2;
        svg.append('rect')
            .attr('x', preBoxX).attr('y', boxY1).attr('width', preBoxW).attr('height', preBoxH)
            .attr('rx', 27).attr('fill', '#E8F5EC').attr('stroke', '#A8D6B2').attr('stroke-width', 3);

        svg.append('text').attr('x', preCenter).attr('y', boxY1 + 55).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '30px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text('Prodromal Period');

        wrapText(svg, preCenter, boxY1 + 100,
            'Behavioral buildup before depression is clinically recognized.',
            preBoxW - 71, '#5A6D62', '26px');

        // Post-diagnosis box
        const postBoxW = 504, postBoxH = 250;
        const postBoxX = postCenter - postBoxW / 2;
        svg.append('rect')
            .attr('x', postBoxX).attr('y', boxY1).attr('width', postBoxW).attr('height', postBoxH)
            .attr('rx', 27).attr('fill', '#FDECEA').attr('stroke', '#E4A5B2').attr('stroke-width', 3);

        svg.append('text').attr('x', postCenter).attr('y', boxY1 + 55).attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '30px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text('Acute Phase');

        wrapText(svg, postCenter, boxY1 + 100,
            'Before medications take effect (SSRIs need 2–4 weeks).',
            postBoxW - 71, '#5A6D62', '26px');

        // Controls section
        const ctrlY = 900;
        svg.append('line')
            .attr('x1', 119).attr('y1', ctrlY - 50).attr('x2', W - 119).attr('y2', ctrlY - 50)
            .attr('stroke', '#D6DDD9').attr('stroke-width', 3);

        svg.append('text').attr('x', W / 2).attr('y', ctrlY)
            .attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '35px')
            .attr('font-weight', '600').attr('fill', '#1B4332').text('For Controls');

        svg.append('text').attr('x', W / 2).attr('y', ctrlY + 50)
            .attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '30px')
            .attr('fill', '#5A6D62').text('Randomly sampled 4-month window from available data');

        // Random window illustration
        const cBarY = ctrlY + 100;
        const cBarW = tlWidth * 0.85;
        const cBarX = (W - cBarW) / 2;

        svg.append('rect')
            .attr('x', cBarX).attr('y', cBarY).attr('width', cBarW).attr('height', 45)
            .attr('rx', 11).attr('fill', '#E8F0EB');

        // Random sample window (animated)
        const sampleW = cBarW * (4 / 12); // 4 months out of ~12
        const windowGroup = svg.append('g');

        function animateWindow() {
            const maxOffset = cBarW - sampleW;
            const randomX = cBarX + Math.random() * maxOffset;

            windowGroup.selectAll('rect').remove();
            windowGroup.append('rect')
                .attr('x', randomX).attr('y', cBarY).attr('width', sampleW).attr('height', 45)
                .attr('rx', 11).attr('fill', 'rgba(100, 181, 246, 0.35)')
                .attr('stroke', '#42A5F5').attr('stroke-width', 4)
                .attr('opacity', 0)
                .transition().duration(400).attr('opacity', 1)
                .transition().duration(2500)
                .transition().duration(400).attr('opacity', 0)
                .on('end', animateWindow);
        }

        animateWindow();

        svg.append('text').attr('x', cBarX).attr('y', cBarY + 85)
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '25px')
            .attr('fill', '#5A6D62').text('Available data');

        svg.append('text').attr('x', cBarX + cBarW).attr('y', cBarY + 85)
            .attr('text-anchor', 'end')
            .attr('font-family', "'Inter', sans-serif").attr('font-size', '25px')
            .attr('fill', '#42A5F5').text('← Random 4-month sample');
    }

    // Text wrapping helper (used by VIZ 4 — line height scaled for 1600×1200)
    function wrapText(svg, x, y, text, maxWidth, fill, fontSize) {
        const words = text.split(' ');
        let line = '';
        let lineNum = 0;
        const lineHeight = 35;

        words.forEach(word => {
            const test = line + word + ' ';
            // Rough estimate: ~6px per char at 10px font
            const charW = parseFloat(fontSize) * 0.55;
            if (test.length * charW > maxWidth && line) {
                svg.append('text').attr('x', x).attr('y', y + lineNum * lineHeight)
                    .attr('text-anchor', 'middle')
                    .attr('font-family', "'Inter', sans-serif").attr('font-size', fontSize)
                    .attr('fill', fill).text(line.trim());
                line = word + ' ';
                lineNum++;
            } else {
                line = test;
            }
        });
        if (line.trim()) {
            svg.append('text').attr('x', x).attr('y', y + lineNum * lineHeight)
                .attr('text-anchor', 'middle')
                .attr('font-family', "'Inter', sans-serif").attr('font-size', fontSize)
                .attr('fill', fill).text(line.trim());
        }
    }

    // ─── Initialize ──────────────────────────────────────────────────

    window.addEventListener('DOMContentLoaded', () => {
        createTooltip();
        setupNavClicks();
        createExclusionViz();
        createInclusionViz();
        createBlocksViz();
        createWindowViz();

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
