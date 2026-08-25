const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const i18nSource = fs.readFileSync(path.join(root, 'data/i18n.js'), 'utf8');
const cvSource = fs.readFileSync(path.join(root, 'data/cv.js'), 'utf8');
const mainSource = fs.readFileSync(path.join(root, 'scripts/main.js'), 'utf8');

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

function topLevelProperty(objectSource, property) {
    let depth = 0;
    for (let index = 1; index < objectSource.length - 1;) {
        index = skipTrivia(objectSource, index, objectSource.length - 1);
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
            if (objectSource.slice(tokenStart, index) === property) {
                const colon = skipTrivia(objectSource, index, objectSource.length - 1);
                if (objectSource[colon] === ':') return skipTrivia(objectSource, colon + 1, objectSource.length - 1);
            }
            continue;
        }
        index += 1;
    }
    return -1;
}

function staticStringProperty(objectSource, property) {
    const start = topLevelProperty(objectSource, property);
    assert.ok(start >= 0, `missing top-level ${property} property`);
    assert.match(objectSource[start], /["']/, `${property} must be a static string`);
    const end = stringEnd(objectSource, start, objectSource.length - 1);
    return objectSource.slice(start + 1, end - 1);
}

function objectPropertySource(objectSource, property) {
    const start = topLevelProperty(objectSource, property);
    assert.ok(start >= 0, `missing top-level ${property} property`);
    assert.equal(objectSource[start], '{', `${property} must be an object literal`);
    const end = matchingDelimiter(objectSource, start, '{', '}', objectSource.length - 1);
    return objectSource.slice(start, end + 1);
}

function namedFunctionSource(source, name) {
    const pattern = new RegExp(`\\bfunction\\s+${name}\\s*\\([^)]*\\)\\s*\\{`, 'g');
    const matches = [...source.matchAll(pattern)];
    assert.equal(matches.length, 1, `${name} function must be statically identifiable exactly once`);
    const start = matches[0].index;
    const brace = source.indexOf('{', start);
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

function assertSecureCaseLinkRenderer(source) {
    const renderCasesSource = namedFunctionSource(source, 'renderCases');
    const identifiers = codeIdentifiers(renderCasesSource);
    const declarations = identifiers.filter((token, index) =>
        token.value === 'const' && identifiers[index + 1]?.value === 'link');
    assert.equal(declarations.length, 1, 'renderCases must have exactly one active const link declaration');

    let index = identifiers[identifiers.indexOf(declarations[0]) + 1].end;
    index = skipTrivia(renderCasesSource, index);
    assert.equal(renderCasesSource[index++], '=', 'link declaration must use a direct assignment');
    index = skipTrivia(renderCasesSource, index);
    assert.match(renderCasesSource.slice(index), /^c\s*\.\s*href\s*\?/);
    index += renderCasesSource.slice(index).match(/^c\s*\.\s*href\s*\?/)[0].length;
    index = skipTrivia(renderCasesSource, index);
    assert.equal(renderCasesSource[index], '`', 'secure link true branch must be a template literal');
    const templateEnd = stringEnd(renderCasesSource, index);
    const template = renderCasesSource.slice(index + 1, templateEnd - 1);
    assert.match(
        template,
        /^<a\s+class=["']case-link["']\s+href=["']\$\{c\.href\}["']\s+target=["']_blank["']\s+rel=["']noopener noreferrer["'][^>]*>[\s\S]*?\$\{c\.cta\[lang\]\}[\s\S]*?<\/a>$/
    );

    index = skipTrivia(renderCasesSource, templateEnd);
    assert.equal(renderCasesSource[index++], ':', 'link conditional must have a false branch');
    index = skipTrivia(renderCasesSource, index);
    assert.match(renderCasesSource.slice(index), /^(?:''|"")\s*;/, 'link false branch must be empty');
}

const cases = arrayProperty(cvSource, 'cases');
const firstCase = firstTopLevelObject(cases.source);

function assertLocalAnchor(source, href, label) {
    const anchors = [...source.matchAll(/<a\b[^>]*>/gi)].filter((match) => attributes(match[0]).href === href);
    assert.ok(anchors.length > 0, `${label} must link to ${href}`);
    assert.equal(openingTagsWithId(html, href.slice(1)).length, 1, `${href} must resolve to exactly one target`);
}

test('home, selected work, and playground are the first three top-level main sections', () => {
    for (const id of ['home', 'work', 'projects']) {
        const tags = openingTagsWithId(html, id);
        assert.equal(tags.length, 1, `expected exactly one id="${id}"`);
        assert.equal(tags[0][1].toLowerCase(), 'section', `#${id} must be a section`);
    }
    assert.deepEqual(topLevelSectionIds(html).slice(0, 3), ['home', 'work', 'projects']);
});

test('top-level section order rejects an intervening section but ignores nested sections and comments', () => {
    const fixture = `<main>
        <section id="home"><div><section id="nested"></section></div></section>
        <!-- <section id="commented"></section> -->
        <section id="intruder"></section><section id="work"></section><section id="projects"></section>
    </main>`;
    assert.deepEqual(topLevelSectionIds(fixture).slice(0, 3), ['home', 'intruder', 'work']);
    assert.notDeepEqual(topLevelSectionIds(fixture).slice(0, 3), ['home', 'work', 'projects']);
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
    assert.match(teamStormSource, /CI\/CD/);
    assert.match(teamStormSource, /MIT/);
    assert.match(teamStormSource, /upstream-авторств|upstream credit/i);
    assert.match(teamStormSource, /MCP · TeamStorm Public API · TypeScript/);

    assert.doesNotMatch(teamStormSource, /created from scratch|создал(?:а)?\s+с\s+нуля/i);
    assert.doesNotMatch(teamStormSource, /teamstorm-api-examples/i);
    assert.doesNotMatch(teamStormSource, /\b\d+\s+tools?\b|\b\d+\s+инструмент/i);
});

test('only TeamStorm has a public case CTA and its link data is exact in both languages', () => {
    assert.equal(staticStringProperty(firstCase.source, 'href'), 'https://github.com/saktush/teamstorm-mcp-server');
    const cta = objectPropertySource(firstCase.source, 'cta');
    assert.equal(staticStringProperty(cta, 'ru'), 'Открыть публичный репозиторий');
    assert.equal(staticStringProperty(cta, 'en'), 'View public repository');

    const remainingCases = cases.source.slice(firstCase.end + 1, -1);
    assert.equal(propertyAssignments(remainingCases, 'href').length, 0, 'only TeamStorm may declare href in P0.4');
    assert.equal(propertyAssignments(remainingCases, 'cta').length, 0, 'only TeamStorm may declare cta in P0.4');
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

test('case links use one active conditional secure external-link template in renderCases', () => {
    assertSecureCaseLinkRenderer(mainSource);

    const unsafeWithSecureComment = String.raw`function renderCases() {
        const link = c.href ? \`<a href="\${c.href}">\${c.cta[lang]}</a>\` : '';
        /* const link = c.href ? \`<a class="case-link" href="\${c.href}" target="_blank" rel="noopener noreferrer">\${c.cta[lang]}</a>\` : ''; */
    }`;
    assert.throws(() => assertSecureCaseLinkRenderer(unsafeWithSecureComment));
});
