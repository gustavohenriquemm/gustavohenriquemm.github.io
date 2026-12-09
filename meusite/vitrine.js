/* ============================================================================
   RENDERIZADOR DAS VITRINES ISOLADAS & CENTRAL DE LINKS CONTATO10
   ============================================================================ */

(() => {
    const config = window.VITRINE_CONFIG;
    const mount = document.getElementById('vitrine-app');
    if (!config || !mount) return;

    const mode = document.body.dataset.vitrine || '';
    const base = document.body.dataset.base || '../../';
    const { author, vitrines, order } = config;

    const escapeHtml = (str) =>
        String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

    const waUrl = (text) =>
        `https://wa.me/${author.whatsappNumber}?text=${encodeURIComponent(text || '')}`;

    const assetPath = (rel) => `${base}${rel}`;

    const activateReveals = () => {
        const items = [...mount.querySelectorAll('[data-v-reveal]')];
        if (!items.length) return;

        const reduce =
            window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduce || typeof IntersectionObserver === 'undefined') {
            items.forEach((el) => el.classList.add('is-visible'));
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                });
            },
            { threshold: 0.08, rootMargin: '0px 0px -4% 0px' }
        );

        items.forEach((el, idx) => {
            el.style.transitionDelay = `${Math.min(idx % 3, 2) * 70}ms`;
            observer.observe(el);
        });
    };

    const copyText = async (text) => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch (_) {}
        }
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            return ok;
        } catch (_) {
            return false;
        }
    };

    const flashCopied = (btn, originalHtml) => {
        btn.classList.add('is-copied');
        btn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Copiado!';
        window.clearTimeout(btn._copyTimer);
        btn._copyTimer = window.setTimeout(() => {
            btn.classList.remove('is-copied');
            btn.innerHTML = originalHtml;
        }, 2100);
    };

    const renderHeader = (badgeText, rightContent) => `
        <header class="v-header">
            <div class="v-shell v-header__inner">
                <a class="v-brand" href="#TOPO" aria-label="${escapeHtml(author.name)}">
                    <span class="v-brand__mono" aria-hidden="true">${escapeHtml(author.brandMono)}</span>
                    <span class="v-brand__div" aria-hidden="true"></span>
                    <span class="v-brand__name">Gustavo <strong>Henrique</strong></span>
                </a>
                <div class="v-header__right">
                    <span class="v-niche-pill">${escapeHtml(badgeText)}</span>
                    ${rightContent}
                </div>
            </div>
        </header>
    `;

    const renderFooter = () => `
        <footer class="v-footer">
            <div class="v-shell v-footer__inner">
                <p><strong>${escapeHtml(author.name)}</strong> · ${escapeHtml(author.role)}</p>
                <div class="v-footer__links">
                    <a href="${waUrl('Olá Gustavo! Vi sua vitrine e gostaria de conversar.')}" target="_blank" rel="noopener noreferrer">
                        <i class="fa-brands fa-whatsapp" aria-hidden="true"></i> ${escapeHtml(author.whatsappDisplay)}
                    </a>
                    <a href="mailto:${escapeHtml(author.email)}">
                        <i class="fa-solid fa-envelope" aria-hidden="true"></i> ${escapeHtml(author.email)}
                    </a>
                    <a href="${escapeHtml(author.instagram)}" target="_blank" rel="noopener noreferrer">
                        <i class="fa-brands fa-instagram" aria-hidden="true"></i> @guhhh.mm
                    </a>
                </div>
            </div>
        </footer>
    `;

    const renderVitrine = (slug) => {
        const data = vitrines[slug];
        if (!data) {
            mount.innerHTML = `
                <main class="v-shell v-section">
                    <h1 class="v-section__title">Vitrine não encontrada</h1>
                    <p class="v-hero__sub">Escolha um segmento na <a href="../">central de vitrines</a>.</p>
                </main>
            `;
            return;
        }

        const count = data.projects.length;
        const gridClass =
            count === 1 ? 'v-grid v-grid--single' : count === 2 ? 'v-grid v-grid--two' : 'v-grid';

        const cardsHtml = data.projects
            .map((proj, index) => {
                const num = String(index + 1).padStart(2, '0');
                const bioClass = proj.frameType === 'bio' ? ' v-card--bio' : '';
                const highlightsHtml = proj.highlights
                    .map(
                        (item) =>
                            `<li><i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>${escapeHtml(item)}</span></li>`
                    )
                    .join('');

                return `
                    <article class="v-card${bioClass}" data-v-reveal>
                        <a class="v-card__media" href="${escapeHtml(proj.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(proj.ctaLabel)} — ${escapeHtml(proj.title)}">
                            <div class="v-browser-bar" aria-hidden="true">
                                <span class="v-browser-dots"><i></i><i></i><i></i></span>
                                <span>Modelo ${num} · Demonstração</span>
                            </div>
                            <div class="v-card__screen">
                                <img src="${escapeHtml(assetPath(proj.image))}" alt="${escapeHtml(proj.title)}" loading="lazy" />
                                <span class="v-card__live-chip"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> Abrir ao vivo</span>
                            </div>
                        </a>
                        <div class="v-card__body">
                            <div class="v-card__meta">
                                <span class="v-card__tag">${escapeHtml(proj.tag)}</span>
                                <span class="v-card__num">${num}</span>
                            </div>
                            <h3 class="v-card__title">${escapeHtml(proj.title)}</h3>
                            <p class="v-card__desc">${escapeHtml(proj.description)}</p>
                            <ul class="v-card__list">${highlightsHtml}</ul>
                            <div class="v-card__actions">
                                <a class="v-btn-primary" href="${escapeHtml(proj.url)}" target="_blank" rel="noopener noreferrer">
                                    <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
                                    <span>${escapeHtml(proj.ctaLabel)}</span>
                                </a>
                                <a class="v-btn-secondary" href="${waUrl(proj.whatsappInterest)}" target="_blank" rel="noopener noreferrer">
                                    <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                                    <span>Quero nesse estilo</span>
                                </a>
                            </div>
                        </div>
                    </article>
                `;
            })
            .join('');

        const benefitsHtml = data.benefits
            .map(
                (b) => `
                <article class="v-benefit" data-v-reveal>
                    <span class="v-benefit__icon" aria-hidden="true"><i class="fa-solid ${escapeHtml(b.icon)}"></i></span>
                    <h3>${escapeHtml(b.title)}</h3>
                    <p>${escapeHtml(b.text)}</p>
                </article>
            `
            )
            .join('');

        const stepsHtml = data.steps
            .map(
                (s) => `
                <article class="v-step" data-v-reveal>
                    <span class="v-step__num">${escapeHtml(s.number)}</span>
                    <h3>${escapeHtml(s.title)}</h3>
                    <p>${escapeHtml(s.text)}</p>
                </article>
            `
            )
            .join('');

        const trustHtml = data.trustItems
            .map(
                (item) =>
                    `<span class="v-trust__item"><i class="fa-solid fa-check" aria-hidden="true"></i> ${escapeHtml(item)}</span>`
            )
            .join('');

        const headerRight = `
            <a class="v-header__cta" href="${waUrl(data.whatsappText)}" target="_blank" rel="noopener noreferrer">
                <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                <span>Falar no WhatsApp</span>
            </a>
        `;

        mount.innerHTML = `
            <div id="TOPO"></div>
            ${renderHeader(data.badge, headerRight)}

            <main>
                <section class="v-hero">
                    <div class="v-shell v-hero__content">
                        <p class="v-eyebrow"><span></span>${escapeHtml(data.eyebrow)}</p>
                        <h1 class="v-hero__title">
                            ${escapeHtml(data.headlineStart)}
                            <em>${escapeHtml(data.headlineAccent)}</em>
                            ${escapeHtml(data.headlineEnd)}
                        </h1>
                        <p class="v-hero__sub">${escapeHtml(data.subtitle)}</p>
                        <div class="v-hero__actions">
                            <a class="v-btn-primary" href="#MODELOS">
                                <span>Ver ${count === 1 ? 'modelo ao vivo' : `os ${count} modelos`}</span>
                                <i class="fa-solid fa-arrow-down" aria-hidden="true"></i>
                            </a>
                            <a class="v-btn-secondary" href="${waUrl(data.whatsappText)}" target="_blank" rel="noopener noreferrer">
                                <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                                <span>Solicitar orçamento</span>
                            </a>
                        </div>
                        <div class="v-trust">${trustHtml}</div>
                    </div>
                </section>

                <section class="v-section" id="MODELOS">
                    <div class="v-shell">
                        <header class="v-section__head">
                            <div>
                                <p class="v-section__kicker">Demonstrações reais · ${String(count).padStart(2, '0')} ${count === 1 ? 'modelo selecionado' : 'modelos selecionados'}</p>
                                <h2 class="v-section__title">Modelos prontos para testar ao vivo</h2>
                            </div>
                            <p class="v-section__desc">Clique em qualquer modelo abaixo para navegar como se fosse uma cliente real e escolher o estilo que mais combina com o seu negócio.</p>
                        </header>
                        <div class="${gridClass}">${cardsHtml}</div>
                    </div>
                </section>

                <section class="v-section">
                    <div class="v-shell">
                        <header class="v-section__head">
                            <div>
                                <p class="v-section__kicker">Por que funciona na prática</p>
                                <h2 class="v-section__title">Pensado para o seu segmento</h2>
                            </div>
                            <p class="v-section__desc">Cada detalhe é adaptado para destacar o seu trabalho e facilitar o contato direto pelo WhatsApp.</p>
                        </header>
                        <div class="v-benefits">${benefitsHtml}</div>
                    </div>
                </section>

                <section class="v-section">
                    <div class="v-shell">
                        <header class="v-section__head">
                            <div>
                                <p class="v-section__kicker">Simples e direto</p>
                                <h2 class="v-section__title">Como fazemos o seu</h2>
                            </div>
                            <p class="v-section__desc">Sem termos complicados: em 3 passos você coloca o seu site no ar com a sua identidade.</p>
                        </header>
                        <div class="v-steps">${stepsHtml}</div>
                    </div>
                </section>

                <section class="v-shell">
                    <div class="v-cta-band" data-v-reveal>
                        <div class="v-cta-band__grid">
                            <div>
                                <span class="v-cta-band__kicker">Atendimento personalizado · Gustavo Henrique</span>
                                <h2>${escapeHtml(data.ctaHeadline)}</h2>
                                <p>${escapeHtml(data.ctaText)}</p>
                                <div class="v-cta-band__actions">
                                    <a class="v-btn-primary" href="${waUrl(data.whatsappText)}" target="_blank" rel="noopener noreferrer">
                                        <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                                        <span>Chamar Gustavo no WhatsApp</span>
                                        <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                                    </a>
                                </div>
                            </div>
                            <figure class="v-cta-band__portrait">
                                <img src="${escapeHtml(assetPath(author.portrait))}" alt="${escapeHtml(author.name)}" />
                            </figure>
                        </div>
                    </div>
                </section>
            </main>

            ${renderFooter()}
        `;

        activateReveals();
    };

    const renderHub = () => {
        const prodBase = (author.productionDomain || 'https://gustavohenriquemm.com').replace(/\/+$/, '');
        const isLocalPreview =
            window.location.protocol === 'file:' ||
            /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);

        const resolveVitrineUrl = (slug) => {
            if (!isLocalPreview && window.location.origin) {
                return `${window.location.origin}/vitrine/${slug}/`;
            }
            return `${prodBase}/vitrine/${slug}/`;
        };

        const cardsHtml = order
            .map((slug) => vitrines[slug])
            .filter(Boolean)
            .map((v) => {
                const fullUrl = resolveVitrineUrl(v.slug);
                const count = v.projects.length;
                return `
                    <article class="v-hub-card" data-v-reveal>
                        <a class="v-hub-card__thumb" href="./${escapeHtml(v.slug)}/" target="_blank" rel="noopener noreferrer" aria-label="Abrir vitrine ${escapeHtml(v.label)}">
                            <img src="${escapeHtml(assetPath(v.heroImage))}" alt="${escapeHtml(v.label)}" loading="lazy" />
                        </a>
                        <div>
                            <div class="v-hub-card__top">
                                <span class="v-hub-card__count">${count} ${count === 1 ? 'modelo' : 'modelos'}</span>
                                <span class="v-card__tag">${escapeHtml(v.slug)}</span>
                            </div>
                            <h3>${escapeHtml(v.label)}</h3>
                            <code class="v-hub-card__url" title="${escapeHtml(fullUrl)}">${escapeHtml(fullUrl)}</code>
                            <div class="v-hub-card__btns">
                                <button type="button" class="v-hub-btn v-hub-btn--primary" data-copy-link="${escapeHtml(fullUrl)}">
                                    <i class="fa-regular fa-copy" aria-hidden="true"></i> Copiar link
                                </button>
                                <button type="button" class="v-hub-btn" data-copy-msg="${escapeHtml(v.sampleProspectMessage.replace('{link}', fullUrl))}">
                                    <i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Copiar msg
                                </button>
                                <a class="v-hub-btn" href="./${escapeHtml(v.slug)}/" target="_blank" rel="noopener noreferrer">
                                    Abrir <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
                                </a>
                            </div>
                        </div>
                    </article>
                `;
            })
            .join('');

        const headerRight = `
            <a class="v-back-link" href="../index.html#MEUS_PROJETOS">
                <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
                <span>Portfólio completo</span>
            </a>
        `;

        mount.innerHTML = `
            <div id="TOPO"></div>
            ${renderHeader('Central de Links · Contato10', headerRight)}

            <main>
                <section class="v-hero">
                    <div class="v-shell v-hero__content">
                        <p class="v-eyebrow"><span></span>Central comercial · Contato10 &amp; WhatsApp</p>
                        <h1 class="v-hero__title">
                            Vitrines <em>isoladas</em> por nicho para enviar ao cliente certo.
                        </h1>
                        <p class="v-hero__sub">
                            Escolha o segmento do lead no Contato10, copie o link isolado ou a mensagem pronta e envie sem misturar projetos de outros ramos.
                        </p>
                    </div>
                </section>

                <section class="v-shell">
                    <div class="v-hub-banner">
                        <p>
                            <strong>Dica para o Contato10:</strong> você pode usar cada link abaixo como <em>Link do portfólio</em> conforme o nicho da lista do dia (ex.: <code>/vitrine/nail-design/</code> para nail designers ou <code>/vitrine/sites-bio/</code> para quem busca link da bio).
                        </p>
                    </div>
                    <div class="v-hub-grid">${cardsHtml}</div>
                </section>
            </main>

            ${renderFooter()}
        `;

        mount.addEventListener('click', async (event) => {
            const btn = event.target.closest('[data-copy-link], [data-copy-msg]');
            if (!btn) return;
            const text = btn.getAttribute('data-copy-link') || btn.getAttribute('data-copy-msg');
            if (!text) return;
            const orig = btn.innerHTML;
            const ok = await copyText(text);
            if (ok) flashCopied(btn, orig);
        });

        activateReveals();
    };

    if (mode === 'hub') renderHub();
    else renderVitrine(mode);
})();
