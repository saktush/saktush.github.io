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
    /* Days 2-8 are drawn situations. The assistant is no longer a day of its own:
       it rides along with any card, so every day is still real work. */
    const METER_ICON = { t: 'fa-clock', f: 'fa-bolt', r: 'fa-handshake' };

    /* Asking the assistant costs a slice of the day whatever it answers. Taking
       sound advice pays back; taking nonsense costs; spotting nonsense and walking
       away is worth a little on its own. Not asking changes nothing at all. */
    const AI_CONSULT = { t: -3 };
    const AI_FOLLOWED_GOOD = { f: 6, r: 4 };
    const AI_FOLLOWED_BAD = { f: -9, r: -6 };
    const AI_IGNORED_BAD = { f: 5 };

    /* Shipping early is walking out on the sprint, charged per day skipped against
       the two meters that measure whether anyone is still with you — and against
       time, because a day you never worked is not banked budget. Roughly a day's
       share of the budget, so leaving early stops being the cheapest route to a
       decent rank. */
    const SHIP_EARLY = { t: -12, f: -5, r: -9 };
    const TERM_RE = /\{\{([a-z-]+)\}\}/g;

    let lang = localStorage.getItem(LANG_STORAGE_KEY) || 'ru';
    let state = null;
    let stage = null;
    /* Each consultation gets a number so a timer left over from a previous day
       (or a previous run) cannot advance the panel that replaced it. */
    let askId = 0;

    function tr(field) {
        return field && field[lang] != null ? field[lang] : (field ? field.ru : '');
    }

    /* Expands {{glossary-id}} tokens into tappable terms. Only ever applied to
       copy that lives in a <p> or <blockquote> — never to option labels, which are
       themselves buttons and cannot legally nest one. */
    function renderText(value) {
        return String(value).replace(TERM_RE, function (whole, id) {
            const entry = GAME.glossary[id];
            if (!entry) return whole;
            const open = state && state.term === id ? ' is-open' : '';
            return '<button type="button" class="game-term' + open + '" ' +
                'data-action="term" data-term="' + id + '">' + tr(entry.term) + '</button>';
        });
    }

    function fill(field, values) {
        let out = tr(field);
        Object.keys(values).forEach(function (key) {
            out = out.replace('{' + key + '}', values[key]);
        });
        return out;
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

    function pickIndex(list) {
        return Math.floor(Math.random() * list.length);
    }

    function hasDebtOption(card) {
        return card.options.some(function (option) { return option.debt; });
    }

    /* Days 2-7 rise: the drawn cards are sorted by stakes, so a sprint escalates
       instead of arriving in an arbitrary order. Sort is stable, so cards of equal
       stakes keep their shuffled order and the shape repeats while the run does not.
       Day 8 is drawn on its own from the cards with no ↯ option — a quick fix taken
       on the last drawn day would have nowhere left to return — and held to stakes 2
       or higher so the deck does not trail off. */
    function buildDeck() {
        const closer = shuffle(GAME.cards.filter(function (card) {
            return !hasDebtOption(card) && card.stakes >= 2;
        }))[0];
        const rising = shuffle(GAME.cards.filter(function (card) {
            return card.id !== closer.id;
        })).slice(0, 6).sort(function (a, b) { return a.stakes - b.stakes; });
        return rising.concat(closer).map(function (card) {
            return { kind: 'card', id: card.id };
        });
    }

    function newRun() {
        const cases = (window.CV && window.CV.cases) || [];

        askId += 1;
        state = {
            phase: 'play',
            day: 1,
            m: { t: START.t, f: START.f, r: START.r },
            deck: buildDeck(),
            // One variant per fixed day, drawn per run so the opening and the two
            // closing beats are not identical every time. Indices, not cards.
            scripted: {
                kickoff: pickIndex(GAME.scripted.kickoff),
                scope: pickIndex(GAME.scripted.scope),
                ship: pickIndex(GAME.scripted.ship)
            },
            chosen: null,
            ai: null,
            help: null,
            term: null,
            aiLog: { asked: 0, followed: 0, correct: 0 },
            shipSeen: false,
            scope: false,
            usedDebt: [],
            project: cases.length ? Math.floor(Math.random() * cases.length) : -1,
            ending: null
        };
    }

    function entryForDay(day) {
        if (day === 1) return { kind: 'scripted', slot: 'kickoff' };
        if (day === TOTAL_DAYS - 1) return { kind: 'scripted', slot: 'scope' };
        if (day === TOTAL_DAYS) return { kind: 'scripted', slot: 'ship' };
        return state.deck[day - 2];
    }

    function cardOf(entry) {
        if (!entry) return null;
        if (entry.kind === 'scripted') return GAME.scripted[entry.slot][state.scripted[entry.slot]];
        const pool = entry.kind === 'debt' ? GAME.debt : GAME.cards;
        return pool.find(function (c) { return c.id === entry.id; }) || null;
    }

    function hasUnresolvedDebt() {
        const currentSlot = Math.max(0, state.day - 2);
        return state.deck.slice(currentSlot).some(function (entry) {
            return entry.kind === 'debt';
        });
    }

    // Deck index for day D is D-2, so the next day sits at state.day-1. Returns the
    // first slot from `start` onward that is not already a consequence, or -1.
    function freeDebtSlot(start) {
        for (let i = Math.max(0, start); i < state.deck.length; i++) {
            if (state.deck[i].kind !== 'debt') return i;
        }
        return -1;
    }

    /* A quick fix replaces the earliest available later draw with a unique debt
       card. Keeping the consequence close leaves room for another quick fix later,
       while the fixed scope and release choices on days nine and ten stay intact.
       It lands two days out so the cause is out of sight by the time it returns; on
       day seven the next day is the only room left, so it lands there instead. */
    function insertDebt() {
        const fresh = GAME.debt.filter(function (d) { return state.usedDebt.indexOf(d.id) === -1; });
        if (!fresh.length) return;
        let slot = freeDebtSlot(state.day);
        if (slot < 0) slot = freeDebtSlot(state.day - 1);
        if (slot < 0) return;
        const pick = fresh[Math.floor(Math.random() * fresh.length)];
        state.usedDebt.push(pick.id);
        state.deck[slot] = { kind: 'debt', id: pick.id };
    }

    function applyCosts(c) {
        ['t', 'f', 'r'].forEach(function (key) {
            const delta = c && c[key] ? c[key] : 0;
            state.m[key] = Math.max(0, Math.min(MAX[key], state.m[key] + delta));
        });
    }

    /* Consult the assistant. It always answers; whether the answer is worth
       anything is the player's problem. The reply arrives in three beats so it
       reads like something being written, not like a lookup. */
    function askAi() {
        const card = cardOf(entryForDay(state.day));
        if (!card || !card.ai || state.ai !== null || state.chosen !== null) return;

        applyCosts(AI_CONSULT);
        state.aiLog.asked += 1;
        askId += 1;
        const id = askId;
        state.ai = {
            id: id,
            stage: 0,
            think: Math.floor(Math.random() * GAME.chrome.aiThinking.length)
        };

        const text = tr(card.ai.statement);
        const typeMs = Math.min(1500, 450 + text.length * 12) + Math.random() * 250;
        setTimeout(function () {
            if (!state || !state.ai || state.ai.id !== id) return;
            state.ai.stage = 1;
            render();
            setTimeout(function () {
                if (!state || !state.ai || state.ai.id !== id) return;
                state.ai.stage = 2;
                render();
            }, typeMs);
        }, 700 + Math.random() * 400);
        render();
    }

    /* Resolve one choice. Advice only scores if it had finished arriving: the
       four outcomes are took-good, took-nonsense, dodged-nonsense, missed-good. */
    function choose(index) {
        if (state.chosen !== null) return;
        const card = cardOf(entryForDay(state.day));
        const option = card.options[index];

        applyCosts(option.c);
        if (option.scope) state.scope = true;
        if (option.debt) insertDebt();

        let outcome = null;
        if (state.ai && state.ai.stage === 2) {
            const followed = index === card.ai.points;
            if (followed) state.aiLog.followed += 1;
            if (followed === !!card.ai.real) state.aiLog.correct += 1;

            if (followed && card.ai.real) { applyCosts(AI_FOLLOWED_GOOD); outcome = 'good'; }
            else if (followed) { applyCosts(AI_FOLLOWED_BAD); outcome = 'bad'; }
            else if (!card.ai.real) { applyCosts(AI_IGNORED_BAD); outcome = 'dodged'; }
            else { outcome = 'missed'; }
        }

        state.chosen = { index: index, ai: outcome };
        render();
    }

    function advance() {
        if (isOver()) { finish(); return; }
        state.day += 1;
        state.chosen = null;
        state.ai = null;
        state.term = null;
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

    /* Cost of walking away right now, scaled by the days left unplayed. */
    function earlyShipCost() {
        const skipped = TOTAL_DAYS - state.day;
        return {
            t: SHIP_EARLY.t * skipped,
            f: SHIP_EARLY.f * skipped,
            r: SHIP_EARLY.r * skipped
        };
    }

    /* The focus and trust penalties are charged first and can end the run — walking
       out can cost you the team or the project. The time penalty is charged only
       after that check, so an early release can never read as "the deadline arrived
       first" when you just shipped. Both are visible on the meters, so the rank stays
       the plain sum the rules promise. */
    function finish(early) {
        if (early && hasUnresolvedDebt()) return;
        const cost = early ? earlyShipCost() : null;
        if (cost) applyCosts({ f: cost.f, r: cost.r });
        const lost = lostMeter();
        if (lost) {
            state.ending = { type: 'loss', meter: lost };
        } else {
            if (cost) applyCosts({ t: cost.t });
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

    /* Meter heads are buttons: the labels alone never explained what any of this
       measured, let alone which one decides the ending. */
    function renderMeters() {
        const c = GAME.chrome;
        const cells = ['t', 'f', 'r'].map(function (key) {
            const pct = Math.round((state.m[key] / MAX[key]) * 100);
            const low = pct <= 25 ? ' game-meter--low' : '';
            const open = state.help === key ? ' is-open' : '';
            return '<div class="game-meter' + low + open + '">' +
                '<button type="button" class="game-meter__head" ' +
                    'data-action="meterhelp" data-meter="' + key + '">' +
                    '<span><i class="fas ' + METER_ICON[key] + '"></i>' +
                        '<b class="game-meter__name">' + tr(c.meters[key]) + '</b></span>' +
                    '<strong>' + pct + '%</strong>' +
                '</button>' +
                '<div class="game-meter__track"><i style="width:' + pct + '%"></i></div>' +
            '</div>';
        }).join('');
        const help = state.help
            ? '<p class="game-meterhelp"><b>' + tr(c.meters[state.help]) + '</b> — ' +
                tr(c.meterHelp[state.help]) + '</p>'
            : '<p class="game-meterhelp game-meterhelp--hint">' + tr(c.meterHelpHint) + '</p>';
        return '<div class="game-meters">' + cells + '</div>' + help;
    }

    function renderAi(card) {
        const c = GAME.chrome;
        if (!card.ai) return '';
        if (state.ai === null) {
            if (state.chosen !== null) return '';
            return '<div class="game-ask">' +
                '<button type="button" class="game-ask__btn" data-action="askai">' +
                    '<i class="fas fa-robot"></i><span>' + tr(c.askAiBtn) + '</span>' +
                    costChips(AI_CONSULT) +
                '</button>' +
            '</div>';
        }

        let body;
        if (state.ai.stage === 0) {
            body = '<p class="game-ai__wait">' + tr(c.aiThinking[state.ai.think]) +
                '<span class="game-dots"><i></i><i></i><i></i></span></p>';
        } else if (state.ai.stage === 1) {
            body = '<p class="game-ai__wait">' + tr(c.aiTyping) +
                '<span class="game-dots"><i></i><i></i><i></i></span></p>';
        } else {
            body = '<blockquote class="game-quote">' + renderText(tr(card.ai.statement)) + '</blockquote>' +
                '<p class="game-ai__picks">' + tr(c.aiPicks) + ': <strong>' +
                    tr(card.options[card.ai.points].label) + '</strong></p>';
        }
        return '<div class="game-ai">' +
            '<p class="game-ai-tag"><i class="fas fa-robot"></i>' + tr(c.aiTag) + '</p>' +
            body +
        '</div>';
    }

    function renderOptions(card) {
        const c = GAME.chrome;
        const picked = card.ai && state.ai && state.ai.stage === 2 ? card.ai.points : -1;
        return '<div class="game-options">' + card.options.map(function (option, i) {
            const mark = option.debt
                ? '<span class="game-debt" title="' + tr(c.debtBadge) + '">↯</span>' : '';
            const pick = i === picked
                ? '<span class="game-pick" title="' + tr(c.aiPickMark) + '">' +
                    '<i class="fas fa-robot"></i></span>' : '';
            return '<button type="button" class="game-option' + (i === picked ? ' is-picked' : '') +
                '" data-action="choose" data-index="' + i + '">' +
                '<span class="game-option__label">' + tr(option.label) + mark + pick + '</span>' +
                '<span class="game-option__costs">' + costChips(option.c) + '</span>' +
            '</button>';
        }).join('') + '</div>';
    }

    function renderResolution(card) {
        const c = GAME.chrome;
        const outcome = state.chosen.ai;
        const right = outcome === 'good' || outcome === 'dodged';
        const tone = outcome === null ? '' : right ? ' game-result--good' : ' game-result--bad';
        const verdict = outcome === null ? ''
            : '<p class="game-result__ai"><i class="fas fa-robot"></i><span>' +
                renderText(tr(right ? card.ai.whyRight : card.ai.whyWrong)) + '</span></p>';
        const last = isOver();
        return '<div class="game-result' + tone + '" role="status">' +
            '<p>' + renderText(tr(card.options[state.chosen.index].result)) + '</p>' +
            verdict +
            '<button type="button" class="btn btn-primary" data-action="advance">' +
                '<span>' + tr(last ? c.resultBtn : c.nextBtn) + '</span>' +
                '<i class="fas fa-arrow-right"></i></button>' +
        '</div>';
    }

    /* One definition panel for the whole board, rendered wherever the card body
       ends. Simpler than an anchored popover and behaves on a phone. */
    function renderTermDef() {
        if (!state.term) return '';
        const entry = GAME.glossary[state.term];
        if (!entry) return '';
        return '<div class="game-termdef" role="status">' +
            '<p><b>' + tr(entry.term) + '</b> — ' + tr(entry.def) + '</p>' +
            '<button type="button" class="game-termdef__close" data-action="term" ' +
                'data-term="' + state.term + '" aria-label="close">&times;</button>' +
        '</div>';
    }

    function renderPlay() {
        const c = GAME.chrome;
        const entry = entryForDay(state.day);
        const card = cardOf(entry);
        const debtReturn = entry.kind === 'debt'
            ? '<p class="game-debt-return">' + tr(c.debtReturnBadge) + '</p>'
            : '';

        const shipAvailable = state.chosen === null &&
            state.day >= SHIP_FROM_DAY && state.day < TOTAL_DAYS;
        const debtBlocksShip = shipAvailable && hasUnresolvedDebt();
        const canShipNow = shipAvailable && !debtBlocksShip;
        // Pulse only the first time the option shows up. Flipping the flag here
        // rather than in advance() keeps it to one place and survives re-renders.
        const firstSight = canShipNow && !state.shipSeen;
        if (firstSight) state.shipSeen = true;
        const shipNow = debtBlocksShip
            ? '<div class="game-shipnow">' +
                  '<span class="game-shipnow__blocked"><i class="fas fa-lock"></i>' +
                      tr(c.shipNowDebtHint) + '</span>' +
              '</div>'
            : canShipNow ? '<div class="game-shipnow">' +
                  '<button type="button" class="game-shipnow__btn' +
                      (firstSight ? ' game-shipnow__btn--new' : '') + '" data-action="shipnow">' +
                      '<span>' + tr(c.shipNowBtn) + '</span>' +
                      costChips(earlyShipCost()) +
                  '</button>' +
                  '<span class="game-shipnow__hint">' + tr(c.shipNowHint) + '</span>' +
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
                '<article class="game-card">' +
                    debtReturn +
                    '<h2>' + tr(card.title) + '</h2>' +
                    '<p class="game-card__text">' + renderText(tr(card.text)) + '</p>' +
                    renderAi(card) +
                    renderTermDef() +
                    (state.chosen === null
                        ? renderOptions(card)
                        : renderResolution(card)) +
                '</article>' +
                shipNow +
            '</div>';
    }

    function band(key) {
        const pct = state.m[key] / MAX[key];
        return pct <= 0.34 ? 0 : pct <= 0.67 ? 1 : 2;
    }

    /* The run already knew all of this and never said any of it: how each meter
       actually ended, whether the extra scope was taken, how many quick fixes
       came back, and how the assistant was used. Nine lines plus a handful of
       notes give a readout that differs between two runs of the same rank. */
    function renderReport() {
        const c = GAME.chrome;
        const e = GAME.endings;

        const verdicts = ['t', 'f', 'r'].map(function (key) {
            return '<li><i class="fas ' + METER_ICON[key] + '"></i>' +
                '<span>' + tr(e.meterVerdict[key][band(key)]) + '</span></li>';
        }).join('');

        const notes = [];
        // Day 9 is where the extra scope is offered; shipping early skips it.
        if (state.day >= TOTAL_DAYS) {
            notes.push(tr(state.scope ? e.notes.scopeTaken : e.notes.scopeRefused));
        }
        notes.push(state.usedDebt.length
            ? fill(e.notes.debtSome, { n: state.usedDebt.length })
            : tr(e.notes.debtNone));
        notes.push(state.aiLog.asked
            ? fill(e.notes.aiUsed, {
                n: state.aiLog.asked, a: state.aiLog.followed, b: state.aiLog.correct
            })
            : tr(e.notes.aiNever));
        if (state.day < TOTAL_DAYS) notes.push(fill(e.notes.early, { n: state.day }));

        return '<section class="game-report">' +
            '<p class="section-kicker">' + tr(c.reportLabel) + '</p>' +
            '<ul class="game-report__list">' + verdicts + '</ul>' +
            '<ul class="game-report__notes">' +
                notes.map(function (n) { return '<li>' + n + '</li>'; }).join('') +
            '</ul>' +
        '</section>';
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
                // A loss already names exactly what went wrong; the report card is
                // there to tell apart two runs that both succeeded.
                (state.ending.type === 'win' ? renderReport() : '') +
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
        if (action === 'askai') { askAi(); return; }
        if (action === 'term') {
            const id = button.getAttribute('data-term');
            state.term = state.term === id ? null : id;
            render();
            return;
        }
        if (action === 'meterhelp') {
            const key = button.getAttribute('data-meter');
            state.help = state.help === key ? null : key;
            render();
            return;
        }
        if (action === 'shipnow') { finish(true); }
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
