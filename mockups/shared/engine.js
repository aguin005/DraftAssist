// Draft logic shared by every mock. No page styling lives here.
// Needs players.js loaded first.
const DA = (() => {
  const SUFFIX = /\s+(Jr\.|Sr\.|II|III|IV|V)$/;
  const MANAGERS = ['Marco', 'Priya', 'Dev', 'Tasha', 'Owen', 'Lena', 'Rafa', 'June', 'Theo', 'Nadia', 'Cole', 'Imani', 'Wes', 'Bea'];
  const SLOTS = ['QB', 'RB', 'RB', 'WR', 'WR', 'TE', 'FLEX'];
  const POS = ['QB', 'RB', 'WR', 'TE'];
  const ROUNDS = 14;

  // ---------- players ----------
  const seen = {};
  const players = PLAYERS.map((r, i) => {
    const bare = r[0].replace(SUFFIX, '');
    const cut = bare.indexOf(' ');
    seen[r[1]] = (seen[r[1]] || 0) + 1;
    return { id: i, name: r[0], first: bare.slice(0, cut), last: bare.slice(cut + 1), pos: r[1], team: r[2], sd: r[3], best: r[4], worst: r[5], year: r[6], rank: i + 1, val: 10000 * Math.exp(-0.027 * i), posRank: seen[r[1]] };
  });
  // Two players at one position with the same surname get an initial.
  for (const p of players) {
    const twin = players.some(q => q !== p && q.last === p.last && q.pos === p.pos);
    p.short = twin ? p.first[0] + '. ' + p.last : p.last;
  }
  // A new tier starts when value falls well below the top of the current one.
  for (const pos of POS) {
    let tier = 0, top = Infinity, size = 0;
    for (const p of players.filter(q => q.pos === pos).sort((a, b) => a.rank - b.rank)) {
      if (tier === 0 || (p.val < top * 0.72 && size >= 2)) { tier++; top = p.val; size = 0; }
      p.tier = tier; size++;
    }
  }

  // ---------- state ----------
  let s = { teams: 12, slot: 5, picks: [], log: [] };   // log: how many picks each action added
  let key = null;
  const subs = [];
  const save = () => { try { key && localStorage.setItem(key, JSON.stringify({ d: PLAYERS_DATE, ...s })); } catch (e) { /* private mode */ } };
  const emit = () => { save(); subs.forEach(f => f()); };

  // Small seeded generator, so each mock opens on the same draft.
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

  // ---------- draft order ----------
  const total = () => s.teams * ROUNDS;
  const current = () => s.picks.length + 1;
  const done = () => s.picks.length >= total();
  const round = n => Math.ceil(n / s.teams);
  const teamAt = n => { const r = round(n), i = (n - 1) % s.teams; return r % 2 ? i + 1 : s.teams - i; };
  const pickNo = (team, r) => (r - 1) * s.teams + (r % 2 ? team : s.teams - team + 1);
  const myPicks = () => Array.from({ length: ROUNDS }, (_, i) => pickNo(s.slot, i + 1));
  const myTurn = () => !done() && teamAt(current()) === s.slot;
  const myNext = () => myPicks().find(n => n >= current());              // this pick, if you are up
  const myAfter = () => myPicks().find(n => n > (myNext() || 0));         // the one after that
  const untilMe = () => (myNext() || current()) - current();
  const manager = t => t === s.slot ? 'You' : MANAGERS[t - 1];
  const picksOf = t => s.picks.map((id, i) => ({ n: i + 1, p: players[id] })).filter(x => teamAt(x.n) === t);
  const taken = () => new Set(s.picks);
  const available = () => { const t = taken(); return players.filter(p => !t.has(p.id)); };

  // ---------- roster ----------
  const counts = list => { const c = { QB: 0, RB: 0, WR: 0, TE: 0 }; list.forEach(p => c[p.pos]++); return c; };
  function roster(list = picksOf(s.slot).map(x => x.p)) {
    const pool = [...list];
    const out = SLOTS.map(slot => {
      const i = pool.findIndex(p => slot === 'FLEX' ? p.pos !== 'QB' : p.pos === slot);
      return { slot, p: i < 0 ? null : pool.splice(i, 1)[0] };
    });
    while (out.length < ROUNDS) out.push({ slot: 'Bench', p: pool.shift() || null });
    return out;
  }
  // How much another player at this position helps the team you have.
  function need(pos, c) {
    const flex = Math.max(0, c.RB - 2) + Math.max(0, c.WR - 2) + Math.max(0, c.TE - 1);
    const starters = { QB: 1, RB: 2, WR: 2, TE: 1 }[pos];
    if (c[pos] < starters) return { QB: 0.86, TE: 0.92 }[pos] || 1;   // both positions run deeper than one starter needs
    if (pos === 'QB') return c.QB > 1 ? 0.04 : 0.28;
    if (flex < 1) return pos === 'TE' ? 0.7 : 0.94;
    return pos === 'TE' ? 0.25 : Math.max(0.35, 0.82 - 0.08 * (c[pos] - starters));
  }
  function fills(pos, c) {
    const starters = { QB: 1, RB: 2, WR: 2, TE: 1 }[pos];
    if (c[pos] < starters) return starters === 1 ? `Fills your ${pos} spot` : `Fills your ${pos}${c[pos] + 1} spot`;
    if (pos !== 'QB' && Math.max(0, c.RB - 2) + Math.max(0, c.WR - 2) + Math.max(0, c.TE - 1) < 1) return 'Fills your flex spot';
    return `Adds depth at ${pos}`;
  }

  // ---------- chances ----------
  // Chance a player still on the board now lasts to pick n. Expert disagreement widens the curve.
  const spread = p => Math.min(2 + 0.13 * p.rank, Math.max(1.5 + 0.09 * p.rank, p.sd * 0.8)) * 0.6;
  const tail = (p, n) => 1 / (1 + Math.exp((n - 0.5 - p.rank) / spread(p)));
  const lasts = (p, n, from = current()) => n <= from ? 1 : Math.min(1, tail(p, n) / tail(p, from));
  const pct = x => x > 0.985 ? '99%' : x < 0.01 ? '1%' : Math.round(x * 100) + '%';

  // Best value you would expect to find at a position if you wait until pick n.
  function later(pos, n, pool, skip) {
    let miss = 1, ev = 0, likely = null;
    for (const p of pool.filter(q => q.pos === pos && q !== skip).sort((a, b) => b.val - a.val)) {
      const c = lasts(p, n);
      ev += p.val * c * miss; miss *= 1 - c;
      if (!likely && miss < 0.5) likely = p;
      if (miss < 0.01) break;
    }
    return { ev, likely };
  }

  // ---------- advice ----------
  function score(pool, list, next) {
    const c = counts(list), wait = {};
    for (const pos of POS) wait[pos] = next ? later(pos, next, pool) : { ev: 0 };
    return pool.map(p => ({ p, score: need(p.pos, c) * (p.val + 0.9 * Math.max(0, p.val - wait[p.pos].ev)) }))
      .sort((a, b) => b.score - a.score);
  }
  function advise(k = 5) {
    const pool = available(), mine = picksOf(s.slot).map(x => x.p), c = counts(mine);
    const now = myNext(), next = myAfter();
    if (!now) return [];
    // While others pick, a target only counts if it has a fair chance of reaching you.
    const reach = p => now > current() ? lasts(p, now) : 1;
    const ranked = score(pool, mine, next).filter(x => reach(x.p) >= 0.15).map(x => ({ ...x, score: x.score * reach(x.p) ** 0.6 })).sort((a, b) => b.score - a.score);
    return ranked.slice(0, k).map(({ p }) => {
      const l = next ? later(p.pos, next, pool, p) : {};
      return { p, now, next, lasts: next ? lasts(p, next) : 0, wait: l.likely || null, fills: fills(p.pos, c), slide: current() - p.rank };
    });
  }
  // For each pick you have left: who is worth taking and likely to be there.
  function plan(k = 4) {
    const pool = available(), mine = picksOf(s.slot).map(x => x.p), gone = new Set(), out = [];
    const left = myPicks().filter(n => n >= current());
    left.forEach((n, i) => {
      const c = counts(mine), nx = left[i + 1];
      const free = pool.filter(p => !gone.has(p.id));
      const wait = {};
      for (const pos of POS) wait[pos] = nx ? later(pos, nx, free).ev : 0;
      const opts = free.map(p => ({ p, chance: lasts(p, n) }))
        .filter(o => o.chance >= 0.22)
        .map(o => ({ ...o, score: o.chance ** 0.6 * need(o.p.pos, c) * (o.p.val + 0.9 * Math.max(0, o.p.val - wait[o.p.pos])) }))
        .sort((a, b) => b.score - a.score);
      const top = opts.slice(0, k);
      const pos = top[0] && top[0].p.pos;
      out.push({ n, round: round(n), pos, fills: pos ? fills(pos, c) : '', options: top });
      if (top[0]) { gone.add(top[0].p.id); mine.push(top[0].p); }
    });
    return out;
  }
  // Several picks at one position in a short stretch.
  function run() {
    const last = s.picks.slice(-8).map(id => players[id]);
    if (last.length < 6) return null;
    const c = counts(last), pos = POS.slice().sort((a, b) => c[b] - c[a])[0];
    return c[pos] >= 4 ? { pos, n: c[pos], of: last.length } : null;
  }

  // ---------- other managers ----------
  function autoPick() {
    const t = teamAt(current()), c = counts(picksOf(t).map(x => x.p)), r = round(current());
    const ok = available().filter(p => !(p.pos === 'QB' && c.QB >= (r > 9 ? 2 : 1)) && !(p.pos === 'TE' && c.TE >= (r > 9 ? 2 : 1))).slice(0, 9);
    const w = ok.map((p, i) => Math.exp(-i / 1.9) * (c[p.pos] === 0 && r > 3 ? 1.6 : 1));
    let x = rnd() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < w.length - 1 && (x -= w[i]) > 0) i++;
    return ok[i];
  }
  const add = id => { if (!done() && !s.picks.includes(id)) s.picks.push(id); };

  return {
    players, POS, ROUNDS, SLOTS,
    get teams() { return s.teams; }, get slot() { return s.slot; }, get picks() { return s.picks; },
    total, current, done, round, teamAt, pickNo, myPicks, myTurn, myNext, myAfter, untilMe, manager, picksOf, taken, available,
    roster, counts, need, lasts, pct, later, advise, plan, run,
    on(f) { subs.push(f); },
    pick(id) { const n = s.picks.length; add(id); if (s.picks.length > n) s.log.push(1); emit(); },
    // Fills in the other managers' picks until you are up.
    skip() { const n = s.picks.length; while (!done() && !myTurn()) add(autoPick().id); if (s.picks.length > n) s.log.push(s.picks.length - n); emit(); },
    // Takes back the last action: one pick, or a whole skipped stretch.
    undo() { s.picks.length -= Math.min(s.picks.length, s.log.pop() || 1); emit(); },
    setup(teams, slot) { s = { teams, slot: Math.min(slot, teams), picks: [], log: [] }; emit(); },
    // Opens a mock: restores the last visit, or starts part way through a sample draft.
    open(name, startRound = 1) {
      key = 'draftassist-mock-' + name;
      try {
        const o = JSON.parse(localStorage.getItem(key));
        if (o && o.d === PLAYERS_DATE && Array.isArray(o.picks)) { s = { teams: o.teams, slot: o.slot, picks: o.picks, log: o.log || [] }; return emit(); }
      } catch (e) { /* start fresh */ }
      const stop = startRound > 1 ? pickNo(s.slot, startRound) : 1;
      while (current() < stop) { s.log.push(1); add(myTurn() ? advise(1)[0].p.id : autoPick().id); }
      emit();
    }
  };
})();
