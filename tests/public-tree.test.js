const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');


const root = path.resolve(__dirname, '..');
const htmlFiles = ['index.html', 'game.html', 'manual-amneziavpn.html'];
const publicTextFiles = [
    ...htmlFiles,
    'styles.css',
    'robots.txt',
    'sitemap.xml',
    ...fs.readdirSync(path.join(root, 'data')).map((file) => `data/${file}`),
    ...fs.readdirSync(path.join(root, 'scripts')).map((file) => `scripts/${file}`),
];
const publicOrigin = 'https://public-tree.test';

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

function extractStaticStringFields(file, fieldNames) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const names = fieldNames.join('|');
    const pattern = new RegExp(`\\b(?:${names})\\s*:\\s*(["'])(.*?)\\1`, 'g');
    return [...source.matchAll(pattern)].map((match) => match[2]);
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

test('published tree has no private directory or private references', () => {
    assert.equal(fs.existsSync(path.join(root, 'private')), false, 'private/ must not be published');

    for (const file of publicTextFiles) {
        const source = fs.readFileSync(path.join(root, file), 'utf8');
        assert.equal(/\bprivate\//i.test(source), false, `${file} references private/`);
    }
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
