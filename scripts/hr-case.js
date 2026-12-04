/* Handles case settings and screenshot previews. */
(function () {
    const root = document.documentElement;
    const settings = document.querySelector('.hr-case-settings');
    const copyNodes = document.querySelectorAll('[data-hr-case]');
    const images = document.querySelectorAll('[data-hr-alt]');
    const languageButtons = settings.querySelectorAll('[data-lang]');
    const themeButtons = settings.querySelectorAll('[data-theme]');
    const viewer = document.querySelector('.hr-case-viewer');
    const preview = viewer.querySelector('img');
    const viewport = viewer.querySelector('.hr-case-viewer-scroll');
    const scale = viewer.querySelector('.hr-case-viewer-scale');
    const zoomOut = viewer.querySelector('[data-zoom="-1"]');
    const zoomIn = viewer.querySelector('[data-zoom="1"]');
    const closeViewer = viewer.querySelector('[autofocus]');
    const imageButtons = new Map();
    const minZoom = 1;
    const maxZoom = 4;
    const zoomStep = 0.5;
    let zoom = minZoom;
    let opener;

    function applyZoom(value) {
        zoom = Math.min(maxZoom, Math.max(minZoom, value));
        preview.style.setProperty('--hr-image-zoom', zoom);
        scale.value = `${zoom * 100}%`;
        zoomOut.setAttribute('aria-disabled', String(zoom === minZoom));
        zoomIn.setAttribute('aria-disabled', String(zoom === maxZoom));
    }

    if (typeof viewer.showModal === 'function') {
        images.forEach((image) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'hr-case-image-trigger';
            button.setAttribute('aria-haspopup', 'dialog');
            image.before(button);
            button.append(image);
            imageButtons.set(image, button);

            button.addEventListener('click', () => {
                const width = image.getAttribute('width');
                const height = image.getAttribute('height');
                opener = button;
                preview.src = image.currentSrc || image.src;
                preview.alt = image.alt;
                preview.style.setProperty('--hr-image-width', `${width}px`);
                preview.style.setProperty('--hr-image-ratio', width / height);
                applyZoom(minZoom);
                viewer.showModal();
                viewport.scrollTo(0, 0);
            });
        });
        zoomOut.addEventListener('click', () => applyZoom(zoom - zoomStep));
        zoomIn.addEventListener('click', () => applyZoom(zoom + zoomStep));
        closeViewer.addEventListener('click', () => viewer.close());
        viewer.addEventListener('click', (event) => {
            if (event.target === viewer) viewer.close();
        });
        viewer.addEventListener('close', () => opener.focus({ preventScroll: true }));
    }

    function applyLanguage(lang) {
        const copy = window.HR_CASE[lang];
        root.lang = lang;
        document.title = copy.docTitle;
        copyNodes.forEach((node) => {
            node.textContent = copy[node.dataset.hrCase];
        });
        images.forEach((image) => {
            image.alt = copy[image.dataset.hrAlt];
            const button = imageButtons.get(image);
            if (button) button.setAttribute('aria-label', `${copy.viewerOpen} — ${image.alt}`);
        });
        zoomOut.setAttribute('aria-label', copy.viewerZoomOut);
        zoomIn.setAttribute('aria-label', copy.viewerZoomIn);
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
