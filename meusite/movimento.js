document.addEventListener('DOMContentLoaded', () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revealItems = document.querySelectorAll('[data-reveal]');
    const laptopCode = document.getElementById('hero-laptop-code');
    const codeTokens = [
        { text: 'const', type: 'keyword' },
        { text: ' portfolio ', type: 'variable' },
        { text: '=', type: 'operator' },
        { text: ' {\n  ', type: 'punctuation' },
        { text: 'nome', type: 'property' },
        { text: ': ', type: 'operator' },
        { text: "'Gustavo Henrique'", type: 'string' },
        { text: ',\n  ', type: 'punctuation' },
        { text: 'foco', type: 'property' },
        { text: ': ', type: 'operator' },
        { text: "'sites e sistemas'", type: 'string' },
        { text: ',\n  ', type: 'punctuation' },
        { text: 'stack', type: 'property' },
        { text: ': ', type: 'operator' },
        { text: '[', type: 'punctuation' },
        { text: "'React'", type: 'string' },
        { text: ', ', type: 'punctuation' },
        { text: "'Next.js'", type: 'string' },
        { text: ', ', type: 'punctuation' },
        { text: "'Bootstrap'", type: 'string' },
        { text: ']\n', type: 'punctuation' },
        { text: '};\n\n', type: 'punctuation' },
        { text: 'function', type: 'keyword' },
        { text: ' criarProjeto', type: 'function' },
        { text: '() {\n  ', type: 'punctuation' },
        { text: 'return', type: 'keyword' },
        { text: ' portfolio', type: 'variable' },
        { text: ';\n}', type: 'punctuation' }
    ];

    if (laptopCode) {
        const screenMask = laptopCode.closest('.hero-editorial__screen-mask');
        const buildBadge = document.getElementById('hero-build-badge');
        const createTokenElement = (token) => {
            const element = document.createElement('span');
            element.className = `hero-editorial__code-token--${token.type}`;
            laptopCode.appendChild(element);
            return element;
        };

        if (reduceMotion) {
            codeTokens.forEach((token) => {
                const element = createTokenElement(token);
                element.textContent = token.text;
            });
            if (buildBadge) buildBadge.classList.add('is-ready');
        } else {
            let tokenIndex = 0;
            let characterIndex = 0;
            let tokenElement = createTokenElement(codeTokens[tokenIndex]);
            let hasStartedTyping = false;

            const typeNextCharacter = () => {
                if (tokenIndex >= codeTokens.length) {
                    if (buildBadge) buildBadge.classList.add('is-ready');
                    return;
                }

                const token = codeTokens[tokenIndex];
                const character = token.text[characterIndex];
                tokenElement.textContent += character;
                characterIndex += 1;

                if (characterIndex >= token.text.length) {
                    tokenIndex += 1;
                    characterIndex = 0;
                    if (tokenIndex < codeTokens.length) {
                        tokenElement = createTokenElement(codeTokens[tokenIndex]);
                    }
                }

                let delay = 22;
                if (character === '\n') delay = 65;
                else if (character === ' ') delay = 12;
                else if (/[{}\[\];,]/.test(character)) delay = 38;

                window.setTimeout(typeNextCharacter, delay);
            };

            const startTyping = () => {
                if (hasStartedTyping) return;
                hasStartedTyping = true;
                if (screenMask) screenMask.classList.add('is-typing');
                typeNextCharacter();
            };

            const waitIntro = document.documentElement.classList.contains('intro-active');
            if (waitIntro) {
                window.addEventListener('hero-intro:start-typing', startTyping, { once: true });
                window.setTimeout(startTyping, 5600);
            } else {
                window.setTimeout(startTyping, 1050);
            }
        }
    }

    if (reduceMotion) {
        revealItems.forEach((item) => item.classList.add('is-visible'));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });

    revealItems.forEach((item) => observer.observe(item));

    document.querySelectorAll('[data-parallax-root]').forEach((root) => {
        root.addEventListener('pointermove', (event) => {
            const rect = root.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
            const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
            root.style.setProperty('--move-x', `${(x * 12).toFixed(1)}px`);
            root.style.setProperty('--move-y', `${(y * 10).toFixed(1)}px`);
            root.style.setProperty('--move-x-reverse', `${(x * -8).toFixed(1)}px`);
            root.style.setProperty('--move-y-reverse', `${(y * -6).toFixed(1)}px`);
        });

        root.addEventListener('pointerleave', () => {
            root.style.setProperty('--move-x', '0px');
            root.style.setProperty('--move-y', '0px');
            root.style.setProperty('--move-x-reverse', '0px');
            root.style.setProperty('--move-y-reverse', '0px');
        });
    });

    document.querySelectorAll('[data-tilt]').forEach((card) => {
        card.addEventListener('pointermove', (event) => {
            if (event.pointerType === 'touch') return;
            const rect = card.getBoundingClientRect();
            const rotateY = ((event.clientX - rect.left) / rect.width - 0.5) * 7;
            const rotateX = -((event.clientY - rect.top) / rect.height - 0.5) * 7;
            card.style.setProperty('--tilt-x', `${rotateX.toFixed(2)}deg`);
            card.style.setProperty('--tilt-y', `${rotateY.toFixed(2)}deg`);
        });

        card.addEventListener('pointerleave', () => {
            card.style.setProperty('--tilt-x', '0deg');
            card.style.setProperty('--tilt-y', '0deg');
        });
    });

    const progress = document.createElement('span');
    progress.className = 'page-progress';
    progress.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progress);

    const updateProgress = () => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const value = scrollable > 0 ? window.scrollY / scrollable : 0;
        progress.style.transform = `scaleX(${Math.min(1, Math.max(0, value))})`;
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
});
