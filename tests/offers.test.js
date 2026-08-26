const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const i18n = fs.readFileSync(path.join(root, 'data/i18n.js'), 'utf8');
const TELEGRAM = 'https://t.me/aktush';

const copy = {
    ru: {
        'offers.kicker': 'ФОРМАТЫ СОТРУДНИЧЕСТВА',
        'offers.title': 'Два понятных способа поработать вместе',
        'offers.subtitle': 'Можно предложить продуктовую инженерную роль или точечную задачу с ограниченным объёмом.',
        'offers.career.label': 'КАРЬЕРА',
        'offers.career.title': 'Product-minded Python / Integration Engineer',
        'offers.career.scope': 'Автоматизация, внутренние инструменты и API-интеграции в продуктовой команде.',
        'offers.career.format': 'Full-time или долгосрочная работа · Москва · удалённо / гибрид.',
        'offers.career.cta': 'Обсудить роль',
        'offers.consulting.label': 'КОНСУЛЬТАЦИЯ',
        'offers.consulting.title': 'Точечная инженерная помощь',
        'offers.consulting.scope': 'Technical discovery, аудит интеграций и процессов, архитектура API / MCP / автоматизации.',
        'offers.consulting.boundary': 'Фокус — прояснить решение или собрать прототип внутреннего инструмента; это точечная инженерная помощь, а не агентская реализация под ключ.',
        'offers.consulting.cta': 'Обсудить задачу',
    },
    en: {
        'offers.kicker': 'WAYS TO WORK',
        'offers.title': 'Two clear ways to work together',
        'offers.subtitle': 'Bring me a product engineering role or a focused task with a defined scope.',
        'offers.career.label': 'CAREER',
        'offers.career.title': 'Product-minded Python / Integration Engineer',
        'offers.career.scope': 'Automation, internal tools, and API integrations within a product team.',
        'offers.career.format': 'Full-time or long-term work · Moscow · remote / hybrid.',
        'offers.career.cta': 'Discuss a role',
        'offers.consulting.label': 'CONSULTING',
        'offers.consulting.title': 'Focused engineering support',
        'offers.consulting.scope': 'Technical discovery, integration and process audits, and API / MCP / automation architecture.',
        'offers.consulting.boundary': 'The focus is clarifying a solution or prototyping an internal tool: focused engineering support, not agency-style end-to-end delivery.',
        'offers.consulting.cta': 'Discuss a project',
    },
};

function attributes(tag) {
    const body = tag.replace(/^<[a-z][\w-]*/i, '').replace(/\/?>\s*$/, '');
    const attrs = {};
    for (const match of body.matchAll(/([^\s"'=<>`]+)(?:\s*=\s*(?:(["'])(.*?)\2|([^\s"'=<>`]+)))?/gs)) {
        const name = match[1].toLowerCase();
        assert.ok(!Object.hasOwn(attrs, name), `duplicate ${name} attribute`);
        attrs[name] = match[2] ? match[3] : (match[4] ?? '');
    }
    return attrs;
}

function activeHtml(source) {
    return source.replace(/<!--[\s\S]*?-->/g, '');
}

function matchingElement(source, openingStart) {
    const opening = source.slice(openingStart).match(/^<([a-z][\w-]*)\b[^>]*>/i);
    assert.ok(opening, 'expected an opening element');
    const name = opening[1];
    const pattern = new RegExp(`<\\/?${name}\\b[^>]*>`, 'gi');
    pattern.lastIndex = openingStart;
    let depth = 0;
    let match;
    while ((match = pattern.exec(source))) {
        depth += /^<\//.test(match[0]) ? -1 : 1;
        if (depth === 0) return source.slice(openingStart, pattern.lastIndex);
    }
    assert.fail(`unterminated <${name}>`);
}

function elementByAttribute(source, attribute, value, tagName = '[a-z][\\w-]*') {
    const clean = activeHtml(source);
    const tags = [...clean.matchAll(new RegExp(`<(${tagName})\\b[^>]*>`, 'gi'))]
        .filter((match) => attributes(match[0])[attribute] === value);
    assert.equal(tags.length, 1, `expected exactly one active ${attribute}="${value}"`);
    return matchingElement(clean, tags[0].index);
}

function topLevelSectionIds(source) {
    const clean = activeHtml(source);
    const mainTags = [...clean.matchAll(/<main\b[^>]*>/gi)];
    assert.equal(mainTags.length, 1, 'expected exactly one active <main>');
    const main = matchingElement(clean, mainTags[0].index);
    const tokens = [...main.matchAll(/<\/?([a-z][\w-]*)\b[^>]*>/gi)];
    const ids = [];
    let depth = 0;
    for (const token of tokens) {
        const closing = /^<\//.test(token[0]);
        if (!closing && token[1].toLowerCase() === 'section' && depth === 1) ids.push(attributes(token[0]).id);
        if (closing) depth -= 1;
        else if (!/\/>$/.test(token[0]) && !/^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i.test(token[1])) depth += 1;
    }
    return ids;
}

function quotedLiteral(source, start) {
    const quote = source[start];
    let value = '';
    for (let index = start + 1; index < source.length; index += 1) {
        if (source[index] === '\\') {
            assert.ok(index + 1 < source.length, 'unterminated escape');
            value += source.slice(index, index + 2);
            index += 1;
        } else if (source[index] === quote) return { value, end: index + 1 };
        else value += source[index];
    }
    assert.fail('unterminated string literal');
}

function quotedLocaleKey(source, start) {
    const literal = quotedLiteral(source, start);
    assert.doesNotMatch(literal.value, /\\/, 'quoted locale keys must not contain escapes');
    return literal;
}

function skipTrivia(source, start) {
    let index = start;
    while (index < source.length) {
        if (/\s/.test(source[index])) index += 1;
        else if (source.startsWith('//', index)) {
            const end = source.indexOf('\n', index + 2);
            index = end === -1 ? source.length : end + 1;
        } else if (source.startsWith('/*', index)) {
            const end = source.indexOf('*/', index + 2);
            assert.notEqual(end, -1, 'unterminated block comment');
            index = end + 2;
        } else break;
    }
    return index;
}

function localeBlock(source, lang) {
    const start = source.match(new RegExp(`^\\s*${lang}\\s*:\\s*\\{`, 'm'));
    assert.ok(start, `missing ${lang} locale`);
    let depth = 0;
    for (let index = start.index + start[0].lastIndexOf('{'); index < source.length; index += 1) {
        if (source[index] === "'" || source[index] === '"') index = quotedLiteral(source, index).end - 1;
        else if (source.startsWith('//', index)) {
            const end = source.indexOf('\n', index + 2);
            index = end === -1 ? source.length : end;
        } else if (source.startsWith('/*', index)) {
            const end = source.indexOf('*/', index + 2);
            assert.notEqual(end, -1, 'unterminated block comment');
            index = end + 1;
        } else if (source[index] === '{') depth += 1;
        else if (source[index] === '}' && --depth === 0) return source.slice(start.index, index + 1);
    }
    assert.fail(`unterminated ${lang} locale`);
}

function localeProperties(source) {
    const properties = [];
    let index = source.indexOf('{') + 1;
    assert.ok(index > 0, 'locale object must open with {');
    while (index < source.length) {
        index = skipTrivia(source, index);
        if (source[index] === '}') return properties;

        let key;
        if (source[index] === "'" || source[index] === '"') {
            ({ value: key, end: index } = quotedLocaleKey(source, index));
        } else if (source[index] === '[') {
            index = skipTrivia(source, index + 1);
            assert.match(source[index] || '', /['"]/, 'computed locale key must be a static quoted name');
            ({ value: key, end: index } = quotedLocaleKey(source, index));
            index = skipTrivia(source, index);
            assert.equal(source[index], ']', 'computed locale key must close with ]');
            index += 1;
        } else {
            const identifier = source.slice(index).match(/^[A-Za-z_$][\w$]*/);
            assert.ok(identifier, 'locale property must have a static name');
            key = identifier[0];
            index += key.length;
        }

        index = skipTrivia(source, index);
        assert.equal(source[index], ':', `${key} must have a value`);
        index = skipTrivia(source, index + 1);
        const valueStart = index;
        let value;
        let staticLiteral = false;
        if (source[index] === "'" || source[index] === '"') {
            ({ value, end: index } = quotedLiteral(source, index));
            const tail = skipTrivia(source, index);
            staticLiteral = source[tail] === ',' || source[tail] === '}';
            index = tail;
        } else {
            while (index < source.length && source[index] !== ',' && source[index] !== '}') index += 1;
        }
        properties.push({ key, valueStart, value, staticLiteral });
        assert.ok(source[index] === ',' || source[index] === '}', `${key} value must end at the top level`);
        if (source[index] === ',') index += 1;
    }
    assert.fail('unterminated locale object');
}

function declaredValue(source, key) {
    const matches = localeProperties(source).filter((property) => property.key === key);
    assert.equal(matches.length, 1, `${key} must be declared exactly once`);
    assert.ok(matches[0].staticLiteral, `${key} must be exactly one static string literal`);
    return matches[0].value;
}

function normalizedText(source) {
    return source.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function assertOfferContract(source) {
    const offers = elementByAttribute(source, 'id', 'offers', 'section');
    assertVisible(offers, '#offers');
    const cards = [...activeHtml(offers).matchAll(/<article\b[^>]*>/gi)];
    assert.equal(cards.length, 2, '#offers must contain exactly two semantic offer cards');
    assert.deepEqual(cards.map((match) => attributes(match[0])['data-offer']), ['career', 'consulting']);

    for (const scenario of ['career', 'consulting']) {
        const card = elementByAttribute(offers, 'data-offer', scenario, 'article');
        assertVisible(card, `${scenario} offer card`);
        const anchors = [...card.matchAll(/<a\b[^>]*>/gi)];
        assert.equal(anchors.length, 1, `${scenario} must contain exactly one CTA anchor`);
        const attrs = attributes(anchors[0][0]);
        assert.equal(attrs.href, TELEGRAM, `${scenario} CTA must use the exact Telegram URL`);
        assert.equal(attrs.target, '_blank');
        assert.deepEqual(new Set((attrs.rel || '').split(/\s+/)), new Set(['noopener', 'noreferrer']));
        assert.equal(attrs['data-offer-cta'], scenario);
        const ctaKey = `offers.${scenario}.cta`;
        const anchorElement = matchingElement(card, anchors[0].index);
        const cta = anchorElement.match(new RegExp(`<span\\b[^>]*data-i18n=["']${ctaKey.replaceAll('.', '\\.')}["'][^>]*>([\\s\\S]*?)<\\/span>`, 'i'));
        assert.ok(cta, `${scenario} anchor must bind its localized CTA`);
        assert.equal(normalizedText(cta[1]), copy.ru[ctaKey]);
    }
    return offers;
}

function assertVisible(element, label) {
    const opening = element.match(/^<[a-z][\w-]*\b[^>]*>/i);
    assert.ok(opening, `${label} must have an opening tag`);
    const attrs = attributes(opening[0]);
    assert.ok(!Object.hasOwn(attrs, 'hidden'), `${label} must not use hidden`);
    assert.notEqual((attrs['aria-hidden'] || '').trim().toLowerCase(), 'true', `${label} must not be aria-hidden`);
    assert.doesNotMatch(attrs.style || '', /\b(?:display\s*:\s*none|visibility\s*:\s*hidden)\b/i, `${label} must not be hidden inline`);
}

test('offers is unique and follows work before projects in the top-level flow', () => {
    assert.deepEqual(topLevelSectionIds(html).slice(0, 4), ['home', 'work', 'offers', 'projects']);
    assert.equal([...activeHtml(html).matchAll(/\bid=["']offers["']/gi)].length, 1);
});

test('offers expose exactly two distinct career and consulting scenarios', () => {
    const offers = assertOfferContract(html);
    assert.match(normalizedText(elementByAttribute(offers, 'data-offer', 'career', 'article')), /Product-minded Python \/ Integration Engineer.*автоматизац.*внутренн.*API-интеграц.*Full-time.*долгосрочн.*Москва.*удалённо \/ гибрид/i);
    assert.match(normalizedText(elementByAttribute(offers, 'data-offer', 'consulting', 'article')), /Technical discovery.*аудит интеграц.*процесс.*API \/ MCP \/ автоматизац.*прототип внутреннего инструмента.*точечн.*не агентск.*под ключ/i);
    assert.doesNotMatch(normalizedText(offers), /senior AI|10 лет software engineering|гарантир|guarantee|стоимост|price/i);
});

test('every visible offers key has exact RU/EN copy once and a matching Russian fallback', () => {
    const offers = assertOfferContract(html);
    const visibleKeys = [...offers.matchAll(/data-i18n=["'](offers\.[^"']+)["']/g)].map((match) => match[1]);
    assert.deepEqual([...visibleKeys].sort(), Object.keys(copy.ru).sort());
    for (const lang of ['ru', 'en']) {
        const locale = localeBlock(i18n, lang);
        for (const [key, expected] of Object.entries(copy[lang])) assert.equal(declaredValue(locale, key), expected, `${lang}.${key}`);
    }
    for (const [key, expected] of Object.entries(copy.ru)) {
        const matches = [...offers.matchAll(new RegExp(`<([a-z][\\w-]*)\\b[^>]*data-i18n=["']${key.replaceAll('.', '\\.')}["'][^>]*>([\\s\\S]*?)<\\/\\1>`, 'gi'))];
        assert.equal(matches.length, 1, `${key} fallback must occur exactly once`);
        assert.equal(normalizedText(matches[0][2]), expected);
    }
});

test('offers scanner rejects duplicate structure, markers, wrong order, unsafe links, and comment decoys', () => {
    assert.throws(() => elementByAttribute(html.replace('</main>', '<section id="offers"></section></main>'), 'id', 'offers', 'section'));
    assert.throws(() => assertOfferContract(html.replace('data-offer="consulting"', 'data-offer="career"')));
    const offers = elementByAttribute(html, 'id', 'offers', 'section');
    const wrongOrder = html.replace(offers, '').replace('<section id="work"', `${offers}\n\n        <section id="work"`);
    assert.notDeepEqual(topLevelSectionIds(wrongOrder).slice(0, 4), ['home', 'work', 'offers', 'projects']);
    assert.throws(() => assertOfferContract(html.replace('href="https://t.me/aktush" class="btn btn-primary" target="_blank" rel="noopener noreferrer" data-offer-cta="consulting"', 'href="https://t.me/aktush?text=hello" class="btn btn-primary" target="_blank" rel="noopener noreferrer" data-offer-cta="consulting"')));
    const unsafeWithDecoy = html.replace('target="_blank" rel="noopener noreferrer" data-offer-cta="career"', 'data-offer-cta="career"')
        .replace('<article class="offer-card" data-offer="career">', '<!-- <a href="https://t.me/aktush" target="_blank" rel="noopener noreferrer"></a> --><article class="offer-card" data-offer="career">');
    assert.throws(() => assertOfferContract(unsafeWithDecoy));
});

test('offers scanner rejects duplicate attributes case-insensitively before reading their value', () => {
    assert.throws(() => assertOfferContract(html.replace(
        '<section id="offers" class="offers">',
        '<section id="work" id="offers" class="offers">',
    )));
    const offers = elementByAttribute(html, 'id', 'offers', 'section');
    assert.throws(() => assertOfferContract(offers.replace(
        'href="https://t.me/aktush" class="btn btn-primary"',
        'href="https://evil.example" href="https://t.me/aktush" class="btn btn-primary"',
    )));
    for (const name of ['id', 'data-offer', 'href', 'target', 'rel']) {
        assert.throws(() => attributes(`<a ${name}='first' ${name.toUpperCase()} = "second">`), `duplicate ${name}`);
    }
});

test('offers scanner rejects hidden sections and cards', () => {
    assert.throws(() => assertOfferContract(html.replace(
        '<section id="offers" class="offers">',
        '<section id="offers" class="offers" hidden>',
    )));
    assert.throws(() => assertOfferContract(html.replace(
        '<section id="offers" class="offers">',
        '<section id="offers" class="offers" style=" DISPLAY : none ">',
    )));
    assert.throws(() => assertOfferContract(html.replace(
        '<section id="offers" class="offers">',
        '<section id="offers" class="offers" aria-hidden = " TRUE ">',
    )));
    assert.throws(() => assertOfferContract(html.replace(
        '<article class="offer-card" data-offer="consulting">',
        '<article class="offer-card" data-offer="consulting" style="visibility : hidden">',
    )));
    assert.throws(() => assertOfferContract(html.replace(
        '<article class="offer-card" data-offer="career">',
        '<article class="offer-card" data-offer="career" hidden>',
    )));
});

test('offers i18n scanner rejects runtime duplicate canonical and computed keys', () => {
    const ru = localeBlock(i18n, 'ru');
    assert.throws(() => declaredValue(
        ru.replace(/}\s*$/, ",\n    'offers.title': 'BROKEN AT RUNTIME' /* comment */\n}"),
        'offers.title',
    ));
    assert.throws(() => declaredValue(
        ru.replace(/}\s*$/, ",\n    ['offers.title']: 'BROKEN AT RUNTIME'\n}"),
        'offers.title',
    ));
    assert.throws(() => declaredValue(
        ru.replace(/}\s*$/, ",\n    'offers.\\x74itle': 'BROKEN AT RUNTIME'\n}"),
        'offers.title',
    ));
    assert.throws(() => declaredValue(
        ru.replace(/}\s*$/, ",\n    ['offers.\\u0074itle']: 'BROKEN AT RUNTIME'\n}"),
        'offers.title',
    ));
    const escapedValue = ru.replace(/}\s*$/, ",\n    escapedValue: 'KEPT\\x20AS VALUE'\n}");
    assert.equal(declaredValue(escapedValue, 'escapedValue'), 'KEPT\\x20AS VALUE');
    const decoys = ru.replace(
        /}\s*$/,
        ",\n    decoy: \"'offers.title': 'BROKEN'\",\n    /* ['offers.title']: 'BROKEN' */\n}",
    );
    assert.equal(declaredValue(decoys, 'offers.title'), copy.ru['offers.title']);
});
