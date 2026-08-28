const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const i18nSource = fs.readFileSync(path.join(root, 'data/i18n.js'), 'utf8');
const cvSource = fs.readFileSync(path.join(root, 'data/cv.js'), 'utf8');
const mainSource = fs.readFileSync(path.join(root, 'scripts/main.js'), 'utf8');
const forbiddenTokenDigests = new Set([
    'e903fdf15e6e1f8e74656b4be6a3b02feb245e6495625e8e50dfdd9c3f8e71c4',
    'c87df964129de941809b7f34b0b21eac71749e139ab189c8b1e044ad97d79e97',
    'a314e649e25c50ee597a477155599e2bcaa569c2844cbc90a68589517e206950',
    '1dbb65f773a1f0da4b07f5e7d09494e267cbc3b38b7fff8fa372da09e5b9f677',
]);

function assertNoForbiddenIdentifiers(source, digests = forbiddenTokenDigests) {
    const tokens = source.toLowerCase().match(/[a-z0-9]+(?:[-_][a-z0-9]+)*/g) || [];
    for (const token of tokens) {
        const digest = crypto.createHash('sha256').update(token).digest('hex');
        assert.equal(digests.has(digest), false, 'content contains a forbidden private identifier');
    }
}

function attributes(tag) {
    return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g)].map((match) => [match[1], match[3]]));
}

function openingTagsWithId(source, id) {
    return [...source.matchAll(/<([a-z][\w-]*)\b[^>]*>/gi)]
        .filter((match) => attributes(match[0]).id === id);
}

function htmlTags(source) {
    const tags = [];
    for (let index = 0; index < source.length;) {
        const start = source.indexOf('<', index);
        if (start < 0) break;
        if (source.startsWith('<!--', start)) {
            const end = source.indexOf('-->', start + 4);
            index = end < 0 ? source.length : end + 3;
            continue;
        }
        let quote = null;
        let end = start + 1;
        for (; end < source.length; end += 1) {
            const char = source[end];
            if (quote) {
                if (char === quote) quote = null;
            } else if (char === '"' || char === "'") {
                quote = char;
            } else if (char === '>') {
                break;
            }
        }
        const raw = source.slice(start, Math.min(end + 1, source.length));
        const match = raw.match(/^<\s*(\/?)\s*([a-z][\w-]*)\b/i);
        if (match) {
            tags.push({
                raw,
                name: match[2].toLowerCase(),
                closing: Boolean(match[1]),
                selfClosing: /\/\s*>$/.test(raw),
            });
        }
        index = end + 1;
    }
    return tags;
}

function topLevelSectionIds(source) {
    const stack = [];
    const ids = [];
    let mainDepth = null;
    let mainCount = 0;
    const voidElements = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

    for (const tag of htmlTags(source)) {
        if (tag.closing) {
            const openIndex = stack.lastIndexOf(tag.name);
            if (openIndex >= 0) stack.length = openIndex;
            if (tag.name === 'main' && mainDepth === stack.length) mainDepth = null;
            continue;
        }
        if (tag.name === 'main') {
            mainCount += 1;
            mainDepth = stack.length;
        } else if (mainDepth !== null && stack.length === mainDepth + 1 && tag.name === 'section') {
            ids.push(attributes(tag.raw).id);
        }
        if (!tag.selfClosing && !voidElements.has(tag.name)) stack.push(tag.name);
    }

    assert.equal(mainCount, 1, 'expected exactly one <main> element');
    return ids;
}

function sectionSource(id) {
    const matches = [...html.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/gi)]
        .filter((match) => attributes(match[0].match(/^<section\b[^>]*>/i)[0]).id === id);
    assert.equal(matches.length, 1, `expected exactly one #${id} section`);
    return matches[0][0];
}

function declaredValues(source, key) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`^\\s*['"]${escaped}['"]\\s*:\\s*(['"])((?:\\\\.|(?!\\1)[^\\\\\\r\\n])*)\\1\\s*,?\\s*$`, 'gm');
    return [...source.matchAll(pattern)].map((match) => match[2]);
}

function skipTrivia(source, initial, limit = source.length) {
    let index = initial;
    while (index < limit) {
        if (/\s/.test(source[index])) {
            index += 1;
        } else if (source.startsWith('//', index)) {
            const newline = source.indexOf('\n', index + 2);
            index = newline < 0 ? limit : newline + 1;
        } else if (source.startsWith('/*', index)) {
            const end = source.indexOf('*/', index + 2);
            index = end < 0 ? limit : end + 2;
        } else {
            break;
        }
    }
    return index;
}

function stringEnd(source, start, limit = source.length) {
    const quote = source[start];
    let index = start + 1;
    while (index < limit) {
        if (source[index] === '\\') index += 2;
        else if (source[index++] === quote) return index;
    }
    throw new assert.AssertionError({ message: `unterminated string at offset ${start}` });
}

function matchingDelimiter(source, start, open, close, limit = source.length) {
    let depth = 0;
    for (let index = start; index < limit; index += 1) {
        if (source[index] === '"' || source[index] === "'" || source[index] === '`') {
            index = stringEnd(source, index, limit) - 1;
        } else if (source.startsWith('//', index) || source.startsWith('/*', index)) {
            index = skipTrivia(source, index, limit) - 1;
        } else if (source[index] === open) {
            depth += 1;
        } else if (source[index] === close && --depth === 0) {
            return index;
        }
    }
    throw new assert.AssertionError({ message: `unmatched ${open} at offset ${start}` });
}

function propertyAssignments(source, property, start = 0, limit = source.length) {
    const matches = [];
    for (let index = start; index < limit;) {
        index = skipTrivia(source, index, limit);
        if (index >= limit) break;
        if (source[index] === '"' || source[index] === "'" || source[index] === '`') {
            index = stringEnd(source, index, limit);
            continue;
        }
        if (/[A-Za-z_$]/.test(source[index])) {
            const tokenStart = index++;
            while (index < limit && /[\w$]/.test(source[index])) index += 1;
            if (source.slice(tokenStart, index) === property) {
                const colon = skipTrivia(source, index, limit);
                if (source[colon] === ':') matches.push({ start: tokenStart, valueStart: skipTrivia(source, colon + 1, limit) });
            }
            continue;
        }
        index += 1;
    }
    return matches;
}

function arrayProperty(source, property) {
    const assignments = propertyAssignments(source, property)
        .filter((match) => source[match.valueStart] === '[');
    assert.equal(assignments.length, 1, `${property} array must be statically identifiable exactly once`);
    const start = assignments[0].valueStart;
    const end = matchingDelimiter(source, start, '[', ']');
    return { source: source.slice(start, end + 1), start, end };
}

function firstTopLevelObject(arraySource) {
    const start = skipTrivia(arraySource, 1, arraySource.length - 1);
    assert.equal(arraySource[start], '{', 'cases array must begin with an object');
    const end = matchingDelimiter(arraySource, start, '{', '}', arraySource.length - 1);
    return { source: arraySource.slice(start, end + 1), start, end };
}

function topLevelObjects(arraySource) {
    const objects = [];
    for (let index = 1; index < arraySource.length - 1;) {
        index = skipTrivia(arraySource, index, arraySource.length - 1);
        if (index >= arraySource.length - 1) break;
        if (arraySource[index] === ',') {
            index += 1;
            continue;
        }
        assert.equal(arraySource[index], '{', `array item at offset ${index} must be an object literal`);
        const end = matchingDelimiter(arraySource, index, '{', '}', arraySource.length - 1);
        objects.push({ source: arraySource.slice(index, end + 1), start: index, end });
        index = end + 1;
    }
    return objects;
}

function topLevelPropertyEntries(objectSource) {
    const entries = [];
    let depth = 0;
    for (let index = 1; index < objectSource.length - 1;) {
        index = skipTrivia(objectSource, index, objectSource.length - 1);
        if (depth === 0 && (objectSource[index] === '"' || objectSource[index] === "'")) {
            const keyStart = index;
            const keyEnd = stringEnd(objectSource, index, objectSource.length - 1);
            const colon = skipTrivia(objectSource, keyEnd, objectSource.length - 1);
            if (objectSource[colon] === ':') {
                entries.push({
                    name: objectSource.slice(keyStart + 1, keyEnd - 1),
                    start: keyStart,
                    valueStart: skipTrivia(objectSource, colon + 1, objectSource.length - 1),
                });
            }
            index = keyEnd;
            continue;
        }
        if (objectSource[index] === '"' || objectSource[index] === "'" || objectSource[index] === '`') {
            index = stringEnd(objectSource, index, objectSource.length - 1);
            continue;
        }
        if ('{[('.includes(objectSource[index])) {
            depth += 1;
            index += 1;
            continue;
        }
        if ('}])'.includes(objectSource[index])) {
            depth -= 1;
            index += 1;
            continue;
        }
        if (depth === 0 && /[A-Za-z_$]/.test(objectSource[index])) {
            const tokenStart = index++;
            while (/\w|\$/.test(objectSource[index] || '')) index += 1;
            const colon = skipTrivia(objectSource, index, objectSource.length - 1);
            if (objectSource[colon] === ':') {
                entries.push({
                    name: objectSource.slice(tokenStart, index),
                    start: tokenStart,
                    valueStart: skipTrivia(objectSource, colon + 1, objectSource.length - 1),
                });
            }
            continue;
        }
        index += 1;
    }
    return entries;
}

function topLevelProperties(objectSource, property) {
    return topLevelPropertyEntries(objectSource)
        .filter((entry) => entry.name === property)
        .map((entry) => entry.valueStart);
}

function topLevelProperty(objectSource, property) {
    return topLevelProperties(objectSource, property)[0] ?? -1;
}

function staticStringProperty(objectSource, property) {
    const starts = topLevelProperties(objectSource, property);
    assert.equal(starts.length, 1, `${property} must be declared exactly once`);
    const start = starts[0];
    assert.match(objectSource[start], /["']/, `${property} must be a static string`);
    const end = stringEnd(objectSource, start, objectSource.length - 1);
    const tail = skipTrivia(objectSource, end, objectSource.length - 1);
    assert.match(objectSource[tail], /[,}]/, `${property} must be a static string with no expression tail`);
    return objectSource.slice(start + 1, end - 1);
}

function objectPropertySource(objectSource, property) {
    const start = topLevelProperty(objectSource, property);
    assert.ok(start >= 0, `missing top-level ${property} property`);
    assert.equal(objectSource[start], '{', `${property} must be an object literal`);
    const end = matchingDelimiter(objectSource, start, '{', '}', objectSource.length - 1);
    return objectSource.slice(start, end + 1);
}

function assertLocalizedStaticText(objectSource, property) {
    assert.equal(topLevelProperties(objectSource, property).length, 1, `${property} must be declared exactly once`);
    const localized = objectPropertySource(objectSource, property);
    for (const locale of ['ru', 'en']) {
        assert.equal(topLevelProperties(localized, locale).length, 1, `${property}.${locale} must be declared exactly once`);
        assert.ok(staticStringProperty(localized, locale).trim(), `${property}.${locale} must not be empty`);
    }
}

function staticStringValues(source) {
    const values = [];
    for (let index = 0; index < source.length;) {
        index = skipTrivia(source, index);
        if (index >= source.length) break;
        if (source[index] === '"' || source[index] === "'" || source[index] === '`') {
            const end = stringEnd(source, index);
            values.push(source.slice(index + 1, end - 1));
            index = end;
        } else {
            index += 1;
        }
    }
    return values;
}

const PUBLIC_CASE_URLS = [
    'https://github.com/saktush/teamstorm-mcp-server',
    'https://github.com/saktush/Exelltech_remote_control',
];

function assertCaseEvidenceContract(source) {
    const caseArray = arrayProperty(source, 'cases');
    const records = topLevelObjects(caseArray.source);
    assert.equal(records.length, 6, 'exactly six case records are required');

    const ids = records.map((record) => staticStringProperty(record.source, 'id'));
    assert.equal(ids[0], 'teamstorm-mcp', 'TeamStorm contribution must remain the first case');
    assert.equal(new Set(ids).size, ids.length, 'case ids must be stable and unique');

    const publicUrls = [];
    for (const record of records) {
        assertLocalizedStaticText(record.source, 'desc');
        assertLocalizedStaticText(record.source, 'contribution');
        assertLocalizedStaticText(record.source, 'result');
        assert.equal(topLevelProperties(record.source, 'proof').length, 1, 'proof must be declared exactly once');
        const proof = objectPropertySource(record.source, 'proof');
        const kind = staticStringProperty(proof, 'kind');
        assert.ok(['public', 'private'].includes(kind), 'proof.kind must be public or private');
        assertLocalizedStaticText(proof, 'label');
        const hrefCount = topLevelProperties(proof, 'href').length;
        if (kind === 'public') {
            assert.equal(hrefCount, 1, 'public proof must have exactly one href');
            publicUrls.push(staticStringProperty(proof, 'href'));
        } else {
            assert.equal(hrefCount, 0, 'private proof must not expose href');
        }
    }
    assert.deepEqual(publicUrls.sort(), [...PUBLIC_CASE_URLS].sort(), 'public proof URLs must match the allowlist exactly');

    const visibleStrings = staticStringValues(caseArray.source).join('\n');
    assert.doesNotMatch(visibleStrings, /85\s*%|\b12\s*x\b|8\s*(?:hours?|час(?:ов|а)?)\s*(?:\/|в)\s*(?:week|недел)|40\s*\+|2500\s*\+/i);
    assertNoForbiddenIdentifiers(visibleStrings);
}

function namedFunctionSource(source, name) {
    const identifiers = codeIdentifiers(source);
    const matches = identifiers.filter((token, index) =>
        token.value === 'function' && identifiers[index + 1]?.value === name);
    assert.equal(matches.length, 1, `${name} function must be statically identifiable exactly once`);
    const start = matches[0].start;
    let cursor = skipTrivia(source, identifiers[identifiers.indexOf(matches[0]) + 1].end);
    assert.equal(source[cursor], '(', `${name} must be a function declaration`);
    cursor = matchingDelimiter(source, cursor, '(', ')') + 1;
    const brace = skipTrivia(source, cursor);
    assert.equal(source[brace], '{', `${name} must have a function body`);
    const end = matchingDelimiter(source, brace, '{', '}');
    return source.slice(start, end + 1);
}

function codeIdentifiers(source) {
    const identifiers = [];
    for (let index = 0; index < source.length;) {
        index = skipTrivia(source, index);
        if (index >= source.length) break;
        if (source[index] === '"' || source[index] === "'" || source[index] === '`') {
            index = stringEnd(source, index);
            continue;
        }
        if (/[A-Za-z_$]/.test(source[index])) {
            const start = index++;
            while (index < source.length && /[\w$]/.test(source[index])) index += 1;
            identifiers.push({ value: source.slice(start, index), start, end: index });
            continue;
        }
        index += 1;
    }
    return identifiers;
}

function initializerToSemicolon(source, start) {
    let depth = 0;
    for (let index = start; index < source.length;) {
        index = skipTrivia(source, index);
        if (index >= source.length) break;
        if (source[index] === '"' || source[index] === "'" || source[index] === '`') {
            index = stringEnd(source, index);
        } else if ('{[('.includes(source[index])) {
            depth += 1;
            index += 1;
        } else if ('}])'.includes(source[index])) {
            depth -= 1;
            index += 1;
        } else if (source[index] === ';' && depth === 0) {
            return source.slice(start, index);
        } else {
            index += 1;
        }
    }
    throw new assert.AssertionError({ message: 'declaration initializer must end with an active semicolon' });
}

function assertExactLabelObject(objectSource, expected) {
    const names = topLevelPropertyEntries(objectSource).map((entry) => entry.name);
    assert.deepEqual([...names].sort(), Object.keys(expected).sort(), 'labels must use the exact evidence schema');
    for (const [property, value] of Object.entries(expected)) {
        assert.equal(topLevelProperties(objectSource, property).length, 1, `labels.${property} must be declared exactly once`);
        assert.equal(staticStringProperty(objectSource, property), value, `labels.${property} has incorrect copy`);
    }
}

function assertLabelsInitializer(initializer) {
    let index = skipTrivia(initializer, 0);
    assert.match(initializer.slice(index), /^lang\b/, 'labels must branch on lang');
    index += 4;
    for (const char of '===') {
        index = skipTrivia(initializer, index);
        assert.equal(initializer[index++], char, "labels must use lang === 'en'");
    }
    index = skipTrivia(initializer, index);
    assert.match(initializer[index], /["']/, "labels must compare lang to static 'en'");
    const localeEnd = stringEnd(initializer, index);
    assert.equal(initializer.slice(index + 1, localeEnd - 1), 'en', "labels must compare lang to 'en'");
    index = skipTrivia(initializer, localeEnd);
    assert.equal(initializer[index++], '?', 'labels must use an English/Russian ternary');

    index = skipTrivia(initializer, index);
    assert.equal(initializer[index], '{', 'English labels must be an object literal');
    const englishEnd = matchingDelimiter(initializer, index, '{', '}');
    assertExactLabelObject(initializer.slice(index, englishEnd + 1), {
        task: 'Context',
        contribution: 'My contribution',
        result: 'Result',
        proof: 'Proof',
    });

    index = skipTrivia(initializer, englishEnd + 1);
    assert.equal(initializer[index++], ':', 'labels ternary must have a Russian branch');
    index = skipTrivia(initializer, index);
    assert.equal(initializer[index], '{', 'Russian labels must be an object literal');
    const russianEnd = matchingDelimiter(initializer, index, '{', '}');
    assertExactLabelObject(initializer.slice(index, russianEnd + 1), {
        task: 'Задача',
        contribution: 'Мой вклад',
        result: 'Результат',
        proof: 'Подтверждение',
    });
    assert.equal(skipTrivia(initializer, russianEnd + 1), initializer.length, 'labels initializer must contain only the locale ternary');
}

function assertEvidenceCaseRenderer(source) {
    const renderCasesSource = namedFunctionSource(source, 'renderCases');
    const identifiers = codeIdentifiers(renderCasesSource);
    const labelDeclarations = identifiers.filter((token, index) =>
        token.value === 'const' && identifiers[index + 1]?.value === 'labels');
    assert.equal(labelDeclarations.length, 1, 'renderCases must have exactly one active const labels declaration');

    let labelIndex = identifiers[identifiers.indexOf(labelDeclarations[0]) + 1].end;
    labelIndex = skipTrivia(renderCasesSource, labelIndex);
    assert.equal(renderCasesSource[labelIndex++], '=', 'labels declaration must use a direct assignment');
    labelIndex = skipTrivia(renderCasesSource, labelIndex);
    assertLabelsInitializer(initializerToSemicolon(renderCasesSource, labelIndex));

    const declarations = identifiers.filter((token, index) =>
        token.value === 'const' && identifiers[index + 1]?.value === 'proof');
    assert.equal(declarations.length, 1, 'renderCases must have exactly one active const proof declaration');

    let index = identifiers[identifiers.indexOf(declarations[0]) + 1].end;
    index = skipTrivia(renderCasesSource, index);
    assert.equal(renderCasesSource[index++], '=', 'proof declaration must use a direct assignment');
    index = skipTrivia(renderCasesSource, index);
    const condition = renderCasesSource.slice(index).match(/^c\s*\.\s*proof\s*\.\s*kind\s*===\s*['"]public['"]\s*\?/);
    assert.ok(condition, 'proof must branch strictly on public kind');
    index += condition[0].length;
    index = skipTrivia(renderCasesSource, index);
    assert.equal(renderCasesSource[index], '`', 'secure public proof branch must be a template literal');
    const templateEnd = stringEnd(renderCasesSource, index);
    const template = renderCasesSource.slice(index + 1, templateEnd - 1);
    assert.match(
        template,
        /^<a\s+class=["'][^"']*case-proof[^"']*["']\s+href=["']\$\{c\.proof\.href\}["']\s+target=["']_blank["']\s+rel=["']noopener noreferrer["'][^>]*>[\s\S]*?\$\{c\.proof\.label\[lang\]\}[\s\S]*?<\/a>$/
    );

    index = skipTrivia(renderCasesSource, templateEnd);
    assert.equal(renderCasesSource[index++], ':', 'proof conditional must have a private branch');
    index = skipTrivia(renderCasesSource, index);
    assert.equal(renderCasesSource[index], '`', 'private proof branch must be a template literal');
    const privateEnd = stringEnd(renderCasesSource, index);
    const privateTemplate = renderCasesSource.slice(index + 1, privateEnd - 1);
    assert.match(privateTemplate, /^<span\s+class=["'][^"']*case-proof-private[^"']*["'][^>]*>[\s\S]*?\$\{c\.proof\.label\[lang\]\}[\s\S]*?<\/span>$/);
    assert.doesNotMatch(privateTemplate, /<a\b|href=|undefined/);
    assert.equal(renderCasesSource[skipTrivia(renderCasesSource, privateEnd)], ';', 'proof ternary must end after the private template');

    const cardReturns = identifiers.filter((token) =>
        token.value === 'return' && renderCasesSource[skipTrivia(renderCasesSource, token.end)] === '`');
    assert.equal(cardReturns.length, 1, 'renderCases must have exactly one active card-template return');
    const cardStart = skipTrivia(renderCasesSource, cardReturns[0].end);
    const cardEnd = stringEnd(renderCasesSource, cardStart);
    const cardTemplate = renderCasesSource.slice(cardStart + 1, cardEnd - 1);
    const pairs = [
        ['task', 'c\\.desc\\[lang\\]'],
        ['contribution', 'c\\.contribution\\[lang\\]'],
        ['result', 'c\\.result\\[lang\\]'],
        ['proof', 'proof'],
    ];
    for (const [label, binding] of pairs) {
        const pair = new RegExp(`<dt>\\s*\\$\\{labels\\.${label}\\}\\s*<\\/dt>\\s*<dd>\\s*\\$\\{${binding}\\}\\s*<\\/dd>`, 'g');
        assert.equal([...cardTemplate.matchAll(pair)].length, 1, `card template must contain the ${label} evidence pair exactly once`);
    }
}

const cases = arrayProperty(cvSource, 'cases');
const firstCase = firstTopLevelObject(cases.source);

function assertLocalAnchor(source, href, label) {
    const anchors = [...source.matchAll(/<a\b[^>]*>/gi)].filter((match) => attributes(match[0]).href === href);
    assert.ok(anchors.length > 0, `${label} must link to ${href}`);
    assert.equal(openingTagsWithId(html, href.slice(1)).length, 1, `${href} must resolve to exactly one target`);
}

test('home, selected work, offers, and playground are the first four top-level main sections', () => {
    for (const id of ['home', 'work', 'offers', 'projects']) {
        const tags = openingTagsWithId(html, id);
        assert.equal(tags.length, 1, `expected exactly one id="${id}"`);
        assert.equal(tags[0][1].toLowerCase(), 'section', `#${id} must be a section`);
    }
    assert.deepEqual(topLevelSectionIds(html).slice(0, 4), ['home', 'work', 'offers', 'projects']);
});

test('top-level section order rejects an intervening section but ignores nested sections and comments', () => {
    const fixture = `<main>
        <section id="home"><div><section id="nested"></section></div></section>
        <!-- <section id="commented"></section> -->
        <section id="intruder"></section><section id="work"></section><section id="offers"></section><section id="projects"></section>
    </main>`;
    assert.deepEqual(topLevelSectionIds(fixture).slice(0, 4), ['home', 'intruder', 'work', 'offers']);
    assert.notDeepEqual(topLevelSectionIds(fixture).slice(0, 4), ['home', 'work', 'offers', 'projects']);
});

test('navigation and hero preserve resolvable work and playground anchors', () => {
    const nav = html.match(/<nav\b[\s\S]*?<\/nav>/i)?.[0];
    assert.ok(nav, 'missing navigation');
    assertLocalAnchor(nav, '#work', 'navigation');
    assertLocalAnchor(nav, '#projects', 'navigation');
    assertLocalAnchor(sectionSource('home'), '#work', 'hero');
});

test('projects are framed as a Playground in Russian and English with matching fallback', () => {
    const expected = {
        'nav.projects': ['Лаборатория', 'Playground'],
        'projects.kicker': ['Playground', 'Playground'],
        'projects.title': ['Эксперименты, которые можно попробовать', 'Experiments you can try'],
        'projects.subtitle': [
            'Игра, автоматизация и локальный ассистент — side projects, собранные для проверки идей.',
            'A game, an automation project, and a local assistant — side projects built to test ideas.',
        ],
    };

    for (const [key, values] of Object.entries(expected)) {
        assert.deepEqual(declaredValues(i18nSource, key), values, `${key} must have exact RU/EN Playground copy`);
    }

    const projects = sectionSource('projects');
    for (const key of ['projects.kicker', 'projects.title', 'projects.subtitle']) {
        const element = projects.match(new RegExp(`<([a-z][\\w-]*)\\b[^>]*data-i18n=["']${key.replace('.', '\\.')}["'][^>]*>([\\s\\S]*?)<\\/\\1>`, 'i'));
        assert.ok(element, `static Playground fallback is missing ${key}`);
        assert.equal(element[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), expected[key][0]);
    }
});

test('the first professional case honestly attributes the TeamStorm MCP contribution', () => {
    const teamStormSource = firstCase.source;
    assert.equal(staticStringProperty(teamStormSource, 'id'), 'teamstorm-mcp');
    assert.match(teamStormSource, /madebyearth\/teamstorm-mcp-server/);
    assert.match(teamStormSource, /original author[^\n]*madebyearth|исходн(?:ый|ого) автор(?:а)?[^\n]*madebyearth/i);
    assert.match(teamStormSource, /исправил[^\n]*(?:авторизац|токен|сетев)|contributed[^\n]*fix/i);
    assert.match(teamStormSource, /Agile[^\n]*sprints|Agile[^\n]*спринт/i);
    assert.match(teamStormSource, /модульн[^\n]*интеграционн[^\n]*тест|unit[^\n]*integration tests/i);
    assert.match(teamStormSource, /размер[^\n]*ответ[^\n]*(?:врем|дедлайн)|response-size[^\n]*deadline/i);
    assert.match(teamStormSource, /телеметри|telemetry/i);
    assert.match(teamStormSource, /(?:разв[её]ртыв|deployment)[^\n]*(?:документац|docs)/i);
    assert.match(teamStormSource, /\bCI\b/);
    assert.doesNotMatch(teamStormSource, /CI\/CD/i);
    assert.match(teamStormSource, /MIT/);
    assert.match(teamStormSource, /upstream-авторств|upstream credit/i);
    assert.match(teamStormSource, /MCP · TeamStorm Public API · TypeScript/);

    assert.doesNotMatch(teamStormSource, /created from scratch|создал(?:а)?\s+с\s+нуля/i);
    assertNoForbiddenIdentifiers(teamStormSource);
    assert.doesNotMatch(teamStormSource, /\b\d+\s+tools?\b|\b\d+\s+инструмент/i);
});

test('all cases expose structured evidence with allowlisted public and linkless private proof', () => {
    assertCaseEvidenceContract(cvSource);
});

test('case evidence scanner fails closed for duplicate ids, private href, unsupported metrics, and forbidden identifiers', () => {
    const duplicateId = cvSource.replace("id: 'chat-analysis'", "id: 'teamstorm-mcp'");
    assert.throws(() => assertCaseEvidenceContract(duplicateId), /unique/);

    const duplicateIdProperty = cvSource.replace("id: 'chat-analysis'", "id: 'chat-analysis', 'id': 'shadowed-id'");
    assert.throws(() => assertCaseEvidenceContract(duplicateIdProperty), /id must be declared exactly once/);

    const privateHref = cvSource.replace(
        "kind: 'private',",
        "kind: 'private', href: 'https://github.com/saktush/not-public',"
    );
    assert.throws(() => assertCaseEvidenceContract(privateHref), /must not expose href/);

    const quotedPrivateHref = cvSource.replace(
        "kind: 'private',",
        "kind: 'private', 'href': 'https://github.com/saktush/not-public',"
    );
    assert.throws(() => assertCaseEvidenceContract(quotedPrivateHref), /must not expose href/);

    const quotedDuplicateField = cvSource.replace(
        "            desc: {\n                ru: 'Существующему",
        "            'desc': { ru: 'decoy', en: 'decoy' }, desc: {\n                ru: 'Существующему",
    );
    assert.throws(() => assertCaseEvidenceContract(quotedDuplicateField), /desc must be declared exactly once/);

    const quotedDuplicateLocale = cvSource.replace("ru: 'Существующему", "'ru': 'decoy', ru: 'Существующему");
    assert.throws(() => assertCaseEvidenceContract(quotedDuplicateLocale), /desc\.ru must be declared exactly once/);

    const expressionTail = cvSource.replace(
        "ru: 'Рабочий пайплайн формирует",
        "ru: 'Безопасный текст' + `85%`, ignored: 'Рабочий пайплайн формирует",
    );
    assert.throws(() => assertCaseEvidenceContract(expressionTail), /static string/);

    const templateMetric = cvSource.replace("tags: ['AI Ops'", "tags: [`85%`, 'AI Ops'");
    assert.throws(() => assertCaseEvidenceContract(templateMetric));

    const unsupportedMetric = cvSource.replace('Рабочий пайплайн', 'Снизил ручной анализ на 85%. Рабочий пайплайн');
    assert.throws(() => assertCaseEvidenceContract(unsupportedMetric));

    const syntheticIdentifier = 'private-repository-fixture';
    const syntheticDigests = new Set([crypto.createHash('sha256').update(syntheticIdentifier).digest('hex')]);
    assert.throws(() => assertNoForbiddenIdentifiers(`safe ${syntheticIdentifier} safe`, syntheticDigests));

    const commentDecoys = cvSource.replace('cases: [', 'cases: [ /* 85%, href: private */');
    assert.doesNotThrow(() => assertCaseEvidenceContract(commentDecoys));
});

test('the static cases scanner ignores fake arrays and braces in strings and comments', () => {
    const fixture = `window.CV = {
        note: "cases: [{ id: 'fake' }] }",
        /* cases: [{ id: 'commented' }] */
        cases /* whitespace is allowed */ : [
            { note: '} ] not structure', id /* comment */ : 'teamstorm-mcp' },
            { title: 'other' }
        ]
    };`;
    const fixtureCases = arrayProperty(fixture, 'cases');
    assert.equal(staticStringProperty(firstTopLevelObject(fixtureCases.source).source, 'id'), 'teamstorm-mcp');
});

test('case renderer binds labeled evidence and keeps private proof out of anchors', () => {
    assertEvidenceCaseRenderer(mainSource);

    const unsafeWithSecureComment = String.raw`function renderCases(lang) {
        const labels = lang === 'en'
            ? { task: 'Context', contribution: 'My contribution', result: 'Result', proof: 'Proof' }
            : { task: 'Задача', contribution: 'Мой вклад', result: 'Результат', proof: 'Подтверждение' };
        const proof = c.proof.kind === 'public' ? \`<a href="\${c.proof.href}">\${c.proof.label[lang]}</a>\` : \`<span>\${c.proof.label[lang]}</span>\`;
        /* const proof = c.proof.kind === 'public' ? \`<a class="case-proof" href="\${c.proof.href}" target="_blank" rel="noopener noreferrer">\${c.proof.label[lang]}</a>\` : \`<span class="case-proof-private">\${c.proof.label[lang]}</span>\`; */
        return \`<dl>
            <dt>\${labels.task}</dt><dd>\${c.desc[lang]}</dd>
            <dt>\${labels.contribution}</dt><dd>\${c.contribution[lang]}</dd>
            <dt>\${labels.result}</dt><dd>\${c.result[lang]}</dd>
            <dt>\${labels.proof}</dt><dd>\${proof}</dd>
        </dl>\`;
    }`;
    assert.throws(() => assertEvidenceCaseRenderer(unsafeWithSecureComment));

    const rendererWithInertDecoys = String.raw`function renderCases(lang) {
        const labels = lang === 'en'
            ? { task: 'Context', contribution: 'My contribution', result: 'Result', proof: 'Proof' }
            : { task: 'Задача', contribution: 'Мой вклад', result: 'Результат', proof: 'Подтверждение' };
        const proof = c.proof.kind === 'public'
            ? \`<a class="case-proof" href="\${c.proof.href}" target="_blank" rel="noopener noreferrer">\${c.proof.label[lang]}</a>\`
            : \`<span class="case-proof-private">\${c.proof.label[lang]}</span>\`;
        const decoy = '<dt>\${labels.task}</dt><dd>\${c.desc[lang]}</dd><dt>\${labels.contribution}</dt><dd>\${c.contribution[lang]}</dd><dt>\${labels.result}</dt><dd>\${c.result[lang]}</dd><dt>\${labels.proof}</dt><dd>\${proof}</dd>';
        return \`<article><dl><dt>Nothing</dt><dd>Nothing</dd></dl></article>\`;
    }`;
    assert.throws(() => assertEvidenceCaseRenderer(rendererWithInertDecoys));
});
