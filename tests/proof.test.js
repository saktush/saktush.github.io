const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const i18n = fs.readFileSync(path.join(root, 'data/i18n.js'), 'utf8');
const cvGenerator = fs.readFileSync(path.join(root, 'tools/generate_cv.py'), 'utf8');
const pdfPath = path.join(root, 'assets/sergey-blashkevich-cv.pdf');
const GITHUB = 'https://github.com/saktush';
const CV = 'assets/sergey-blashkevich-cv.pdf';
const DOWNLOAD = 'sergey-blashkevich-cv.pdf';
const forbiddenTokenDigests = new Set([
    'e903fdf15e6e1f8e74656b4be6a3b02feb245e6495625e8e50dfdd9c3f8e71c4',
    'c87df964129de941809b7f34b0b21eac71749e139ab189c8b1e044ad97d79e97',
    'a314e649e25c50ee597a477155599e2bcaa569c2844cbc90a68589517e206950',
    '1dbb65f773a1f0da4b07f5e7d09494e267cbc3b38b7fff8fa372da09e5b9f677',
]);
const copy = {
    ru: {
        'proof.title': 'Проверяемые материалы',
        'proof.text': 'Публичные репозитории и актуальное CV — факты, которые можно проверить.',
        'proof.github': 'Открыть GitHub',
        'proof.cv': 'Скачать CV',
    },
    en: {
        'proof.title': 'Verifiable materials',
        'proof.text': 'Public repositories and a current CV — evidence you can inspect.',
        'proof.github': 'Open GitHub',
        'proof.cv': 'Download CV',
    },
};

function assertNoForbiddenIdentifiers(source) {
    const tokens = source.toLowerCase().match(/[a-z0-9]+(?:[-_][a-z0-9]+)*/g) || [];
    for (const token of tokens) {
        const digest = crypto.createHash('sha256').update(token).digest('hex');
        assert.equal(forbiddenTokenDigests.has(digest), false, 'PDF contains a forbidden private identifier');
    }
}

function activeHtml(source) {
    return source.replace(/<!--[\s\S]*?-->/g, '');
}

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

function matchingElement(source, openingStart) {
    const opening = source.slice(openingStart).match(/^<([a-z][\w-]*)\b[^>]*>/i);
    assert.ok(opening, 'expected opening element');
    const pattern = new RegExp(`<\\/?${opening[1]}\\b[^>]*>`, 'gi');
    pattern.lastIndex = openingStart;
    let depth = 0;
    for (let match; (match = pattern.exec(source));) {
        depth += /^<\//.test(match[0]) ? -1 : 1;
        if (depth === 0) return source.slice(openingStart, pattern.lastIndex);
    }
    assert.fail(`unterminated <${opening[1]}>`);
}

function elementById(source, id, expectedTag) {
    const clean = activeHtml(source);
    const matches = [...clean.matchAll(/<([a-z][\w-]*)\b[^>]*>/gi)]
        .filter((match) => attributes(match[0]).id === id);
    assert.equal(matches.length, 1, `expected exactly one active #${id}`);
    assert.equal(matches[0][1].toLowerCase(), expectedTag);
    return matchingElement(clean, matches[0].index);
}

function assertVisible(element, label) {
    const attrs = attributes(element.match(/^<[a-z][\w-]*\b[^>]*>/i)[0]);
    assert.ok(!Object.hasOwn(attrs, 'hidden'), `${label} must not be hidden`);
    assert.notEqual((attrs['aria-hidden'] || '').trim().toLowerCase(), 'true', `${label} must not be aria-hidden`);
    assert.doesNotMatch(attrs.style || '', /\b(?:display\s*:\s*none|visibility\s*:\s*hidden)\b/i, `${label} must be visible`);
}

function normalizedText(source) {
    return source.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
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
    assert.fail('unterminated string');
}

function skipTrivia(source, start) {
    let index = start;
    while (index < source.length) {
        if (/\s/.test(source[index])) index += 1;
        else if (source.startsWith('//', index)) {
            const end = source.indexOf('\n', index + 2);
            index = end < 0 ? source.length : end + 1;
        } else if (source.startsWith('/*', index)) {
            const end = source.indexOf('*/', index + 2);
            assert.notEqual(end, -1, 'unterminated comment');
            index = end + 2;
        } else break;
    }
    return index;
}

function localeBlock(source, lang) {
    const start = source.match(new RegExp(`^\\s*${lang}\\s*:\\s*\\{`, 'm'));
    assert.ok(start, `missing ${lang} locale`);
    let depth = 0;
    const offset = start.index + start[0].lastIndexOf('{');
    for (let index = offset; index < source.length; index += 1) {
        if (/['"]/.test(source[index])) index = quotedLiteral(source, index).end - 1;
        else if (source.startsWith('//', index) || source.startsWith('/*', index)) index = skipTrivia(source, index) - 1;
        else if (source[index] === '{') depth += 1;
        else if (source[index] === '}' && --depth === 0) return source.slice(start.index, index + 1);
    }
    assert.fail(`unterminated ${lang} locale`);
}

function localeProperties(source) {
    const properties = [];
    let index = source.indexOf('{') + 1;
    while (index < source.length) {
        index = skipTrivia(source, index);
        if (source[index] === '}') return properties;
        let key;
        if (/['"]/.test(source[index])) {
            const literal = quotedLiteral(source, index);
            assert.doesNotMatch(literal.value, /\\/, 'locale keys with escapes are rejected fail-closed');
            key = literal.value;
            index = literal.end;
        } else if (source[index] === '[') {
            index = skipTrivia(source, index + 1);
            assert.match(source[index] || '', /['"]/, 'computed key must be a static quoted name');
            const literal = quotedLiteral(source, index);
            assert.doesNotMatch(literal.value, /\\/, 'computed keys with escapes are rejected fail-closed');
            key = literal.value;
            index = skipTrivia(source, literal.end);
            assert.equal(source[index++], ']', 'computed key must close');
        } else {
            const identifier = source.slice(index).match(/^[A-Za-z_$][\w$]*/);
            assert.ok(identifier, 'locale property must have a static name');
            key = identifier[0];
            index += key.length;
        }
        index = skipTrivia(source, index);
        assert.equal(source[index++], ':', `${key} must have a value`);
        index = skipTrivia(source, index);
        let value;
        let staticLiteral = false;
        if (/['"]/.test(source[index])) {
            const literal = quotedLiteral(source, index);
            value = literal.value;
            index = skipTrivia(source, literal.end);
            staticLiteral = source[index] === ',' || source[index] === '}';
        } else {
            while (index < source.length && source[index] !== ',' && source[index] !== '}') index += 1;
        }
        properties.push({ key, value, staticLiteral });
        assert.match(source[index] || '', /[,}]/, `${key} must end at top level`);
        if (source[index] === ',') index += 1;
    }
    assert.fail('unterminated locale object');
}

function declaredValue(source, key) {
    const matches = localeProperties(source).filter((property) => property.key === key);
    assert.equal(matches.length, 1, `${key} must be declared exactly once`);
    assert.ok(matches[0].staticLiteral, `${key} must be one static string literal`);
    return matches[0].value;
}

function assertProofContract(source) {
    const clean = activeHtml(source);
    const proofIds = [...clean.matchAll(/<([a-z][\w-]*)\b[^>]*>/gi)]
        .filter((match) => attributes(match[0]).id === 'work-proof');
    assert.equal(proofIds.length, 1, 'expected exactly one active #work-proof globally');
    const work = elementById(source, 'work', 'section');
    const proof = elementById(work, 'work-proof', 'aside');
    assertVisible(proof, '#work-proof');
    assert.ok(work.indexOf('class="case-grid bento-grid"') < work.indexOf('id="work-proof"'), 'proof must follow .case-grid');

    const anchors = [...proof.matchAll(/<a\b[^>]*>/gi)];
    assert.equal(anchors.length, 2, 'proof must contain exactly two links');
    const [github, cv] = anchors.map((match) => attributes(match[0]));
    assert.equal(github.href, GITHUB);
    assert.equal(github.target, '_blank');
    assert.deepEqual(new Set((github.rel || '').split(/\s+/)), new Set(['noopener', 'noreferrer']));
    assert.equal(cv.href, CV);
    assert.equal(cv.download, DOWNLOAD);
    assert.ok(!Object.hasOwn(cv, 'target'), 'local CV must not fake an external target');

    const keys = [...proof.matchAll(/data-i18n=["'](proof\.[^"']+)["']/g)].map((match) => match[1]);
    assert.deepEqual([...keys].sort(), Object.keys(copy.ru).sort());
    for (const [key, expected] of Object.entries(copy.ru)) {
        const pattern = new RegExp(`<([a-z][\\w-]*)\\b[^>]*data-i18n=["']${key.replaceAll('.', '\\.')}["'][^>]*>([\\s\\S]*?)<\\/\\1>`, 'gi');
        const matches = [...proof.matchAll(pattern)];
        assert.equal(matches.length, 1, `${key} fallback must occur exactly once`);
        assert.equal(normalizedText(matches[0][2]), expected);
    }
    return proof;
}

test('work contains one visible proof block after the case grid with exact safe links', () => {
    assertProofContract(html);
});

test('proof fallback and each locale declare the exact synchronized copy once', () => {
    assertProofContract(html);
    for (const lang of ['ru', 'en']) {
        const locale = localeBlock(i18n, lang);
        for (const [key, expected] of Object.entries(copy[lang])) assert.equal(declaredValue(locale, key), expected, `${lang}.${key}`);
    }
});

test('curated CV is a safe, bilingual, two-page PDF with working links', () => {
    assert.ok(fs.existsSync(pdfPath), 'curated CV asset must exist');
    const pdf = fs.readFileSync(pdfPath);
    assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
    assert.ok(pdf.length > 20_000, 'curated CV PDF must be nontrivial');
    assert.doesNotMatch(pdf.toString('latin1'), /\/JavaScript\b|\/Launch\b|\/SubmitForm\b|\/GoToR\b|\/Encrypt\b/,
        'curated CV must not contain executable, remote, or encrypted PDF actions');
    assert.equal((pdf.toString('latin1').match(/\/Type \/Page(?:\s|>>)/g) || []).length, 2,
        'curated CV must contain exactly two pages');
    assert.ok((pdf.toString('latin1').match(/\/Subtype \/Link/g) || []).length >= 10,
        'curated CV must contain expected link annotations');

    const text = spawnSync('pdftotext', ['-layout', pdfPath, '-'], { encoding: 'utf8' });
    assert.equal(text.status, 0, `pdftotext failed: ${text.stderr || 'unknown error'}`);
    assert.match(text.stdout, /Сергей Блашкевич/);
    assert.match(text.stdout, /Sergey Blashkevich/);
    for (const required of ['TeamStorm MCP Server', 'Exelltech Remote Control', 'devloop']) assert.match(text.stdout, new RegExp(required));
    assert.match(text.stdout, /Exelltech Remote Control\s+Python · MIT/);
    assert.match(cvGenerator, /Exelltech Remote Control[^\n]+Python · MIT/g);
    assert.doesNotMatch(cvGenerator, /GPL-3\.0/);
    assert.doesNotMatch(text.stdout, /senior AI|10 years software engineering|10 лет software engineering/i);
    assertNoForbiddenIdentifiers(text.stdout);

    const info = spawnSync('pdfinfo', [pdfPath], { encoding: 'utf8' });
    assert.equal(info.status, 0, `pdfinfo failed: ${info.stderr || 'unknown error'}`);
    assert.match(info.stdout, /^Pages:\s+2$/m);
    assert.match(info.stdout, /^Encrypted:\s+no$/m);
    assert.match(info.stdout, /^Title:\s+Sergey Blashkevich — CV \(RU \/ EN\)$/m);
    assert.match(info.stdout, /^Author:\s+Sergey Blashkevich$/m);
});

test('proof surface excludes empty CV repo, vanity counts, and forbidden claims', () => {
    const surface = `${assertProofContract(html)}\n${i18n}`;
    assert.doesNotMatch(surface, /github\.com\/saktush\/cv(?:\b|\/)/i);
    assert.doesNotMatch(surface, /\b(?:stars?|followers?|forks?|contributions?)\s*[:·]?\s*\d+|\d+\s*(?:stars?|followers?|forks?|contributions?)/i);
    assert.doesNotMatch(surface, /senior AI|10 years software engineering|10 лет software engineering/i);
});

test('proof scanner rejects duplicate, hidden, misplaced, unsafe, and comment-decoy blocks', () => {
    const proof = assertProofContract(html);
    assert.throws(() => assertProofContract(html.replace('</section>', `${proof}</section>`)));
    assert.throws(() => assertProofContract(html.replace('<aside id="work-proof"', '<aside id="work-proof" hidden')));
    assert.throws(() => assertProofContract(html.replace('<aside id="work-proof"', '<aside id="work-proof" aria-hidden="true"')));
    assert.throws(() => assertProofContract(html.replace('<aside id="work-proof"', '<aside id="work-proof" style="display:none"')));
    assert.throws(() => assertProofContract(html.replace(proof, '').replace('<div class="case-grid bento-grid">', `${proof}<div class="case-grid bento-grid">`)));
    assert.throws(() => assertProofContract(html.replace('target="_blank" rel="noopener noreferrer" data-proof-link="github"', 'data-proof-link="github"')));
    assert.throws(() => assertProofContract(html.replace('href="https://github.com/saktush"', 'href="https://evil.example"')));
    assert.throws(() => assertProofContract(html.replace('download="sergey-blashkevich-cv.pdf"', 'target="_blank"')));
    const decoy = html.replace('target="_blank" rel="noopener noreferrer" data-proof-link="github"', 'data-proof-link="github"')
        .replace('<aside id="work-proof"', '<!-- <a href="https://github.com/saktush" target="_blank" rel="noopener noreferrer"></a> --><aside id="work-proof"');
    assert.throws(() => assertProofContract(decoy));
});

test('proof i18n scanner rejects runtime duplicate, computed, and escaped keys but ignores decoys', () => {
    const ru = localeBlock(i18n, 'ru');
    for (const duplicate of [
        "'proof.title': 'BROKEN'",
        "['proof.title']: 'BROKEN'",
        "'proof.\\x74itle': 'BROKEN'",
        "['proof.\\u0074itle']: 'BROKEN'",
    ]) assert.throws(() => declaredValue(ru.replace(/}\s*$/, `,\n${duplicate}\n}`), 'proof.title'));
    const decoys = ru.replace(/}\s*$/, ",\nproofDecoy: \"'proof.title': 'BROKEN'\" /* ['proof.title']: 'BROKEN' */\n}");
    assert.equal(declaredValue(decoys, 'proof.title'), copy.ru['proof.title']);
});
