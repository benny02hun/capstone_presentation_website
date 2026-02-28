/* ===================================================================
   Acquiring the Dataset — Chapter JS
   Scroll-triggered visualization switching + Fitbit data stream animation
   =================================================================== */
(function () {
    'use strict';

    // ─── Scroll & Reveal Logic (adapted from Seeing Theory) ─────────

    const TRIGGER_OFFSET_RATIO = 0.6;  // how far down the viewport triggers a switch

    function getElements() {
        return {
            section1:  document.getElementById('section1'),
            section2:  document.getElementById('section2'),
            vizNav:    document.getElementById('section-0'),
            viz1:      document.getElementById('section-1'),
            viz2:      document.getElementById('section-2'),
            progressFill: document.querySelector('.progress-bar-fill'),
            chapterTitle: document.getElementById('header-chapter-title'),
            scrollDown: document.getElementById('scroll-down')
        };
    }

    function showViz(el) {
        if (el) el.style.visibility = 'visible';
    }

    function hideViz(el) {
        if (el) el.style.visibility = 'hidden';
    }

    function scrollAndReveal() {
        const els = getElements();
        if (!els.section1 || !els.section2) return;

        const scrollTop = window.scrollY;
        const m = window.innerHeight * TRIGGER_OFFSET_RATIO;

        const s1Top = els.section1.offsetTop;
        const s2Top = els.section2.offsetTop;

        // Near the end of section 1 — where we transition from All of Us image to Fitbit streams
        const s1MidPoint = s1Top + (s2Top - s1Top) * 0.9;

        // Determine which section is in view
        if (scrollTop <= s1Top - m) {
            // In the intro — show nav tiles, hide everything else
            showViz(els.vizNav);
            hideViz(els.viz1);
            hideViz(els.viz2);
            if (els.chapterTitle) els.chapterTitle.classList.remove('visible');
        } else if (scrollTop <= s1MidPoint - m) {
            // Early section 1 — show All of Us image
            hideViz(els.vizNav);
            showViz(els.viz1);
            hideViz(els.viz2);
            if (els.chapterTitle) els.chapterTitle.classList.add('visible');
        } else if (scrollTop <= s2Top - m) {
            // Late section 1 / approaching section 2 — show Fitbit streams
            hideViz(els.vizNav);
            hideViz(els.viz1);
            showViz(els.viz2);
            if (els.chapterTitle) els.chapterTitle.classList.add('visible');
        } else {
            // In section 2 (Fitbit text) — keep Fitbit streams visible
            hideViz(els.vizNav);
            hideViz(els.viz1);
            showViz(els.viz2);
            if (els.chapterTitle) els.chapterTitle.classList.add('visible');
        }
    }

    function updateProgressBar() {
        const els = getElements();
        if (!els.section1 || !els.section2 || !els.progressFill) return;

        const s1Top = els.section1.offsetTop;
        const s2Top = els.section2.offsetTop;
        const scrollTop = window.scrollY - s1Top;
        const total = s2Top - s1Top;

        let progress = 0;
        if (total > 0) {
            progress = Math.min(Math.max(scrollTop / total, 0), 1);
        }

        // Use 40% of viewport width (the col-left width) as max bar width
        const maxWidth = window.innerWidth * 0.4;
        els.progressFill.style.width = (progress * maxWidth) + 'px';
    }

    // ─── Nav Tile Clicks ────────────────────────────────────────────

    function setupNavClicks() {
        const navOne = document.getElementById('nav-one');
        const navTwo = document.getElementById('nav-two');

        if (navOne) {
            navOne.addEventListener('click', () => {
                const section = document.getElementById('section1');
                if (section) window.scrollTo({ top: section.offsetTop, behavior: 'smooth' });
            });
        }
        if (navTwo) {
            navTwo.addEventListener('click', () => {
                const section = document.getElementById('section2');
                if (section) window.scrollTo({ top: section.offsetTop, behavior: 'smooth' });
            });
        }
    }

    function setupScrollDown() {
        const scrollDown = document.getElementById('scroll-down');
        if (scrollDown) {
            scrollDown.addEventListener('click', () => {
                const section = document.getElementById('section1');
                if (section) window.scrollTo({ top: section.offsetTop, behavior: 'smooth' });
            });
        }
    }

    // ─── Fitbit Data Stream Visualization ────────────────────────────

    function createFitbitViz() {
        const container = document.getElementById('viz-fitbit');
        if (!container) return;

        const svgEl = document.getElementById('fitbit-streams');
        if (!svgEl) return;

        // Original: 520×420  →  Scaled: 1600×1200
        // ScaleX = 1600/520 ≈ 3.077,  ScaleY = 1200/420 ≈ 2.857,  Avg ≈ 3.0
        const width = 1600;
        const height = 1200;

        const svg = d3.select('#fitbit-streams')
            .attr('viewBox', `0 0 ${width} ${height}`)
            .attr('preserveAspectRatio', 'xMidYMid meet');

        // Clear any existing content
        svg.selectAll('*').remove();

        // Background
        svg.append('rect')
            .attr('width', width)
            .attr('height', height)
            .attr('rx', 48)            // 16 × 3.0
            .attr('fill', '#F8FBF9');

        // Title
        svg.append('text')
            .attr('x', width / 2)
            .attr('y', 103)            // 36 × 2.857
            .attr('text-anchor', 'middle')
            .attr('font-family', "'Playfair Display', Georgia, serif")
            .attr('font-size', '54px') // 18 × 3.0
            .attr('font-weight', '600')
            .attr('fill', '#1B4332')
            .text('Fitbit Data Streams');

        // Subtitle
        svg.append('text')
            .attr('x', width / 2)
            .attr('y', 160)            // 56 × 2.857
            .attr('text-anchor', 'middle')
            .attr('font-family', "'Inter', sans-serif")
            .attr('font-size', '36px') // 12 × 3.0
            .attr('fill', '#5A6D62')
            .text('Continuous, passively-collected signals from wearable devices');

        // ─── Three Data Streams ─────────────
        const streams = [
            {
                name: 'Steps',
                icon: '👟',
                color: '#4CAF50',
                colorLight: 'rgba(76, 175, 80, 0.1)',
                yBase: 343,            // 120 × 2.857
                amplitude: 71,         // 25 × 2.857
                frequency: 0.04,
                phase: 0
            },
            {
                name: 'Heart Rate',
                icon: '❤️',
                color: '#E57373',
                colorLight: 'rgba(229, 115, 115, 0.1)',
                yBase: 657,            // 230 × 2.857
                amplitude: 51,         // 18 × 2.857
                frequency: 0.07,
                phase: 1.5
            },
            {
                name: 'Sleep',
                icon: '💤',
                color: '#7986CB',
                colorLight: 'rgba(121, 134, 203, 0.1)',
                yBase: 971,            // 340 × 2.857
                amplitude: 57,         // 20 × 2.857
                frequency: 0.03,
                phase: 3.0
            }
        ];

        const lineWidth = 1169;        // 380 × 3.077
        const lineStartX = 246;        // 80 × 3.077
        const numPoints = 120;

        streams.forEach((stream) => {
            const g = svg.append('g');

            // Label (no emoji)
            g.append('text')
                .attr('x', lineStartX - 37)   // 12 × 3.077
                .attr('y', stream.yBase - 100) // 35 × 2.857
                .attr('text-anchor', 'end')
                .attr('font-family', "'Inter', sans-serif")
                .attr('font-size', '39px')     // 13 × 3.0
                .attr('font-weight', '600')
                .attr('fill', stream.color)
                .text(stream.name);

            // Generate initial data
            const data = generateStreamData(stream, numPoints, 0);

            // Area fill
            const area = d3.area()
                .x((d, i) => lineStartX + (i / numPoints) * lineWidth)
                .y0(stream.yBase)
                .y1(d => d)
                .curve(d3.curveBasis);

            g.append('path')
                .datum(data)
                .attr('class', `area-${stream.name.toLowerCase().replace(' ', '-')}`)
                .attr('d', area)
                .attr('fill', stream.colorLight);

            // Line
            const line = d3.line()
                .x((d, i) => lineStartX + (i / numPoints) * lineWidth)
                .y(d => d)
                .curve(d3.curveBasis);

            g.append('path')
                .datum(data)
                .attr('class', `line-${stream.name.toLowerCase().replace(' ', '-')}`)
                .attr('d', line)
                .attr('fill', 'none')
                .attr('stroke', stream.color)
                .attr('stroke-width', 7.5)     // 2.5 × 3.0
                .attr('stroke-linecap', 'round');

            // Animated dot at the end
            g.append('circle')
                .attr('class', `dot-${stream.name.toLowerCase().replace(' ', '-')}`)
                .attr('cx', lineStartX + lineWidth)
                .attr('cy', data[data.length - 1])
                .attr('r', 12)                 // 4 × 3.0
                .attr('fill', stream.color);

            // Thin baseline
            g.append('line')
                .attr('x1', lineStartX)
                .attr('y1', stream.yBase)
                .attr('x2', lineStartX + lineWidth)
                .attr('y2', stream.yBase)
                .attr('stroke', '#E0E8E3')
                .attr('stroke-width', 3)       // 1 × 3.0
                .attr('stroke-dasharray', '9,9'); // 3,3 × 3.0
        });

        // ─── Animate the streams ─────────────
        let time = 0;
        const animSpeed = 0.5;

        function animate() {
            time += animSpeed;

            streams.forEach((stream) => {
                const data = generateStreamData(stream, numPoints, time);

                const area = d3.area()
                    .x((d, i) => lineStartX + (i / numPoints) * lineWidth)
                    .y0(stream.yBase)
                    .y1(d => d)
                    .curve(d3.curveBasis);

                const line = d3.line()
                    .x((d, i) => lineStartX + (i / numPoints) * lineWidth)
                    .y(d => d)
                    .curve(d3.curveBasis);

                const key = stream.name.toLowerCase().replace(' ', '-');

                svg.select(`.area-${key}`).datum(data).attr('d', area);
                svg.select(`.line-${key}`).datum(data).attr('d', line);
                svg.select(`.dot-${key}`)
                    .attr('cy', data[data.length - 1]);
            });

            requestAnimationFrame(animate);
        }

        animate();
    }

    function generateStreamData(stream, numPoints, time) {
        const data = [];
        for (let i = 0; i < numPoints; i++) {
            const t = i + time;
            const y = stream.yBase
                - stream.amplitude * Math.sin(stream.frequency * t + stream.phase)
                - (stream.amplitude * 0.5) * Math.sin(stream.frequency * 2.3 * t + stream.phase + 1)
                - (stream.amplitude * 0.3) * Math.cos(stream.frequency * 0.7 * t + stream.phase + 2);
            data.push(y);
        }
        return data;
    }

    // ─── Background Color Fade (ST-inspired) ────────────────────────

    function backgroundColorChange() {
        const xh = window.innerHeight * 0.45;
        const n = 0.1;
        const scrollTop = window.scrollY;

        let alpha;
        if (scrollTop >= xh) {
            alpha = 0;
        } else if (scrollTop >= n * xh) {
            alpha = 1 - (scrollTop - n * xh) / ((1 - n) * xh);
        } else {
            alpha = 1;
        }

        // Fade the nav section opacity with scroll
        const navSection = document.getElementById('section-0');
        if (navSection) {
            navSection.style.opacity = alpha;
        }
    }

    // ─── Initialize ─────────────────────────────────────────────────

    window.addEventListener('DOMContentLoaded', () => {
        setupNavClicks();
        setupScrollDown();
        createFitbitViz();

        // Initial state
        scrollAndReveal();
        updateProgressBar();
        backgroundColorChange();
    });

    window.addEventListener('scroll', () => {
        scrollAndReveal();
        updateProgressBar();
        backgroundColorChange();
    }, { passive: true });

    // Handle resize
    window.addEventListener('resize', () => {
        updateProgressBar();
        backgroundColorChange();
    });

})();
