/* ===================================================================
   typing.js — Robotic typewriter animation for Benny's thoughts
   Triggers on scroll into view, types one line at a time
   =================================================================== */
(function () {
    'use strict';

    const section = document.getElementById('bennys-thoughts');
    if (!section) return;

    const lines = section.querySelectorAll('.typed-line');
    let started = false;

    /* ---------- Typing engine ---------- */
    function typeLine(el, text, speed) {
        return new Promise(resolve => {
            let i = 0;
            // Add cursor
            const cursor = document.createElement('span');
            cursor.className = 'cursor';
            el.appendChild(cursor);

            function tick() {
                if (i < text.length) {
                    // Handle HTML entities like &quot;
                    if (text[i] === '&') {
                        const end = text.indexOf(';', i);
                        if (end !== -1) {
                            const entity = text.substring(i, end + 1);
                            const temp = document.createElement('span');
                            temp.innerHTML = entity;
                            el.insertBefore(document.createTextNode(temp.textContent), cursor);
                            i = end + 1;
                        } else {
                            el.insertBefore(document.createTextNode(text[i]), cursor);
                            i++;
                        }
                    } else {
                        el.insertBefore(document.createTextNode(text[i]), cursor);
                        i++;
                    }

                    // Variable speed for natural feel
                    let delay = speed;
                    const ch = text[i - 1];
                    if (ch === '.' || ch === '—' || ch === ',') delay += 120;
                    if (ch === '"' || ch === '"' || ch === '"') delay += 60;

                    setTimeout(tick, delay);
                } else {
                    // Remove cursor from this line
                    cursor.remove();
                    resolve();
                }
            }
            tick();
        });
    }

    async function startTyping() {
        if (started) return;
        started = true;

        for (let i = 0; i < lines.length; i++) {
            const el = lines[i];
            const text = el.dataset.text || '';

            // Pause between lines
            if (i > 0) {
                await pause(800);
            }

            await typeLine(el, text, 28);
        }
    }

    function pause(ms) {
        return new Promise(r => setTimeout(r, ms));
    }

    /* ---------- Trigger on scroll into view ---------- */
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    startTyping();
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.4 }
    );

    observer.observe(section);
})();
