// Slide from a letter onto a name to log a pick.
const { test, assert, skip, phone, now } = require('./phone.js');

// A real draft, picked up to the given pick, then the sheet that logs the next one.
// The team that is up gets its sheet. One that just opened takes no taps at all, which would hide a pick by accident, so wait that out.
const logging = async (p, upto = 30, slot = 6) => { await p.evaluate(([n, slot]) => { DA.seed(3); DA.start('real', slot); while (DA.current() < n || DA.myTurn()) DA.myTurn() ? DA.pick(DA.advise(1)[0].p.id) : DA.auto(); }, [upto, slot]); await p.waitForTimeout(100); await p.evaluate(() => { const s = document.querySelector('#shut'); if (s) s.click(); document.querySelector('#log').click(); }); await p.waitForTimeout(600); };
const letter = (p, k) => p.evaluate(k => { const r = document.querySelector('.rail'), s = [...r.querySelectorAll('span')].find(s => s.textContent === k), b = r.getBoundingClientRect(); return [b.right - 10, b.top + parseFloat(s.style.top)]; }, k);
const plate = (p, i) => p.evaluate(i => { const b = document.querySelectorAll('.fan .plate')[i].getBoundingClientRect(); return [b.left + b.width * 0.7, b.top + b.height / 2]; }, i);
const fan = p => p.evaluate(() => [...document.querySelectorAll('.fan .plate')].map(b => b.dataset.id));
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
  const open = async () => { await p.finger.down(...at); await p.waitForTimeout(40); await p.finger.up(); assert.ok((await fan(p)).length > 0); };
  const beside = () => p.evaluate(() => { const b = [...document.querySelectorAll('.list .row')].map(b => b.getBoundingClientRect()), f = [...document.querySelectorAll('.fan .plate')].map(b => b.getBoundingClientRect()), r = b.find(r => r.top > 200 && r.bottom < 800 && !f.some(f => f.top < r.bottom && f.bottom > r.top)); return [120, r.top + r.height / 2]; });
  for (const hold of [0, 200]) {
    await open(); await p.finger.down(...await beside()); await p.waitForTimeout(hold); await p.finger.up();
    await p.waitForTimeout(60); assert.equal(await now(p), n); assert.equal((await fan(p)).length, 0);
  }
  await open(); await p.mouse.click(...await beside()); await p.waitForTimeout(60); assert.equal(await now(p), n); assert.equal((await fan(p)).length, 0);
  await open(); await p.touchscreen.tap(...await p.evaluate(() => { const b = document.querySelector('dialog.sheet .q').getBoundingClientRect(); return [b.left + 60, b.top + b.height / 2]; })); await p.waitForTimeout(60);
  assert.ok(!await p.evaluate(() => document.activeElement.matches('.q')), 'the keyboard stays away'); assert.equal((await fan(p)).length, 0);
  await open(); const id = (await fan(p))[2]; await p.touchscreen.tap(...await plate(p, 2)); await p.waitForTimeout(60);
  assert.equal(await now(p), n + 1); assert.ok(await p.evaluate(id => DA.taken().has(id), id));
  // The next plain tap in the list counts again.
  await p.waitForTimeout(700); const [row, where] = await p.evaluate(() => { const b = document.querySelector('.list .row[data-id]'), r = b.getBoundingClientRect(); return [b.dataset.id, [r.left + 60, r.top + r.height / 2]]; });
  await p.touchscreen.tap(...where); await p.waitForTimeout(60); assert.equal(await now(p), n + 2); assert.ok(await p.evaluate(id => DA.taken().has(id), row));
});

test('The close button works while the names stand open', { skip }, async t => {
  const p = await phone(t); await logging(p); const n = await now(p);
  await p.finger.down(...await letter(p, 'S')); await p.waitForTimeout(40); await p.finger.up(); assert.ok((await fan(p)).length > 0);
  await p.touchscreen.tap(...await p.evaluate(() => { const r = document.querySelector('dialog.sheet button[data-x]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })); await p.waitForTimeout(500);
  assert.ok(!await p.evaluate(() => document.querySelector('dialog.sheet[open]'))); assert.equal(await now(p), n);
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
