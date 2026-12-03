const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');


const root = path.resolve(__dirname, '..');
const htmlFiles = ['index.html', 'game.html', 'manual-amneziavpn.html', 'case-hr-automation.html'];
const forbiddenTokenDigests = new Set([
    'e903fdf15e6e1f8e74656b4be6a3b02feb245e6495625e8e50dfdd9c3f8e71c4',
    'c87df964129de941809b7f34b0b21eac71749e139ab189c8b1e044ad97d79e97',
    'a314e649e25c50ee597a477155599e2bcaa569c2844cbc90a68589517e206950',
    '1dbb65f773a1f0da4b07f5e7d09494e267cbc3b38b7fff8fa372da09e5b9f677',
]);
const binaryExtensions = new Set(['.gif', '.ico', '.jpeg', '.jpg', '.pdf', '.png', '.ttf', '.webp', '.woff', '.woff2']);
const publicOrigin = 'https://public-tree.test';

function trackedPublishFiles() {
    const result = spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'buffer' });
    assert.equal(result.status, 0, `git ls-files failed: ${result.stderr.toString('utf8')}`);
    return result.stdout.toString('utf8').split('\0').filter(Boolean);
}

function assertNoForbiddenTokens(source, label, digests = forbiddenTokenDigests) {
    const tokens = source.toLowerCase().match(/[a-z0-9]+(?:[-_][a-z0-9]+)*/g) || [];
    for (const token of tokens) {
        const digest = crypto.createHash('sha256').update(token).digest('hex');
        assert.equal(digests.has(digest), false, `${label} contains a forbidden private identifier`);
    }
}

function trackedTextEntries() {
    return trackedPublishFiles().flatMap((file) => {
        assertNoForbiddenTokens(file, `tracked path ${file}`);
        if (binaryExtensions.has(path.extname(file).toLowerCase())) return [];
        const bytes = fs.readFileSync(path.join(root, file));
        assert.equal(bytes.includes(0), false, `${file} is an unclassified binary file`);
        return [{ file, source: new TextDecoder('utf-8', { fatal: true }).decode(bytes) }];
    });
}

function extractAttributeValues(source, attributeNames) {
    const names = attributeNames.join('|');
    const pattern = new RegExp(`\\b(?:${names})\\b\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>\u0060]+))`, 'gi');
    return [...source.matchAll(pattern)].map((match) => match[1] ?? match[2] ?? match[3]);
}

function extractCssUrls(source) {
    const pattern = /\burl\(\s*(?:"([^"]*)"|'([^']*)'|([^\s"')][^)]*?))\s*\)/gi;
    return [...source.matchAll(pattern)].map((match) => (match[1] ?? match[2] ?? match[3]).trim());
}

function extractSrcsetCandidates(value) {
    const pattern = /(data:[^\s]+|[^\s,]+)(?:\s+[^,]*)?(?:,|$)/gi;
    return [...value.matchAll(pattern)].map((match) => match[1]);
}

function extractReferences(source) {
    const direct = extractAttributeValues(source, ['href', 'src']);
    const srcset = extractAttributeValues(source, ['srcset']).flatMap(extractSrcsetCandidates);
    return [...direct, ...srcset, ...extractCssUrls(source)];
}

function resolvePublicReference(target, fromFile) {
    const rawTarget = target.trim();
    if (!rawTarget) return null;

    let url;
    try {
        url = new URL(rawTarget, `${publicOrigin}/${fromFile.replaceAll(path.sep, '/')}`);
    } catch (error) {
        assert.fail(`${fromFile} has invalid URL ${target}: ${error.message}`);
    }
    if (url.origin !== publicOrigin) return null;

    let pathname;
    try {
        pathname = decodeURIComponent(url.pathname);
    } catch (error) {
        assert.fail(`${fromFile} has invalid URL encoding in ${target}: ${error.message}`);
    }

    let resolved = path.resolve(root, `.${pathname}`);
    const staysInsideRoot = resolved === root || resolved.startsWith(`${root}${path.sep}`);
    assert.equal(staysInsideRoot, true, `${fromFile} URL escapes publish root: ${target}`);
    if (pathname.endsWith('/') || (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory())) {
        resolved = path.join(resolved, 'index.html');
    }
    return { resolved, fragment: decodeURIComponent(url.hash.slice(1)) };
}

function assertAnchorExists(htmlFile, fragment, sourceLabel) {
    if (!fragment) return;
    const html = fs.readFileSync(path.join(root, htmlFile), 'utf8');
    const ids = new Set(extractAttributeValues(html, ['id']));
    assert.equal(ids.has(fragment), true, `${sourceLabel} references missing #${fragment} in ${htmlFile}`);
}

function assertPublicTarget(target, fromFile, sourceLabel = fromFile) {
    const reference = resolvePublicReference(target, fromFile);
    if (!reference) return;

    assert.equal(fs.existsSync(reference.resolved), true, `${sourceLabel} references missing local target: ${target}`);
    if (reference.fragment) {
        const relative = path.relative(root, reference.resolved).replaceAll(path.sep, '/');
        const htmlFile = relative || 'index.html';
        assertAnchorExists(htmlFile, reference.fragment, sourceLabel);
    }
}

function skipJavaScriptTrivia(source, start) {
    let index = start;
    while (index < source.length) {
        if (/\s/.test(source[index])) index += 1;
        else if (source.startsWith('//', index)) {
            const end = source.indexOf('\n', index + 2);
            index = end < 0 ? source.length : end + 1;
        } else if (source.startsWith('/*', index)) {
            const end = source.indexOf('*/', index + 2);
            assert.notEqual(end, -1, 'unterminated JavaScript comment');
            index = end + 2;
        } else break;
    }
    return index;
}

function readJavaScriptString(source, start) {
    const quote = source[start];
    assert.match(quote || '', /["'`]/, 'expected JavaScript string');
    let value = '';
    for (let index = start + 1; index < source.length; index += 1) {
        const char = source[index];
        if (char === quote) return { value, end: index + 1 };
        if (char !== '\\') {
            value += char;
            continue;
        }
        assert.ok(index + 1 < source.length, 'unterminated JavaScript escape');
        const escaped = source[++index];
        const simple = { b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v', '0': '\0' };
        if (Object.hasOwn(simple, escaped)) value += simple[escaped];
        else if (escaped === 'x') {
            const digits = source.slice(index + 1, index + 3);
            assert.match(digits, /^[0-9a-f]{2}$/i, 'invalid hexadecimal escape');
            value += String.fromCodePoint(Number.parseInt(digits, 16));
            index += 2;
        } else if (escaped === 'u') {
            const braced = source[index + 1] === '{';
            const end = braced ? source.indexOf('}', index + 2) : index + 5;
            const digits = source.slice(index + (braced ? 2 : 1), end);
            assert.match(digits, braced ? /^[0-9a-f]{1,6}$/i : /^[0-9a-f]{4}$/i, 'invalid Unicode escape');
            value += String.fromCodePoint(Number.parseInt(digits, 16));
            index = braced ? end : end - 1;
        } else if (escaped !== '\n' && escaped !== '\r') value += escaped;
    }
    assert.fail('unterminated JavaScript string');
}

function staticPropertyAt(source, start) {
    if (/[A-Za-z_$]/.test(source[start] || '')) {
        let end = start + 1;
        while (/[\w$]/.test(source[end] || '')) end += 1;
        return { name: source.slice(start, end), end };
    }
    if (source[start] === '"' || source[start] === "'") return readJavaScriptString(source, start);
    if (source[start] === '[') {
        const valueStart = skipJavaScriptTrivia(source, start + 1);
        if (source[valueStart] !== '"' && source[valueStart] !== "'") return null;
        const literal = readJavaScriptString(source, valueStart);
        const close = skipJavaScriptTrivia(source, literal.end);
        if (source[close] !== ']' || source[skipJavaScriptTrivia(source, close + 1)] !== ':') return null;
        return { name: literal.value, value: literal.value, end: close + 1 };
    }
    return null;
}

function extractStaticStringFieldsFromSource(source, fieldNames) {
    const wanted = new Set(fieldNames);
    const values = [];
    for (let index = 0; index < source.length;) {
        index = skipJavaScriptTrivia(source, index);
        if (index >= source.length) break;
        if (source[index] === '`') {
            index = readJavaScriptString(source, index).end;
            continue;
        }
        const property = staticPropertyAt(source, index);
        if (!property) {
            index += 1;
            continue;
        }
        const name = property.name ?? property.value;
        const colon = skipJavaScriptTrivia(source, property.end);
        if (source[colon] !== ':') {
            index = property.end;
            continue;
        }
        const valueStart = skipJavaScriptTrivia(source, colon + 1);
        if (!wanted.has(name)) {
            index = valueStart;
            continue;
        }
        assert.match(source[valueStart] || '', /["']/, `${name} must be a static quoted string`);
        const literal = readJavaScriptString(source, valueStart);
        const tail = skipJavaScriptTrivia(source, literal.end);
        assert.match(source[tail] || '', /[,}]/, `${name} must not have an expression tail`);
        values.push(literal.value);
        index = literal.end;
    }
    return values;
}

function extractStaticStringFields(file, fieldNames) {
    return extractStaticStringFieldsFromSource(fs.readFileSync(path.join(root, file), 'utf8'), fieldNames);
}

function parseRobotsGroups(source) {
    const groups = [];
    let group = null;

    for (const rawLine of source.split(/\r?\n/)) {
        const line = rawLine.replace(/#.*/, '').trim();
        if (!line) continue;
        const match = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
        if (!match) continue;
        const [, rawName, value] = match;
        const name = rawName.toLowerCase();

        if (name === 'user-agent') {
            if (!group || group.directives.length) {
                group = { userAgents: [], directives: [] };
                groups.push(group);
            }
            group.userAgents.push(value.toLowerCase());
        } else if (group) {
            group.directives.push({ name, value });
        }
    }
    return groups;
}

function sitemapContainsPath(source, expectedPath) {
    const locations = [...source.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((match) => match[1]);
    return locations.some((location) => decodeURIComponent(new URL(location).pathname) === expectedPath);
}

function extractEasterTarget() {
    const source = fs.readFileSync(path.join(root, 'scripts/main.js'), 'utf8');
    const match = source.match(/secretHref\s*=\s*String\.fromCharCode\(([\d,\s]+)\)/);
    assert.ok(match, 'scripts/main.js must expose a statically inspectable easter-egg target');
    return String.fromCharCode(...match[1].split(',').map((value) => Number(value.trim())));
}

test('tracked publish tree recursively excludes private identifiers and runtime private references', () => {
    assert.equal(fs.existsSync(path.join(root, 'private')), false, 'private/ must not be published');

    const entries = trackedTextEntries();
    for (const { file, source } of entries) assertNoForbiddenTokens(source, file);
    for (const { file, source } of entries.filter(({ file }) =>
        htmlFiles.includes(file) || file === 'styles.css' || file.startsWith('data/') || file.startsWith('scripts/'))) {
        assert.equal(/\bprivate\//i.test(source), false, `${file} references private/`);
    }
});

test('recursive privacy scanner fails closed for a synthetic forbidden token in content and paths', () => {
    const synthetic = 'private-repository-fixture';
    const digests = new Set([crypto.createHash('sha256').update(synthetic).digest('hex')]);
    assert.throws(() => assertNoForbiddenTokens(`safe ${synthetic} safe`, 'fixture', digests), /forbidden private identifier/);
    assert.throws(() => assertNoForbiddenTokens(`docs/${synthetic}.md`, 'fixture path', digests), /forbidden private identifier/);
});

test('reference extraction covers HTML quoting variants, srcset, and CSS url()', () => {
    const fixture = `<A HREF='/single.png'><img src=/plain.png srcset="/one.png 1x, data:image/png;base64,AAAA 2x, /two.png 3x"><i style="background:url('/inline.png')"></i>`;
    assert.deepEqual(extractReferences(fixture), [
        '/single.png',
        '/plain.png',
        '/one.png',
        'data:image/png;base64,AAAA',
        '/two.png',
        '/inline.png',
    ]);
});

test('root-relative references map to the publish root and traversal cannot escape it', () => {
    assert.equal(
        resolvePublicReference('/assets/logo.png', 'nested/page.html').resolved,
        path.join(root, 'assets/logo.png'),
    );
    assert.equal(resolvePublicReference('/', 'nested/page.html').resolved, path.join(root, 'index.html'));
    assert.equal(resolvePublicReference('/assets/', 'index.html').resolved, path.join(root, 'assets/index.html'));
    assert.throws(
        () => resolvePublicReference('/%2e%2e%2f%2e%2e%2foutside.txt', 'nested/page.html'),
        /escapes publish root/,
    );
    for (const target of ['https://example.com/a', '//cdn.example.com/a', 'mailto:a@example.com', 'tel:+1', 'data:image/png;base64,AAAA']) {
        assert.equal(resolvePublicReference(target, 'index.html'), null, `${target} must not be treated as a file`);
    }
});

test('local HTML and CSS targets exist', () => {
    for (const file of htmlFiles) {
        const source = fs.readFileSync(path.join(root, file), 'utf8');
        for (const target of extractReferences(source)) assertPublicTarget(target, file);
    }

    const stylesheet = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
    for (const target of extractCssUrls(stylesheet)) assertPublicTarget(target, 'styles.css');
});

test('statically declared CV image and href targets exist without executing repository code', () => {
    const targets = extractStaticStringFields('data/cv.js', ['image', 'href']);
    assert.ok(targets.length, 'data/cv.js must expose statically inspectable image or href targets');
    for (const [index, target] of targets.entries()) {
        assertPublicTarget(target, 'index.html', `data/cv.js static target ${index}`);
    }
});

test('statically declared CHAT command targets resolve without executing repository code', () => {
    const targets = extractStaticStringFields('data/chat.js', ['target']);
    assert.ok(targets.length, 'data/chat.js must expose statically inspectable command targets');
    for (const [index, target] of targets.entries()) {
        assertPublicTarget(target, 'index.html', `data/chat.js static target ${index}`);
    }
});

test('static field scanner catches computed CV href despite string, comment, and template decoys', () => {
    const source = fs.readFileSync(path.join(root, 'data/cv.js'), 'utf8').replace(
        "href: 'game.html'",
        "['href']: 'missing.html', decoy: \"href: 'game.html'\", note: `href: 'game.html'` /* href: 'game.html' */",
    );
    const targets = extractStaticStringFieldsFromSource(source, ['image', 'href']);
    assert.ok(targets.includes('missing.html'), 'computed href must remain visible to the scanner');
    assert.throws(() => targets.forEach((target) => assertPublicTarget(target, 'index.html')), /missing local target/);
});

test('static field scanner catches computed CHAT target despite string, comment, and template decoys', () => {
    const source = fs.readFileSync(path.join(root, 'data/chat.js'), 'utf8').replace(
        "target: 'game.html'",
        "['target']: 'missing.html', decoy: \"target: 'game.html'\", note: `target: 'game.html'` /* target: 'game.html' */",
    );
    const targets = extractStaticStringFieldsFromSource(source, ['target']);
    assert.ok(targets.includes('missing.html'), 'computed target must remain visible to the scanner');
    assert.throws(() => targets.forEach((target) => assertPublicTarget(target, 'index.html')), /missing local target/);
});

test('easter egg points to the published manual without executing main.js', () => {
    const target = extractEasterTarget();
    assert.equal(target, 'manual-amneziavpn.html');
    assertPublicTarget(target, 'index.html', 'scripts/main.js easter egg');
});

test('manual remains noindex, disallowed by robots, and absent from sitemap', () => {
    const manual = fs.readFileSync(path.join(root, 'manual-amneziavpn.html'), 'utf8');
    const robotsMeta = [...manual.matchAll(/<meta\b[^>]*>/gi)]
        .map((match) => ({
            name: extractAttributeValues(match[0], ['name'])[0],
            content: extractAttributeValues(match[0], ['content'])[0],
        }))
        .find(({ name }) => name?.toLowerCase() === 'robots');
    assert.ok(robotsMeta, 'manual must declare a robots meta tag');
    assert.ok(robotsMeta.content?.toLowerCase().split(/[\s,]+/).includes('noindex'), 'manual robots meta must include noindex');

    const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
    const wildcardGroups = parseRobotsGroups(robots).filter((group) => group.userAgents.includes('*'));
    const wildcardDisallowsManual = wildcardGroups.some((group) => group.directives.some(
        ({ name, value }) => name === 'disallow' && value === '/manual-amneziavpn.html',
    ));
    assert.equal(wildcardDisallowsManual, true, 'User-agent: * must disallow the manual');

    const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
    assert.equal(sitemapContainsPath(sitemap, '/manual-amneziavpn.html'), false, 'manual must be absent from sitemap.xml');
});

test('robots and sitemap helpers reject crawler-specific and encoded bypasses', () => {
    const robots = `User-agent: ExampleBot\nDisallow: /manual-amneziavpn.html\n\nUser-agent: *\nAllow: /`;
    const wildcardGroups = parseRobotsGroups(robots).filter((group) => group.userAgents.includes('*'));
    assert.equal(
        wildcardGroups.some((group) => group.directives.some(
            ({ name, value }) => name === 'disallow' && value === '/manual-amneziavpn.html',
        )),
        false,
    );
    assert.equal(
        sitemapContainsPath(
            '<urlset><url><loc>https://saktush.github.io/manual-amneziavpn%2Ehtml</loc></url></urlset>',
            '/manual-amneziavpn.html',
        ),
        true,
    );
});
