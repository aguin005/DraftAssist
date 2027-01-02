// Keeps the design polish in place: one source for every color and size, soft fades, readable text and a link preview.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = read('app/app.css').replace(/\/\*[^]*?\*\//g, '').replace(/url\("data:[^"]*"\)/g, ''), js = read('app/app.js'), html = read('index.html');
// Rules that only set tokens, and rules that use them.
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].trim(), m[2]]);
const root = rules.filter(r => /(^|\s|,):root/.test(r[0])).map(r => r[1]).join(';');
const lists = rules.filter(r => /--fade:|--veil:/.test(r[1])).map(r => r[1]);
const uses = rules.filter(r => !/:root/.test(r[0]) && !lists.includes(r[1]) && !/^@property/.test(r[0]));
const token = n => root.match(new RegExp(`--${n}:([^;]+)`))[1];
function hue(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return Math.atan2(0.0259 * l + 0.7828 * m - 0.8087 * s, 1.978 * l - 2.4286 * m + 0.4506 * s) * 180 / Math.PI;
}

test('a shared link shows a title, a line of text and a 1200 by 630 picture', () => {
  const tag = n => (html.match(new RegExp(`(?:property|name)="${n}" content="([^"]+)"`)) || [])[1];
  for (const n of ['og:title', 'og:description', 'og:url', 'og:image:alt']) assert.ok(tag(n), n);
  assert.equal(tag('twitter:card'), 'summary_large_image');
  assert.equal(tag('og:image'), 'https://aguin005.github.io/DraftAssist/og.png');
  const png = fs.readFileSync(path.join(__dirname, '..', 'og.png'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  assert.deepEqual([tag('og:image:width'), tag('og:image:height')], ['1200', '630']);
  assert.ok(png.length < 300000, 'small enough for chat apps');
  assert.match(read('.github/workflows/site.yml'), /cp -r .*\bog\.png\b/);
});

test('colors, type sizes and corners come from the named tokens', () => {
  for (const [where, body] of uses) {
    const plain = body.replace(/mask[\w-]*:[^;]+/g, '');   // a mask only needs solid and clear
    assert.doesNotMatch(plain, /#[0-9a-f]{3,8}\b|rgba?\(\d|hsla?\(/i, `${where} has its own color`);
    assert.doesNotMatch(plain, /font-size:\s*[\d.]+px/, `${where} has its own type size`);
    assert.doesNotMatch(plain, /border-radius:\s*(?!2px)[\d.]+(px|%)/, `${where} has its own corners`);
  }
});

test('every token that is used exists', () => {
  const made = new Set([...(css + js + read('app/glass.js')).matchAll(/(--[a-z][\w-]*)['"]?\s*[:,]/g)].map(m => m[1]));
  for (const [, n] of (css + js).matchAll(/var\((--[a-z][\w-]*)\)/g)) assert.ok(made.has(n), n + ' is not defined');
});

test('light and dark shades of a color keep its hue', () => {
  for (const k of ['turf', 'sky', 'flag']) assert.ok(Math.abs(hue(token(k)) - hue(token(k + '-deep'))) < 3, k);
  const gold = token('gold').match(/#[0-9a-f]{6}/g).map(hue);
  assert.ok(Math.max(...gold) - Math.min(...gold) < 4, 'yellow buttons');
});

test('fades take at least eight steps', () => {
  assert.equal(lists.length, 2);
  for (const l of lists) assert.ok((l.match(/calc\(var\(--[hv]\)/g) || []).length >= 8);
  assert.ok(token('gold').match(/#/g).length >= 8);
  for (const [where, body] of uses) assert.doesNotMatch(body, /gradient\([^;]*transparent[,)]/, `${where} fades in one step`);
});

test('no text under 12px, and small text is never thin', () => {
  for (const [, n, px] of root.matchAll(/--fs-([\w]+):(\d+)px/g)) assert.ok(px >= 12, n);
  assert.match(css, /small,\.sub,[^{]*\{font-weight:500\}/);
});

test('heights fit under the browser bar, and the focus ring stays', () => {
  assert.doesNotMatch(css, /\d(l?vh)\b/);
  const none = uses.filter(r => /outline:\s*(none|0)/.test(r[1])).map(r => r[0]);
  assert.deepEqual(none, ['.find input:focus-visible']);   // the whole field wears that ring
  assert.match(css, /\.find:focus-within\{outline:3px solid var\(--flag\)/);
});

test('the search sheet keeps its height above the keyboard, and plus and minus keep their size', () => {
  assert.match(css, /dialog\.sheet\.tall\{height:calc\(\d+svh/); assert.match(js, /classList\.add\('tall'\)/);
  assert.match(css, /\.step\{flex:none;/);
});

test('everything you can tap answers the finger', () => {
  const pressed = rules.filter(r => /:active/.test(r[0])).map(r => r[0]).join(',');
  for (const k of ['.row', '.card[data-act]', '.plate', '.spot', '.alert', '.banner', 'button.line', '.plain', '.more', '.foot', '.ic', '.step button', '.strip button', '.dots button', '.seg button', '.tabs:not(.drag) button']) assert.ok(pressed.includes(k + ':active'), k + ' has no pressed state');
  assert.match(read('app/glass.js'), /addEventListener\('touchstart'/);   // without it iPhones show none of them
});

test('Reduce Motion stops every movement made by a script', () => {
  assert.equal(js.match(/\.animate\(/g).length, 1, 'only move() animates');
  assert.match(js, /const move = [^\n]*calm\.matches \? null/);
  for (const line of read('app/glass.js').split('\n').filter(l => l.includes('.animate('))) assert.match(line, /!calm\.matches/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after,\*::backdrop\{animation:none!important;transition:none!important\}\}/);
});

test('sheets and Live leave the way they came and never hold the page while they do', () => {
  assert.match(js, /d\.close = v => \{ if \(d\.open\) leave\(/); assert.match(js, /if \(d\.open\) \{ leave\(d/);
  assert.match(css, /\.going,\.going \*\{animation:none!important;pointer-events:none\}/);
  assert.match(css, /\.bar,\.head\{touch-action:none/);   // or the browser takes the pull for a scroll
});

test('a page that waits for the rankings says so', () => {
  assert.match(html, /<main class="loading" role="status">[^]*Loading rankings/);
});

test('a warning makes the photo smaller on your turn, so the text under it is not cut off', () => {
  const sizes = [...css.matchAll(/@media\(max-height:(\d+)px\)\{(?:[^@]*?)\.banner~\.swipe \.cut\{(?:height:([\d.]+)(svh|px)|display:(none))/g)].map(m => [+m[1], m[4] ? 0 : m[3] === 'px' ? +m[2] : m[2] * m[1] / 100]);
  assert.ok(sizes.length >= 4, 'four steps from tall to short phones');
  sizes.reduce((a, b) => { assert.ok(b[0] < a[0] && b[1] < a[1], `at ${b[0]} px the photo must be smaller than at ${a[0]} px`); return b; });
});
