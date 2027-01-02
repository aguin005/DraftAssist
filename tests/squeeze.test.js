// Pull the player up in Live and compare the suggestions in one stack.
const { test, assert, skip, phone, now } = require('./phone.js');

// Your turn in a real draft, with Live open.
const myTurn = async (p, upto = 25, more = '') => { await p.evaluate(([n, more]) => { DA.seed(7); DA.start('real', 6); while (DA.current() < n || !DA.myTurn()) DA.myTurn() ? DA.pick(DA.advise(1)[0].p.id) : DA.auto(); if (more) (0, eval)(more); }, [upto, more]); await p.waitForTimeout(850); await p.evaluate(() => document.querySelectorAll('.stamp').forEach(e => e.remove())); };
const live = p => p.evaluate(() => {
  const w = document.querySelector('#live .swipe'), b = document.querySelector('#ldraft'), sq = [...document.querySelectorAll('.sq')], box = w.getBoundingClientRect(), page = Math.round(w.scrollLeft / w.clientWidth);
  return { stack: document.querySelector('#lall').getAttribute('aria-pressed') === 'true', page, draft: +b.dataset.act.split(':')[1] || b.dataset.act.split(':')[1], says: b.textContent.trim(), ids: DA.advise(5).map(a => String(a.p.id)), last: DA.advise(5).map(a => a.p.last), on: sq.findIndex(b => b.classList.contains('on')), n: sq.length,
    inside: sq.every(b => { const r = b.getBoundingClientRect(); return r.top >= box.top && r.bottom <= box.bottom && r.left >= 0 && r.right <= innerWidth; }), seen: [...document.querySelectorAll('.one')][page].querySelector('.fit').style.visibility !== 'hidden', fades: [...document.querySelectorAll('.one .facts')].every(f => f.style.opacity === ''), current: DA.current() };
});
const pull = async (p, part = 1) => { const [x, y, d] = await p.evaluate(() => { const r = document.querySelector('.swipe').getBoundingClientRect(); return [r.left + r.width * 0.6, r.top + r.height * 0.8, Math.max(130, Math.min(240, r.height * 0.42))]; }); await p.finger.down(x, y); await p.finger.to(x, y - d * part - 7, 10); };
const square = (p, i) => p.evaluate(i => { const b = document.querySelectorAll('.sq')[i].getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, i);

test('Pull the player up: the suggestions fold into a stack, a tap opens one, and the Draft button names and drafts the marked one', { skip }, async t => {
  const p = await phone(t); await myTurn(p); const n = await now(p);
  await pull(p); await p.finger.up(); let s = await live(p);
  assert.ok(s.stack && s.inside); assert.equal(s.n, 5); assert.equal(s.on, 0); assert.equal(s.says, 'Draft ' + s.last[0]); assert.equal(s.current, n);
  await p.waitForTimeout(350); await p.touchscreen.tap(...await square(p, 3)); await p.waitForTimeout(60); s = await live(p);
  assert.ok(!s.stack && s.seen && s.fades); assert.equal(s.page, 3); assert.equal(String(s.draft), s.ids[3]); assert.equal(s.says, 'Draft');
  await pull(p); await p.finger.up(); s = await live(p); assert.ok(s.stack); assert.equal(s.on, 3); assert.equal(s.says, 'Draft ' + s.last[3]);
  await p.touchscreen.tap(...await p.evaluate(() => { const b = document.querySelector('#ldraft').getBoundingClientRect(); return [b.left + b.width / 2, b.top + 40]; })); await p.waitForTimeout(60);
  assert.equal(await now(p), n + 1); assert.ok(await p.evaluate(id => DA.stats().mine.some(x => x.p && String(x.p.id) === id), s.ids[3]));
  await p.evaluate(() => DA.undo()); await p.waitForTimeout(60); s = await live(p); assert.equal(s.current, n); assert.ok(!s.stack);
});

test('A short pull, a call or a turned phone folds nothing, and the swipe between players still works', { skip }, async t => {
  const p = await phone(t); await myTurn(p); const n = await now(p);
  const card = async what => { await p.waitForTimeout(60); const s = await live(p); assert.ok(!s.stack && s.seen && s.fades, what); assert.equal(s.says, 'Draft', what); assert.equal(s.current, n, what); };
  await pull(p, 0.25); await p.waitForTimeout(120); await p.finger.up(); await card('a short pull');
  await pull(p, 0.9); assert.ok((await live(p)).stack); await p.finger.cancel(); await card('a call comes in');
  await pull(p, 0.9); const [x, y] = [200, 300]; await p.finger.to(x, y + 330); await p.waitForTimeout(120); await p.finger.up(); await card('turned around halfway');
  await pull(p, 0.9); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(260); await p.finger.up(); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(260); await card('a turned phone');
  await pull(p); await p.finger.up(); await p.setViewportSize({ width: 360, height: 700 }); await p.waitForTimeout(260); const s = await live(p); assert.ok(s.stack && s.inside, 'the stack fits the new size'); await p.evaluate(() => document.querySelector('#lall').click());
  await p.finger.down(300, 300); await p.finger.to(60, 306, 10); await p.finger.up(); await p.waitForTimeout(700); assert.equal((await live(p)).page, 1); assert.equal(String((await live(p)).draft), (await live(p)).ids[1]);
  await p.finger.down(8, 400); await p.finger.to(8, 150); await p.finger.up(); assert.ok(!(await live(p)).stack, 'the edge of the screen belongs to going back');
});

test('Two fingers squeeze it too, and a plate pulled down opens its player', { skip }, async t => {
  const p = await phone(t); await myTurn(p); const two = async (a, b) => { await p.finger.send('touchStart', [[195, 400 - a / 2], [195, 400 + a / 2]]); for (let i = 1; i <= 8; i++) { const g = a + (b - a) * i / 8; await p.finger.send('touchMove', [[195, 400 - g / 2], [195, 400 + g / 2]]); await p.waitForTimeout(8); } await p.waitForTimeout(24); await p.finger.send('touchEnd', []); await p.waitForTimeout(40); };
  await two(300, 100); assert.ok((await live(p)).stack); await two(80, 300); let s = await live(p); assert.ok(!s.stack && s.seen && s.fades);
  await pull(p); await p.finger.up(); const [x, y] = await square(p, 1); await p.finger.down(x, y); await p.finger.to(x, y + 220); await p.finger.up(); await p.waitForTimeout(40); s = await live(p); assert.ok(!s.stack && s.seen); assert.equal(s.page, 1);
});

test('The stack opens from its button and with the keyboard', { skip }, async t => {
  const p = await phone(t); await myTurn(p); const all = await p.evaluate(() => document.querySelector('#lall').getAttribute('aria-label')); assert.equal(all, 'Compare all 5');
  await p.focus('#lall'); await p.keyboard.press('Enter'); assert.ok((await live(p)).stack); assert.ok(await p.evaluate(() => document.querySelector('.swipe').inert));
  assert.match(await p.getAttribute('.sq >> nth=2', 'aria-label'), /chance of lasting to pick \d+/);
  await p.focus('.sq >> nth=2'); await p.keyboard.press('Enter'); const s = await live(p); assert.ok(!s.stack && s.seen); assert.equal(s.page, 2); assert.equal(await p.evaluate(() => document.activeElement.id), 'lall'); assert.ok(!await p.evaluate(() => document.querySelector('.swipe').inert));
});

test('Fewer suggestions, the last pick and a player who is gone meanwhile leave a correct stack', { skip }, async t => {
  const p = await phone(t); await p.evaluate(() => { LESS = { n: 5, gone: null }; const a = DA.advise; DA.advise = k => a(k).filter(x => x.p.id !== LESS.gone).slice(0, LESS.n); });
  await myTurn(p); await pull(p); await p.finger.up(); let s = await live(p); assert.ok(s.stack);
  await p.evaluate(id => { LESS.gone = id; DA.change({}); }, s.ids[2]); await p.waitForTimeout(60); let z = await live(p);
  assert.ok(z.stack && z.inside, 'still a stack'); assert.equal(z.n, 4); assert.deepEqual(z.ids, s.ids.filter((x, i) => i !== 2)); assert.equal(z.says, 'Draft ' + z.last[z.on]); assert.equal(String(z.draft), z.ids[z.on]);
  for (const n of [3, 2]) { await p.evaluate(n => { LESS.n = n; DA.change({}); }, n); await p.waitForTimeout(60); z = await live(p); assert.ok(z.stack && z.inside); assert.equal(z.n, n); }
  await p.evaluate(() => { LESS.n = 1; DA.change({}); }); await p.waitForTimeout(60); assert.equal(await p.locator('#lall').count(), 0); assert.ok(!await p.locator('.deck').count()); await pull(p); await p.finger.up(); assert.equal(await p.textContent('#ldraft'), 'Draft');
  await p.evaluate(() => { LESS = { n: 5 }; while (DA.myAfter() || !DA.myTurn()) DA.myTurn() ? DA.pick(DA.advise(1)[0].p.id) : DA.auto(); document.querySelectorAll('.stamp').forEach(e => e.remove()); }); await p.waitForTimeout(100);
  await pull(p); await p.finger.up(); z = await live(p); assert.ok(z.stack && z.inside); assert.equal(await p.locator('.sq .end svg').count(), 0); assert.equal(await p.textContent('.cap'), 'Your last pick');
});

for (const [w, h] of [[320, 560], [375, 553], [320, 640], [390, 844], [820, 1180]]) test(`Every line of a card can be read at ${w} by ${h}, and the stack fits`, { skip }, async t => {
  const p = await phone(t, { w, h }); await p.evaluate(() => { DA.players.slice(10, 200).filter((p, i) => i % 4 === 0).forEach(p => DA.mark(p.id, 't')); DA.seed(11); DA.start('real', 6); });
  for (const n of [20, 50, 95, 145]) {
    await p.evaluate(n => { while (DA.current() < n || !DA.myTurn()) DA.myTurn() ? DA.pick(DA.advise(1)[0].p.id) : DA.auto(); document.querySelectorAll('.stamp').forEach(e => e.remove()); }, n); await p.waitForTimeout(80);
    assert.deepEqual(await p.evaluate(() => { const box = document.querySelector('.swipe').getBoundingClientRect(); return [...document.querySelectorAll('.one')].filter(o => o.scrollHeight > o.clientHeight || o.querySelector('.wait').getBoundingClientRect().bottom > box.bottom + 1).map(o => o.innerText); }), []);
    await pull(p); await p.finger.up(); const s = await live(p); assert.ok(s.stack && s.inside); assert.ok(await p.evaluate(() => [...document.querySelectorAll('.sq')].every(b => { const r = b.getBoundingClientRect(), f = b.querySelector('.fit').getBoundingClientRect(), e = b.querySelector('.end').getBoundingClientRect(), a = b.querySelector('small').getBoundingClientRect(); return f.right <= (e.width ? e.left : r.right) && f.bottom <= r.bottom + 3 && a.top >= r.top; })), 'the names fit their plates');
  }
});

test('The tip for the stack is shown one time', { skip }, async t => {
  const p = await phone(t, { quiet: false }); await myTurn(p); assert.ok(await p.isVisible('.dots .say'));
  await pull(p); await p.finger.up(); assert.ok(!await p.isVisible('.dots .say')); await p.evaluate(() => document.querySelector('#lall').click()); assert.ok(!await p.isVisible('.dots .say')); assert.ok(await p.isVisible('#dot1'));
  await p.reload(); await p.waitForSelector('#open'); await p.evaluate(() => document.querySelector('#open').click()); await p.waitForTimeout(100); assert.equal(await p.locator('.dots .say').count(), 0);
});
