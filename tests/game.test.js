const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function loadGameData() {
    const context = { window: {} };
    vm.runInNewContext(
        fs.readFileSync(__dirname + '/../data/game.js', 'utf8'),
        context,
        { filename: 'data/game.js' }
    );
    return context.window.GAME;
}

function hasLocalizedText(field) {
    return field && typeof field.ru === 'string' && field.ru.length > 0 &&
        typeof field.en === 'string' && field.en.length > 0;
}

function createStorage() {
    const values = new Map();
    return {
        getItem: function (key) { return values.has(key) ? values.get(key) : null; },
        setItem: function (key, value) { values.set(key, String(value)); }
    };
}

function loadGameEngine(game, seed) {
    let value = seed >>> 0;
    const math = Object.create(Math);
    math.random = function () {
        value = (value * 1664525 + 1013904223) >>> 0;
        return value / 0x100000000;
    };
    // Consecutive seeds leave this LCG correlated for its first few outputs, which
    // shows up as a deck draw that looks stuck when a test sweeps seed 0..N.
    for (let i = 0; i < 8; i += 1) math.random();

    const stage = { innerHTML: '' };
    let source = fs.readFileSync(__dirname + '/../scripts/game.js', 'utf8');
    const marker = "    stage = document.querySelector('.game-stage');";
    assert.ok(source.includes(marker), 'engine initialization marker must exist');
    source = source.slice(0, source.indexOf(marker)) +
        '    stage = window.__stage;\n' +
        '    window.__gameTest = {\n' +
        '        newRun: newRun,\n' +
        '        choose: choose,\n' +
        '        advance: advance,\n' +
        '        finish: finish,\n' +
        '        entryForDay: entryForDay,\n' +
        '        renderPlay: renderPlay,\n' +
        '        getState: function () { return state; }\n' +
        '    };\n' +
        '})();\n';

    const storage = createStorage();
    const window = {
        GAME: game,
        CV: { cases: [] },
        __stage: stage
    };
    vm.runInNewContext(source, {
        window: window,
        GAME: game,
        localStorage: storage,
        Math: math,
        document: {
            body: { classList: { toggle: function () {} } }
        },
        setTimeout: function () {}
    }, { filename: 'scripts/game.js' });
    return { api: window.__gameTest, stage: stage };
}

function allCards(game) {
    return Object.values(game.scripted).flat().concat(game.cards, game.debt);
}

test('every answer spends time', function () {
    const game = loadGameData();

    allCards(game).forEach(function (card) {
        card.options.forEach(function (option, index) {
            assert.ok(
                Number.isFinite(option.c.t) && option.c.t < 0,
                card.id + ' option ' + index + ' must have a finite, negative time cost; got ' + option.c.t
            );
        });
    });
});

test('all cards have unique ids, localized copy, valid effects, AI targets, and glossary tokens', function () {
    const game = loadGameData();
    const cards = allCards(game);
    const ids = cards.map(function (card) { return card.id; });
    assert.equal(new Set(ids).size, ids.length, 'card ids must be unique');

    cards.forEach(function (card) {
        assert.ok(hasLocalizedText(card.title), card.id + ' must have RU/EN title');
        assert.ok(hasLocalizedText(card.text), card.id + ' must have RU/EN text');
        assert.ok(Array.isArray(card.options) && card.options.length > 0);
        card.options.forEach(function (option) {
            assert.ok(hasLocalizedText(option.label), card.id + ' option must have RU/EN label');
            assert.ok(hasLocalizedText(option.result), card.id + ' option must have RU/EN result');
            Object.entries(option.c).forEach(function (effect) {
                assert.ok(['t', 'f', 'r'].includes(effect[0]), card.id + ' has unknown effect ' + effect[0]);
                assert.ok(Number.isFinite(effect[1]), card.id + ' effect ' + effect[0] + ' must be finite');
            });
        });
        if (card.ai) {
            assert.ok(Number.isInteger(card.ai.points));
            assert.ok(card.ai.points >= 0 && card.ai.points < card.options.length);
            ['statement', 'whyRight', 'whyWrong'].forEach(function (key) {
                assert.ok(hasLocalizedText(card.ai[key]), card.id + ' AI ' + key + ' must have RU/EN text');
            });
        }

        const copy = JSON.stringify(card);
        Array.from(copy.matchAll(/\{\{([a-z-]+)\}\}/g)).forEach(function (match) {
            assert.ok(game.glossary[match[1]], card.id + ' uses unknown glossary token ' + match[1]);
        });
    });
});

test('scripted cards keep the required localized structure and one scope choice', function () {
    const game = loadGameData();

    assert.deepEqual(Object.keys(game.scripted), ['kickoff', 'scope', 'ship']);
    Object.entries(game.scripted).forEach(function (entry) {
        const slot = entry[0];
        const variants = entry[1];
        assert.ok(variants.length > 0, slot + ' must contain variants');
        variants.forEach(function (card) {
            assert.equal(typeof card.id, 'string');
            assert.ok(hasLocalizedText(card.title), card.id + ' must have RU/EN title');
            assert.ok(hasLocalizedText(card.text), card.id + ' must have RU/EN text');
            assert.ok(Array.isArray(card.options) && card.options.length > 0);
            card.options.forEach(function (option) {
                assert.ok(hasLocalizedText(option.label), card.id + ' option must have RU/EN label');
                assert.ok(hasLocalizedText(option.result), card.id + ' option must have RU/EN result');
            });
            const scopeChoices = card.options.filter(function (option) { return option.scope; });
            assert.equal(scopeChoices.length, slot === 'scope' ? 1 : 0, card.id + ' scope markers');
        });
    });
});

/* Deliberately asserts no phrasing. The earlier version pinned exact wording, which
   made the copy un-editable without a test change; what has to hold is that every
   string is localized and that none of them restates a number the engine owns. */
test('player-facing copy stays localized and free of engine constants', function () {
    const chrome = loadGameData().chrome;

    chrome.rules.forEach(function (rule, index) {
        assert.ok(hasLocalizedText(rule), 'rule ' + index + ' must have RU/EN text');
    });
    [chrome.shipNowHint, chrome.shipNowDebtHint, chrome.debtReturnBadge, chrome.debtBadge]
        .forEach(function (field) { assert.ok(hasLocalizedText(field)); });

    // SHIP_FROM_DAY and SHIP_EARLY live in scripts/game.js and the button renders
    // its own cost chips. Copy that restates either goes stale in silence.
    ['ru', 'en'].forEach(function (key) {
        assert.doesNotMatch(
            chrome.shipNowHint[key],
            /\d/,
            'shipNowHint must not restate the unlock day or the penalty numbers'
        );
    });
});

test('every drawn card carries a stakes weight', function () {
    loadGameData().cards.forEach(function (card) {
        assert.ok([1, 2, 3].includes(card.stakes), card.id + ' needs stakes 1, 2, or 3');
    });
});

test('new runs deal a rising deck and reserve day 8 for a debt-free card', function () {
    const game = loadGameData();
    const byId = new Map(game.cards.map(function (card) { return [card.id, card]; }));
    const closers = new Set();

    for (let seed = 0; seed < 200; seed += 1) {
        const engine = loadGameEngine(game, seed);
        engine.api.newRun();
        const deck = engine.api.getState().deck;
        assert.equal(deck.length, 7);
        assert.equal(new Set(deck.map(function (entry) { return entry.id; })).size, 7);

        // Days 2-7 never step down in stakes.
        const rising = deck.slice(0, 6).map(function (entry) { return byId.get(entry.id).stakes; });
        rising.forEach(function (stakes, i) {
            if (i > 0) {
                assert.ok(
                    stakes >= rising[i - 1],
                    'deck must not step down in stakes: ' + rising.join(',')
                );
            }
        });

        const closer = byId.get(deck[6].id);
        assert.equal(
            closer.options.some(function (option) { return option.debt; }),
            false,
            closer.id + ' has a debt choice and cannot be the last drawn day'
        );
        assert.ok(closer.stakes >= 2, closer.id + ' is too low-stakes to close the deck');
        closers.add(closer.id);
    }

    // Guards against the reserved slot collapsing onto a single card.
    assert.ok(closers.size >= 3, 'day 8 should vary; saw only ' + Array.from(closers).join(','));
});

test('a debt choice inserts a unique later consequence and labels its return', function () {
    const game = loadGameData();
    const debtSources = game.cards.filter(function (card) {
        return card.options.some(function (option) { return option.debt; });
    });
    const engine = loadGameEngine(game, 42);
    engine.api.newRun();
    const state = engine.api.getState();
    state.day = 2;
    state.deck[0] = { kind: 'card', id: debtSources[0].id };
    state.deck[1] = { kind: 'card', id: debtSources[1].id };

    engine.api.choose(debtSources[0].options.findIndex(function (option) { return option.debt; }));
    state.day = 3;
    state.chosen = null;
    state.ai = null;
    engine.api.choose(debtSources[1].options.findIndex(function (option) { return option.debt; }));

    const returned = state.deck.map(function (entry, index) {
        return { entry: entry, index: index };
    }).filter(function (item) { return item.entry.kind === 'debt'; });
    assert.equal(returned.length, 2);
    assert.ok(returned[0].index > 0, 'first consequence must return after its source choice');
    assert.ok(returned[1].index > 1, 'second consequence must return after its source choice');
    assert.equal(new Set(state.usedDebt).size, state.usedDebt.length);
    assert.equal(state.deck.length, 7);
    assert.equal(engine.api.entryForDay(9).slot, 'scope');
    assert.equal(engine.api.entryForDay(10).slot, 'ship');

    state.day = returned[0].index + 2;
    state.chosen = null;
    state.ai = null;
    engine.api.renderPlay();
    assert.match(engine.stage.innerHTML, /class="game-debt-return"/);
    assert.match(engine.stage.innerHTML, new RegExp(game.chrome.debtReturnBadge.ru));
});

test('debt choices on days 2 through 7 always insert a later consequence', function () {
    const game = loadGameData();
    const debtSource = game.cards.find(function (card) {
        return card.options.some(function (option) { return option.debt; });
    });
    const debtOption = debtSource.options.findIndex(function (option) { return option.debt; });

    [2, 3, 4, 5, 6, 7].forEach(function (day) {
        const engine = loadGameEngine(game, day);
        engine.api.newRun();
        const state = engine.api.getState();
        const sourceIndex = day - 2;
        state.day = day;
        state.deck[sourceIndex] = { kind: 'card', id: debtSource.id };

        engine.api.choose(debtOption);

        const debtIndexes = state.deck.map(function (entry, index) {
            return entry.kind === 'debt' ? index : -1;
        }).filter(function (index) { return index >= 0; });
        assert.equal(debtIndexes.length, 1, 'day ' + day + ' must insert one consequence');
        assert.ok(debtIndexes[0] > sourceIndex, 'day ' + day + ' consequence must be later');
        if (day === 6) assert.equal(debtIndexes[0], 6, 'day 6 consequence must return on day 8');
        // Day 7 is the one day with no two-day gap left, so it falls back to day 8.
        if (day === 7) assert.equal(debtIndexes[0], 6, 'day 7 consequence must return on day 8');
        assert.equal(engine.api.entryForDay(9).slot, 'scope');
        assert.equal(engine.api.entryForDay(10).slot, 'ship');
    });
});

test('debt insertion skips an occupied minimum slot', function () {
    const game = loadGameData();
    const debtSource = game.cards.find(function (card) {
        return card.options.some(function (option) { return option.debt; });
    });
    const debtOption = debtSource.options.findIndex(function (option) { return option.debt; });
    const engine = loadGameEngine(game, 91);
    engine.api.newRun();
    const state = engine.api.getState();
    state.day = 2;
    state.deck[0] = { kind: 'card', id: debtSource.id };
    state.deck[2] = { kind: 'debt', id: game.debt[0].id };
    state.usedDebt = [game.debt[0].id];

    engine.api.choose(debtOption);

    assert.equal(state.deck[2].kind, 'debt');
    assert.equal(state.deck[3].kind, 'debt');
    assert.notEqual(state.deck[2].id, state.deck[3].id);
});

test('pending debt blocks early release and explains why', function () {
    const game = loadGameData();
    [3, 4].forEach(function (debtIndex) {
        const engine = loadGameEngine(game, 18 + debtIndex);
        engine.api.newRun();
        const state = engine.api.getState();
        state.day = 5;
        state.deck[debtIndex] = { kind: 'debt', id: game.debt[0].id };
        state.usedDebt = [game.debt[0].id];

        engine.api.renderPlay();

        assert.doesNotMatch(engine.stage.innerHTML, /data-action="shipnow"/);
        assert.match(engine.stage.innerHTML, new RegExp(game.chrome.shipNowDebtHint.ru));
    });
});

test('engine rejects early finish while a debt consequence is unresolved', function () {
    const game = loadGameData();
    const engine = loadGameEngine(game, 19);
    engine.api.newRun();
    const state = engine.api.getState();
    state.day = 5;
    state.deck[5] = { kind: 'debt', id: game.debt[0].id };
    state.usedDebt = [game.debt[0].id];
    const meters = Object.assign({}, state.m);

    engine.api.finish(true);

    assert.equal(state.phase, 'play');
    assert.equal(state.ending, null);
    assert.equal(state.m.t, meters.t);
    assert.equal(state.m.f, meters.f);
    assert.equal(state.m.r, meters.r);
});

test('advance continues when completed AI effects restore a meter above zero', function () {
    const game = loadGameData();
    const card = game.cards.find(function (candidate) {
        return candidate.ai && candidate.ai.real && candidate.options[candidate.ai.points].c.f < 0;
    });
    const engine = loadGameEngine(game, 33);
    engine.api.newRun();
    const state = engine.api.getState();
    state.day = 2;
    state.deck[0] = { kind: 'card', id: card.id };
    state.m.f = -card.options[card.ai.points].c.f;
    state.ai = { stage: 2 };

    engine.api.choose(card.ai.points);
    assert.ok(state.m.f > 0, 'AI good effect must restore focus after the option reaches zero');
    engine.api.advance();

    assert.equal(state.phase, 'play');
    assert.equal(state.day, 3);
    assert.equal(state.ending, null);
});

test('advance ends the run when a meter remains at zero after all effects', function () {
    const game = loadGameData();
    const card = game.cards.find(function (candidate) {
        return candidate.options.some(function (option) { return option.c.r < 0; });
    });
    const optionIndex = card.options.findIndex(function (option) { return option.c.r < 0; });
    const engine = loadGameEngine(game, 57);
    engine.api.newRun();
    const state = engine.api.getState();
    state.day = 2;
    state.deck[0] = { kind: 'card', id: card.id };
    state.m.r = 1;
    state.ai = null;

    engine.api.choose(optionIndex);
    assert.equal(state.m.r, 0);
    engine.api.advance();

    assert.equal(state.phase, 'end');
    assert.equal(state.ending.type, 'loss');
    assert.equal(state.ending.meter, 'r');
});

test('early finish total equals the visible meters after penalties', function () {
    const game = loadGameData();
    const engine = loadGameEngine(game, 7);
    engine.api.newRun();
    const state = engine.api.getState();
    state.day = 5;
    state.m = { t: 100, f: 80, r: 80 };

    engine.api.finish(true);

    assert.equal(state.ending.type, 'win');
    assert.equal(state.ending.total, state.m.t + state.m.f + state.m.r);
});

test('early finish charges unplayed days against time', function () {
    const game = loadGameData();
    const engine = loadGameEngine(game, 11);
    engine.api.newRun();
    const state = engine.api.getState();
    state.day = 8;
    state.m = { t: 100, f: 80, r: 80 };

    engine.api.finish(true);

    // Two days skipped: time must fall, not sit there as banked budget.
    assert.ok(state.m.t < 100, 'skipped days must cost time; time stayed at ' + state.m.t);
    assert.equal(state.ending.total, state.m.t + state.m.f + state.m.r);
});

test('early finish never reports running out of time', function () {
    const game = loadGameData();
    const engine = loadGameEngine(game, 12);
    engine.api.newRun();
    const state = engine.api.getState();
    state.day = 5;
    // Barely any budget left, but the team and the stakeholder are still on side.
    state.m = { t: 6, f: 80, r: 80 };

    engine.api.finish(true);

    assert.equal(state.ending.type, 'win');
    assert.equal(state.m.t, 0);
    assert.equal(state.ending.total, state.m.f + state.m.r);
});

test('early finish can still cost the team or the project', function () {
    const game = loadGameData();
    const engine = loadGameEngine(game, 13);
    engine.api.newRun();
    const state = engine.api.getState();
    state.day = 5;
    state.m = { t: 100, f: 80, r: 40 };

    engine.api.finish(true);

    assert.equal(state.ending.type, 'loss');
    assert.equal(state.ending.meter, 'r');
    // The loss check runs before the time charge, so time is untouched here.
    assert.equal(state.m.t, 100);
});

test('normal finish total equals the visible meters', function () {
    const game = loadGameData();
    const engine = loadGameEngine(game, 8);
    engine.api.newRun();
    const state = engine.api.getState();
    state.day = 10;
    state.m = { t: 54, f: 63, r: 71 };

    engine.api.finish(false);

    assert.equal(state.ending.type, 'win');
    assert.equal(state.ending.total, 188);
});
