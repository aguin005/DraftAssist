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
