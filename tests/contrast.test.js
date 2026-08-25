const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');

function tokensFor(selector) {
    const start = css.indexOf(selector);
    const end = css.indexOf('}', start);
    assert.ok(start >= 0 && end >= 0, `missing token block ${selector}`);
    return Object.fromEntries([...css.slice(css.indexOf('{', start) + 1, end).matchAll(/--([\w-]+):\s*([^;]+);/g)]
        .map(([, name, value]) => [name, value.trim()]));
}

function cssRule(selector) {
    const start = css.indexOf(selector);
    const end = css.indexOf('}', start);
    assert.ok(start >= 0 && end >= 0, `missing CSS rule ${selector}`);
    return css.slice(css.indexOf('{', start) + 1, end);
}

function color(value, tokens) {
    const trimmed = value.trim();
    const variable = trimmed.startsWith('var(--') ? trimmed.slice(6, -1) : null;
    const resolved = variable ? tokens[variable] : trimmed;
    const hex = resolved.match(/^#([0-9a-f]{6})$/i);
    assert.ok(hex, `expected an opaque hex color, got ${resolved}`);
    return [0, 2, 4].map(i => parseInt(hex[1].slice(i, i + 2), 16) / 255);
}

function luminance(rgb) {
    return rgb.reduce((sum, channel, index) => {
        const linear = channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        return sum + linear * [0.2126, 0.7152, 0.0722][index];
    }, 0);
}

function contrast(foreground, background) {
    const light = luminance(foreground);
    const dark = luminance(background);
    return (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05);
}

test('primary buttons and dark shared tags meet WCAG AA contrast', () => {
    const light = tokensFor(':root');
    const dark = { ...light, ...tokensFor(':root[data-theme="dark"]') };
    const primary = cssRule('.btn-primary');
    const tags = cssRule('.hero-tags span,\n.case-meta span');

    assert.match(primary, /color:\s*var\(--on-primary\)/, 'primary buttons need a semantic on-primary token');
    assert.match(primary, /background:\s*var\(--green\)/);
    assert.match(tags, /background:\s*var\(--tag-surface\)/, 'shared tags need a semantic surface token');
    assert.match(tags, /color:\s*var\(--tag-text\)/, 'shared tags need a semantic text token');

    for (const theme of [light, dark]) {
        assert.ok(contrast(color('var(--on-primary)', theme), color('var(--green)', theme)) >= 4.5);
    }

    assert.ok(contrast(color('var(--tag-text)', dark), color('var(--tag-surface)', dark)) >= 4.5,
        'dark hero/case tags must have normal-text contrast');
});
