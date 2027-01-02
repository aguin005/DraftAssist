// The gestures, tried by finger in a real browser. They need Playwright, which the publishing workflow does not have, so there they are skipped.
const test = require('node:test'), assert = require('node:assert'), http = require('http'), fs = require('fs'), path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (err) { /* see skip */ }
const skip = chromium ? false : 'Playwright is not installed here';
const ROOT = path.join(__dirname, '..'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.webmanifest': 'application/json' };
let server, browser, url;
test.before(async () => {
  if (skip) return;
  server = http.createServer((q, r) => { const f = path.join(ROOT, q.url === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.close(); });

// A phone with the app open. store: what an earlier visit left behind. quiet: the one-time tips have been seen.
async function phone(t, { w = 390, h = 844, still = true, quiet = true, store = {} } = {}) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, reducedMotion: still ? 'reduce' : 'no-preference' }); t.after(() => c.close());
  await c.route(u => !u.href.startsWith(url), r => r.abort());   // no photos, nothing from outside
  const p = await c.newPage(), cdp = await c.newCDPSession(p), errs = []; p.setDefaultTimeout(5000);
  p.on('pageerror', e => errs.push(e.message)); t.after(() => assert.deepEqual(errs, []));
  await p.addInitScript(s => { for (const k in s) if (localStorage.getItem(k) === null) localStorage.setItem(k, s[k]); }, { ...(quiet && { 'draftassist-told': 'slide squeeze look' }), ...store });
  await p.goto(url); await p.waitForSelector('main[data-tab]');
  const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  let at = [0, 0];
  p.finger = {
    send, down: async (x, y) => { at = [x, y]; await send('touchStart', [at]); }, up: () => send('touchEnd', []), cancel: () => send('touchCancel', []),
    to: async (x, y, steps = 8) => { const [a, b] = at; for (let i = 1; i <= steps; i++) { at = [a + (x - a) * i / steps, b + (y - b) * i / steps]; await send('touchMove', [at]); await p.waitForTimeout(8); } await p.waitForTimeout(24); }
  };
  return p;
}
// A real draft, picked up to the given pick, then the sheet that logs the next one.
const logging = async (p, upto = 30, slot = 6) => { await p.evaluate(([n, slot]) => { DA.seed(3); DA.start('real', slot); while (DA.current() < n || DA.myTurn()) DA.myTurn() ? DA.pick(DA.advise(1)[0].p.id) : DA.auto(); }, [upto, slot]); await p.waitForTimeout(100); await p.evaluate(() => { const s = document.querySelector('#shut'); if (s) s.click(); document.querySelector('#log').click(); }); await p.waitForTimeout(200); };
const letter = (p, k) => p.evaluate(k => { const r = document.querySelector('.rail'), s = [...r.querySelectorAll('span')].find(s => s.textContent === k), b = r.getBoundingClientRect(); return [b.right - 10, b.top + parseFloat(s.style.top)]; }, k);
const plate = (p, i) => p.evaluate(i => { const b = document.querySelectorAll('.fan .plate')[i].getBoundingClientRect(); return [b.left + b.width * 0.7, b.top + b.height / 2]; }, i);
const fan = p => p.evaluate(() => [...document.querySelectorAll('.fan .plate')].map(b => b.dataset.id));
const now = p => p.evaluate(() => DA.current());
// The likeliest players by the letter of the last name, as the app should offer them.
const byLetter = (p, pos = 'All') => p.evaluate(pos => { const by = {}; DA.available().filter(p => pos === 'All' || p.pos === pos).sort((a, b) => a.cost - b.cost).forEach(p => { const c = DA.plain(p.last)[0].toUpperCase(), k = /[A-Z]/.test(c) ? c : '#'; (by[k] = by[k] || []).push(p.id); }); return by; }, pos);
const spoken = p => p.evaluate(() => [...document.querySelectorAll('.rail span')].map(s => s.textContent));

test('Slide from a letter onto a name and let go: he is logged, and one Undo takes him back', { skip }, async t => {
  const p = await phone(t); await logging(p);
  const n = await now(p), by = await byLetter(p), k = Object.keys(by).find(k => by[k].length > 2), id = by[k][1];
  assert.deepEqual(await spoken(p), Object.keys(by).sort((a, b) => (a === '#') - (b === '#') || (a < b ? -1 : 1)), 'only letters that still have a player');
  await p.finger.down(...await letter(p, k)); await p.waitForTimeout(60);
  assert.deepEqual(await fan(p), by[k].slice(0, 5)); assert.equal(await now(p), n);
  const [x, y] = await plate(p, 1); await p.finger.to(x, y);
  assert.equal(await p.evaluate(() => document.querySelector('.fan .on').dataset.id), id, 'the one it will log is marked before the finger lifts');
  await p.finger.up(); await p.waitForTimeout(80);
  assert.equal(await now(p), n + 1); assert.ok(await p.evaluate(id => DA.taken().has(id), id)); assert.equal((await fan(p)).length, 0);
  assert.match(await p.textContent('dialog.sheet .bar h2'), /Pick/); assert.ok(!(await byLetter(p))[k] || !(await byLetter(p))[k].includes(id));
  await p.evaluate(() => document.querySelector('#back').click());
  assert.equal(await now(p), n); assert.ok(!await p.evaluate(id => DA.taken().has(id), id));
});

test('Letting go beside the names, a call, a second finger or a turned phone logs nothing', { skip }, async t => {
  const p = await phone(t); await logging(p); const n = await now(p), at = await letter(p, 'M');
  const clean = async what => { await p.waitForTimeout(60); assert.equal(await now(p), n, what); assert.deepEqual(await p.evaluate(() => [document.querySelectorAll('.fan .plate').length, document.querySelectorAll('.fanned').length, document.querySelectorAll('dialog.sheet[open]').length]), [0, 0, 1], what); };
  const over = async () => { await p.finger.down(...at); await p.waitForTimeout(40); await p.finger.to(...await plate(p, 0)); assert.ok(await p.evaluate(() => document.querySelector('.fan .on'))); };
  await over(); await p.finger.cancel(); await clean('a call comes in');
  await over(); const ends = await p.evaluate(() => { const b = [...document.querySelectorAll('.fan .plate')].map(b => b.getBoundingClientRect()); return [Math.min(...b.map(b => b.top)), Math.max(...b.map(b => b.bottom))]; });
  await p.finger.to(200, ends[0] - 24); assert.ok(!await p.evaluate(() => document.querySelector('.fan .on'))); await p.finger.up(); await clean('above the names');
  await over(); await p.finger.to(200, ends[1] + 24); await p.finger.up(); await clean('below the names');
  await over(); const held = await plate(p, 0); await p.finger.send('touchStart', [held, [180, 300]]); await p.finger.send('touchEnd', [held]); await p.finger.send('touchEnd', []); await clean('a second finger');
  await over(); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(80); await p.finger.up(); await clean('a turned phone'); await p.setViewportSize({ width: 390, height: 844 });
});

test('Let go on a letter and the names wait for a tap, a touch beside them only closes them', { skip }, async t => {
  const p = await phone(t); await logging(p); const n = await now(p), at = await letter(p, 'S');
  await p.finger.down(...at); await p.waitForTimeout(40); await p.finger.up(); assert.ok((await fan(p)).length > 0);
  await p.touchscreen.tap(...await p.evaluate(() => { const b = [...document.querySelectorAll('.list .row')].map(b => b.getBoundingClientRect()), f = [...document.querySelectorAll('.fan .plate')].map(b => b.getBoundingClientRect()), r = b.find(r => r.top > 200 && r.bottom < 800 && !f.some(f => f.top < r.bottom && f.bottom > r.top)); return [120, r.top + r.height / 2]; }));
  await p.waitForTimeout(60); assert.equal(await now(p), n); assert.equal((await fan(p)).length, 0);
  await p.finger.down(...at); await p.waitForTimeout(40); await p.finger.up(); const id = (await fan(p))[2]; await p.touchscreen.tap(...await plate(p, 2)); await p.waitForTimeout(60);
  assert.equal(await now(p), n + 1); assert.ok(await p.evaluate(id => DA.taken().has(id), id));
});

for (const [w, h] of [[320, 560], [375, 553], [844, 390]]) test(`Every letter and every name can be hit at ${w} by ${h}`, { skip }, async t => {
  const p = await phone(t, { w, h }); await logging(p); const by = await byLetter(p), n = await now(p);
  const box = await p.evaluate(() => { const r = document.querySelector('.rail').getBoundingClientRect(), d = document.querySelector('dialog.sheet').getBoundingClientRect(); return [innerWidth - r.right, r.bottom < d.bottom]; });
  assert.ok(box[0] >= 20 && box[1], 'the edge of the screen stays free for going back');
  for (const k of await spoken(p)) {
    await p.finger.down(...await letter(p, k)); await p.waitForTimeout(20); const ids = await fan(p); assert.deepEqual(ids, by[k].slice(0, ids.length), k); assert.ok(ids.length >= Math.min(3, by[k].length), k);
    for (let i = 0; i < ids.length; i++) { const b = await p.evaluate(i => { const b = document.querySelectorAll('.fan .plate')[i].getBoundingClientRect(); return [b.top, b.bottom]; }, i); assert.ok(b[0] > 0 && b[1] < h, `${k} ${i} stands on the screen`); await p.finger.to(...await plate(p, i), 5); assert.equal(await p.evaluate(() => document.querySelector('.fan .on').dataset.id), ids[i], `${k} ${i}`); }
    await p.finger.cancel(); await p.waitForTimeout(10);
  }
  assert.equal(await now(p), n);
});

test('Names that could be mixed up read differently before the finger lifts', { skip }, async t => {
  const p = await phone(t, { w: 320, h: 640 }); await logging(p, 3);
  const text = await p.evaluate(async () => {
    const out = [], rail = document.querySelector('.rail'), b = rail.getBoundingClientRect();
    for (const s of rail.querySelectorAll('span')) {
      const o = { bubbles: true, pointerId: 9, isPrimary: true, clientX: b.right - 10, clientY: b.top + parseFloat(s.style.top) };
      rail.dispatchEvent(new PointerEvent('pointerdown', o));
      for (const c of document.querySelectorAll('.fan .plate')) { const p = DA.byId[c.dataset.id], f = c.querySelector('.fit'), n = c.querySelector('small span'); out.push([p.name, n.textContent + ' ' + f.textContent, f.getBoundingClientRect().right <= f.closest('.plate').getBoundingClientRect().right - 12, n.querySelector('b').getBoundingClientRect().width <= n.clientWidth + 1]); }
      rail.dispatchEvent(new PointerEvent('pointercancel', o));
    }
    return out;
  });
  assert.ok(text.length > 60); assert.equal(new Set(text.map(x => x[1])).size, text.length, 'no two read the same');
  for (const [name, shown, fits, first] of text) { assert.ok(fits && first, `${name} fits`); const end = name.match(/ (Jr\.|Sr\.|I+|IV|V)$/); if (end) assert.ok(shown.endsWith(end[0]), `${name} keeps ${end[0]}`); }
});

test('The letters follow the position, leave while you search, and the list still logs by tap', { skip }, async t => {
  const p = await phone(t); await logging(p); let n = await now(p);
  await p.click('#pQB'); assert.deepEqual((await spoken(p)).join(''), Object.keys(await byLetter(p, 'QB')).sort().join(''));
  await p.fill('dialog.sheet .q', 'a'); assert.ok(!await p.isVisible('.rail')); await p.fill('dialog.sheet .q', ''); assert.ok(await p.isVisible('.rail'));
  await p.waitForTimeout(420); await p.touchscreen.tap(120, 320); await p.waitForTimeout(60); assert.equal(await now(p), ++n, 'a row still takes a tap');
  assert.equal(await p.getAttribute('.rail', 'aria-hidden'), 'true'); await p.waitForTimeout(420); await p.evaluate(() => document.querySelector('#none').click()); assert.equal(await now(p), ++n, 'and so does Player Not Listed');
});

test('The tip for the letters is shown one time', { skip }, async t => {
  const p = await phone(t, { quiet: false }); await logging(p); assert.ok(await p.isVisible('[data-tip=slide]'));
  await p.click('#tip-slide'); assert.equal(await p.locator('[data-tip=slide]').count(), 0); assert.equal(await p.locator('dialog.sheet[open]').count(), 1);
  await p.reload(); await p.waitForSelector('#log'); await p.click('#log'); await p.waitForTimeout(100); assert.ok(await p.isVisible('.rail')); assert.equal(await p.locator('[data-tip=slide]').count(), 0);
});
