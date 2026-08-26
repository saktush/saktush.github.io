const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const main = fs.readFileSync(path.join(root, 'scripts/main.js'), 'utf8');
const i18n = fs.readFileSync(path.join(root, 'data/i18n.js'), 'utf8');
const TELEGRAM = 'https://t.me/aktush';
const EMAIL = 'sergey.aktush@gmail.com';
const CV = 'assets/sergey-blashkevich-cv.pdf';
const DOWNLOAD = 'sergey-blashkevich-cv.pdf';

const copy = {
    ru: {
        'contact.title': 'Обсудим роль или точечную инженерную задачу.',
        'contact.subtitle': 'Для роли пришлите контекст продукта и команды; для точечной задачи — контекст и ожидаемый результат. Быстрее всего отвечаю в Telegram, email — запасной канал.',
        'contact.telegram': 'Написать в Telegram',
        'contact.cv': 'Скачать CV',
        'contact.copy': 'Скопировать email',
        'contact.copyPrompt': 'Скопируйте email:',
        'contact.copyFallback': 'Email готов к копированию',
        'easter.close': 'Закрыть',
        toastCopied: 'Скопировано',
    },
    en: {
        'contact.title': 'Let’s discuss a role or a focused engineering task.',
        'contact.subtitle': 'For a role, send product and team context; for a focused task, send the context and expected outcome. Telegram is the fastest way to reach me; email is the fallback.',
        'contact.telegram': 'Message on Telegram',
        'contact.cv': 'Download CV',
        'contact.copy': 'Copy email',
        'contact.copyPrompt': 'Copy email:',
        'contact.copyFallback': 'Email ready to copy',
        'easter.close': 'Close',
        toastCopied: 'Copied',
    },
};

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

function normalizedText(source) {
    return source.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function cssRules(source) {
    const clean = source.replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [];
    let order = 0;
    function parse(block, conditions = []) {
        let index = 0;
        while (index < block.length) {
            while (index < block.length && /\s|;/.test(block[index])) index += 1;
            if (index >= block.length) break;
            const brace = block.indexOf('{', index);
            if (brace < 0) break;
            const prelude = block.slice(index, brace).trim();
            const body = balancedBlock(block, brace);
            const end = brace + body.length + 2;
            if (prelude.startsWith('@')) {
                if (/^@(?:media|supports|layer|container)\b/i.test(prelude)) parse(body, [...conditions, prelude]);
            } else {
                for (const selector of prelude.split(',')) rules.push({ selector: selector.trim(), body, conditions, order: order++ });
            }
            index = end;
        }
    }
    parse(clean);
    return rules;
}

function declarations(body) {
    return [...body.matchAll(/([\w-]+)\s*:\s*([^;]+)\s*;?/g)].map((match, index) => {
        const important = /\s*!important\s*$/i.test(match[2]);
        return { property: match[1].toLowerCase(), value: match[2].replace(/\s*!important\s*$/i, '').trim(), important, index };
    });
}

function specificity(selector) {
    const ids = (selector.match(/#[\w-]+/g) || []).length;
    const classes = (selector.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) || []).length;
    const elements = (selector.replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|::?[\w-]+(?:\([^)]*\))?/g, ' ').match(/\b[a-z][\w-]*\b/gi) || []).length;
    return [ids, classes, elements];
}

function compareCascade(left, right) {
    if (left.important !== right.important) return left.important ? 1 : -1;
    for (let index = 0; index < 3; index += 1) {
        if (left.specificity[index] !== right.specificity[index]) return left.specificity[index] - right.specificity[index];
    }
    return left.order - right.order || left.declarationOrder - right.declarationOrder;
}

function lastCompound(selector) {
    return selector.trim().split(/\s+|>|\+|~/).filter(Boolean).at(-1) || '';
}

function selectorApplies(selector, target) {
    const compound = lastCompound(selector);
    const classes = [...compound.matchAll(/\.([\w-]+)/g)].map((match) => match[1]);
    const attrs = [...compound.matchAll(/\[([\w-]+)(?:\s*=\s*["']?([^\]"']+)["']?)?\]/g)];
    if (!classes.every((name) => target.classes.includes(name))) return false;
    if (!attrs.every((match) => Object.hasOwn(target.attrs, match[1]) && (match[2] == null || target.attrs[match[1]] === match[2].trim()))) return false;
    if (target.requiredClass && !classes.includes(target.requiredClass)) return false;
    return true;
}

function effectiveDeclarations(source, target, ruleFilter = () => true) {
    const winners = new Map();
    for (const rule of cssRules(source).filter(ruleFilter)) {
        if (!selectorApplies(rule.selector, target)) continue;
        const weight = specificity(rule.selector);
        for (const declaration of declarations(rule.body)) {
            const candidate = { ...declaration, specificity: weight, order: rule.order, declarationOrder: declaration.index };
            const previous = winners.get(declaration.property);
            if (!previous || compareCascade(candidate, previous) >= 0) winners.set(declaration.property, candidate);
        }
    }
    return winners;
}

function mobileRule(rule) {
    return rule.conditions.every((condition) => !/^@media\b/i.test(condition) || /max-width\s*:\s*720px/i.test(condition));
}

function assertTouchTargets(source) {
    const selectors = ['.nav-logo', '.nav-link', '.lang-toggle', '.theme-toggle', '.hamburger', '.modal-close'];
    for (const selector of selectors) {
        const effective = effectiveDeclarations(source, { classes: [selector.slice(1)], attrs: {}, requiredClass: selector.slice(1) });
        for (const axis of ['width', 'height']) {
            assert.match(effective.get(`min-${axis}`)?.value || '', /^44(?:\.0+)?px$/i, `${selector} needs effective min-${axis}: 44px`);
            for (const property of [axis, `max-${axis}`]) {
                const pixels = effective.get(property)?.value.match(/^([\d.]+)px$/i);
                assert.ok(!pixels || Number(pixels[1]) >= 44, `${selector} must not have effective ${property} below 44px`);
            }
        }
    }
}

function balancedBlock(source, openingBrace) {
    let depth = 0;
    for (let index = openingBrace; index < source.length; index += 1) {
        if (source.startsWith('/*', index)) {
            const end = source.indexOf('*/', index + 2);
            assert.notEqual(end, -1, 'unterminated CSS comment');
            index = end + 1;
        } else if (source[index] === '{') depth += 1;
        else if (source[index] === '}' && --depth === 0) return source.slice(openingBrace + 1, index);
    }
    assert.fail('unterminated CSS block');
}

function assertMobileMenuContract(source) {
    const clean = source.replace(/\/\*[\s\S]*?\*\//g, '');
    const media = clean.match(/@media\s*\(max-width:\s*720px\)\s*\{/i);
    assert.ok(media, 'missing 720px media query');
    const closed = effectiveDeclarations(clean, { classes: ['nav-menu'], attrs: {}, requiredClass: 'nav-menu' }, mobileRule);
    const active = effectiveDeclarations(clean, { classes: ['nav-menu', 'active'], attrs: {}, requiredClass: 'nav-menu' }, mobileRule);
    assert.equal(closed.get('visibility')?.value, 'hidden');
    assert.equal(closed.get('pointer-events')?.value, 'none');
    assert.match(closed.get('transition')?.value || '', /\bvisibility\s+0s(?:\s+linear)?\s+0s\b/i, 'closed visibility must change immediately');
    assert.equal(active.get('visibility')?.value, 'visible');
    assert.equal(active.get('pointer-events')?.value, 'auto');
    assert.doesNotMatch(clean.slice(0, media.index), /\.nav-menu\s*\{[^}]*visibility\s*:\s*hidden/is, 'desktop menu must stay visible');
}

function assertModalHiddenCss(source) {
    const target = { classes: ['modal'], attrs: { hidden: '' }, requiredClass: 'modal' };
    const candidates = cssRules(source).flatMap((rule) => declarations(rule.body)
        .filter((declaration) => declaration.property === 'display')
        .map((declaration) => ({ ...declaration, selector: rule.selector, specificity: specificity(rule.selector), order: rule.order, declarationOrder: declaration.index })));
    const required = candidates.filter((candidate) => candidate.selector === '.modal[hidden]' && candidate.value === 'none')
        .sort(compareCascade).at(-1);
    assert.ok(required, 'missing .modal[hidden] { display: none }');
    const harmful = candidates.some((candidate) => selectorApplies(candidate.selector, target)
        && candidate.value !== 'none'
        && compareCascade(candidate, required) >= 0);
    assert.equal(harmful, false, 'later/same-or-higher-specificity modal hidden overrides are rejected fail-closed');
    assert.equal(effectiveDeclarations(source, target).get('display')?.value, 'none', '.modal[hidden] must effectively display:none');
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
            assert.doesNotMatch(literal.value, /\\/, 'escaped locale keys are rejected fail-closed');
            key = literal.value;
            index = literal.end;
        } else if (source[index] === '[') {
            index = skipTrivia(source, index + 1);
            assert.match(source[index] || '', /['"]/, 'computed key must contain a static quoted name');
            const literal = quotedLiteral(source, index);
            assert.doesNotMatch(literal.value, /\\/, 'escaped computed keys are rejected fail-closed');
            key = literal.value;
            index = skipTrivia(source, literal.end);
            assert.equal(source[index++], ']', 'computed key must close');
        } else {
            const identifier = source.slice(index).match(/^[A-Za-z_$][\w$]*/);
            assert.ok(identifier, 'locale property needs a static name');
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

function jsTokens(source) {
    const tokens = [];
    for (let index = 0; index < source.length;) {
        index = skipTrivia(source, index);
        if (index >= source.length) break;
        if (/['"]/.test(source[index])) {
            const literal = quotedLiteral(source, index);
            tokens.push(literal.value);
            index = literal.end;
        } else if (source[index] === '`') {
            let end = index + 1;
            while (end < source.length && source[end] !== '`') end += source[end] === '\\' ? 2 : 1;
            assert.ok(end < source.length, 'unterminated template');
            tokens.push('<template>');
            index = end + 1;
        } else {
            const token = source.slice(index).match(/^(?:[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|===|!==|=>|&&|\|\||\?\?|.)/s);
            tokens.push(token[0]);
            index += token[0].length;
        }
    }
    return tokens;
}

function containsSequence(tokens, expected) {
    return tokens.some((_, index) => expected.every((value, offset) => tokens[index + offset] === value));
}

function functionTokens(source, name) {
    const tokens = jsTokens(source);
    const start = tokens.findIndex((token, index) => token === 'function' && tokens[index + 1] === name);
    assert.notEqual(start, -1, `missing active function ${name}`);
    const brace = tokens.indexOf('{', start + 2);
    assert.notEqual(brace, -1, `${name} needs a body`);
    let depth = 0;
    for (let index = brace; index < tokens.length; index += 1) {
        if (tokens[index] === '{') depth += 1;
        else if (tokens[index] === '}' && --depth === 0) return tokens.slice(brace + 1, index);
    }
    assert.fail(`unterminated function ${name}`);
}

function assertModalScriptContract(source) {
    const all = jsTokens(source);
    const open = functionTokens(source, 'openModal');
    const close = functionTokens(source, 'closeModal');
    const trap = functionTokens(source, 'trapModalFocus');
    for (const sequence of [
        ['modal', '.', 'hidden', '=', 'false'],
        ['modal', '.', 'removeAttribute', '(', 'inert', ')'],
        ['modal', '.', 'setAttribute', '(', 'aria-hidden', ',', 'false', ')'],
        ['modalClose', '.', 'focus', '(', ')'],
    ]) assert.ok(containsSequence(open, sequence), `openModal missing ${sequence.join(' ')}`);
    for (const sequence of [
        ['modal', '.', 'classList', '.', 'remove', '(', 'open', ')'],
        ['modal', '.', 'setAttribute', '(', 'aria-hidden', ',', 'true', ')'],
        ['modal', '.', 'setAttribute', '(', 'inert', ',', '', ')'],
        ['modal', '.', 'hidden', '=', 'true'],
        ['focusTarget', '.', 'focus', '(', ')'],
    ]) assert.ok(containsSequence(close, sequence), `closeModal missing ${sequence.join(' ')}`);
    for (const sequence of [
        ['event', '.', 'key', '===', 'Escape'],
        ['event', '.', 'key', '!==', 'Tab'],
        ['event', '.', 'shiftKey'],
        ['document', '.', 'activeElement'],
        ['event', '.', 'preventDefault', '(', ')'],
        ['first', '.', 'focus', '(', ')'],
        ['last', '.', 'focus', '(', ')'],
    ]) assert.ok(containsSequence(trap, sequence), `focus trap missing ${sequence.join(' ')}`);
    assert.ok(containsSequence(all, ['modal', '.', 'addEventListener', '(', 'keydown', ',', 'trapModalFocus', ')']), 'keydown trap must bind directly to the modal');
    assert.equal(containsSequence(all, ['document', '.', 'addEventListener', '(', 'keydown']), false, 'modal trap must not be global');
    assert.ok(containsSequence(all, ['modal', '.', 'addEventListener', '(', 'click', ',', '(', 'event', ')', '=>', '{']), 'modal click handler must be active code');
    assert.ok(containsSequence(all, ['event', '.', 'target', '.', 'closest', '(', '[data-modal-close]', ')', ')', 'closeModal', '(', ')']), 'backdrop/close control must invoke closeModal');
    assert.ok(containsSequence(all, ['document', '.', 'querySelectorAll', '(', '[data-i18n-aria-label]', ')', '.', 'forEach']), 'aria-label localization selector must be active code');
    assert.ok(containsSequence(all, ['el', '.', 'getAttribute', '(', 'data-i18n-aria-label', ')']), 'aria-label localization must read its key');
    assert.ok(containsSequence(all, ['el', '.', 'setAttribute', '(', 'aria-label', ',', 'dict', '[', 'key', ']', ')']), 'aria-label localization must write the translated label');
}

function assertContactScriptContract(source) {
    const tokens = jsTokens(source);
    assert.ok(containsSequence(tokens, ['await', 'navigator', '.', 'clipboard', '.', 'writeText', '(', 'email', ')']), 'copy action must await an active clipboard write');
}

function assertInitialModal(source) {
    const modal = elementById(source, 'easter-egg-modal', 'div');
    const attrs = attributes(modal.match(/^<div\b[^>]*>/i)[0]);
    assert.ok(Object.hasOwn(attrs, 'hidden'));
    assert.ok(Object.hasOwn(attrs, 'inert'));
    assert.equal(attrs['aria-hidden'], 'true');
    const close = modal.match(/<button\b[^>]*class=["'][^"']*\bmodal-close\b[^"']*["'][^>]*>/i);
    assert.ok(close, 'modal close button missing');
    const closeAttrs = attributes(close[0]);
    assert.equal(closeAttrs['aria-label'], 'Закрыть');
    assert.equal(closeAttrs['data-i18n-aria-label'], 'easter.close');
    return modal;
}

function assertContactContract(source) {
    const contact = elementById(source, 'contact', 'section');
    const publicLines = [...contact.matchAll(/<a\b[^>]*class=["']contact-line["'][^>]*>/gi)].map((match) => attributes(match[0]));
    assert.equal(publicLines.length, 2, 'public Telegram and email lines must be preserved');
    assert.equal(publicLines[0].href, TELEGRAM);
    assert.equal(publicLines[0].target, '_blank');
    assert.deepEqual(new Set((publicLines[0].rel || '').split(/\s+/)), new Set(['noopener', 'noreferrer']));
    assert.equal(publicLines[1].href, `mailto:${EMAIL}`);
    const actionsStart = contact.indexOf('<div class="contact-actions">');
    assert.notEqual(actionsStart, -1, 'contact actions missing');
    const actions = matchingElement(contact, actionsStart);
    const anchors = [...actions.matchAll(/<a\b[^>]*>/gi)].map((match) => attributes(match[0]));
    assert.equal(anchors.length, 2, 'contact needs Telegram and CV anchors');
    assert.equal(anchors[0].href, TELEGRAM);
    assert.equal(anchors[0].target, '_blank');
    assert.deepEqual(new Set((anchors[0].rel || '').split(/\s+/)), new Set(['noopener', 'noreferrer']));
    assert.equal(anchors[1].href, CV);
    assert.equal(anchors[1].download, DOWNLOAD);
    assert.ok(!Object.hasOwn(anchors[1], 'target'));
    const buttons = [...actions.matchAll(/<button\b[^>]*>/gi)].map((match) => attributes(match[0]));
    assert.equal(buttons.length, 1);
    assert.equal(buttons[0].id, 'contact-copy');
    assert.doesNotMatch(contact, /contact-print|>\s*Печать\s*</i);
    const status = elementById(contact, 'contact-status', 'p');
    const statusAttrs = attributes(status.match(/^<p\b[^>]*>/i)[0]);
    assert.equal(statusAttrs.role, 'status');
    assert.equal(statusAttrs['aria-live'], 'polite');
    return contact;
}

test('navigation and modal controls declare effective 44 by 44 CSS pixel targets', () => {
    assertTouchTargets(css);
});

test('touch-target scanner rejects comments, decoys, and weaker exact-selector overrides', () => {
    assert.throws(() => assertTouchTargets(`${css}\n.modal-close { min-width: 40px; }`));
    const commentDecoy = css.replace(
        '.hamburger {\n    display: none;\n    min-width: 44px;\n    min-height: 44px;',
        '/* .hamburger { min-width: 44px; min-height: 44px; } */\n.hamburger {\n    display: none;',
    );
    assert.throws(() => assertTouchTargets(commentDecoy));
    assert.throws(() => assertTouchTargets(`${css}\n.navbar .nav-link { min-width: 1px; min-height: 1px; }`));
});

test('mobile menu is visibility-hidden while closed and visible only in its active state', () => {
    assertMobileMenuContract(css);
    assert.throws(() => assertMobileMenuContract(css.replace('visibility: hidden', 'visibility: visible')));
    assert.throws(() => assertMobileMenuContract(css.replace('visibility 0s linear 0s', 'visibility 0s linear 0.2s')));
    assert.throws(() => assertMobileMenuContract(`${css}\n@media (max-width: 720px) { .navbar .nav-menu { visibility: visible; } }`));
    assert.throws(() => assertMobileMenuContract(`${css}\n@media (max-width: 720px) { .navbar .nav-menu.active { visibility: hidden; } }`));
});

test('easter modal starts uniquely hidden and inert with a localized close label', () => {
    assertInitialModal(html);
    assertModalHiddenCss(css);
    assert.throws(() => assertInitialModal(html.replace(' hidden inert aria-hidden="true"', ' inert aria-hidden="true"')));
    assert.throws(() => assertInitialModal(html.replace(' hidden inert aria-hidden="true"', ' hidden aria-hidden="true"')));
    assert.throws(() => assertInitialModal(html.replace('aria-label="Закрыть"', 'aria-label="Close"')));
    assert.throws(() => assertInitialModal(html.replace('</body>', '<div id="easter-egg-modal"></div></body>')));
    assert.throws(() => assertModalHiddenCss(`${css}\n.navbar .modal[hidden] { display: grid; }`));
    assert.throws(() => assertModalHiddenCss(`${css}\n.modal[hidden] { display: grid; }`));
});

test('modal runtime mutates hidden/inert state, traps focus, closes on Escape, and restores its trigger', () => {
    assertModalScriptContract(main);
    const disabled = main.replace("modal.addEventListener('keydown', trapModalFocus);", "document.addEventListener('keydown', () => {});\n/* modal.addEventListener('keydown', trapModalFocus); */\nconst decoy = \"modal.addEventListener('keydown', trapModalFocus);\";");
    assert.throws(() => assertModalScriptContract(disabled));
    const backdropDisabled = main.replace("modal.addEventListener('click', (event) => {\n    if (event.target.closest('[data-modal-close]')) closeModal();\n});", "/* modal.addEventListener('click', (event) => { if (event.target.closest('[data-modal-close]')) closeModal(); }); */\nconst backdropDecoy = `modal.addEventListener('click', (event) => closeModal())`;");
    assert.throws(() => assertModalScriptContract(backdropDisabled));
    const ariaBindingDisabled = main.replace("    document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {\n        const key = el.getAttribute('data-i18n-aria-label');\n        if (dict[key] != null) el.setAttribute('aria-label', dict[key]);\n    });\n", "    // document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => el.setAttribute('aria-label', dict[key]));\n    const ariaDecoy = `data-i18n-aria-label aria-label`;\n");
    assert.throws(() => assertModalScriptContract(ariaBindingDisabled));
    for (const mutation of [
        main.replace('    modal.hidden = false;\n', ''),
        main.replace("    modal.removeAttribute('inert');\n", ''),
        main.replace("    if (event.key === 'Escape') {", "    if (event.key === 'NeverEscape') {"),
        main.replace('    focusTarget.focus();\n', ''),
    ]) assert.throws(() => assertModalScriptContract(mutation));
});

test('contact exposes exact safe Telegram, local CV, email fallback, and live copy status without print', () => {
    const contact = assertContactContract(html);
    assertContactScriptContract(main);
    assert.doesNotMatch(main, /window\s*\.\s*print\s*\(/);
    assert.match(main, /navigator\.clipboard\.writeText\(email\)/);
    assert.match(main, /status\.textContent\s*=\s*dict\.toastCopied/);
    assert.match(main, /window\.prompt\(dict\[['"]contact\.copyPrompt['"]\],\s*email\)/);
    assert.match(main, /status\.textContent\s*=\s*dict\[['"]contact\.copyFallback['"]\]/);
    assert.throws(() => assert.doesNotMatch(`${main}\nwindow.print();`, /window\s*\.\s*print\s*\(/));
    const clipboardDisabled = main.replace('        await navigator.clipboard.writeText(email);', "        // navigator.clipboard.writeText(email);\n        const clipboardDecoy = 'navigator.clipboard.writeText(email)';");
    assert.throws(() => assertContactScriptContract(clipboardDisabled));

    const actionTelegram = `<a href="${TELEGRAM}" class="btn btn-primary" target="_blank" rel="noopener noreferrer">`;
    assert.equal(contact.split(actionTelegram).length - 1, 1, 'expected exactly one contact-actions Telegram anchor fixture');
    const actionWithoutRel = contact.replace(actionTelegram, actionTelegram.replace(' rel="noopener noreferrer"', ''));
    assert.notEqual(actionWithoutRel, contact, 'contact-actions rel mutation must modify the fixture');
    assert.throws(() => assertContactContract(html.replace(contact, actionWithoutRel)));

    for (const mutation of [
        contact.replace(`href="${TELEGRAM}" class="btn btn-primary"`, `href="${TELEGRAM}?text=hello" class="btn btn-primary"`),
        contact.replace('class="btn btn-primary" target="_blank" rel="noopener noreferrer"', 'class="btn btn-primary"'),
        contact.replace('class="contact-line" href="https://t.me/aktush" target="_blank" rel="noopener noreferrer"', 'class="contact-line" href="https://t.me/aktush"'),
        contact.replace(`href="${CV}"`, 'href="assets/wrong.pdf"'),
        contact.replace(`download="${DOWNLOAD}"`, ''),
        contact.replace('</section>', '<button id="contact-print">Печать</button></section>'),
    ]) assert.throws(() => assertContactContract(html.replace(contact, mutation)));
});

test('contact and close-label fallback copy matches exact RU and RU/EN i18n once', () => {
    const contact = assertContactContract(html);
    for (const lang of ['ru', 'en']) {
        const locale = localeBlock(i18n, lang);
        for (const [key, expected] of Object.entries(copy[lang])) assert.equal(declaredValue(locale, key), expected, `${lang}.${key}`);
    }
    for (const key of ['contact.title', 'contact.subtitle', 'contact.telegram', 'contact.cv', 'contact.copy']) {
        const matches = [...contact.matchAll(new RegExp(`<([a-z][\\w-]*)\\b[^>]*data-i18n=["']${key.replaceAll('.', '\\.')}["'][^>]*>([\\s\\S]*?)<\\/\\1>`, 'gi'))];
        assert.equal(matches.length, 1, `${key} fallback must occur once`);
        assert.equal(normalizedText(matches[0][2]), copy.ru[key]);
    }
});

test('contact i18n scanner rejects runtime duplicate, computed, and escaped keys while ignoring decoys', () => {
    const ru = localeBlock(i18n, 'ru');
    for (const duplicate of [
        "'contact.title': 'BROKEN'",
        "['contact.title']: 'BROKEN'",
        "'contact.\\x74itle': 'BROKEN'",
        "['contact.\\u0074itle']: 'BROKEN'",
    ]) assert.throws(() => declaredValue(ru.replace(/}\s*$/, `,\n${duplicate}\n}`), 'contact.title'));
    const decoys = ru.replace(/}\s*$/, ",\ncontactDecoy: \"'contact.title': 'BROKEN'\" /* ['contact.title']: 'BROKEN' */\n}");
    assert.equal(declaredValue(decoys, 'contact.title'), copy.ru['contact.title']);
});
