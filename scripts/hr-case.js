/* Applies the portfolio's saved language and theme to the case page. */
(function () {
    const root = document.documentElement;
    const settings = document.querySelector('.hr-case-settings');
    const copyNodes = document.querySelectorAll('[data-hr-case]');
    const images = document.querySelectorAll('[data-hr-alt]');
    const languageButtons = settings.querySelectorAll('[data-lang]');
    const themeButtons = settings.querySelectorAll('[data-theme]');

    function applyLanguage(lang) {
        const copy = window.HR_CASE[lang];
        root.lang = lang;
        document.title = copy.docTitle;
        copyNodes.forEach((node) => {
            node.textContent = copy[node.dataset.hrCase];
        });
        images.forEach((image) => {
            image.alt = copy[image.dataset.hrAlt];
        });
        settings.querySelector('[data-light-label]').setAttribute('aria-label', copy.lightLabel);
        settings.querySelector('[data-dark-label]').setAttribute('aria-label', copy.darkLabel);
        languageButtons.forEach((button) => {
            const active = button.dataset.lang === lang;
            button.classList.toggle('active', active);
            button.setAttribute('aria-pressed', String(active));
        });
    }

    function applyTheme(theme) {
        if (theme === 'dark') {
            root.dataset.theme = 'dark';
        } else {
            delete root.dataset.theme;
        }
        themeButtons.forEach((button) => {
            const active = button.dataset.theme === theme;
            button.classList.toggle('active', active);
            button.setAttribute('aria-pressed', String(active));
        });
    }

    applyLanguage(localStorage.getItem('cv_lang') === 'en' ? 'en' : 'ru');
    applyTheme(localStorage.getItem('cv_theme') === 'light' ? 'light' : 'dark');

    languageButtons.forEach((button) => {
        button.addEventListener('click', () => {
            applyLanguage(button.dataset.lang);
            localStorage.setItem('cv_lang', button.dataset.lang);
        });
    });
    themeButtons.forEach((button) => {
        button.addEventListener('click', () => {
            applyTheme(button.dataset.theme);
            localStorage.setItem('cv_theme', button.dataset.theme);
        });
    });
    settings.hidden = false;
})();
