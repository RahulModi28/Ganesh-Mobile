(function () {
                const GLOW_COLOR = '26, 86, 219';
                const SPOTLIGHT_RADIUS = 320;
                const PARTICLE_COUNT = 10;
                const spotlight = document.getElementById('bento-spotlight');
                const grid = document.getElementById('bento-grid');
                const cards = Array.from(grid.querySelectorAll('.bento-card'));

                // --- Spotlight & border glow ---
                document.addEventListener('mousemove', function (e) {
                    const section = document.getElementById('why');
                    const rect = section.getBoundingClientRect();
                    const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;

                    if (!inside) {
                        spotlight.style.opacity = '0';
                        cards.forEach(c => c.style.setProperty('--glow-intensity', '0'));
                        return;
                    }

                    spotlight.style.left = e.clientX + 'px';
                    spotlight.style.top = e.clientY + 'px';

                    let minDist = Infinity;
                    cards.forEach(card => {
                        const cr = card.getBoundingClientRect();
                        const cx = cr.left + cr.width / 2;
                        const cy = cr.top + cr.height / 2;
                        const dist = Math.max(0, Math.hypot(e.clientX - cx, e.clientY - cy) - Math.max(cr.width, cr.height) / 2);
                        minDist = Math.min(minDist, dist);

                        const relX = ((e.clientX - cr.left) / cr.width) * 100;
                        const relY = ((e.clientY - cr.top) / cr.height) * 100;
                        card.style.setProperty('--glow-x', relX + '%');
                        card.style.setProperty('--glow-y', relY + '%');

                        const proximity = SPOTLIGHT_RADIUS * 0.5;
                        const fade = SPOTLIGHT_RADIUS * 0.75;
                        let intensity = 0;
                        if (dist <= proximity) intensity = 1;
                        else if (dist <= fade) intensity = (fade - dist) / (fade - proximity);
                        card.style.setProperty('--glow-intensity', intensity.toFixed(3));
                    });

                    const proximity = SPOTLIGHT_RADIUS * 0.5;
                    const fade = SPOTLIGHT_RADIUS * 0.75;
                    const targetOpacity = minDist <= proximity ? 0.7
                        : minDist <= fade ? ((fade - minDist) / (fade - proximity)) * 0.7 : 0;
                    spotlight.style.opacity = targetOpacity;
                });

                // --- Per-card: tilt, magnetism, particles, ripple ---
                cards.forEach(card => {
                    let particles = [];
                    let timeouts = [];
                    let active = false;

                    // Tilt on mousemove
                    card.addEventListener('mousemove', function (e) {
                        const rect = card.getBoundingClientRect();
                        const x = e.clientX - rect.left;
                        const y = e.clientY - rect.top;
                        const cx = rect.width / 2;
                        const cy = rect.height / 2;

                        const rotateX = ((y - cy) / cy) * -10;
                        const rotateY = ((x - cx) / cx) * 10;
                        const magnetX = (x - cx) * 0.04;
                        const magnetY = (y - cy) * 0.04;

                        gsap.to(card, {
                            rotateX,
                            rotateY,
                            x: magnetX,
                            y: magnetY,
                            duration: 0.15,
                            ease: 'power2.out',
                            transformPerspective: 900,
                            transformOrigin: 'center center'
                        });
                    });

                    // Reset on mouse leave
                    card.addEventListener('mouseleave', function () {
                        gsap.to(card, {
                            rotateX: 0,
                            rotateY: 0,
                            x: 0,
                            y: 0,
                            duration: 0.5,
                            ease: 'elastic.out(1, 0.5)',
                            transformPerspective: 900
                        });
                    });

                    // Particles
                    function spawnParticles() {
                        const { width, height } = card.getBoundingClientRect();
                        for (let i = 0; i < PARTICLE_COUNT; i++) {
                            const t = setTimeout(() => {
                                if (!active) return;
                                const p = document.createElement('div');
                                p.className = 'bento-particle';
                                p.style.left = (Math.random() * width) + 'px';
                                p.style.top = (Math.random() * height) + 'px';
                                card.appendChild(p);
                                particles.push(p);

                                let startX = parseFloat(p.style.left);
                                let startY = parseFloat(p.style.top);
                                let vx = (Math.random() - 0.5) * 60;
                                let vy = (Math.random() - 0.5) * 60;
                                let opacity = 0;
                                let phase = 'in';
                                let age = 0;
                                const lifetime = 2000 + Math.random() * 1500;

                                const anim = setInterval(() => {
                                    age += 16;
                                    if (phase === 'in') { opacity = Math.min(1, opacity + 0.06); }
                                    else { opacity = Math.max(0, opacity - 0.03); }
                                    if (opacity >= 1 && phase === 'in') phase = 'out';
                                    p.style.opacity = opacity;
                                    startX += vx * 0.016;
                                    startY += vy * 0.016;
                                    vx *= 0.99; vy *= 0.99;
                                    p.style.left = startX + 'px';
                                    p.style.top = startY + 'px';
                                    if (!active || age > lifetime) {
                                        clearInterval(anim);
                                        p.remove();
                                        particles = particles.filter(x => x !== p);
                                    }
                                }, 16);
                            }, i * 90);
                            timeouts.push(t);
                        }
                    }

                    function clearParticles() {
                        timeouts.forEach(clearTimeout);
                        timeouts = [];
                        particles.forEach(p => p.remove());
                        particles = [];
                    }

                    card.addEventListener('mouseenter', () => { active = true; spawnParticles(); });
                    card.addEventListener('mouseleave', () => { active = false; clearParticles(); });

                    // Ripple on click
                    card.addEventListener('click', function (e) {
                        const rect = card.getBoundingClientRect();
                        const x = e.clientX - rect.left;
                        const y = e.clientY - rect.top;
                        const maxD = Math.max(Math.hypot(x, y), Math.hypot(x - rect.width, y), Math.hypot(x, y - rect.height), Math.hypot(x - rect.width, y - rect.height));
                        const ripple = document.createElement('div');
                        ripple.style.cssText = `position:absolute;width:${maxD * 2}px;height:${maxD * 2}px;border-radius:50%;background:radial-gradient(circle,rgba(${GLOW_COLOR},0.3) 0%,rgba(${GLOW_COLOR},0.1) 30%,transparent 70%);left:${x - maxD}px;top:${y - maxD}px;pointer-events:none;z-index:50;`;
                        card.appendChild(ripple);
                        gsap.fromTo(ripple, { scale: 0, opacity: 1 }, { scale: 1, opacity: 0, duration: 0.75, ease: 'power2.out', onComplete: () => ripple.remove() });
                    });
                });
            })();
        

        document.addEventListener('DOMContentLoaded', function () {
            lucide.createIcons();

            // Brand logo brand colors for hover tint
            const brandColors = {
                'Samsung': '#1428A0',
                'Apple': '#555555',
                'Xiaomi': '#FF6900',
                'OnePlus': '#F5010C',
                'Realme': '#FFAA00',
                'OPPO': '#1D8348',
                'Vivo': '#415FFF',
                'Sony': '#000000',
                'LG': '#A50034',
                'Whirlpool': '#003087',
                'Haier': '#E4002B',
                'Motorola': '#000000'
            };

            document.querySelectorAll('.brand-item').forEach(item => {
                const name = item.querySelector('.brand-name').textContent.trim();
                const img = item.querySelector('.brand-logo');
                const color = brandColors[name] || '#1a56db';

                item.addEventListener('mouseenter', () => {
                    img.style.filter = `opacity(1) drop-shadow(0 0 0 ${color})`;
                    // Use CSS filter to tint: saturate + hue trick via sepia
                    img.style.filter = `invert(0%) sepia(100%) saturate(5) hue-rotate(0deg) opacity(0.9)`;
                    // Simpler: just remove grayscale and use brand-specific tint
                    img.style.filter = 'none';
                    img.style.opacity = '1';
                });

                item.addEventListener('mouseleave', () => {
                    img.style.filter = 'grayscale(100%) opacity(0.45)';
                    img.style.opacity = '';
                });
            });
        });