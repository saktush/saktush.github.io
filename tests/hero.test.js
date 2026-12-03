const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const i18nSource = fs.readFileSync(path.join(root, 'data/i18n.js'), 'utf8');
const positioning = {
    ru: 'Product-minded Python-инженер по автоматизации и интеграциям',
    en: 'Product-minded Python / Integration Engineer for automation and internal tools',
};

const expectedHero = {
    ru: {
        'hero.eyebrow': positioning.ru,
        'hero.title': 'Превращаю сложные B2B‑процессы в работающие инструменты',
        'hero.summary': 'Проектирую внутренние продукты, автоматизацию и интеграции: от discovery и API до внедрения. Соединяю потребности пользователей, бизнес-контекст и инженерную реализацию.',
        'hero.availability': 'Открыт к новым продуктовым инженерным ролям и точечным консультациям.',
        'hero.cta_primary': 'Обсудить ваш проект',
        'hero.cta_secondary': 'Смотреть инженерные кейсы',
    },
    en: {
        'hero.eyebrow': positioning.en,
        'hero.title': 'I turn complex B2B processes into tools that work',
        'hero.summary': 'I design internal products, automation, and integrations from discovery and API design through rollout. I connect user needs, business context, and engineering implementation.',
        'hero.availability': 'Open to product engineering roles and focused consulting engagements.',
        'hero.cta_primary': 'Discuss your project',
        'hero.cta_secondary': 'View engineering cases',
    },
};

function attributes(tag) {
    return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g)].map((match) => [match[1], match[3]]));
}

function normalizeText(source) {
    return source.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function closingBrace(source, openingBrace) {
    let depth = 0;
    let quote = null;
    let escaped = false;
    let lineComment = false;
    let blockComment = false;

    for (let index = openingBrace; index < source.length; index += 1) {
        const char = source[index];
        const next = source[index + 1];

        if (lineComment) {
            if (char === '\n' || char === '\r') lineComment = false;
            continue;
        }
        if (blockComment) {
            if (char === '*' && next === '/') {
                blockComment = false;
                index += 1;
            }
            continue;
        }
        if (quote) {
            if (escaped) escaped = false;
            else if (char === '\\') escaped = true;
            else if (char === quote) quote = null;
            continue;
        }
        if (char === '/' && next === '/') {
            lineComment = true;
            index += 1;
            continue;
        }
        if (char === '/' && next === '*') {
            blockComment = true;
            index += 1;
            continue;
        }
        if (char === "'" || char === '"' || char === '`') {
            quote = char;
            continue;
        }
        if (char === '{') depth += 1;
        if (char === '}') {
            depth -= 1;
            if (depth === 0) return index;
        }
    }
    assert.fail('unterminated object literal');
}

function localeBlock(lang) {
    const pattern = new RegExp(`^\\s*${lang}\\s*:\\s*\\{`, 'gm');
    const declarations = [...i18nSource.matchAll(pattern)];
    assert.equal(declarations.length, 1, `expected exactly one ${lang} locale block`);
    const openingBrace = declarations[0].index + declarations[0][0].lastIndexOf('{');
    const end = closingBrace(i18nSource, openingBrace);
    return i18nSource.slice(openingBrace + 1, end);
}

const localeSources = Object.fromEntries(['ru', 'en'].map((lang) => [lang, localeBlock(lang)]));

function i18nDeclarations(source, key) {
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`^\\s*(?:['"]${escapedKey}['"]|${escapedKey})\\s*:\\s*(['"])((?:\\\\.|(?!\\1)[^\\\\\r\n])*)\\1\\s*,?\\s*$`, 'gm');
    return [...source.matchAll(pattern)].map((match) => match[2]);
}

function declaredI18nValue(lang, key) {
    const declarations = i18nDeclarations(localeSources[lang], key);
    assert.equal(declarations.length, 1, `${lang}.${key} must be declared exactly once`);
    return declarations[0].replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\');
}

const homeOpeningTags = [...html.matchAll(/<([a-z][\w-]*)\b[^>]*>/gi)]
    .filter((match) => attributes(match[0]).id === 'home');
assert.equal(homeOpeningTags.length, 1, 'page must contain exactly one element with id="home"');
assert.equal(homeOpeningTags[0][1].toLowerCase(), 'section', '#home must be a section');
const heroMatches = [...html.matchAll(/<section\b[^>]*id=["']home["'][^>]*>([\s\S]*?)<\/section>/gi)];
assert.equal(heroMatches.length, 1, 'page must contain exactly one #home hero section');
const heroHtml = heroMatches[0][1];

function elementForI18n(key) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`<([a-z][\\w-]*)\\b[^>]*data-i18n=["']${escaped}["'][^>]*>([\\s\\S]*?)<\\/\\1>`, 'i');
    return heroHtml.match(pattern);
}

function metaContent(attribute, value) {
    const tags = [...html.matchAll(/<meta\b[^>]*>/gi)].map((match) => match[0]);
    const tag = tags.find((candidate) => attributes(candidate)[attribute] === value);
    assert.ok(tag, `missing meta ${attribute}="${value}"`);
    return attributes(tag).content;
}

test('static helpers reject mixed-quote duplicate keys and duplicate home ids', () => {
    const duplicateKey = `${localeSources.ru}\n        "hero.title": "stale override",`;
    assert.equal(i18nDeclarations(duplicateKey, 'hero.title').length, 2);

    const duplicateHome = `${html}\n<div id="home"></div>`;
    const ids = [...duplicateHome.matchAll(/<([a-z][\w-]*)\b[^>]*>/gi)]
        .filter((match) => attributes(match[0]).id === 'home');
    assert.equal(ids.length, 2);
});

test('hero data stays declarative, unique, and is checked without executing repository JavaScript', () => {
    assert.doesNotMatch(fs.readFileSync(__filename, 'utf8'), /^const vm = require\(['"]node:vm['"]\);$/m);
    for (const lang of ['ru', 'en']) {
        for (const [key, value] of Object.entries(expectedHero[lang])) {
            assert.equal(declaredI18nValue(lang, key), value, `${lang}.${key}`);
        }
    }
});

test('combined hero CTA mutation is rejected by both localized data and fallback contracts', () => {
    const combinedLabel = 'Обсудить роль или задачу';
    const mutatedLocale = localeSources.ru.replace("'hero.cta_primary': 'Обсудить ваш проект'", `'hero.cta_primary': '${combinedLabel}'`);
    assert.notEqual(i18nDeclarations(mutatedLocale, 'hero.cta_primary')[0], expectedHero.ru['hero.cta_primary']);

    const mutatedHero = heroHtml.replace('>Обсудить ваш проект</span>', `>${combinedLabel}</span>`);
    assert.notEqual(normalizeText(mutatedHero.match(/data-i18n=["']hero\.cta_primary["'][^>]*>([\s\S]*?)<\/span>/i)[1]), expectedHero.ru['hero.cta_primary']);
});

test('static hero fallback matches Russian i18n and preserves four skill tags and the system visual', () => {
    for (const [key, value] of Object.entries(expectedHero.ru)) {
        const element = elementForI18n(key);
        assert.ok(element, `static hero is missing ${key}`);
        assert.equal(normalizeText(element[2]), value, `static fallback differs for ${key}`);
    }

    assert.equal((heroHtml.match(/<span\b[^>]*data-i18n=["']tag\./g) || []).length, 4, 'hero must retain four skill tags');
    assert.match(heroHtml, /class=["'][^"']*system-visual\b/);
});

test('hero CTAs point directly to secure Telegram and engineering cases', () => {
    const primary = heroHtml.match(/<a\b[^>]*href=["']https:\/\/t\.me\/aktush["'][^>]*>/i)?.[0];
    assert.ok(primary, 'missing direct Telegram hero CTA inside #home');
    const primaryAttrs = attributes(primary);
    assert.equal(primaryAttrs.target, '_blank');
    assert.deepEqual(new Set((primaryAttrs.rel || '').split(/\s+/)), new Set(['noopener', 'noreferrer']));
    assert.match(primary, /class=["'][^"']*btn-primary\b/);

    const secondary = heroHtml.match(/<a\b[^>]*href=["']#work["'][^>]*data-hero-cta=["']secondary["'][^>]*>/i)?.[0];
    assert.ok(secondary, 'missing #work secondary CTA inside #home');
});

test('page titles and metadata use the exact approved RU and EN positioning', () => {
    assert.equal(declaredI18nValue('ru', 'title'), `Сергей Блашкевич | ${positioning.ru}`);
    assert.equal(declaredI18nValue('en', 'title'), `Sergei Blashkevich | ${positioning.en}`);
    assert.equal(normalizeText(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || ''), `Сергей Блашкевич | ${positioning.ru}`);

    const expectedDescription = `${positioning.ru}: внутренние инструменты от discovery и API до внедрения. Москва, удалённо / гибрид.`;
    assert.equal(metaContent('name', 'description'), expectedDescription);
    assert.equal(metaContent('property', 'og:description'), expectedDescription);
    assert.equal(metaContent('name', 'twitter:description'), expectedDescription);
    assert.equal(metaContent('property', 'og:title'), `Sergei Blashkevich | ${positioning.en}`);
    assert.equal(metaContent('name', 'twitter:title'), `Sergei Blashkevich | ${positioning.en}`);

    const jsonLdSource = html.match(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
    assert.ok(jsonLdSource, 'missing JSON-LD Person metadata');
    const person = JSON.parse(jsonLdSource);
    assert.equal(person.jobTitle, positioning.en);
    assert.equal(person.description, expectedDescription);

    const head = html.match(/<head>([\s\S]*?)<\/head>/i)?.[1] || '';
    assert.doesNotMatch(head, /AI products?|ИИ.?продукт|sprint simulator|симулятор спринта|AI news bot/i);
});

test('every hero data-i18n key resolves once to non-empty text in both locales', () => {
    const keys = [...heroHtml.matchAll(/data-i18n=["'](hero\.[^"']+)["']/g)].map((match) => match[1]);
    assert.ok(keys.length, 'hero must contain localized strings');

    for (const key of new Set(keys)) {
        for (const lang of ['ru', 'en']) {
            const value = declaredI18nValue(lang, key);
            assert.notEqual(value.trim(), '', `${lang}.${key} is empty`);
        }
    }
});
