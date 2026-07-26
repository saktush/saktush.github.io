/* Sprint Simulator engine. Renders from window.GAME, draws the sprint project
   from window.CV, and reuses the main page's cv_lang / cv_theme storage so
   language and theme stay consistent across the site.

   State holds ids and numbers only — never strings — so switching language
   mid-run re-renders the current day in the other language without resetting. */

(function () {
    'use strict';

    const LANG_STORAGE_KEY = 'cv_lang';
    const THEME_STORAGE_KEY = 'cv_theme';
    const BEST_STORAGE_KEY = 'cv_game_best';

    const TOTAL_DAYS = 10;
    const SHIP_FROM_DAY = 5;
    /* Time is the whole budget for the sprint and the only meter with essentially
       no way back up — playing every day thoroughly costs more than 118, so the
       run forces a choice about where to be thorough. Focus and trust start below
       their ceiling: trust in particular is low until you have shipped something,
       so it is both earnable and, if ignored all sprint, losable. */
    const MAX = { t: 118, f: 100, r: 100 };
    const START = { t: 118, f: 70, r: 48 };
    /* Days 2-8 are drawn: five situations and two AI-advice rounds, shuffled. */
    const DECK_CARDS = 5;
    const DECK_DETECTORS = 2;
    const METER_ICON = { t: 'fa-clock', f: 'fa-bolt', r: 'fa-handshake' };

    let lang = localStorage.getItem(LANG_STORAGE_KEY) || 'ru';
    let state = null;
    let stage = null;

    function tr(field) {
        return field && field[lang] != null ? field[lang] : (field ? field.ru : '');
    }

    function shuffle(list) {
        const out = list.slice();
        for (let i = out.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
        }
        return out;
    }

    /* ---- run lifecycle ---- */

    function newRun() {
        const cards = shuffle(GAME.cards).slice(0, DECK_CARDS)
            .map(function (c) { return { kind: 'card', id: c.id }; });
        const detectors = shuffle(GAME.detector).slice(0, DECK_DETECTORS)
            .map(function (d) { return { kind: 'detector', id: d.id }; });
        const cases = (window.CV && window.CV.cases) || [];

        state = {
            phase: 'play',
            day: 1,
            m: { t: START.t, f: START.f, r: START.r },
            deck: shuffle(cards.concat(detectors)),
            chosen: null,
            scope: false,
            usedDebt: [],
            project: cases.length ? Math.floor(Math.random() * cases.length) : -1,
            ending: null
        };
    }

    function entryForDay(day) {
        if (day === 1) return { kind: 'scripted', id: 'kickoff' };
        if (day === TOTAL_DAYS - 1) return { kind: 'scripted', id: 'scope' };
        if (day === TOTAL_DAYS) return { kind: 'scripted', id: 'ship' };
        return state.deck[day - 2];
    }

    function cardOf(entry) {
        if (!entry) return null;
        if (entry.kind === 'scripted') return GAME.scripted[entry.id];
        const pool = entry.kind === 'detector' ? GAME.detector
            : entry.kind === 'debt' ? GAME.debt
                : GAME.cards;
        return pool.find(function (c) { return c.id === entry.id; }) || null;
    }

    /* A quick fix drops a debt card into a later day of the same run. It replaces
       the last remaining draw rather than extending the sprint, so the sprint stays
       ten days. Late in the run there is no room left and nothing is inserted. */
    function insertDebt() {
        // Deck index for day D is D-2, so the next day sits at state.day-1.
        // Land no earlier than the day after that, to keep the cause out of sight.
        const minSlot = state.day;
        const maxSlot = state.deck.length - 1;
        if (minSlot > maxSlot) return;
        const fresh = GAME.debt.filter(function (d) { return state.usedDebt.indexOf(d.id) === -1; });
        if (!fresh.length) return;
        const pick = fresh[Math.floor(Math.random() * fresh.length)];
        state.usedDebt.push(pick.id);
        const slot = minSlot + Math.floor(Math.random() * (maxSlot - minSlot + 1));
        state.deck.splice(slot, 0, { kind: 'debt', id: pick.id });
        state.deck.pop();
    }

    function applyCosts(c) {
        ['t', 'f', 'r'].forEach(function (key) {
            const delta = c && c[key] ? c[key] : 0;
            state.m[key] = Math.max(0, Math.min(MAX[key], state.m[key] + delta));
        });
    }

    /* Resolve one choice. `index` is the option index; for AI-advice rounds
       0 means accept and 1 means ignore. */
    function choose(index) {
        if (state.chosen !== null) return;
        const entry = entryForDay(state.day);
        const card = cardOf(entry);

        if (entry.kind === 'detector') {
            const correct = (index === 0) === !!card.real;
            applyCosts(correct ? card.good : card.bad);
            state.chosen = { index: index, correct: correct };
        } else {
            const option = card.options[index];
            applyCosts(option.c);
            if (option.scope) state.scope = true;
            if (option.debt) insertDebt();
            state.chosen = { index: index };
        }
        render();
    }

    function advance() {
        if (isOver()) { finish(); return; }
        state.day += 1;
        state.chosen = null;
        render();
    }

    function isOver() {
        return lostMeter() !== null || state.day >= TOTAL_DAYS;
    }

    function lostMeter() {
        const keys = ['t', 'f', 'r'];
        for (let i = 0; i < keys.length; i++) {
            if (state.m[keys[i]] <= 0) return keys[i];
        }
        return null;
    }

    function finish() {
        const lost = lostMeter();
        if (lost) {
            state.ending = { type: 'loss', meter: lost };
        } else {
            const total = state.m.t + state.m.f + state.m.r;
            let idx = 0;
            if (state.scope && total >= 175) idx = 2;
            else if (total >= 130) idx = 1;
            state.ending = { type: 'win', idx: idx, total: total };
            saveBest(idx);
        }
        state.phase = 'end';
        render();
    }

    function saveBest(idx) {
        const prev = parseInt(localStorage.getItem(BEST_STORAGE_KEY), 10);
        if (isNaN(prev) || idx > prev) localStorage.setItem(BEST_STORAGE_KEY, String(idx));
    }

    function readBest() {
        const prev = parseInt(localStorage.getItem(BEST_STORAGE_KEY), 10);
        return isNaN(prev) ? null : prev;
    }

    function projectTitle() {
        const cases = (window.CV && window.CV.cases) || [];
        const item = state && state.project >= 0 ? cases[state.project] : null;
        return item ? tr(item.title) : tr(GAME.chrome.fallbackProject);
    }

    /* ---- rendering ---- */

    function costChips(c) {
        return ['t', 'f', 'r'].filter(function (key) { return c && c[key]; }).map(function (key) {
            const value = c[key];
            const sign = value > 0 ? 'up' : 'down';
            return '<span class="game-chip game-chip--' + sign + '">' +
                '<i class="fas ' + METER_ICON[key] + '"></i>' +
                (value > 0 ? '+' : '') + value + '</span>';
        }).join('');
    }

    function renderStart() {
        const c = GAME.chrome;
        const best = readBest();
        const bestLine = best === null ? '' :
            '<p class="game-best">' + tr(c.bestLabel) + ': <strong>' +
            tr(GAME.endings.win[best].rank) + '</strong></p>';
        stage.innerHTML =
            '<div class="game-panel game-start">' +
                '<ul class="game-rules">' +
                    c.rules.map(function (rule) { return '<li>' + tr(rule) + '</li>'; }).join('') +
                '</ul>' +
                bestLine +
                '<button type="button" class="btn btn-primary" data-action="start">' +
                    '<i class="fas fa-play"></i><span>' + tr(c.startBtn) + '</span></button>' +
            '</div>';
    }

    /* Numbered calendar cells: days spent, the day you are on, days left.
       Numbers read as a date strip; a plain segmented bar read as a progress bar. */
    function renderDays() {
        const c = GAME.chrome;
        let cells = '';
        for (let day = 1; day <= TOTAL_DAYS; day++) {
            const cls = day < state.day ? ' is-done' : day === state.day ? ' is-now' : '';
            cells += '<span class="game-day-cell' + cls + '">' + day + '</span>';
        }
        return '<div class="game-days" role="img" aria-label="' + tr(c.dayLabel) + ' ' +
            state.day + ' ' + tr(c.ofLabel) + ' ' + TOTAL_DAYS + '">' +
            '<span class="game-days__label">' + tr(c.dayLabel) + '</span>' + cells + '</div>';
    }

    function renderMeters() {
        const c = GAME.chrome;
        return '<div class="game-meters">' + ['t', 'f', 'r'].map(function (key) {
            const pct = Math.round((state.m[key] / MAX[key]) * 100);
            const low = pct <= 25 ? ' game-meter--low' : '';
            return '<div class="game-meter' + low + '">' +
                '<div class="game-meter__head">' +
                    '<span><i class="fas ' + METER_ICON[key] + '"></i>' +
                        '<b class="game-meter__name">' + tr(c.meters[key]) + '</b></span>' +
                    '<strong>' + pct + '%</strong>' +
                '</div>' +
                '<div class="game-meter__track"><i style="width:' + pct + '%"></i></div>' +
            '</div>';
        }).join('') + '</div>';
    }

    function renderOptions(entry, card) {
        const c = GAME.chrome;
        if (entry.kind === 'detector') {
            return '<div class="game-options">' +
                '<button type="button" class="game-option" data-action="choose" data-index="0">' +
                    '<span class="game-option__label">' + tr(c.accept) + '</span></button>' +
                '<button type="button" class="game-option" data-action="choose" data-index="1">' +
                    '<span class="game-option__label">' + tr(c.reject) + '</span></button>' +
            '</div>';
        }
        return '<div class="game-options">' + card.options.map(function (option, i) {
            const mark = option.debt
                ? '<span class="game-debt" title="' + tr(c.debtBadge) + '">↯</span>' : '';
            return '<button type="button" class="game-option" data-action="choose" data-index="' + i + '">' +
                '<span class="game-option__label">' + tr(option.label) + mark + '</span>' +
                '<span class="game-option__costs">' + costChips(option.c) + '</span>' +
            '</button>';
        }).join('') + '</div>';
    }

    function renderResolution(entry, card) {
        const c = GAME.chrome;
        let text;
        let tone = '';
        if (entry.kind === 'detector') {
            text = state.chosen.correct ? tr(card.whyRight) : tr(card.whyWrong);
            tone = state.chosen.correct ? ' game-result--good' : ' game-result--bad';
        } else {
            text = tr(card.options[state.chosen.index].result);
        }
        const last = isOver();
        return '<div class="game-result' + tone + '" role="status">' +
            '<p>' + text + '</p>' +
            '<button type="button" class="btn btn-primary" data-action="advance">' +
                '<span>' + tr(last ? c.resultBtn : c.nextBtn) + '</span>' +
                '<i class="fas fa-arrow-right"></i></button>' +
        '</div>';
    }

    function renderPlay() {
        const c = GAME.chrome;
        const entry = entryForDay(state.day);
        const card = cardOf(entry);
        const isDetector = entry.kind === 'detector';

        const body = isDetector
            ? '<p class="game-ai-tag"><i class="fas fa-robot"></i>' + tr(c.aiTag) + '</p>' +
              '<blockquote class="game-quote">' + tr(card.statement) + '</blockquote>'
            : '<h2>' + tr(card.title) + '</h2><p class="game-card__text">' + tr(card.text) + '</p>';

        const shipNow = state.chosen === null && state.day >= SHIP_FROM_DAY && state.day < TOTAL_DAYS
            ? '<div class="game-shipnow">' +
                  '<button type="button" class="game-shipnow__btn" data-action="shipnow">' +
                      tr(c.shipNowBtn) + '</button>' +
                  '<span>' + tr(c.shipNowHint) + '</span>' +
              '</div>'
            : '';

        stage.innerHTML =
            '<div class="game-board">' +
                '<section class="game-hud">' +
                    '<div class="game-status">' +
                        '<p class="game-project"><span>' + tr(c.projectLabel) + '</span>' +
                            '<strong>' + projectTitle() + '</strong></p>' +
                        renderDays() +
                    '</div>' +
                    renderMeters() +
                '</section>' +
                '<article class="game-card' + (isDetector ? ' game-card--ai' : '') + '">' +
                    body +
                    (state.chosen === null
                        ? renderOptions(entry, card)
                        : renderResolution(entry, card)) +
                '</article>' +
                shipNow +
            '</div>';
    }

    function renderEnding() {
        const c = GAME.chrome;
        const cases = (window.CV && window.CV.cases) || [];
        const item = state.project >= 0 ? cases[state.project] : null;
        let head;
        let reveal = '';

        if (state.ending.type === 'loss') {
            const loss = GAME.endings.loss[state.ending.meter];
            head = '<p class="section-kicker">' + tr(c.meters[state.ending.meter]) + ' → 0</p>' +
                '<h2>' + tr(loss.title) + '</h2><p class="game-ending__text">' + tr(loss.text) + '</p>';
        } else {
            const win = GAME.endings.win[state.ending.idx];
            head = '<p class="section-kicker">' + tr(c.rankLabel) + '</p>' +
                '<p class="game-rank">' + tr(win.rank) + '</p>' +
                '<h2>' + tr(win.title) + '</h2><p class="game-ending__text">' + tr(win.text) + '</p>';
            if (item) {
                reveal = '<aside class="game-reveal">' +
                    '<p class="game-reveal__lead">' + tr(c.realLead) + '</p>' +
                    '<h3>' + tr(item.title) + '</h3>' +
                    '<p>' + tr(item.desc) + ' <strong>' + tr(item.result) + '</strong></p>' +
                '</aside>';
            }
        }

        stage.innerHTML =
            '<div class="game-panel game-ending">' +
                head +
                '<section class="game-hud">' + renderMeters() + '</section>' +
                reveal +
                '<div class="game-ending__actions">' +
                    '<button type="button" class="btn btn-primary" data-action="restart">' +
                        '<i class="fas fa-rotate-right"></i><span>' + tr(c.againBtn) + '</span></button>' +
                    '<a class="btn btn-secondary" href="index.html#work">' +
                        '<i class="fas fa-layer-group"></i><span>' + tr(c.toWork) + '</span></a>' +
                    '<a class="btn btn-secondary" href="index.html#contact">' +
                        '<i class="fas fa-paper-plane"></i><span>' + tr(c.toContact) + '</span></a>' +
                '</div>' +
            '</div>';
    }

    function render() {
        const running = !!state && state.phase !== 'start';
        // Collapse the page hero once a run is on, so the board and the options
        // fit above the fold instead of being pushed off by the title block.
        document.body.classList.toggle('game-running', running);
        if (!running) renderStart();
        else if (state.phase === 'end') renderEnding();
        else renderPlay();
    }

    stage = document.querySelector('.game-stage');
    stage.addEventListener('click', function (event) {
        const button = event.target.closest('[data-action]');
        if (!button) return;
        const action = button.getAttribute('data-action');
        if (action === 'start' || action === 'restart') { newRun(); render(); return; }
        if (action === 'choose') { choose(parseInt(button.getAttribute('data-index'), 10)); return; }
        if (action === 'advance') { advance(); return; }
        if (action === 'shipnow') { finish(); }
    });

    /* ---- navbar ---- */

    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');

    function toggleMobileMenu(open) {
        const willOpen = typeof open === 'boolean' ? open : !navMenu.classList.contains('active');
        hamburger.classList.toggle('active', willOpen);
        navMenu.classList.toggle('active', willOpen);
        hamburger.setAttribute('aria-expanded', String(willOpen));
    }

    hamburger.addEventListener('click', function () { toggleMobileMenu(); });
    document.querySelectorAll('.nav-link').forEach(function (link) {
        link.addEventListener('click', function () { toggleMobileMenu(false); });
    });
    window.addEventListener('scroll', function () {
        document.querySelector('.navbar').classList.toggle('scrolled', window.scrollY > 24);
    });

    /* ---- localization ---- */

    function applyI18n(next) {
        lang = next;
        const c = GAME.chrome;
        document.title = tr(c.docTitle);
        document.documentElement.lang = lang === 'en' ? 'en' : 'ru';
        document.querySelectorAll('[data-game]').forEach(function (el) {
            const key = el.getAttribute('data-game');
            if (c[key]) el.textContent = tr(c[key]);
        });
        // Navbar strings are the site-wide ones from data/i18n.js — same keys the
        // landing uses, so the shared header stays in sync without duplicating text.
        const dict = window.I18N ? (window.I18N[lang] || window.I18N.ru) : null;
        if (dict) {
            document.querySelectorAll('[data-i18n]').forEach(function (el) {
                const key = el.getAttribute('data-i18n');
                if (dict[key] != null) el.textContent = dict[key];
            });
        }
        document.querySelectorAll('.lang-toggle').forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
        });
        render();
    }

    applyI18n(lang);
    document.querySelectorAll('.lang-toggle').forEach(function (btn) {
        btn.addEventListener('click', function () {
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
        document.querySelectorAll('.theme-toggle').forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-theme') === theme);
        });
    }

    applyTheme(localStorage.getItem(THEME_STORAGE_KEY) || 'dark');
    document.querySelectorAll('.theme-toggle').forEach(function (btn) {
        btn.addEventListener('click', function () { applyTheme(btn.dataset.theme); });
    });
})();
