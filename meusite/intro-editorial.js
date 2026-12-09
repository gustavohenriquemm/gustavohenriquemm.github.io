(() => {
    const TOTAL_DURATION_SEC = 4.65;
    const TYPING_START_SEC = 3.72;
    const HARD_FAILSAFE_MS = 6800;

    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const lerp = (a, b, t) => a + (b - a) * t;
    const seg = (t, start, end) => clamp01((t - start) / (end - start));

    const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
    const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(t)));
    const easeInOutCubic = (t) => {
        const u = clamp01(t);
        return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    };
    const easeInOutQuart = (t) => {
        const u = clamp01(t);
        return u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2;
    };
    const easeOutBack = (t, s = 1.35) => {
        const u = clamp01(t) - 1;
        return u * u * ((s + 1) * u + s) + 1;
    };
    const cubicBezier = (p0, p1, p2, p3, t) => {
        const u = 1 - t;
        return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
    };

    const emitStartTyping = (() => {
        let emitted = false;
        return () => {
            if (emitted) return;
            emitted = true;
            window.dispatchEvent(new CustomEvent('hero-intro:start-typing'));
        };
    })();

    const appendCtaGloss = (ctaEl) => {
        if (!ctaEl || ctaEl.querySelector('.hero-cta__gloss')) return null;
        const gloss = document.createElement('span');
        gloss.className = 'hero-cta__gloss';
        gloss.setAttribute('aria-hidden', 'true');
        ctaEl.appendChild(gloss);
        return gloss;
    };

    // Pré-amostragem de path SVG para evitar getPointAtLength() em cada quadro rAF
    const samplePath = (pathEl, steps = 96) => {
        const len = pathEl.getTotalLength();
        const pts = new Array(steps + 1);
        for (let i = 0; i <= steps; i++) {
            const p = pathEl.getPointAtLength((i / steps) * len);
            pts[i] = [p.x, p.y];
        }
        return { len, pts, steps };
    };

    const lookupSample = (sample, progress) => {
        const idxF = clamp01(progress) * sample.steps;
        const i0 = Math.min(sample.steps - 1, Math.floor(idxF));
        const frac = idxF - i0;
        const a = sample.pts[i0];
        const b = sample.pts[i0 + 1];
        return [a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac];
    };

    document.addEventListener('DOMContentLoaded', () => {
        const html = document.documentElement;
        const ctaEl = document.querySelector('.hero-editorial__intro a');
        const ctaGloss = appendCtaGloss(ctaEl);

        if (!html.classList.contains('intro-active')) {
            html.classList.remove('intro-curtain-locked');
            html.classList.add('intro-done');
            emitStartTyping();
            return;
        }

        const hero = document.getElementById('HOME');
        const stage = hero ? hero.querySelector('.hero-editorial__stage') : null;
        const header = document.querySelector('.site-header');
        if (!hero || !stage || !header) {
            html.classList.remove('intro-active', 'intro-curtain-locked');
            html.classList.add('intro-done');
            emitStartTyping();
            return;
        }

        const headerMonogram = header.querySelector('.site-brand__monogram');
        const headerDivider = header.querySelector('.site-brand__divider');
        const headerBrandName = header.querySelector('.site-brand__name');
        const headerLinks = Array.from(header.querySelectorAll('.cabecalho_menu_links'));
        const headerCta = header.querySelector('.header-cta');
        const mobileMenuIcon = header.querySelector('.mobile-menu-icon');

        const heroGrid = hero.querySelector('.hero-editorial__grid');
        const eyebrow = hero.querySelector('.hero-editorial__eyebrow');
        const eyebrowBar = eyebrow ? eyebrow.querySelector('span') : null;
        const eyebrowText = eyebrow ? eyebrow.querySelector('p') : null;

        const firstTitle = hero.querySelector('.hero-editorial__first');
        const lastTitle = hero.querySelector('.hero-editorial__last');
        const shapeBack = hero.querySelector('.hero-editorial__shape--back');
        const shapeFront = hero.querySelector('.hero-editorial__shape--front');

        const orbitsSvg = hero.querySelector('.hero-editorial__orbits');
        const orbitPaths = orbitsSvg ? Array.from(orbitsSvg.querySelectorAll('path')) : [];
        const codeWindow = hero.querySelector('.hero-editorial__code-window');
        const codeBars = codeWindow ? Array.from(codeWindow.querySelectorAll('.hero-editorial__code-lines b')) : [];

        const laptop = hero.querySelector('.hero-editorial__laptop');
        const laptopLid = hero.querySelector('.hero-editorial__laptop-lid');
        const portrait = hero.querySelector('.hero-editorial__portrait');
        const portraitImg = portrait ? portrait.querySelector('img') : null;

        const introBlock = hero.querySelector('.hero-editorial__intro');
        const introLine = introBlock ? introBlock.querySelector('.hero-editorial__intro-line') : null;
        const introCopy = introBlock ? introBlock.querySelector('p') : null;
        const techDock = hero.querySelector('.hero-editorial__tech');
        const techBadges = techDock ? Array.from(techDock.children) : [];
        const reactIcon = techDock ? techDock.querySelector('.fa-react') : null;

        const pills = Array.from(hero.querySelectorAll('.hero-editorial__pill'));

        const originalFirstText = firstTitle ? firstTitle.textContent : 'Gustavo';
        const originalLastText = lastTitle ? lastTitle.textContent : 'Henrique';

        const splitChars = (el) => {
            if (!el) return [];
            const text = el.textContent.trim();
            el.textContent = '';
            const chars = [];
            for (const ch of text) {
                const mask = document.createElement('span');
                mask.className = 'intro-char-mask';
                const span = document.createElement('span');
                span.className = 'intro-char';
                span.textContent = ch;
                mask.appendChild(span);
                el.appendChild(mask);
                chars.push(span);
            }
            return chars;
        };

        const firstChars = splitChars(firstTitle);
        const lastChars = splitChars(lastTitle);

        let copyMask = null;
        if (introCopy && introCopy.parentElement === introBlock) {
            copyMask = document.createElement('div');
            copyMask.className = 'intro-copy-mask';
            introBlock.insertBefore(copyMask, introCopy);
            copyMask.appendChild(introCopy);
        }

        let codeWindowRestScale = 1;
        if (codeWindow) {
            const tr = window.getComputedStyle(codeWindow).transform;
            if (tr && tr !== 'none') {
                const m = tr.match(/matrix\(([^)]+)\)/);
                if (m) {
                    const parts = m[1].split(',').map(Number);
                    codeWindowRestScale = Math.hypot(parts[0], parts[1]) || 1;
                }
            }
        }

        const tempNodes = [];
        const trackTemp = (node) => {
            node.setAttribute('data-intro-temp', '1');
            tempNodes.push(node);
            return node;
        };

        const headerCap = trackTemp(document.createElement('div'));
        headerCap.className = 'intro-header-cap';
        document.body.appendChild(headerCap);

        const bottomCap = trackTemp(document.createElement('div'));
        bottomCap.className = 'intro-bottom-cap';
        bottomCap.setAttribute('aria-hidden', 'true');
        document.body.appendChild(bottomCap);

        const curtain = trackTemp(document.createElement('div'));
        curtain.className = 'intro-curtain';
        curtain.setAttribute('aria-hidden', 'true');
        curtain.innerHTML = `
            <div class="intro-curtain__half intro-curtain__half--tl"></div>
            <div class="intro-curtain__half intro-curtain__half--br"></div>
            <svg class="intro-curtain__seam" viewBox="0 0 1920 1080" preserveAspectRatio="none">
                <line x1="1920" y1="0" x2="0" y2="1080" stroke="#dfb078" stroke-width="2" stroke-opacity="0" />
            </svg>
        `;
        if (heroGrid && heroGrid.nextSibling) {
            hero.insertBefore(curtain, heroGrid.nextSibling);
        } else {
            hero.insertBefore(curtain, hero.firstChild);
        }
        const curtainTl = curtain.querySelector('.intro-curtain__half--tl');
        const curtainBr = curtain.querySelector('.intro-curtain__half--br');
        const curtainSeam = curtain.querySelector('line');

        const studioIntro = trackTemp(document.createElement('div'));
        studioIntro.className = 'intro-studio';
        studioIntro.setAttribute('aria-hidden', 'true');
        studioIntro.innerHTML = `
            <div class="intro-ghost intro-ghost--top">GUSTAVO</div>
            <div class="intro-ghost intro-ghost--bottom">HENRIQUE</div>
            <div class="intro-crosshair">
                <div class="intro-crosshair__track">
                    <div class="intro-crosshair__fill"></div>
                </div>
                <div class="intro-telemetry">
                    <span>PORTFÓLIO PROFISSIONAL // 2026</span>
                    <span class="intro-telemetry__pct">00%</span>
                </div>
            </div>
        `;
        document.body.appendChild(studioIntro);
        const ghostTop = studioIntro.querySelector('.intro-ghost--top');
        const ghostBottom = studioIntro.querySelector('.intro-ghost--bottom');
        const crossTrack = studioIntro.querySelector('.intro-crosshair__track');
        const crossFill = studioIntro.querySelector('.intro-crosshair__fill');
        const telemetryRow = studioIntro.querySelector('.intro-telemetry');
        const telemetryPct = studioIntro.querySelector('.intro-telemetry__pct');

        const flyingGh = trackTemp(document.createElement('div'));
        flyingGh.className = 'intro-flying-gh';
        flyingGh.setAttribute('aria-hidden', 'true');
        flyingGh.innerHTML = `
            <svg viewBox="0 0 240 180" overflow="visible">
                <defs>
                    <linearGradient id="introCopperGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#f3d2a4" />
                        <stop offset="50%" stop-color="#cf9254" />
                        <stop offset="100%" stop-color="#8b481b" />
                    </linearGradient>
                    <linearGradient id="introSheenGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stop-color="rgba(255,255,255,0)" />
                        <stop offset="50%" stop-color="rgba(255,250,240,0.85)" />
                        <stop offset="100%" stop-color="rgba(255,255,255,0)" />
                    </linearGradient>
                    <clipPath id="introGhSheenClip">
                        <path d="M40,22 L106,22 L106,46 L66,46 L66,134 L82,134 L82,94 L71,94 L71,72 L108,72 L108,158 L40,158 Z" />
                        <path d="M124,22 L150,22 L150,76 L174,76 L174,22 L200,22 L200,158 L174,158 L174,100 L150,100 L150,158 L124,158 Z" />
                    </clipPath>
                </defs>
                <ellipse class="intro-gh-glow" cx="120" cy="90" rx="115" ry="72" fill="rgba(218, 162, 96, 0.14)" opacity="0" />
                <g class="intro-gh-fill" fill="url(#introCopperGrad)" opacity="0">
                    <path d="M40,22 L106,22 L106,46 L66,46 L66,134 L82,134 L82,94 L71,94 L71,72 L108,72 L108,158 L40,158 Z" />
                    <path d="M124,22 L150,22 L150,76 L174,76 L174,22 L200,22 L200,158 L174,158 L174,100 L150,100 L150,158 L124,158 Z" />
                </g>
                <g clip-path="url(#introGhSheenClip)" class="intro-gh-sheen" opacity="0">
                    <rect x="-90" y="0" width="70" height="190" fill="url(#introSheenGrad)" transform="skewX(-22)" />
                </g>
                <g class="intro-gh-stroke" fill="none" stroke="#f0cba0" stroke-width="2.6" stroke-linejoin="miter" stroke-linecap="square">
                    <path class="intro-gh-g" d="M40,22 L106,22 L106,46 L66,46 L66,134 L82,134 L82,94 L71,94 L71,72 L108,72 L108,158 L40,158 Z" />
                    <path class="intro-gh-h" d="M124,22 L150,22 L150,76 L174,76 L174,22 L200,22 L200,158 L174,158 L174,100 L150,100 L150,158 L124,158 Z" />
                </g>
                <circle class="intro-gh-tip-g" r="4" fill="#fff6e6" opacity="0" />
                <circle class="intro-gh-tip-h" r="4" fill="#fff6e6" opacity="0" />
            </svg>
        `;
        document.body.appendChild(flyingGh);
        const ghGlow = flyingGh.querySelector('.intro-gh-glow');
        const ghFill = flyingGh.querySelector('.intro-gh-fill');
        const ghSheenGroup = flyingGh.querySelector('.intro-gh-sheen');
        const ghSheenRect = ghSheenGroup.querySelector('rect');
        const ghStrokeGroup = flyingGh.querySelector('.intro-gh-stroke');
        const ghPathG = flyingGh.querySelector('.intro-gh-g');
        const ghPathH = flyingGh.querySelector('.intro-gh-h');
        const ghTipG = flyingGh.querySelector('.intro-gh-tip-g');
        const ghTipH = flyingGh.querySelector('.intro-gh-tip-h');

        const svgNS = 'http://www.w3.org/2000/svg';
        const orbitSparks = orbitPaths.map(() => {
            const c = trackTemp(document.createElementNS(svgNS, 'circle'));
            c.setAttribute('class', 'intro-orbit-spark');
            c.setAttribute('r', '5.2');
            c.setAttribute('opacity', '0');
            orbitsSvg.appendChild(c);
            return c;
        });

        const pillEntries = pills
            .filter((pill) => window.getComputedStyle(pill).display !== 'none')
            .map((pill, idx) => {
                const ripple = trackTemp(document.createElement('div'));
                ripple.className = 'intro-pill-ripple';
                ripple.setAttribute('aria-hidden', 'true');
                stage.appendChild(ripple);
                return { pill, ripple, idx };
            });

        const metrics = {
            ghSampleG: null,
            ghSampleH: null,
            orbitSamples: [],
            flyingW: 240,
            flyingH: 180,
            logoTargetX: 160,
            logoTargetY: 46,
            logoTargetScale: 0.28,
            headerHeight: 92,
            vw: window.innerWidth,
            vh: window.innerHeight
        };

        const measureLayout = () => {
            metrics.vw = window.innerWidth;
            metrics.vh = window.innerHeight;
            metrics.ghSampleG = samplePath(ghPathG, 80);
            metrics.ghSampleH = samplePath(ghPathH, 80);
            ghPathG.style.strokeDasharray = `${metrics.ghSampleG.len}`;
            ghPathH.style.strokeDasharray = `${metrics.ghSampleH.len}`;

            metrics.orbitSamples = orbitPaths.map((p) => {
                const s = samplePath(p, 96);
                p.style.strokeDasharray = `${s.len}`;
                return s;
            });

            const ghBox = flyingGh.getBoundingClientRect();
            metrics.flyingW = ghBox.width || 240;
            metrics.flyingH = ghBox.height || 180;

            const prevTransform = header.style.transform;
            header.style.transform = 'translate3d(0, 0, 0)';
            metrics.headerHeight = header.offsetHeight || 92;
            if (headerMonogram) {
                const mRect = headerMonogram.getBoundingClientRect();
                metrics.logoTargetX = mRect.left + mRect.width / 2;
                metrics.logoTargetY = mRect.top + mRect.height / 2;
                metrics.logoTargetScale = (mRect.width / (metrics.flyingW * 0.6667)) * 1.02;
            }
            header.style.transform = prevTransform;

            const stageRect = stage.getBoundingClientRect();
            pillEntries.forEach(({ pill, ripple }) => {
                const pRect = pill.getBoundingClientRect();
                ripple.style.left = `${(pRect.left - stageRect.left - 8).toFixed(1)}px`;
                ripple.style.top = `${(pRect.top - stageRect.top - 8).toFixed(1)}px`;
                ripple.style.width = `${(pRect.width + 16).toFixed(1)}px`;
                ripple.style.height = `${(pRect.height + 16).toFixed(1)}px`;
            });

            const heroBottom = Math.floor(hero.getBoundingClientRect().bottom) - 2;
            if (heroBottom < metrics.vh + 4) {
                bottomCap.style.display = 'block';
                bottomCap.style.top = `${Math.max(0, heroBottom)}px`;
            } else {
                bottomCap.style.display = 'none';
            }
        };

        let finished = false;
        let rafId = null;
        let failsafeId = null;

        // Flags de controle para pular escrita DOM em atos já finalizados ou futuros
        const done = {
            act1: false,
            ghFlight: false,
            curtain: false,
            firstTitle: false,
            lastTitle: false,
            orbits: false,
            act4Window: false,
            act4Laptop: false,
            act4Left: false
        };
        let lastPctText = '';

        const finishIntro = () => {
            if (finished) return;
            finished = true;
            if (rafId) cancelAnimationFrame(rafId);
            if (failsafeId) clearTimeout(failsafeId);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('resize', measureLayout);

            if (firstTitle) firstTitle.textContent = originalFirstText;
            if (lastTitle) lastTitle.textContent = originalLastText;
            if (copyMask && introCopy && copyMask.parentElement === introBlock) {
                introBlock.insertBefore(introCopy, copyMask);
                copyMask.remove();
            }

            tempNodes.forEach((n) => {
                if (n && n.parentNode) n.parentNode.removeChild(n);
            });

            const resetStyle = (el, props) => {
                if (!el) return;
                props.forEach((p) => { el.style[p] = ''; });
            };

            resetStyle(header, ['transform', 'opacity']);
            resetStyle(headerMonogram, ['opacity']);
            resetStyle(headerDivider, ['transform']);
            resetStyle(headerBrandName, ['opacity', 'transform']);
            headerLinks.forEach((el) => resetStyle(el, ['opacity', 'transform']));
            resetStyle(headerCta, ['opacity', 'transform']);
            resetStyle(mobileMenuIcon, ['opacity', 'transform']);

            resetStyle(heroGrid, ['opacity']);
            resetStyle(eyebrow, ['opacity']);
            resetStyle(eyebrowBar, ['transform']);
            resetStyle(eyebrowText, ['opacity', 'transform']);
            resetStyle(firstTitle, ['opacity']);
            resetStyle(lastTitle, ['opacity']);
            resetStyle(shapeBack, ['opacity', 'transform']);
            resetStyle(shapeFront, ['opacity', 'transform']);
            orbitPaths.forEach((p) => {
                p.style.opacity = '';
                p.style.strokeDasharray = '';
                p.style.strokeDashoffset = '';
            });
            resetStyle(codeWindow, ['opacity', 'transform']);
            codeBars.forEach((b) => resetStyle(b, ['transform']));
            resetStyle(laptop, ['opacity', 'transform']);
            resetStyle(laptopLid, ['transform']);
            resetStyle(portrait, ['opacity', 'transform']);
            resetStyle(introBlock, ['opacity']);
            resetStyle(introLine, ['transform']);
            resetStyle(introCopy, ['opacity', 'transform']);
            resetStyle(ctaEl, ['opacity', 'transform']);
            resetStyle(ctaGloss, ['transform', 'opacity']);
            resetStyle(techDock, ['opacity', 'transform']);
            techBadges.forEach((b) => resetStyle(b, ['opacity', 'transform']));
            resetStyle(reactIcon, ['transform']);
            pills.forEach((p) => resetStyle(p, ['opacity', 'transform']));

            hero.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-visible'));

            html.classList.remove('intro-active', 'intro-curtain-locked');
            html.classList.add('intro-done');
            emitStartTyping();
        };

        const onKeyDown = (e) => {
            if (e.key === 'Escape') finishIntro();
        };

        const renderAt = (t) => {
            // ---------------- ATO I: ASSINATURA EM COBRE (0.00s -> 1.45s) ----------------
            if (!done.act1) {
                const introFadeIn = easeOutCubic(seg(t, 0.03, 0.28));
                const introFadeOut = 1 - easeInOutCubic(seg(t, 1.12, 1.45));
                studioIntro.style.opacity = (introFadeIn * introFadeOut).toFixed(3);

                const drift = t * 24;
                ghostTop.style.transform = `translate3d(${(-drift).toFixed(1)}px, 0, 0)`;
                ghostBottom.style.transform = `translate3d(${drift.toFixed(1)}px, 0, 0)`;

                crossTrack.style.transform = `scaleX(${easeOutExpo(seg(t, 0.05, 0.36)).toFixed(4)})`;
                const prog = easeInOutCubic(seg(t, 0.14, 1.05));
                crossFill.style.transform = `scaleX(${prog.toFixed(4)})`;
                const pct = Math.round(prog * 100);
                const pctStr = pct >= 100 ? '100% · PRONTO' : `${String(pct).padStart(2, '0')}%`;
                if (pctStr !== lastPctText) {
                    lastPctText = pctStr;
                    telemetryPct.textContent = pctStr;
                }
                telemetryRow.style.opacity = easeOutCubic(seg(t, 0.10, 0.34)).toFixed(3);

                const drawG = easeInOutCubic(seg(t, 0.10, 0.80));
                const drawH = easeInOutCubic(seg(t, 0.18, 0.90));
                ghPathG.style.strokeDashoffset = `${(metrics.ghSampleG.len * (1 - drawG)).toFixed(1)}`;
                ghPathH.style.strokeDashoffset = `${(metrics.ghSampleH.len * (1 - drawH)).toFixed(1)}`;
                ghStrokeGroup.style.opacity = (1 - easeOutCubic(seg(t, 0.80, 1.05))).toFixed(3);

                if (drawG > 0.02 && drawG < 0.99) {
                    const [gx, gy] = lookupSample(metrics.ghSampleG, drawG);
                    ghTipG.setAttribute('cx', gx.toFixed(1));
                    ghTipG.setAttribute('cy', gy.toFixed(1));
                    ghTipG.setAttribute('opacity', Math.sin(drawG * Math.PI).toFixed(2));
                } else {
                    ghTipG.setAttribute('opacity', '0');
                }
                if (drawH > 0.02 && drawH < 0.99) {
                    const [hx, hy] = lookupSample(metrics.ghSampleH, drawH);
                    ghTipH.setAttribute('cx', hx.toFixed(1));
                    ghTipH.setAttribute('cy', hy.toFixed(1));
                    ghTipH.setAttribute('opacity', Math.sin(drawH * Math.PI).toFixed(2));
                } else {
                    ghTipH.setAttribute('opacity', '0');
                }

                const fillOp = easeOutCubic(seg(t, 0.68, 0.98));
                ghFill.setAttribute('opacity', fillOp.toFixed(3));
                ghGlow.setAttribute('opacity', (fillOp * (1 - seg(t, 1.15, 1.55))).toFixed(3));

                const ghSheenP = seg(t, 0.90, 1.24);
                if (ghSheenP > 0 && ghSheenP < 1) {
                    ghSheenGroup.setAttribute('opacity', Math.sin(ghSheenP * Math.PI).toFixed(2));
                    ghSheenRect.setAttribute('x', lerp(-90, 290, easeInOutCubic(ghSheenP)).toFixed(1));
                } else {
                    ghSheenGroup.setAttribute('opacity', '0');
                }

                if (t >= 1.48) {
                    studioIntro.style.opacity = '0';
                    done.act1 = true;
                }
            }

            // ---------------- ATO II: VOO DO GH & NAVBAR (1.15s -> 2.25s) ----------------
            if (!done.ghFlight) {
                const headerSlide = easeOutExpo(seg(t, 1.35, 2.00));
                const headerY = lerp(-(metrics.headerHeight + 8), 0, headerSlide);
                header.style.transform = `translate3d(0, ${headerY.toFixed(1)}px, 0)`;
                header.style.opacity = easeOutCubic(seg(t, 1.35, 1.62)).toFixed(3);
                headerCap.style.opacity = (1 - easeOutCubic(seg(t, 1.78, 2.08))).toFixed(3);

                const flyP = easeInOutQuart(seg(t, 1.15, 1.98));
                const startX = metrics.vw * 0.5;
                const startY = metrics.vh * 0.45;
                const endX = metrics.logoTargetX;
                const endY = metrics.logoTargetY + headerY;
                const ghCX = cubicBezier(startX, lerp(startX, endX, 0.35), lerp(startX, endX, 0.78), endX, flyP);
                const ghCY = cubicBezier(startY, startY * 0.52, endY + 45, endY, flyP);
                const ghScale = lerp(1.0, metrics.logoTargetScale, flyP);

                flyingGh.style.opacity = (1 - easeOutCubic(seg(t, 1.90, 2.12))).toFixed(3);
                flyingGh.style.transform = `translate3d(${(ghCX - metrics.flyingW / 2).toFixed(1)}px, ${(ghCY - metrics.flyingH / 2).toFixed(1)}px, 0) scale(${ghScale.toFixed(4)})`;

                if (headerMonogram) headerMonogram.style.opacity = easeOutCubic(seg(t, 1.84, 2.08)).toFixed(3);
                if (headerDivider) headerDivider.style.transform = `scaleY(${easeOutExpo(seg(t, 1.76, 2.10)).toFixed(3)})`;
                if (headerBrandName) {
                    const bp = easeOutCubic(seg(t, 1.82, 2.14));
                    headerBrandName.style.opacity = bp.toFixed(3);
                    headerBrandName.style.transform = `translate3d(${lerp(-14, 0, bp).toFixed(1)}px, 0, 0)`;
                }
                headerLinks.forEach((link, idx) => {
                    const lp = easeOutCubic(seg(t, 1.78 + idx * 0.04, 2.12 + idx * 0.04));
                    link.style.opacity = lp.toFixed(3);
                    link.style.transform = `translate3d(0, ${lerp(-10, 0, lp).toFixed(1)}px, 0)`;
                });
                if (headerCta) {
                    const cp = easeOutCubic(seg(t, 1.96, 2.26));
                    headerCta.style.opacity = cp.toFixed(3);
                    headerCta.style.transform = `translate3d(${lerp(14, 0, cp).toFixed(1)}px, 0, 0)`;
                }
                if (mobileMenuIcon) {
                    const mp = easeOutCubic(seg(t, 1.88, 2.20));
                    mobileMenuIcon.style.opacity = mp.toFixed(3);
                    mobileMenuIcon.style.transform = `scale(${lerp(0.82, 1.0, mp).toFixed(3)})`;
                }

                if (t >= 2.28) {
                    flyingGh.style.opacity = '0';
                    headerCap.style.opacity = '0';
                    done.ghFlight = true;
                }
            }

            // ---------------- ATO II: PORTAL CARAMELO, FOTO & CORTINA DIAGONAL (1.22s -> 2.30s) ----------------
            if (!done.curtain && t >= 1.20) {
                if (shapeBack) {
                    const pBloom = easeOutBack(seg(t, 1.22, 2.02), 1.12);
                    shapeBack.style.opacity = easeOutCubic(seg(t, 1.22, 1.52)).toFixed(3);
                    shapeBack.style.transform = `rotate(-4deg) scale(${lerp(0.18, 1.0, pBloom).toFixed(4)}, ${lerp(0.24, 1.0, pBloom).toFixed(4)})`;
                }
                if (shapeFront) {
                    const fBloom = easeOutCubic(seg(t, 1.48, 2.18));
                    shapeFront.style.opacity = fBloom.toFixed(3);
                    shapeFront.style.transform = `rotate(-8deg) scale(${lerp(0.58, 1.0, fBloom).toFixed(4)})`;
                }
                if (portrait) {
                    const portRise = easeOutExpo(seg(t, 1.28, 2.15));
                    const portOp = easeOutCubic(seg(t, 1.28, 1.62));
                    const portY = lerp(74, 0, portRise);
                    const portScale = lerp(1.09, 1.0, portRise);
                    portrait.style.opacity = portOp.toFixed(3);
                    portrait.style.transform = `translateX(-50%) translate3d(0, ${portY.toFixed(1)}px, 0) scale(${portScale.toFixed(4)})`;
                }

                const peel = easeInOutQuart(seg(t, 1.55, 2.25));
                const seamFade = easeOutCubic(seg(t, 1.32, 1.58));
                if (peel >= 0.999) {
                    curtain.style.opacity = '0';
                    bottomCap.style.opacity = '0';
                    bottomCap.style.display = 'none';
                } else {
                    curtain.style.opacity = '1';
                    const sx = peel * (metrics.vw + 40);
                    const sy = peel * (metrics.vh + 40);
                    curtainTl.style.transform = `translate3d(${(-sx).toFixed(1)}px, ${(-sy).toFixed(1)}px, 0)`;
                    curtainBr.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
                    curtainSeam.setAttribute('stroke-opacity', (seamFade * (1 - peel) * 0.45).toFixed(3));
                    if (bottomCap.style.display !== 'none') {
                        bottomCap.style.transform = `translate3d(0, ${(peel * 115).toFixed(1)}%, 0)`;
                        bottomCap.style.opacity = (1 - easeOutCubic(seg(t, 1.95, 2.26))).toFixed(3);
                    }
                }
                if (heroGrid) {
                    heroGrid.style.opacity = lerp(0, 0.2, easeOutCubic(seg(t, 1.66, 2.25))).toFixed(3);
                }

                if (t >= 2.28) {
                    curtain.style.opacity = '0';
                    done.curtain = true;
                }
            }

            // ---------------- ATO III: TIPOGRAFIA EM CAMADAS & ÓRBITAS (2.05s -> 3.35s) ----------------
            if (!done.firstTitle && firstTitle && t >= 2.05) {
                firstTitle.style.opacity = '1';
                firstChars.forEach((ch, idx) => {
                    const cp = easeOutExpo(seg(t, 2.05 + idx * 0.036, 2.58 + idx * 0.036));
                    ch.style.opacity = clamp01(cp * 1.45).toFixed(3);
                    ch.style.transform = `translate3d(0, ${lerp(112, 0, cp).toFixed(1)}%, 0)`;
                });
                if (t >= 2.86) done.firstTitle = true;
            }

            if (!done.lastTitle && lastTitle && t >= 2.30) {
                lastTitle.style.opacity = '1';
                lastChars.forEach((ch, idx) => {
                    const cp = easeOutExpo(seg(t, 2.30 + idx * 0.032, 2.84 + idx * 0.032));
                    ch.style.opacity = clamp01(cp * 1.45).toFixed(3);
                    ch.style.transform = `translate3d(0, ${lerp(115, 0, cp).toFixed(1)}%, 0)`;
                });
                if (t >= 3.14) done.lastTitle = true;
            }

            if (!done.orbits && t >= 2.60) {
                orbitPaths.forEach((p, idx) => {
                    const start = idx === 0 ? 2.60 : 2.74;
                    const end = idx === 0 ? 3.28 : 3.38;
                    const op = easeInOutCubic(seg(t, start, end));
                    const sample = metrics.orbitSamples[idx];
                    p.style.opacity = t >= start ? '1' : '0';
                    p.style.strokeDashoffset = `${(sample.len * (1 - op)).toFixed(1)}`;
                    const spark = orbitSparks[idx];
                    if (spark) {
                        if (op > 0.01 && op < 0.99) {
                            const [sx, sy] = lookupSample(sample, op);
                            spark.setAttribute('cx', sx.toFixed(1));
                            spark.setAttribute('cy', sy.toFixed(1));
                            spark.setAttribute('opacity', Math.sin(op * Math.PI).toFixed(2));
                        } else {
                            spark.setAttribute('opacity', '0');
                        }
                    }
                });
                if (t >= 3.40) done.orbits = true;
            }

            // ---------------- ATO IV: JANELA 3D, MACBOOK, COPY, CTA, TECH & PÍLULAS (3.25s -> 4.65s) ----------------
            if (!done.act4Window && codeWindow && t >= 3.25) {
                const winP = easeOutExpo(seg(t, 3.25, 3.82));
                codeWindow.style.opacity = clamp01(winP * 1.45).toFixed(3);
                codeWindow.style.transform = `perspective(900px) rotate(-5deg) scale(${codeWindowRestScale.toFixed(3)}) translate3d(${lerp(32, 0, winP).toFixed(1)}px, 0, 0) rotateY(${lerp(-28, 0, winP).toFixed(2)}deg)`;
                codeBars.forEach((b, i) => {
                    const bp = easeOutExpo(seg(t, 3.38 + i * 0.05, 3.74 + i * 0.05));
                    b.style.transform = `scaleX(${bp.toFixed(3)})`;
                });
                if (t >= 3.92) done.act4Window = true;
            }

            if (!done.act4Laptop && t >= 3.32) {
                if (laptop) {
                    const lapIn = easeOutCubic(seg(t, 3.32, 3.68));
                    laptop.style.opacity = lapIn.toFixed(3);
                    laptop.style.transform = `rotate(-4deg) translate3d(0, ${lerp(24, 0, lapIn).toFixed(1)}px, 0)`;
                }
                if (laptopLid) {
                    const lidP = seg(t, 3.38, 4.08);
                    let lidScaleY = 0.055;
                    if (lidP > 0) {
                        if (lidP < 0.78) lidScaleY = lerp(0.055, 1.028, easeOutCubic(lidP / 0.78));
                        else lidScaleY = lerp(1.028, 1.0, easeInOutCubic((lidP - 0.78) / 0.22));
                    }
                    laptopLid.style.transform = `scaleY(${lidScaleY.toFixed(4)})`;
                }
                if (t >= 4.10) done.act4Laptop = true;
            }

            if (t >= TYPING_START_SEC) emitStartTyping();

            if (!done.act4Left && t >= 3.40) {
                if (eyebrow) {
                    eyebrow.style.opacity = '1';
                    if (eyebrowBar) eyebrowBar.style.transform = `scaleX(${easeOutExpo(seg(t, 3.40, 3.78)).toFixed(3)})`;
                    if (eyebrowText) {
                        const ep = easeOutCubic(seg(t, 3.50, 3.88));
                        eyebrowText.style.opacity = ep.toFixed(3);
                        eyebrowText.style.transform = `translate3d(${lerp(-20, 0, ep).toFixed(1)}px, 0, 0)`;
                    }
                }
                if (introBlock) {
                    introBlock.style.opacity = '1';
                    if (introLine) introLine.style.transform = `scaleX(${easeOutExpo(seg(t, 3.52, 3.86)).toFixed(3)})`;
                    if (introCopy) {
                        const cp = easeOutExpo(seg(t, 3.58, 4.06));
                        introCopy.style.opacity = cp.toFixed(3);
                        introCopy.style.transform = `translate3d(0, ${lerp(105, 0, cp).toFixed(1)}%, 0)`;
                    }
                    if (ctaEl) {
                        const btnPop = easeOutBack(seg(t, 3.78, 4.20), 1.15);
                        ctaEl.style.opacity = easeOutCubic(seg(t, 3.78, 4.02)).toFixed(3);
                        ctaEl.style.transform = `translate3d(0, ${lerp(20, 0, btnPop).toFixed(1)}px, 0) scale(${lerp(0.92, 1.0, btnPop).toFixed(4)})`;
                    }
                    if (ctaGloss) {
                        const gp = seg(t, 4.16, 4.62);
                        if (gp > 0 && gp < 1) {
                            const ge = easeInOutCubic(gp);
                            ctaGloss.style.transform = `translate3d(${lerp(-150, 320, ge).toFixed(1)}%, 0, 0) skewX(-24deg)`;
                            ctaGloss.style.opacity = Math.sin(ge * Math.PI).toFixed(3);
                        } else {
                            ctaGloss.style.opacity = '0';
                        }
                    }
                }
                if (techDock) {
                    const dp = easeOutCubic(seg(t, 3.92, 4.28));
                    techDock.style.opacity = dp.toFixed(3);
                    techDock.style.transform = `translate3d(0, ${lerp(18, 0, dp).toFixed(1)}px, 0)`;
                    techBadges.forEach((b, i) => {
                        const bp = easeOutBack(seg(t, 4.00 + i * 0.05, 4.34 + i * 0.05), 1.4);
                        b.style.opacity = clamp01(bp * 1.5).toFixed(3);
                        const extraRot = b.classList.contains('hero-editorial__tech-tailwind') ? -12 : 0;
                        b.style.transform = `scale(${lerp(0.5, 1.0, bp).toFixed(3)}) rotate(${extraRot}deg)`;
                    });
                    if (reactIcon) {
                        reactIcon.style.transform = `rotate(${(t * 20).toFixed(1)}deg)`;
                    }
                }
                if (t >= 4.64) done.act4Left = true;
            }

            if (t >= 3.62) {
                pillEntries.forEach(({ pill, ripple }, i) => {
                    const start = 3.62 + i * 0.16;
                    const snap = easeOutBack(seg(t, start, start + 0.34), 1.42);
                    const op = easeOutCubic(seg(t, start, start + 0.18));
                    pill.style.opacity = op.toFixed(3);
                    pill.style.transform = `scale(${lerp(0.64, 1.0, snap).toFixed(4)})`;

                    const ripP = seg(t, start + 0.06, start + 0.56);
                    if (ripP > 0 && ripP < 1) {
                        const re = easeOutCubic(ripP);
                        ripple.style.opacity = ((1 - re) * 0.62).toFixed(3);
                        ripple.style.transform = `scale(${lerp(0.85, 1.48, re).toFixed(3)})`;
                    } else {
                        ripple.style.opacity = '0';
                    }
                });
            }
        };

        const startPlayback = () => {
            measureLayout();
            window.addEventListener('resize', measureLayout);
            window.addEventListener('keydown', onKeyDown);
            renderAt(0);

            let startPerf = null;
            failsafeId = window.setTimeout(finishIntro, HARD_FAILSAFE_MS);

            const tick = (now) => {
                if (finished) return;
                if (startPerf === null) startPerf = now;
                const elapsedSec = (now - startPerf) / 1000;
                if (elapsedSec >= TOTAL_DURATION_SEC) {
                    renderAt(TOTAL_DURATION_SEC);
                    finishIntro();
                    return;
                }
                renderAt(elapsedSec);
                rafId = requestAnimationFrame(tick);
            };
            rafId = requestAnimationFrame(tick);
        };

        const waitFonts = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
        const waitPortrait = portraitImg
            ? (portraitImg.complete
                ? (portraitImg.decode ? portraitImg.decode().catch(() => {}) : Promise.resolve())
                : new Promise((res) => {
                    portraitImg.addEventListener('load', res, { once: true });
                    portraitImg.addEventListener('error', res, { once: true });
                }))
            : Promise.resolve();
        const timeoutGate = new Promise((res) => window.setTimeout(res, 220));

        // Posicionar bottomCap imediatamente antes mesmo das fontes carregarem
        const initHeroBottom = Math.floor(hero.getBoundingClientRect().bottom) - 2;
        if (initHeroBottom < window.innerHeight + 4) {
            bottomCap.style.display = 'block';
            bottomCap.style.top = `${Math.max(0, initHeroBottom)}px`;
        } else {
            bottomCap.style.display = 'none';
        }

        Promise.race([Promise.all([waitFonts, waitPortrait]), timeoutGate]).then(() => {
            if (!finished) startPlayback();
        });
    });
})();
