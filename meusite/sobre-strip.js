document.addEventListener('DOMContentLoaded', () => {
    const strip = document.querySelector('[data-about-strip]');
    if (!strip) return;

    const cards = [...strip.querySelectorAll('.profile-fact')];
    const mobile = window.matchMedia('(max-width: 680px)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const nav = document.createElement('div');
    nav.className = 'about-strip__nav';
    nav.setAttribute('aria-label', 'Navegação das informações sobre mim');

    const buttons = cards.map((card, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', `Mostrar ${card.querySelector('h3')?.textContent || `item ${index + 1}`}`);
        nav.appendChild(button);
        return button;
    });

    strip.insertAdjacentElement('afterend', nav);

    let activeIndex = 0;
    let timer = 0;
    let resumeTimer = 0;
    let scrollFrame = 0;

    const paint = () => {
        cards.forEach((card, index) => card.classList.toggle('is-strip-active', index === activeIndex));
        buttons.forEach((button, index) => {
            button.classList.toggle('is-active', index === activeIndex);
            button.setAttribute('aria-current', String(index === activeIndex));
        });
    };

    const goTo = (index, behavior = 'smooth') => {
        if (!mobile.matches) return;
        activeIndex = (index + cards.length) % cards.length;
        const card = cards[activeIndex];
        const stripRect = strip.getBoundingClientRect();
        const cardRect = card.getBoundingClientRect();
        const left = strip.scrollLeft + cardRect.left - stripRect.left - (strip.clientWidth - card.clientWidth) / 2;
        strip.scrollTo({ left, behavior: reducedMotion.matches ? 'auto' : behavior });
        paint();
    };

    const stop = () => {
        window.clearInterval(timer);
        timer = 0;
    };

    const start = () => {
        stop();
        if (!mobile.matches || reducedMotion.matches || document.hidden) return;
        timer = window.setInterval(() => goTo(activeIndex + 1), 4600);
    };

    const pauseForInteraction = () => {
        stop();
        window.clearTimeout(resumeTimer);
        resumeTimer = window.setTimeout(start, 8000);
    };

    buttons.forEach((button, index) => {
        button.addEventListener('click', () => {
            goTo(index);
            pauseForInteraction();
        });
    });

    strip.addEventListener('touchstart', pauseForInteraction, { passive: true });
    strip.addEventListener('pointerdown', pauseForInteraction);
    strip.addEventListener('scroll', () => {
        window.cancelAnimationFrame(scrollFrame);
        scrollFrame = window.requestAnimationFrame(() => {
            const center = strip.getBoundingClientRect().left + strip.clientWidth / 2;
            activeIndex = cards.reduce((best, card, index) => {
                const rect = card.getBoundingClientRect();
                const distance = Math.abs(rect.left + rect.width / 2 - center);
                return distance < best.distance ? { index, distance } : best;
            }, { index: 0, distance: Number.POSITIVE_INFINITY }).index;
            paint();
        });
    }, { passive: true });

    mobile.addEventListener('change', () => {
        activeIndex = 0;
        paint();
        if (mobile.matches) goTo(0, 'auto');
        start();
    });

    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
    paint();
    if (mobile.matches) window.requestAnimationFrame(() => goTo(0, 'auto'));
    start();
});
