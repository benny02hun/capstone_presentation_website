/* ===================================================================
   survey.js — Survey logic, D3 charts, and mental-model generation
   =================================================================== */
(function () {
    'use strict';

    const API_BASE = '/api';

    /* ---------- State ---------- */
    let surveyData = null;
    let userAnswers = { q1: null, sleep: null, activity: null, heartrate: null };
    let q1Submitted = false;
    let q2Submitted = false;

    /* ---------- Color Palette for Charts ---------- */
    const CHART_COLORS = {
        biological: '#B0A4DA',
        'life-event': '#E4A5B2',
        cumulative: '#8FB8DE',
        'no-idea': '#D0C8E8',
    };

    const PAIR_COLORS = ['#A8D6B2', '#F0CCA0'];   // option-A / option-B

    /* ================================================================
       DATA LAYER
       ================================================================ */
    function getDefaultData() {
        return {
            q1: { biological: 0, 'life-event': 0, cumulative: 0, 'no-idea': 0 },
            q2: {
                sleep: { reduced: 0, increased: 0 },
                activity: { increased: 0, decreased: 0 },
                heartrate: { increased: 0, decreased: 0 },
            },
        };
    }

    async function fetchResults() {
        try {
            const res = await fetch(API_BASE + '/survey/results');
            if (res.ok) return await res.json();
        } catch (_) { /* server not running */ }
        const stored = localStorage.getItem('depression-survey-results');
        return stored ? JSON.parse(stored) : getDefaultData();
    }

    async function submitAnswer(question, answer) {
        try {
            const res = await fetch(API_BASE + '/survey/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question, answer }),
            });
            if (res.ok) return await res.json();
        } catch (_) { /* fallback below */ }

        // Fallback: localStorage
        if (!surveyData) surveyData = getDefaultData();
        if (question === 'q1') {
            surveyData.q1[answer] = (surveyData.q1[answer] || 0) + 1;
        } else {
            for (const [key, val] of Object.entries(answer)) {
                if (surveyData.q2[key]) surveyData.q2[key][val] = (surveyData.q2[key][val] || 0) + 1;
            }
        }
        localStorage.setItem('depression-survey-results', JSON.stringify(surveyData));
        return surveyData;
    }

    /* ================================================================
       Q1 CHART — Horizontal Bar Chart
       ================================================================ */
    const Q1_LABELS = {
        biological: '🧬 Biological',
        'life-event': '💔 Life Event',
        cumulative: '😮‍💨 Cumulative',
        'no-idea': '🤷 No Idea',
    };

    let q1Svg, q1BarGroup, q1XScale, q1YScale, q1Width, q1Height;

    function initQ1Chart() {
        const container = document.getElementById('q1-chart');
        if (!container) return;

        const margin = { top: 10, right: 55, bottom: 10, left: 130 };
        const fullW = container.clientWidth || 380;
        const fullH = 220;
        q1Width = fullW - margin.left - margin.right;
        q1Height = fullH - margin.top - margin.bottom;

        q1Svg = d3.select('#q1-chart')
            .append('svg')
            .attr('width', fullW)
            .attr('height', fullH)
            .append('g')
            .attr('transform', `translate(${margin.left},${margin.top})`);

        const keys = Object.keys(Q1_LABELS);

        q1YScale = d3.scaleBand().domain(keys).range([0, q1Height]).padding(0.35);
        q1XScale = d3.scaleLinear().domain([0, 1]).range([0, q1Width]);

        q1BarGroup = q1Svg.selectAll('.bar-group')
            .data(keys)
            .enter().append('g')
            .attr('class', 'bar-group')
            .attr('transform', d => `translate(0,${q1YScale(d)})`);

        // Background track
        q1BarGroup.append('rect')
            .attr('class', 'bar-bg')
            .attr('width', q1Width)
            .attr('height', q1YScale.bandwidth())
            .attr('rx', 5)
            .attr('fill', 'rgba(255,255,255,0.04)');

        // Value bar
        q1BarGroup.append('rect')
            .attr('class', 'bar-fill')
            .attr('width', 0)
            .attr('height', q1YScale.bandwidth())
            .attr('rx', 5)
            .attr('fill', d => CHART_COLORS[d])
            .attr('opacity', 0.85);

        // Label (left)
        q1BarGroup.append('text')
            .attr('class', 'bar-label')
            .attr('x', -8)
            .attr('y', q1YScale.bandwidth() / 2)
            .attr('text-anchor', 'end')
            .attr('dominant-baseline', 'central')
            .attr('fill', 'rgba(255,255,255,0.65)')
            .attr('font-size', '12px')
            .text(d => Q1_LABELS[d]);

        // Percentage (right)
        q1BarGroup.append('text')
            .attr('class', 'bar-pct')
            .attr('x', 5)
            .attr('y', q1YScale.bandwidth() / 2)
            .attr('dominant-baseline', 'central')
            .attr('fill', 'rgba(255,255,255,0.5)')
            .attr('font-size', '12px')
            .attr('font-weight', '600')
            .text('0%');

        updateQ1Chart();
    }

    function updateQ1Chart() {
        if (!q1Svg || !surveyData) return;
        const data = surveyData.q1;
        const total = Object.values(data).reduce((a, b) => a + b, 0);

        q1Svg.selectAll('.bar-group').each(function (key) {
            const g = d3.select(this);
            const frac = total > 0 ? data[key] / total : 0;

            g.select('.bar-fill')
                .transition().duration(600).ease(d3.easeCubicOut)
                .attr('width', q1XScale(frac));

            g.select('.bar-pct')
                .transition().duration(600).ease(d3.easeCubicOut)
                .attr('x', q1XScale(frac) + 8)
                .tween('text', function () {
                    const node = this;
                    const prev = parseFloat(node.textContent) || 0;
                    const next = Math.round(frac * 100);
                    const interp = d3.interpolateRound(prev, next);
                    return t => { node.textContent = interp(t) + '%'; };
                });
        });
    }

    /* ================================================================
       Q2 CHART — Paired Horizontal Bars for each category
       ================================================================ */
    const Q2_CATEGORIES = [
        { key: 'sleep',     label: '💤 Sleep',     options: ['reduced', 'increased'],  labels: ['Reduced', 'Increased'] },
        { key: 'activity',  label: '🏃 Activity',  options: ['increased', 'decreased'], labels: ['Increased', 'Decreased'] },
        { key: 'heartrate', label: '❤️ Heart Rate', options: ['increased', 'decreased'], labels: ['Increased', 'Decreased'] },
    ];

    let q2Svg;

    function initQ2Chart() {
        const container = document.getElementById('q2-chart');
        if (!container) return;

        const fullW = container.clientWidth || 380;
        const catH = 110;
        const fullH = Q2_CATEGORIES.length * catH + 20;
        const margin = { top: 5, right: 50, bottom: 5, left: 130 };
        const w = fullW - margin.left - margin.right;

        q2Svg = d3.select('#q2-chart')
            .append('svg')
            .attr('width', fullW)
            .attr('height', fullH);

        Q2_CATEGORIES.forEach((cat, ci) => {
            const g = q2Svg.append('g')
                .attr('class', 'q2-cat-' + cat.key)
                .attr('transform', `translate(${margin.left},${ci * catH + margin.top})`);

            // Category label
            g.append('text')
                .attr('x', 0)
                .attr('y', 14)
                .attr('text-anchor', 'start')
                .attr('fill', 'rgba(255,255,255,0.85)')
                .attr('font-size', '13px')
                .attr('font-weight', '600')
                .text(cat.label);

            cat.options.forEach((opt, oi) => {
                const og = g.append('g')
                    .attr('class', 'q2-bar-' + opt)
                    .attr('transform', `translate(0,${oi * 30 + 28})`);

                // Background track
                og.append('rect')
                    .attr('width', w)
                    .attr('height', 20)
                    .attr('rx', 4)
                    .attr('fill', 'rgba(255,255,255,0.04)');

                // Value bar
                og.append('rect')
                    .attr('class', 'q2-fill')
                    .attr('width', 0)
                    .attr('height', 20)
                    .attr('rx', 4)
                    .attr('fill', PAIR_COLORS[oi])
                    .attr('opacity', 0.8);

                // Option label
                og.append('text')
                    .attr('x', -8)
                    .attr('y', 14)
                    .attr('text-anchor', 'end')
                    .attr('fill', 'rgba(255,255,255,0.5)')
                    .attr('font-size', '11px')
                    .text(cat.labels[oi]);

                // Percentage
                og.append('text')
                    .attr('class', 'q2-pct')
                    .attr('x', 5)
                    .attr('y', 14)
                    .attr('fill', 'rgba(255,255,255,0.5)')
                    .attr('font-size', '11px')
                    .attr('font-weight', '600')
                    .text('0%');
            });

            // Divider line
            if (ci < Q2_CATEGORIES.length - 1) {
                g.append('line')
                    .attr('x1', -margin.left + 10)
                    .attr('x2', w)
                    .attr('y1', catH - 8)
                    .attr('y2', catH - 8)
                    .attr('stroke', 'rgba(255,255,255,0.06)')
                    .attr('stroke-width', 1);
            }
        });

        updateQ2Chart();
    }

    function updateQ2Chart() {
        if (!q2Svg || !surveyData) return;

        const container = document.getElementById('q2-chart');
        const fullW = container.clientWidth || 380;
        const margin = { left: 130, right: 50 };
        const w = fullW - margin.left - margin.right;
        const xScale = d3.scaleLinear().domain([0, 1]).range([0, w]);

        Q2_CATEGORIES.forEach(cat => {
            const data = surveyData.q2[cat.key];
            const total = Object.values(data).reduce((a, b) => a + b, 0);
            const g = q2Svg.select('.q2-cat-' + cat.key);

            cat.options.forEach(opt => {
                const frac = total > 0 ? data[opt] / total : 0;
                const og = g.select('.q2-bar-' + opt);

                og.select('.q2-fill')
                    .transition().duration(600).ease(d3.easeCubicOut)
                    .attr('width', xScale(frac));

                og.select('.q2-pct')
                    .transition().duration(600)
                    .attr('x', xScale(frac) + 8)
                    .tween('text', function () {
                        const node = this;
                        const prev = parseFloat(node.textContent) || 0;
                        const next = Math.round(frac * 100);
                        const interp = d3.interpolateRound(prev, next);
                        return t => { node.textContent = interp(t) + '%'; };
                    });
            });
        });
    }

    /* ================================================================
       MENTAL MODEL
       ================================================================ */
    function updateMentalModel() {
        const card = document.getElementById('model-card');
        const text = document.getElementById('mental-model-text');
        const desc = document.getElementById('model-description');
        if (!card || !text) return;

        if (!userAnswers.sleep || !userAnswers.activity || !userAnswers.heartrate) {
            card.style.display = 'none';
            desc.textContent = 'Complete the survey above to see your mental model.';
            return;
        }

        const sleepText = userAnswers.sleep === 'increased'
            ? '<span class="highlight">sleeps too much</span>'
            : '<span class="highlight">can\'t sleep</span>';

        const activityText = userAnswers.activity === 'decreased'
            ? '<span class="highlight">stays inactive</span>'
            : '<span class="highlight">is restless</span>';

        const heartText = userAnswers.heartrate === 'decreased'
            ? '<span class="highlight">slow</span>'
            : '<span class="highlight">racing</span>';

        desc.textContent = '';
        card.style.display = 'block';
        text.innerHTML = `"You picture someone who ${sleepText}, ${activityText}, with a ${heartText} heart."`;

        // Show the Enter Author's Thoughts button
        const enterBtn = document.getElementById('btn-enter-thoughts');
        if (enterBtn) enterBtn.style.display = 'inline-block';
    }

    /* ================================================================
       EVENT LISTENERS
       ================================================================ */
    function setupEventListeners() {
        /* ----- Q1 option selection ----- */
        const q1Options = document.querySelectorAll('#q1-options .option-item');
        const q1Submit = document.getElementById('submit-q1');

        q1Options.forEach(opt => {
            opt.addEventListener('click', function () {
                if (q1Submitted) return;
                q1Options.forEach(o => o.classList.remove('selected'));
                this.classList.add('selected');
                this.querySelector('input').checked = true;
                userAnswers.q1 = this.dataset.value;
                q1Submit.disabled = false;
                q1Submit.classList.add('active');
            });
        });

        q1Submit.addEventListener('click', async function () {
            if (!userAnswers.q1 || q1Submitted) return;
            q1Submitted = true;
            this.textContent = 'Submit';
            this.classList.remove('active');
            this.classList.add('submitted');

            surveyData = await submitAnswer('q1', userAnswers.q1);
            updateQ1Chart();

            // Reveal the chart panel
            const chartPanel = document.getElementById('q1-chart-panel');
            if (chartPanel) {
                chartPanel.classList.remove('hidden-until-submit');
                chartPanel.classList.add('chart-revealed');
            }

            // Show majority/minority message
            const total = Object.values(surveyData.q1).reduce((a, b) => a + b, 0);
            const myCount = surveyData.q1[userAnswers.q1];
            const pct = Math.round((myCount / total) * 100);
            const maxKey = Object.entries(surveyData.q1).sort((a, b) => b[1] - a[1])[0][0];
            const isMajority = userAnswers.q1 === maxKey;

            const msg = document.getElementById('q1-message');
            if (isMajority) {
                msg.textContent = `You're with the majority — ${pct}% of visitors chose this.`;
            } else {
                msg.textContent = `You're in rare company — only ${pct}% of visitors picked this.`;
            }
            msg.classList.add('visible');
        });

        /* ----- Q2 pair selection ----- */
        const q2Submit = document.getElementById('submit-q2');
        const pairItems = document.querySelectorAll('#q2-options .pair-item');

        pairItems.forEach(item => {
            item.addEventListener('click', function () {
                if (q2Submitted) return;
                const radio = this.querySelector('input');
                const name = radio.name;
                radio.checked = true;

                // Deselect siblings
                document.querySelectorAll(`input[name="${name}"]`).forEach(r => {
                    r.closest('.pair-item').classList.remove('selected');
                });
                this.classList.add('selected');

                userAnswers[name] = radio.value;

                // Enable submit when all three are answered
                if (userAnswers.sleep && userAnswers.activity && userAnswers.heartrate) {
                    q2Submit.disabled = false;
                    q2Submit.classList.add('active');
                }
            });
        });

        q2Submit.addEventListener('click', async function () {
            if (!userAnswers.sleep || !userAnswers.activity || !userAnswers.heartrate || q2Submitted) return;
            q2Submitted = true;
            this.textContent = 'Submit';
            this.classList.remove('active');
            this.classList.add('submitted');

            surveyData = await submitAnswer('q2', {
                sleep: userAnswers.sleep,
                activity: userAnswers.activity,
                heartrate: userAnswers.heartrate,
            });
            updateQ2Chart();
            updateMentalModel();

            // Reveal the chart panel
            const chartPanel = document.getElementById('q2-chart-panel');
            if (chartPanel) {
                chartPanel.classList.remove('hidden-until-submit');
                chartPanel.classList.add('chart-revealed');
            }

            // Scroll to mental model after a beat
            setTimeout(() => {
                const el = document.getElementById('mental-model');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
            }, 800);
        });
    }

    /* ================================================================
       INIT
       ================================================================ */
    async function init() {
        surveyData = await fetchResults();
        initQ1Chart();
        initQ2Chart();
        setupEventListeners();

        // Poll for updates every 5 seconds
        setInterval(async () => {
            const fresh = await fetchResults();
            if (JSON.stringify(fresh) !== JSON.stringify(surveyData)) {
                surveyData = fresh;
                updateQ1Chart();
                updateQ2Chart();
            }
        }, 5000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Expose for main.js if needed
    window.DepressionSurvey = { updateMentalModel };
})();
