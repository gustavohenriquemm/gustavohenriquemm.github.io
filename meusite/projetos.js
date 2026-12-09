document.addEventListener('DOMContentLoaded', () => {
    const tabs = [...document.querySelectorAll('[data-project-category]')];
    const panels = [...document.querySelectorAll('[data-project-panel]')];
    const mobileCarousel = window.matchMedia('(max-width: 680px)');
    const projectGrids = panels
        .map((panel) => panel.querySelector('.project-grid'))
        .filter(Boolean);

    if (!tabs.length || !panels.length) return;

    const navMap = new Map();

    const centerItem = (container, item, smooth = true) => {
        if (!container || !item) return;
        const containerRect = container.getBoundingClientRect();
        const itemRect = item.getBoundingClientRect();
        if (!containerRect.width || !itemRect.width) return;
        const delta = (itemRect.left + itemRect.width / 2) - (containerRect.left + containerRect.width / 2);
        const targetLeft = Math.max(0, container.scrollLeft + delta);
        container.scrollTo({ left: targetLeft, behavior: smooth ? 'smooth' : 'auto' });
    };

    const getNavControl = (grid) => {
        if (navMap.has(grid)) return navMap.get(grid);
        const cards = [...grid.querySelectorAll('.project-work')];
        if (cards.length <= 1) return null;

        const nav = document.createElement('div');
        nav.className = 'project-carousel-nav';
        nav.setAttribute('aria-label', 'Navegação entre projetos');

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'project-carousel-nav__btn';
        prevBtn.setAttribute('aria-label', 'Projeto anterior');
        prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i>';

        const dotsWrap = document.createElement('div');
        dotsWrap.className = 'project-carousel-nav__dots';
        const dots = cards.map((card, idx) => {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'project-carousel-nav__dot';
            dot.setAttribute('aria-label', `Ver projeto ${idx + 1}`);
            dot.addEventListener('click', () => centerItem(grid, card, true));
            dotsWrap.appendChild(dot);
            return dot;
        });

        const counter = document.createElement('span');
        counter.className = 'project-carousel-nav__counter';

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'project-carousel-nav__btn';
        nextBtn.setAttribute('aria-label', 'Próximo projeto');
        nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>';

        nav.appendChild(prevBtn);
        nav.appendChild(dotsWrap);
        nav.appendChild(counter);
        nav.appendChild(nextBtn);

        grid.insertAdjacentElement('afterend', nav);

        const state = { nav, prevBtn, nextBtn, dots, counter, activeIndex: 0 };
        prevBtn.addEventListener('click', () => {
            const target = Math.max(0, state.activeIndex - 1);
            centerItem(grid, cards[target], true);
        });
        nextBtn.addEventListener('click', () => {
            const target = Math.min(cards.length - 1, state.activeIndex + 1);
            centerItem(grid, cards[target], true);
        });

        navMap.set(grid, state);
        return state;
    };

    const updateCarouselSelection = (grid) => {
        const cards = [...grid.querySelectorAll('.project-work')];
        if (!cards.length) return;

        if (!mobileCarousel.matches) {
            cards.forEach((card) => {
                card.classList.remove('is-carousel-active');
                card.removeAttribute('aria-current');
            });
            return;
        }

        const gridRect = grid.getBoundingClientRect();
        if (!gridRect.width) return;
        const gridCenterX = gridRect.left + gridRect.width / 2;

        let selectedIndex = 0;
        let shortestDistance = Number.POSITIVE_INFINITY;

        cards.forEach((card, idx) => {
            const rect = card.getBoundingClientRect();
            const cardCenterX = rect.left + rect.width / 2;
            const distance = Math.abs(gridCenterX - cardCenterX);
            if (distance < shortestDistance) {
                shortestDistance = distance;
                selectedIndex = idx;
            }
        });

        cards.forEach((card, idx) => {
            const selected = idx === selectedIndex;
            card.classList.toggle('is-carousel-active', selected);
            if (selected) card.setAttribute('aria-current', 'true');
            else card.removeAttribute('aria-current');
        });

        const navState = getNavControl(grid);
        if (navState) {
            navState.activeIndex = selectedIndex;
            navState.prevBtn.disabled = selectedIndex <= 0;
            navState.nextBtn.disabled = selectedIndex >= cards.length - 1;
            navState.counter.textContent = `${String(selectedIndex + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
            navState.dots.forEach((dot, idx) => {
                dot.classList.toggle('is-active', idx === selectedIndex);
            });
        }
    };

    const prepareMobileCarousels = () => {
        projectGrids.forEach((grid) => {
            getNavControl(grid);
            updateCarouselSelection(grid);
        });
    };

    projectGrids.forEach((grid) => {
        let animationFrame = 0;

        grid.addEventListener('scroll', () => {
            cancelAnimationFrame(animationFrame);
            animationFrame = requestAnimationFrame(() => updateCarouselSelection(grid));
        }, { passive: true });

        // Ao tocar em um card lateral embaçado, centraliza ele com animação em vez de abrir link acidentalmente
        grid.addEventListener('click', (event) => {
            if (!mobileCarousel.matches) return;
            const card = event.target.closest('.project-work');
            if (!card || card.classList.contains('is-carousel-active')) return;
            event.preventDefault();
            event.stopPropagation();
            centerItem(grid, card, true);
        }, true);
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
                getNavControl(selectedGrid);
                const cards = [...selectedGrid.querySelectorAll('.project-work')];
                // Começar no card 2 quando há 3+ projetos (mostra os dois lados embaçados!) ou card 1 quando há 2
                const startIndex = cards.length >= 3 ? 1 : 0;
                const initialCard = cards[startIndex];
                if (initialCard) {
                    centerItem(selectedGrid, initialCard, false);
                }
                updateCarouselSelection(selectedGrid);

                const folderTrack = tab.parentElement;
                centerItem(folderTrack, tab, true);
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
