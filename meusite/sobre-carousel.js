document.addEventListener('DOMContentLoaded', () => {
    const carousel = document.querySelector('[data-about-carousel]');
    if (!carousel) return;

    const track = carousel.querySelector('.about-carousel__track');
    const viewport = carousel.querySelector('.about-carousel__viewport');
    const slides = [...carousel.querySelectorAll('[data-about-slide]')];
    const dots = [...carousel.querySelectorAll('[data-about-dot]')];
    const previousButton = carousel.querySelector('[data-about-prev]');
    const nextButton = carousel.querySelector('[data-about-next]');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileLayout = window.matchMedia('(max-width: 680px)');
    const intervalTime = 5600;
    let activeIndex = 0;
    let autoplayTimer = 0;
    let resumeTimer = 0;
    let touchStartX = 0;
    let interactionPaused = false;

    const render = () => {
        if (!mobileLayout.matches) {
            track.style.removeProperty('transform');
            slides.forEach((slide) => {
                slide.classList.add('is-active');
                slide.setAttribute('aria-hidden', 'false');
            });
            return;
        }

        track.style.transform = `translate3d(-${activeIndex * 100}%, 0, 0)`;

        slides.forEach((slide, index) => {
            const active = index === activeIndex;
            slide.classList.toggle('is-active', active);
            slide.setAttribute('aria-hidden', String(!active));
        });

        dots.forEach((dot, index) => {
            const active = index === activeIndex;
            dot.classList.toggle('is-active', active);
            dot.setAttribute('aria-current', String(active));
            dot.tabIndex = active ? 0 : -1;
        });
    };

    const stopAutoplay = () => {
        window.clearInterval(autoplayTimer);
        autoplayTimer = 0;
    };

    const startAutoplay = () => {
        stopAutoplay();
        if (!mobileLayout.matches || reducedMotion.matches || interactionPaused || document.hidden) return;

        autoplayTimer = window.setInterval(() => {
            activeIndex = (activeIndex + 1) % slides.length;
            render();
        }, intervalTime);
    };

    const pauseAfterInteraction = () => {
        interactionPaused = true;
        stopAutoplay();
        window.clearTimeout(resumeTimer);
        resumeTimer = window.setTimeout(() => {
            interactionPaused = false;
            startAutoplay();
        }, 9000);
    };

    const goTo = (index, userInitiated = false) => {
        activeIndex = (index + slides.length) % slides.length;
        render();
        if (userInitiated) pauseAfterInteraction();
    };

    previousButton.addEventListener('click', () => goTo(activeIndex - 1, true));
    nextButton.addEventListener('click', () => goTo(activeIndex + 1, true));

    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => goTo(index, true));
    });

    carousel.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        goTo(activeIndex + (event.key === 'ArrowRight' ? 1 : -1), true);
    });

    carousel.addEventListener('pointerenter', stopAutoplay);
    carousel.addEventListener('pointerleave', startAutoplay);
    carousel.addEventListener('focusin', stopAutoplay);
    carousel.addEventListener('focusout', () => {
        window.setTimeout(() => {
            if (!carousel.contains(document.activeElement)) startAutoplay();
        }, 0);
    });

    viewport.addEventListener('touchstart', (event) => {
        touchStartX = event.changedTouches[0].clientX;
        stopAutoplay();
    }, { passive: true });

    viewport.addEventListener('touchend', (event) => {
        const distance = event.changedTouches[0].clientX - touchStartX;
        if (Math.abs(distance) > 42) goTo(activeIndex + (distance < 0 ? 1 : -1), true);
        else pauseAfterInteraction();
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopAutoplay();
        else startAutoplay();
    });

    reducedMotion.addEventListener('change', startAutoplay);
    mobileLayout.addEventListener('change', () => {
        activeIndex = 0;
        interactionPaused = false;
        window.clearTimeout(resumeTimer);
        render();
        startAutoplay();
    });
    viewport.setAttribute('aria-live', 'off');
    render();
    startAutoplay();
});
