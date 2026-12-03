/* Behavior + dynamic rendering. Reads window.I18N (chrome strings) and
   window.CV (CV records). Renders the bento grids and re-renders on language switch. */

const LANG_STORAGE_KEY = 'cv_lang';
const THEME_STORAGE_KEY = 'cv_theme';

/* ---- dynamic rendering from data/cv.js ---- */

// Span pattern for the cases bento (12-col grid); `wide` cases take a full row.
const CASE_SPANS = [7, 5, 5, 7];

function renderProjects(lang) {
    const grid = document.querySelector('.project-grid');
    if (!grid || !window.CV) return;
    grid.innerHTML = window.CV.projects.map((p) => {
        const meta = p.tags.map((t) => `<span>${t}</span>`).join('');
        const media = p.image
            ? `<img class="project-logo" src="${p.image}" alt="" onerror="this.remove()">`
            : `<i class="fas ${p.icon}"></i>`;
        const body = `${media}
            <div class="case-meta">${meta}</div>
            <h3>${p.title[lang]}</h3>
            <p>${p.desc[lang]}</p>
            <span class="btn btn-primary project-cta"><span>${p.cta[lang]}</span><i class="fas fa-arrow-right"></i></span>`;
        const cls = `project-card tile span-${p.span}`;
        if (p.href) {
            const ext = p.external ? ' target="_blank" rel="noopener noreferrer"' : '';
            return `<a class="${cls}" href="${p.href}"${ext}>${body}</a>`;
        }
        return `<button type="button" class="${cls}" data-action="${p.action}">${body}</button>`;
    }).join('');
}

function renderCases(lang) {
    const grid = document.querySelector('.case-grid');
    if (!grid || !window.CV) return;
    const labels = lang === 'en'
        ? { task: 'Context', contribution: 'My contribution', result: 'Result', proof: 'Proof' }
        : { task: 'Задача', contribution: 'Мой вклад', result: 'Результат', proof: 'Подтверждение' };
    let standardCaseIndex = 0;
    grid.innerHTML = window.CV.cases.map((c) => {
        const span = c.wide ? 12 : (CASE_SPANS[standardCaseIndex++ % CASE_SPANS.length] || 6);
        const meta = c.tags.map((t) => `<span>${t}</span>`).join('');
        const proof = c.proof.kind === 'public'
            ? `<a class="case-proof case-proof-public" href="${c.proof.href}" target="_blank" rel="noopener noreferrer">${c.proof.label[lang]} <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i></a>`
            : `<span class="case-proof case-proof-private">${c.proof.label[lang]}</span>`;
        const image = c.image
            ? `<img class="case-image" src="${c.image}" width="960" height="640" alt="" loading="lazy" decoding="async">`
            : '';
        return `<article class="case-card tile span-${span}" data-case-id="${c.id}">
            ${image}
            <div class="case-meta">${meta}</div>
            <h3>${c.title[lang]}</h3>
            <dl class="case-evidence">
                <div><dt>${labels.task}</dt><dd>${c.desc[lang]}</dd></div>
                <div><dt>${labels.contribution}</dt><dd>${c.contribution[lang]}</dd></div>
                <div><dt>${labels.result}</dt><dd>${c.result[lang]}</dd></div>
                <div><dt>${labels.proof}</dt><dd>${proof}</dd></div>
            </dl>
        </article>`;
    }).join('');
}

function renderCapabilities(lang) {
    const grid = document.querySelector('.capability-grid');
    if (!grid || !window.CV) return;
    grid.innerHTML = window.CV.capabilities.map((cap) => (
        `<div class="capability tile span-${cap.span || 3}">
            <i class="fas ${cap.icon}"></i>
            <h3>${cap.title[lang]}</h3>
            <p>${cap.desc[lang]}</p>
        </div>`
    )).join('');
}

function renderExperience(lang) {
    const list = document.querySelector('.experience-list');
    if (list && window.CV) {
        list.innerHTML = window.CV.experience.map((e) => (
            `<article class="experience-row">
                <span>${e.date[lang]}</span>
                <div><h3>${e.role[lang]}</h3><p>${e.desc[lang]}</p></div>
            </article>`
        )).join('');
    }
    const credibility = document.querySelector('.credibility');
    if (credibility && window.CV) credibility.textContent = window.CV.credentials[lang];
}

/* ---- navigation ---- */

const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');

function toggleMobileMenu(open) {
    const willOpen = typeof open === 'boolean' ? open : !navMenu.classList.contains('active');
    hamburger.classList.toggle('active', willOpen);
    navMenu.classList.toggle('active', willOpen);
    hamburger.setAttribute('aria-expanded', String(willOpen));
}

hamburger.addEventListener('click', () => toggleMobileMenu());
document.querySelectorAll('.nav-link').forEach((link) => link.addEventListener('click', () => toggleMobileMenu(false)));
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
        const target = document.querySelector(anchor.getAttribute('href'));
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
});

window.addEventListener('scroll', () => {
    document.querySelector('.navbar').classList.toggle('scrolled', window.scrollY > 24);
});

/* ---- localization ---- */

function applyI18n(lang) {
    const dict = I18N[lang] || I18N.ru;
    document.title = dict.title;
    document.documentElement.lang = lang === 'en' ? 'en' : 'ru';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        if (dict[key] != null) el.textContent = dict[key];
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
        const key = el.getAttribute('data-i18n-aria-label');
        if (dict[key] != null) el.setAttribute('aria-label', dict[key]);
    });
    document.querySelectorAll('.lang-toggle').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
    });
    renderProjects(lang);
    renderCases(lang);
    renderCapabilities(lang);
    renderExperience(lang);
}

const initialLang = localStorage.getItem(LANG_STORAGE_KEY) || 'ru';
applyI18n(initialLang);
document.querySelectorAll('.lang-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
        localStorage.setItem(LANG_STORAGE_KEY, btn.dataset.lang);
        applyI18n(btn.dataset.lang);
    });
});

/* ---- theme ---- */

function applyTheme(theme) {
    if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
    document.querySelectorAll('.theme-toggle').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-theme') === theme);
    });
}

const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
applyTheme(savedTheme);
document.querySelectorAll('.theme-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
        applyTheme(btn.dataset.theme);
    });
});

/* ---- actions ---- */

// Project cards are re-rendered on every language switch, so delegate.
document.querySelector('.project-grid').addEventListener('click', (event) => {
    const card = event.target.closest('[data-action="assistant"]');
    if (card && window.AIGate) window.AIGate.open();
});

document.getElementById('contact-copy').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const status = document.getElementById('contact-status');
    const email = 'sergey.aktush@gmail.com';
    const dict = I18N[localStorage.getItem(LANG_STORAGE_KEY) || 'ru'] || I18N.ru;
    try {
        await navigator.clipboard.writeText(email);
        const oldText = button.querySelector('span').textContent;
        button.querySelector('span').textContent = dict.toastCopied;
        status.textContent = dict.toastCopied;
        setTimeout(() => {
            button.querySelector('span').textContent = oldText;
            status.textContent = '';
        }, 1200);
    } catch (_) {
        status.textContent = dict['contact.copyFallback'];
        window.prompt(dict['contact.copyPrompt'], email);
    }
});

/* ---- easter egg ---- */

const logo = document.getElementById('site-logo');
const modal = document.getElementById('easter-egg-modal');
const easterLink = document.getElementById('easter-link');
const modalClose = modal.querySelector('.modal-close');
let clickCount = 0;
let clickResetTimer = null;
let modalTrigger = null;
const REQUIRED_CLICKS = 7;
const RESET_AFTER_MS = 1400;

function openModal(trigger) {
    const secretHref = String.fromCharCode(109,97,110,117,97,108,45,97,109,110,101,122,105,97,118,112,110,46,104,116,109,108);
    easterLink.setAttribute('href', secretHref);
    modalTrigger = trigger instanceof HTMLElement ? trigger : document.activeElement;
    modal.hidden = false;
    modal.removeAttribute('inert');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    modalClose.focus();
}

function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modal.setAttribute('inert', '');
    modal.hidden = true;
    const focusTarget = modalTrigger && modalTrigger.isConnected ? modalTrigger : logo;
    modalTrigger = null;
    focusTarget.focus();
}

function getModalFocusables() {
    return [...modal.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        .filter((element) => element.getClientRects().length > 0);
}

function trapModalFocus(event) {
    if (!modal.classList.contains('open')) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
        return;
    }
    if (event.key !== 'Tab') return;

    const focusables = getModalFocusables();
    if (focusables.length === 0) {
        event.preventDefault();
        modalClose.focus();
        return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (focusables.length === 1) {
        event.preventDefault();
        first.focus();
    } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
}

logo.addEventListener('click', (event) => {
    clickCount += 1;
    if (clickResetTimer) clearTimeout(clickResetTimer);
    clickResetTimer = setTimeout(() => { clickCount = 0; }, RESET_AFTER_MS);
    if (clickCount >= REQUIRED_CLICKS) {
        clickCount = 0;
        clearTimeout(clickResetTimer);
        openModal(event.currentTarget);
    }
});

modal.addEventListener('click', (event) => {
    if (event.target.closest('[data-modal-close]')) closeModal();
});
modal.addEventListener('keydown', trapModalFocus);
