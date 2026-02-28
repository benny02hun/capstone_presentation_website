/* ===================================================================
   main.js — Navigation, smooth scrolling, section observers
   =================================================================== */
(function () {
    'use strict';

    /* ---------- Smooth scroll helper ---------- */
    window.scrollToSection = function (id) {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
    };

    /* ---------- Button bindings ---------- */
    document.getElementById('btn-home-start')?.addEventListener('click', () => scrollToSection('introduction'));
    document.getElementById('btn-intro-start')?.addEventListener('click', () => scrollToSection('survey-q1'));
    document.getElementById('scroll-indicator-home')?.addEventListener('click', () => scrollToSection('introduction'));
    document.getElementById('btn-enter-thoughts')?.addEventListener('click', () => scrollToSection('bennys-thoughts'));
    document.getElementById('btn-back-explanation')?.addEventListener('click', () => scrollToSection('explanation-intro'));
    document.getElementById('scroll-indicator-benny')?.addEventListener('click', () => scrollToSection('explanation-intro'));

    /* ---------- Navigation highlight on scroll ---------- */
    const nav = document.getElementById('main-nav');
    const navItems = nav ? nav.querySelectorAll('li[data-section]') : [];
    const sectionIds = Array.from(navItems).map(li => li.dataset.section);

    // Map "Sections" nav item to track both survey sections
    const sectionElements = {};
    sectionIds.forEach(id => {
        sectionElements[id] = document.getElementById(id);
    });

    const observerOptions = {
        root: null,
        rootMargin: '-40% 0px -55% 0px',
        threshold: 0,
    };

    function handleIntersect(entries) {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const id = entry.target.id;

            // Determine which nav item to highlight
            let navTarget = id;
            if (id === 'survey-q1' || id === 'survey-q2' || id === 'mental-model' || id === 'bennys-thoughts' || id === 'explanation-intro' || id === 'content-map' || id === 'sections-nav') navTarget = 'introduction';

            navItems.forEach(li => li.classList.remove('active'));
            const activeLi = nav.querySelector(`li[data-section="${navTarget}"]`);
            if (activeLi) activeLi.classList.add('active');
        });
    }

    const observer = new IntersectionObserver(handleIntersect, observerOptions);
    document.querySelectorAll('.section').forEach(s => observer.observe(s));

    /* ---------- Nav background on scroll ---------- */
    function updateNavBg() {
        if (window.scrollY > 60) {
            nav?.classList.add('scrolled');
        } else {
            nav?.classList.remove('scrolled');
        }
    }
    window.addEventListener('scroll', updateNavBg, { passive: true });
    updateNavBg();

    /* ---------- Section entrance animations ---------- */
    const entranceObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in-view');
                }
            });
        },
        { threshold: 0.15 }
    );
    document.querySelectorAll('.section').forEach(s => entranceObserver.observe(s));

    /* ---------- Fade-in-scroll elements (explanation blocks, content map) ---------- */
    const fadeObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    fadeObserver.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.2, rootMargin: '0px 0px -60px 0px' }
    );
    document.querySelectorAll('.fade-in-scroll, .content-map-card, .section-tile').forEach(el => fadeObserver.observe(el));

    /* ---------- Keyboard accessibility ---------- */
    document.addEventListener('keydown', (e) => {
        // Allow Enter/Space on focused options
        if (e.key === 'Enter' || e.key === ' ') {
            const active = document.activeElement;
            if (active && (active.classList.contains('option-item') || active.classList.contains('pair-item'))) {
                e.preventDefault();
                active.click();
            }
        }
    });

})();
