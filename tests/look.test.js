// Look ahead on Summary: slide along the coming picks and see who should still be there.
const { test, assert, skip, phone, now } = require('./phone.js');

// A real draft with nobody's turn skipped, up to the given pick, with Summary on the screen and the picks in view.
const ahead = async (p, upto = 40, rules = null) => {
  await p.evaluate(([n, rules]) => { if (rules) DA.change(rules); DA.seed(5); DA.start('real', DA.slot); while (DA.current() < n) DA.myTurn() ? DA.pick((DA.advise(1)[0] || { p: {} }).p.id || '') : DA.auto(); }, [upto, rules]);
  await p.evaluate(() => { const s = document.querySelector('#shut'); if (s && document.querySelector('#live').open) s.click(); document.querySelectorAll('.stamp').forEach(e => e.remove()); }); await show(p);
};
const show = async p => { await p.evaluate(() => { const l = document.querySelector('.look'); if (l) document.querySelector('main').scrollTop += l.getBoundingClientRect().top - 120; }); await p.waitForTimeout(60); };
const spot = (p, pick) => p.evaluate(pick => { const r = document.querySelector('.rule'), b = r.querySelectorAll('i')[picks().indexOf(pick)].getBoundingClientRect(); return [b.left + b.width / 2, r.getBoundingClientRect().top + 30]; function picks() { const n = DA.current(); return DA.order().filter(x => DA.myTurn() ? x > n : x >= n); } }, pick);
const look = p => p.evaluate(() => {
  const r = document.querySelector('.rule'), rows = [...document.querySelectorAll('.drain .plate')];
  return { pick: +r.getAttribute('aria-valuenow'), head: document.querySelector('.top2').textContent, says: document.querySelector('.turn').textContent, me: [...r.querySelectorAll('i')].flatMap((b, i) => b.className === 'me' ? [i] : []), n: r.querySelectorAll('i').length, ids: rows.map(b => b.dataset.act.split(':')[1]), odds: rows.map(b => b.querySelector('.end text').textContent),
    fill: rows.map(b => Math.round((1 + new DOMMatrix(getComputedStyle(b.querySelector('.fill')).transform).m41 / b.clientWidth) * 100)), lens: document.querySelector('.lens').getBoundingClientRect().left + 17, next: DA.myTurn() ? DA.myAfter() : DA.myNext() };
});
const engine = (p, s, pick = s.pick) => p.evaluate(([ids, pick]) => ids.map(id => DA.pct(DA.lasts(DA.byId[id], pick))), [s.ids, pick]);

test('Slide along the coming picks: the odds are the ones of the rest of the app, and the lens settles on your own pick', { skip }, async t => {
  const p = await phone(t); await ahead(p); let s = await look(p); const n = await now(p), home = s.pick;
  assert.equal(home, s.next); assert.equal(s.head, `Estimated chance to reachPick ${home}`); assert.equal(s.says, 'Your next pick'); assert.deepEqual(s.odds, await engine(p, s));
  const mine = await p.evaluate(n => DA.myPicks().filter(x => x >= n), n), far = mine[1] - 4;
  await p.finger.down(...await spot(p, home)); await p.finger.to(...await spot(p, far), 14); s = await look(p);
  assert.equal(s.pick, far); assert.match(s.says, /^Team \d+ picks/); assert.deepEqual(s.odds, await engine(p, s), 'what it shows is what the app would say'); s.fill.forEach((v, i) => assert.ok(Math.abs(v - parseFloat(s.odds[i])) <= 1, 'the plates drain as far as the odds say'));
  await p.finger.to(...await spot(p, n), 14); s = await look(p); assert.equal(s.pick, n); assert.deepEqual(s.odds, await engine(p, s)); assert.match(s.says, /picks now/);
  await p.finger.to(...await spot(p, mine[1] - 2), 14); await p.waitForTimeout(120); await p.finger.up(); await p.waitForTimeout(40); s = await look(p); assert.equal(s.pick, mine[1]); assert.equal(s.says, 'Your pick after that'); assert.equal(await now(p), n, 'looking changes nothing');
  await p.evaluate(() => DA.mark(DA.available()[40].id, 't')); await p.waitForTimeout(60); assert.equal((await look(p)).pick, mine[1], 'it stays there while nobody picks');
  await p.evaluate(() => DA.auto()); await p.waitForTimeout(60); s = await look(p); assert.equal(s.pick, s.next); assert.deepEqual(s.odds, await engine(p, s));
});

test('A scroll, a call or a turned phone puts the lens back, and the keyboard moves it pick by pick', { skip }, async t => {
  const p = await phone(t); await ahead(p); const home = (await look(p)).pick, [x, y] = await spot(p, home);
  await p.finger.down(x, y); await p.finger.to(x + 90, y); assert.notEqual((await look(p)).pick, home); await p.finger.cancel(); await p.waitForTimeout(40); assert.equal((await look(p)).pick, home);
  const top = await p.evaluate(() => document.querySelector('main').scrollTop); await p.finger.down(x, y); await p.finger.to(x + 4, y - 200, 14); await p.finger.up(); await p.waitForTimeout(300); assert.ok(await p.evaluate(() => document.querySelector('main').scrollTop) > top + 60, 'the page still scrolls from here'); assert.equal((await look(p)).pick, home);
  await show(p); await p.finger.down(...await spot(p, home)); await p.finger.to(x + 90, y); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(60); await p.finger.up(); await p.waitForTimeout(40); let s = await look(p); assert.equal(s.pick, home); await p.waitForTimeout(160); assert.ok(Math.abs(s.lens - (await spot(p, home))[0]) < 1.5, 'the lens stands on its bar again');
  await p.focus('#look'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); s = await look(p); assert.equal(s.pick, home + 2); assert.match(await p.getAttribute('#look', 'aria-valuetext'), new RegExp(`^Pick ${home + 2}\\. Team`)); assert.deepEqual(s.odds, await engine(p, s));
  await p.keyboard.press('Home'); assert.equal((await look(p)).pick, await now(p)); await p.keyboard.press('ArrowLeft'); assert.equal((await look(p)).pick, await now(p)); await p.keyboard.press('End'); s = await look(p); assert.equal(s.n - 1, await p.evaluate(x => DA.order().filter(n => n >= DA.current()).indexOf(x), s.pick));
});

test('Every league size, draft position and number of rounds, two picks in a row, keepers and the last picks', { skip }, async t => {
  const p = await phone(t, { w: 320, h: 640 });
  const bad = await p.evaluate(async () => {
    const out = [], wait = () => new Promise(r => setTimeout(r, 0)); let seen = 0, pairs = 0, plain = 0;
    const check = tag => {
      const up = DA.myTurn(), next = up ? DA.myAfter() : DA.myNext(), box = document.querySelector('main .look'), tips = DA.advise(5).slice(up ? 1 : 0), plates = document.querySelectorAll('main .plates .plate');
      if (!next) { if (box) out.push(tag + ' no pick left'); return; }
      if (!tips.length) return;
      const list = DA.order().filter(n => up ? n > DA.current() : n >= DA.current()); if (!box) { plain++; if (list.length > 2) out.push(tag + ' missing'); if (!/Rings show the chance of lasting to pick \d+/.test(document.querySelector('main').textContent)) out.push(tag + ' no note'); return; }
      seen++; const r = box.querySelector('.rule'), b = [...r.querySelectorAll('i')], own = b.flatMap((x, i) => x.className ? [list[i]] : []);
      if (+r.getAttribute('aria-valuenow') !== next || own[0] !== next) out.push(tag + ' starts at ' + r.getAttribute('aria-valuenow') + ' not ' + next);
      if (own.join() !== DA.myPicks().filter(n => list.includes(n)).slice(0, own.length).join()) out.push(tag + ' own ' + own);
      if (own[1] === own[0] + 1) { pairs++; r.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); if (!/Yours too, right after it/.test(box.textContent)) out.push(tag + ' pair'); r.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' })); }
      const gap = b[1].getBoundingClientRect().left - b[0].getBoundingClientRect().left; if (gap < 5) out.push(tag + ' bars ' + gap);
      plates.forEach((x, i) => { const p = DA.byId[x.dataset.act.split(':')[1]]; if (x.querySelector('.end text').textContent !== DA.pct(DA.lasts(p, next))) out.push(tag + ' odds'); });
      const t = box.querySelector('.top2'); if (t.scrollWidth > t.clientWidth) out.push(tag + ' head');
    };
    for (const [teams, bench] of [[6, 1], [8, 5], [10, 6], [12, 6], [14, 7], [16, 12]]) for (const slot of new Set([1, 2, Math.ceil(teams / 2), teams - 1, teams])) {
      DA.change({ teams, slot, lineup: { BN: bench } }); if (slot === 2) { DA.keep(DA.players[3].id, slot, 2); DA.keep(DA.players[9].id, 1, 3); }
      DA.seed(teams + slot); DA.start('real', slot); const stops = new Set([1, 2, teams, teams + 1, 2 * teams, 3 * teams - 1, 5 * teams, DA.total() - teams, DA.total() - 2, DA.total() - 1, DA.total()]);
      for (const _ of DA.order()) {
        if (DA.done()) break;
        if (stops.has(DA.current()) || DA.myTurn() && DA.round(DA.current()) % 4 === 1) { const s = document.querySelector('#shut'); if (s && document.querySelector('#live').open) s.click(); await wait(); check(`${teams} teams, slot ${slot}, pick ${DA.current()}`); }
        const a = DA.myTurn() && DA.advise(1)[0]; DA.myTurn() ? DA.pick(a ? a.p.id : '') : DA.auto(); document.querySelectorAll('.stamp').forEach(e => e.remove());
      }
      DA.end(); DA.keep(DA.players[3].id); DA.keep(DA.players[9].id);
    }
    return { out: out.slice(0, 12), seen, pairs, plain };
  });
  assert.deepEqual(bad.out, []); assert.ok(bad.seen > 150 && bad.pairs > 10 && bad.plain > 3, JSON.stringify(bad));
});

test('It is there on your own turn too, for the others you could take, and a tap still opens a player', { skip }, async t => {
  const p = await phone(t); await ahead(p, 30); assert.ok(await p.evaluate(() => DA.myTurn())); let s = await look(p); assert.equal(s.pick, await p.evaluate(() => DA.myAfter())); assert.deepEqual(s.ids, await p.evaluate(() => DA.advise(5).slice(1).map(a => String(a.p.id)))); assert.deepEqual(s.odds, await engine(p, s));
  await p.evaluate(() => document.querySelector('.drain .plate').scrollIntoView({ block: 'center' })); await p.waitForTimeout(60); await p.touchscreen.tap(...await p.evaluate(() => { const b = document.querySelector('.drain .plate').getBoundingClientRect(); return [b.left + 120, b.top + b.height / 2]; })); await p.waitForSelector('dialog.sheet[open]');
});

test('Look ahead fits low and wide screens, long manager names included', { skip }, async t => {
  for (const [w, h] of [[320, 560], [390, 844], [820, 1180], [1280, 800]]) {
    const p = await phone(t, { w, h }); await ahead(p, 40, { names: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, 'Bartholomew Longes'])) }); await p.finger.down(...await spot(p, 48)); await p.waitForTimeout(40);
    const s = await p.evaluate(() => { const m = document.querySelector('main').getBoundingClientRect(), r = document.querySelector('.rule').getBoundingClientRect(), t = document.querySelector('.turn'), b = [...document.querySelectorAll('.drain .plate')].map(b => b.getBoundingClientRect()); return [document.documentElement.scrollWidth <= innerWidth, r.left >= m.left && r.right <= m.right, t.getBoundingClientRect().height < 30, b.every((x, i) => !i || x.top >= b[i - 1].bottom)]; });
    assert.deepEqual(s, [true, true, true, true], `${w} by ${h}`); await p.finger.up();
  }
});

test('The tip for looking ahead is shown one time', { skip }, async t => {
  const p = await phone(t, { quiet: false }); await ahead(p); await p.waitForTimeout(100); assert.equal((await look(p)).says, 'Slide to look ahead');
  await p.finger.down(...await spot(p, (await look(p)).pick)); await p.waitForTimeout(40); await p.finger.up(); await p.waitForTimeout(40); assert.equal((await look(p)).says, 'Your next pick');
  await p.reload(); await p.waitForSelector('.look'); await show(p); await p.waitForTimeout(100); assert.equal((await look(p)).says, 'Your next pick');
});
