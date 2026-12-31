// node --test "tests/*.test.js"
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
// The phone's storage, so a test can close the app and open it again.
const phone = {};
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => phone[k] ?? null, setItem: (k, v) => { phone[k] = v; } } });
const DA = require('../app/engine.js');
// A fixed snapshot, so a change in the news never breaks these. The last test uses today's numbers.
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const data = read('players.fixture.json');
DA.load(data);

const LINEUP = { QB: 1, RB: 2, WR: 2, TE: 1, FLEX: 1, SF: 0, K: 1, DEF: 1, BN: 6 };
const fresh = (rules = {}) => { DA.wipe(); DA.seed(7); DA.change({ ...rules, lineup: { ...LINEUP, ...rules.lineup } }); };
function play() {
  DA.start('mock');
  for (let i = 0; i < 80 && !DA.done(); i++) DA.myTurn() ? DA.pick(DA.advise(1)[0].p.id) : DA.skip();
}
const names = list => list.map(p => p.name);

const LEAGUES = {
  '12 teams, PPR': {}, '8 teams, first pick, standard': { teams: 8, slot: 1, ppr: 0 }, '14 teams, last pick, half PPR': { teams: 14, slot: 14, ppr: 0.5 },
  'superflex, 6 point passing': { slot: 3, passTd: 6, lineup: { SF: 1 } }, 'two quarterbacks, tight end bonus': { teams: 10, slot: 9, tePrem: 0.5, lineup: { QB: 2, BN: 5 } },
  'no kicker or defense, three receivers': { lineup: { WR: 3, FLEX: 2, K: 0, DEF: 0 } }, 'no tight end spot': { lineup: { TE: 0, FLEX: 2 } }
};
for (const [name, rules] of Object.entries(LEAGUES)) test('full draft: ' + name, () => {
  fresh(rules); play();
  assert.ok(DA.done());
  assert.equal(DA.made().length, DA.total());
  assert.equal(new Set(DA.made()).size, DA.total(), 'nobody is drafted twice');
  for (let t = 1; t <= DA.teams; t++) {
    const st = DA.stats(t);
    assert.equal(st.mine.length, DA.rounds());
    assert.equal(st.starters, st.spots, DA.manager(t) + ' has a hole in the lineup');
  }
  const r = DA.report();
  assert.equal(r.picks.length, DA.rounds());
  assert.ok(Number.isFinite(r.rings.value) && r.rings.value > 0.8, 'value ' + r.rings.value);
  assert.ok(!/undefined|NaN/.test(JSON.stringify(r)));
  assert.equal(DA.history.length, 1);
  DA.undo(); assert.equal(DA.history.length, 0, 'undo takes the report back');
});

test('kickers and defenses wait for the last rounds', () => {
  fresh(); play();
  for (const x of DA.picksOf(DA.slot)) if (['K', 'DEF'].includes(x.p.pos)) assert.ok(DA.round(x.n) >= DA.rounds() - 1);
});

test('scoring moves the right positions', () => {
  fresh(); const at = n => DA.players.find(p => p.name === n).rank;
  // Six points for passing scores helps the quarterbacks who throw the most of them, not the runners.
  const qbs = DA.players.filter(p => p.pos === 'QB' && p.stat && p.stat[0] > 9).slice(0, 14).sort((a, b) => b.stat[3] / b.stat[0] - a.stat[3] / a.stat[0]);
  const qb = DA.players.filter(p => p.pos === 'QB').slice(0, 5).map(p => p.name), te = DA.players.find(p => p.pos === 'TE').name;
  const avg = () => qb.reduce((a, n) => a + at(n), 0) / 5, most = qbs[0].name, least = qbs[qbs.length - 1].name, m0 = at(most), l0 = at(least), te0 = at(te), qb4 = avg();
  DA.change({ passTd: 6 }); assert.ok(at(most) < m0, most + ' rises'); assert.ok(at(least) > l0, least + ' falls');
  DA.change({ passTd: 4, tePrem: 1 }); assert.ok(at(te) <= te0, 'tight end bonus lifts the top tight end');
  DA.change({ tePrem: 0, lineup: { SF: 1 } }); assert.ok(avg() < qb4 - 15, 'superflex lifts quarterbacks a lot');
});

test('targets rise and avoided players disappear', () => {
  fresh(); DA.start('real');
  const list = DA.advise(6), a = list[0].p, t = list[3].p;
  DA.mark(a.id, 'a'); assert.ok(!DA.advise(6).some(x => x.p.id === a.id));
  assert.ok(!DA.plan().some(r => r.options.some(o => o.p.id === a.id)));
  const before = DA.advise(6).findIndex(x => x.p.id === t.id); DA.mark(t.id, 't');
  assert.ok(DA.advise(6).findIndex(x => x.p.id === t.id) <= before);
  DA.mark(a.id, 'a'); assert.equal(DA.marks[a.id], undefined, 'the same mark twice clears it');
});

test('keepers fill their round and leave the board', () => {
  fresh({ slot: 6 }); const [x, y] = [DA.players[4], DA.players[20]];
  DA.keep(x.id, 6, 5); DA.keep(y.id, 1, 1); DA.start('mock');
  assert.equal(DA.current(), 2, 'the first pick is a keeper');
  assert.ok(!DA.available().includes(DA.byId[x.id]));
  assert.ok(!DA.myPicks().includes(DA.pickNo(6, 5)));
  for (let i = 0; i < 80 && !DA.done(); i++) DA.myTurn() ? DA.pick(DA.advise(1)[0].p.id) : DA.skip();
  assert.equal(DA.made().length, DA.total() - 2);
  assert.equal(DA.stats().mine.length, DA.rounds());
  assert.equal(DA.picksOf(6).find(p => p.kept).p.id, x.id);
});

test('odds fall with every pick and react to what rivals need', () => {
  fresh({ slot: 1 }); DA.start('real');
  const p = DA.players.find(q => q.cost > 15);
  let last = 1; for (let n = 2; n < 60; n++) { const v = DA.lasts(p, n); assert.ok(v <= last + 1e-9 && v >= 0); last = v; }
  // Everyone after you already has a quarterback: quarterbacks should last longer than when nobody does.
  const qbs = DA.available().filter(q => q.pos === 'QB'), rest = DA.available().filter(q => q.pos !== 'QB').sort((a, b) => a.cost - b.cost);
  const run = first => { DA.start('real'); for (let i = 0; i < 24; i++) DA.pick((first(DA.teamAt(DA.current()), DA.round(DA.current())) ? qbs : rest).find(q => !DA.taken().has(q.id)).id); const q = DA.byId[DA.available().filter(z => z.pos === 'QB' && z.cost > 26)[0].id]; return [q, DA.lasts(q, 48)]; };
  const [q1, full] = run((t, r) => t !== 1 && r === 1);
  DA.start('real'); for (let i = 0; i < 24; i++) DA.pick(rest.concat(qbs).find(q => !DA.taken().has(q.id) && q.id !== q1.id).id);
  assert.ok(full > DA.lasts(q1, 48), `${full} against ${DA.lasts(q1, 48)}`);
});

test('alerts: runs, tiers and targets', () => {
  fresh({ slot: 12 }); DA.start('real');
  const wr = DA.players.filter(p => p.pos === 'WR').slice(0, 8);
  wr.forEach(p => DA.pick(p.id));
  assert.ok(DA.alerts().some(a => a.kind === 'run' && a.pos === 'WR'));
  const t = DA.available().sort((a, b) => a.cost - b.cost)[0]; DA.mark(t.id, 't');
  assert.ok(DA.alerts().some(a => a.kind === 'target' && a.p.id === t.id));
  let tier = false; fresh(); DA.start('mock');
  while (!DA.done()) { tier = tier || DA.alerts().some(a => a.kind === 'tier'); DA.myTurn() ? DA.pick(DA.advise(1)[0].p.id) : DA.auto(); }
  assert.ok(tier, 'a draft has at least one tier alert');
});

test('a finished report survives later rule changes', () => {
  fresh({ slot: 2 }); play(); const was = JSON.stringify(DA.history[0]);
  DA.change({ slot: 9, ppr: 0 }); assert.equal(JSON.stringify(DA.history[0]), was);
  DA.start('mock', 5); assert.equal(DA.slot, 5); assert.equal(DA.history.length, 1);
});

test('price gaps compare your site with the others', () => {
  fresh(); const g = DA.gaps();
  assert.ok(g.length > 5);
  for (const p of g) { assert.equal(p.gap, p.site - p.rest); assert.ok(p.gap >= 4); }
  DA.change({ site: 'other' }); assert.equal(DA.gaps().length, 0, 'no gaps without a price list for your site');
});

test('clubs: every club shows its eight starters, and a taken player stays in his spot', () => {
  fresh({});
  const list = DA.clubs();
  assert.equal(list.length, new Set(list.map(c => c.team)).size);
  assert.ok(!list.some(c => c.team === 'FA'), 'free agents are not a club');
  assert.deepEqual(list[0].line.map(x => x.slot), ['QB1', 'WR1', 'WR2', 'TE', 'RB1', 'RB2', 'K', 'DEF']);
  for (const c of list) {
    const [one, two] = ['RB1', 'RB2'].map(k => c.line.find(x => x.slot === k).p);
    if (one && two) assert.ok(one.rank < two.rank, 'the first running back ranks higher');
    for (const x of c.line) if (x.p) assert.equal(x.p.team, c.team);
  }
  const p = DA.players[0], where = () => DA.clubs().find(c => c.team === p.team).line.findIndex(x => x.p && x.p.id === p.id), before = where();
  DA.start('real', 1); DA.pick(p.id);
  assert.ok(DA.taken().has(p.id)); assert.equal(where(), before);
});

test('logging: unlisted players, undo and changes during a draft', () => {
  fresh({ slot: 4 }); DA.start('real');
  DA.pick(DA.players[0].id); DA.pick(''); DA.pick(DA.players[0].id);
  assert.equal(DA.made().length, 2, 'a drafted player cannot be drafted again');
  assert.equal(DA.current(), 3); DA.undo(); assert.equal(DA.current(), 2);
  DA.change({ slot: 2 }); assert.ok(DA.myTurn(), 'draft position can be corrected mid-draft');
  DA.pick(DA.players[1].id); assert.equal(DA.stats().mine[0].p.id, DA.players[1].id);
});

test('a new season keeps the league, the lists and past reports, and starts with a clean draft', () => {
  fresh({ teams: 10, slot: 3 });
  const [star, , , target] = DA.players;
  DA.keep(star.id, 3, 2); DA.mark(target.id, 't'); play();
  assert.ok(DA.done()); const report = JSON.stringify(DA.history[0]);
  // The keeper leaves the player list during the season: the draft and its report stand.
  const later = { ...data, players: data.players.filter(p => p.id !== star.id) };
  DA.load(later);
  assert.ok(DA.done(), 'the draft stays complete'); assert.equal(JSON.stringify(DA.history[0]), report);
  DA.load({ ...later, season: data.season + 1 });
  assert.equal(DA.draft, null); assert.equal(DA.rules.keepers.length, 0);
  assert.equal(DA.teams, 10); assert.equal(DA.slot, 3); assert.equal(DA.marks[target.id], 't');
  assert.equal(DA.history.length, 1); assert.equal(JSON.stringify(DA.history[0]), report);
  play(); assert.ok(DA.done()); assert.equal(DA.history.length, 2);
  DA.load(data);
});

test('a finished report survives another league size and new keepers', () => {
  for (const later of [() => DA.change({ teams: 10 }), () => DA.change({ teams: 14 }), () => DA.change({ lineup: { BN: 5 } }), () => DA.keep(DA.available()[0].id, 3, 2)]) {
    fresh(); play(); const was = JSON.stringify(DA.history[0]); later();
    assert.equal(DA.history.length, 1); assert.equal(JSON.stringify(DA.history[0]), was);
    assert.equal(DA.draft, null, 'the finished draft makes way for the next one');
  }
  fresh(); play(); DA.change({ lineup: { BN: 7 } });
  assert.ok(DA.draft && !DA.done(), 'a draft that turns out to be longer goes on');
});

test('a running draft never loses picks to a smaller league', () => {
  const take = n => { fresh(); DA.start('real'); while (DA.made().length < n) DA.pick(DA.myTurn() ? DA.advise(1)[0].p.id : DA.available()[0].id); };
  take(175); const was = DA.made().join();
  DA.change({ lineup: { BN: 5 } }); assert.equal(DA.made().join(), was); assert.equal(DA.rounds(), 15);
  DA.change({ teams: 11 }); assert.equal(DA.made().join(), was); assert.equal(DA.teams, 12); assert.equal(DA.history.length, 0);
  take(165); DA.change({ teams: 11 }); assert.ok(!DA.done(), 'a smaller league does not end the draft'); assert.equal(DA.teams, 12);
});

test('a keeper added or removed during a draft leaves everyone else where he was drafted', () => {
  const squads = () => [2, 5, 9, 12].map(t => DA.picksOf(t).map(x => x.p && x.p.id).join()).join('/');
  fresh(); DA.start('real'); for (let i = 0; i < 40; i++) DA.pick(DA.available()[0].id);
  const was = squads(), up = DA.current(), k = DA.available()[5], first = DA.made()[0], free = id => DA.available().some(p => p.id === id);
  DA.keep(k.id, 1, 1); assert.equal(squads(), was); assert.equal(DA.current(), up);
  assert.equal(DA.picksOf(1)[0].p.id, k.id); assert.ok(free(first), 'the player he replaces is free again');
  DA.keep(k.id); assert.equal(squads(), was); assert.equal(DA.current(), up);
  assert.ok(free(k.id)); assert.equal(DA.picksOf(1)[0].p, null);
  DA.undo(); assert.equal(DA.current(), up - 1);
});

test('keepers come back when you step back to the old number of teams or rounds', () => {
  fresh(); const id = DA.players[30].id; DA.keep(id, 12, 15);
  DA.change({ lineup: { BN: 5 } }); assert.equal(DA.keepers.length, 0); assert.ok(!DA.taken().has(id));
  DA.change({ lineup: { BN: 6 } }); assert.equal(DA.keepers.length, 1); assert.ok(DA.taken().has(id));
  DA.change({ teams: 11 }); DA.change({ teams: 12 }); assert.equal(DA.keepers.length, 1);
});

test('search finds a name with a curly apostrophe, without its periods and with accents', () => {
  for (const [name, typed] of [["Ja'Marr Chase", 'Ja\u2019Marr'], ["Ja'Marr Chase", 'jamarr c'], ['A.J. Brown', 'AJ Brown '], ['Amon-Ra St. Brown', 'amon ra st brown'], ['José Núñez', 'jose nunez'], ['Jose Nunez', 'José']])
    assert.ok(DA.plain(name).includes(DA.plain(typed)), typed);
  assert.ok(!DA.plain('A.J. Brown').includes(DA.plain('CJ'))); assert.equal(DA.plain(' '), '');
});

test('no quarterback is suggested in a league without a spot for one', () => {
  fresh({ lineup: { QB: 0 } }); play();
  assert.ok(!DA.picksOf(DA.slot).some(x => x.p.pos === 'QB'));
});

test('the biggest league runs out of players and still finishes', () => {
  fresh({ teams: 16, lineup: { QB: 2, RB: 3, WR: 4, TE: 2, FLEX: 3, SF: 1, BN: 12 } }); DA.start('mock');
  for (let i = 0; i < 900 && !DA.done(); i++) DA.myTurn() ? DA.pick((DA.advise(1)[0] || { p: { id: '' } }).p.id) : DA.skip();
  assert.ok(DA.done()); assert.equal(DA.available().length, 0); assert.equal(DA.history.length, 1);
});

test('old or damaged saved data never keeps the app from opening', () => {
  const good = { set: true, teams: 10, slot: 3, names: { 1: 'Rival' } };
  for (const bad of [{ draft: {} }, { draft: { id: 'a', kind: 'real', picks: [data.players[0].id] } }, { history: [null, {}] }, { history: {} }, { marks: 5 }, { marks: null },
    { rules: { ...good, keepers: null } }, { rules: { ...good, names: null } }, { rules: { ...good, keepers: [null, {}] } }, { rules: { ...good, slot: 40, ppr: 3, passTd: null, site: 'gone', lineup: { QB: -1, RB: 'x', BN: 0 } } }, { rules: { ...good, lineup: null } }]) {
    phone.draftassist = JSON.stringify({ rules: good, ...bad });
    DA.load(data);
    const at = JSON.stringify(bad);
    assert.equal(DA.teams, 10, at); assert.ok(DA.slot >= 1 && DA.slot <= 10, at);
    assert.ok(DA.advise(3).length === 3 && DA.plan().length, at); assert.doesNotMatch(DA.format(), /undefined/, at);
    if (DA.draft) { DA.pick(DA.available()[0].id); assert.equal(DA.made().length, 2); DA.undo(); assert.equal(DA.made().length, 1); }
  }
  phone.draftassist = '{"rules'; DA.load(data); assert.ok(DA.advise(3).length);
});

test("today's numbers load and carry a full draft", () => {
  DA.load(read('../data/players.json'));
  assert.equal(DA.clubs().length, 32);
  for (const rules of [{}, { teams: 14, slot: 1, ppr: 0.5, lineup: { SF: 1 } }]) {
    fresh(rules); play();
    assert.ok(DA.done());
    for (let t = 1; t <= DA.teams; t++) assert.equal(DA.stats(t).starters, DA.stats(t).spots);
  }
});
