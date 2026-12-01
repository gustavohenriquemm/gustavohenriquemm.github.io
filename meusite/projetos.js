document.addEventListener('DOMContentLoaded', () => {
    const tabs = [...document.querySelectorAll('[data-project-category]')];
    const panels = [...document.querySelectorAll('[data-project-panel]')];
    const mobileCarousel = window.matchMedia('(max-width: 680px)');
    const projectGrids = panels
        .map((panel) => panel.querySelector('.project-grid'))
        .filter(Boolean);

    if (!tabs.length || !panels.length) return;

    const updateCarouselSelection = (grid) => {
        const cards = [...grid.querySelectorAll('.project-work')];

        if (!mobileCarousel.matches) {
            cards.forEach((card) => {
                card.classList.remove('is-carousel-active');
                card.removeAttribute('aria-current');
            });
            return;
        }

        const gridCenter = grid.scrollLeft + (grid.clientWidth / 2);
        let selectedCard = cards[0];
        let shortestDistance = Number.POSITIVE_INFINITY;

        cards.forEach((card) => {
            const cardCenter = card.offsetLeft + (card.offsetWidth / 2);
            const distance = Math.abs(gridCenter - cardCenter);

            if (distance < shortestDistance) {
                shortestDistance = distance;
                selectedCard = card;
            }
        });

        cards.forEach((card) => {
            const selected = card === selectedCard;
            card.classList.toggle('is-carousel-active', selected);

            if (selected) card.setAttribute('aria-current', 'true');
            else card.removeAttribute('aria-current');
        });
    };

    const prepareMobileCarousels = () => {
        projectGrids.forEach((grid) => updateCarouselSelection(grid));
    };

    projectGrids.forEach((grid) => {
        let animationFrame = 0;

        grid.addEventListener('scroll', () => {
            cancelAnimationFrame(animationFrame);
            animationFrame = requestAnimationFrame(() => updateCarouselSelection(grid));
        }, { passive: true });
    });

    const selectCategory = (tab, shouldMoveFocus = false) => {
        const category = tab.dataset.projectCategory;

        tabs.forEach((item) => {
            const selected = item === tab;
            item.classList.toggle('is-active', selected);
            item.setAttribute('aria-selected', String(selected));
            item.tabIndex = selected ? 0 : -1;
        });

        panels.forEach((panel) => {
            panel.hidden = panel.dataset.projectPanel !== category;
        });

        requestAnimationFrame(() => {
            const selectedPanel = panels.find((panel) => panel.dataset.projectPanel === category);
            const selectedGrid = selectedPanel?.querySelector('.project-grid');

            if (selectedGrid && mobileCarousel.matches) {
                const cards = [...selectedGrid.querySelectorAll('.project-work')];
                const initialCard = cards[Math.min(1, cards.length - 1)];
                const centeredCardPosition = initialCard
                    ? initialCard.offsetLeft - ((selectedGrid.clientWidth - initialCard.offsetWidth) / 2)
                    : 0;
                selectedGrid.scrollLeft = Math.max(0, centeredCardPosition);
                updateCarouselSelection(selectedGrid);

                const folderTrack = tab.parentElement;
                const centeredPosition = tab.offsetLeft - ((folderTrack.clientWidth - tab.offsetWidth) / 2);
                folderTrack.scrollTo({ left: Math.max(0, centeredPosition), behavior: 'smooth' });
            }
        });

        if (shouldMoveFocus) tab.focus();
    };

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => selectCategory(tab));

        tab.addEventListener('keydown', (event) => {
            let nextIndex = index;

            if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                nextIndex = (index + 1) % tabs.length;
            } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                nextIndex = (index - 1 + tabs.length) % tabs.length;
            } else if (event.key === 'Home') {
                nextIndex = 0;
            } else if (event.key === 'End') {
                nextIndex = tabs.length - 1;
            } else {
                return;
            }

            event.preventDefault();
            selectCategory(tabs[nextIndex], true);
        });
    });

    mobileCarousel.addEventListener('change', prepareMobileCarousels);
    window.addEventListener('resize', prepareMobileCarousels, { passive: true });
    if (mobileCarousel.matches && tabs.length > 1) selectCategory(tabs[1]);
    else prepareMobileCarousels();
});
