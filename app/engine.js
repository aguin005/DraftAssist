// The draft brain: rankings, odds, advice, rivals and the report. No page code lives here.
// DA.load(data) first, with the contents of data/players.json.
const DA = (() => {
  const POS = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'], SKILL = POS.slice(0, 4);
  const SITES = { sleeper: 'Sleeper', espn: 'ESPN', ffc: 'Fantasy Football Calculator', other: 'Another Site' };
  const SPOTS = ['QB', 'RB', 'WR', 'TE', 'FLEX', 'SF', 'K', 'DEF'];
  const RULES = () => ({ set: false, teams: 12, slot: 6, site: 'sleeper', ppr: 1, passTd: 4, tePrem: 0, lineup: { QB: 1, RB: 2, WR: 2, TE: 1, FLEX: 1, SF: 0, K: 1, DEF: 1, BN: 6 }, keepers: [], names: {} });
  const KEY = 'draftassist';
  // Text as people search for it. Phones type curly apostrophes and nobody types the periods, so "AJ Brown", "Jamarr" and "St Brown" all find their man.
  const plain = t => t.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f'\u2018\u2019`.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  let data = { season: 0, sources: {}, players: [] };
  let s = { rules: RULES(), marks: {}, draft: null, history: [] };
  let players = [], byId = {}, curve = [], memo = {};
  const subs = [];
  let store = null;
  try { store = globalThis.localStorage; } catch (e) { /* the browser blocks saved data */ }
  const save = () => { try { store && store.setItem(KEY, JSON.stringify({ ...s, season: data.season })); } catch (e) { /* private mode */ } };
  const emit = () => { memo = {}; archive(); save(); subs.forEach(f => f()); };
  const cached = (k, f) => k in memo ? memo[k] : (memo[k] = f());

  let seed = Date.now() % 4294967296;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

  // Saved data can be old, half written or damaged. What still makes sense is kept, the rest starts fresh, so the app always opens.
  function mend(o) {
    const r = RULES(), is = x => !!x && typeof x === 'object' && !Array.isArray(x), was = is(o.rules) ? o.rules : {}, d = o.draft;
    const num = (x, a, b, or) => Number.isInteger(x) && x >= a && x <= b ? x : or, one = (x, list, or) => list.includes(x) ? x : or;
    const rules = { ...r, ...was, teams: num(was.teams, 2, 32, r.teams), site: one(was.site, Object.keys(SITES), r.site), ppr: one(was.ppr, [0, 0.5, 1], r.ppr), passTd: one(was.passTd, [4, 6], r.passTd), tePrem: one(was.tePrem, [0, 0.5, 1], r.tePrem) };
    rules.slot = num(was.slot, 1, rules.teams, Math.min(r.slot, rules.teams));
    rules.lineup = Object.fromEntries(Object.entries(r.lineup).map(([k, v]) => [k, num(is(was.lineup) ? was.lineup[k] : v, k === 'BN' ? 1 : 0, 20, v)]));
    rules.keepers = Array.isArray(was.keepers) ? was.keepers.filter(k => is(k) && k.id && k.team > 0 && k.round > 0) : [];
    rules.names = is(was.names) ? was.names : {};
    return {
      rules, marks: is(o.marks) ? o.marks : {}, history: Array.isArray(o.history) ? o.history.filter(h => is(h) && h.id && is(h.rings)) : [],
      draft: is(d) && d.id && Array.isArray(d.picks) ? { ...d, log: Array.isArray(d.log) ? d.log : d.picks.map(() => 1) } : null
    };
  }

  // ---------- rankings for this league ----------
  const L = () => s.rules.lineup;
  const twoQB = () => L().QB + L().SF > 1;
  const starters = pos => L()[pos] || 0;
  const spots = () => SPOTS.flatMap(k => Array(L()[k]).fill(k));
  const rounds = () => spots().length + L().BN;

  // One number per player from a source, for this scoring format. Lower is drafted earlier.
  function reader(key) {
    const src = data.sources[key];
    if (!src || !src.date) return null;
    const ppr = s.rules.ppr;
    if (key === 'experts') return p => p.experts ? p.experts[twoQB() ? 1 : 0] || p.experts[0] : null;
    if (key === 'espn') return p => p.espn ? (twoQB() ? p.espn[2] : p.espn[3] || p.espn[ppr === 0 ? 0 : 1]) : null;
    const col = ppr === 0 ? 0 : ppr === 1 ? 2 : 1, one = p => p[key] ? p[key][col] : null;
    if (!twoQB()) return one;
    // Two-quarterback prices come in one scoring format, so the order of everyone
    // else is taken from the list that matches your scoring.
    const list = data.players.filter(p => p[key] && p[key][3] && p.pos !== 'QB'), slots = list.map(p => p[key][3]).sort((a, b) => a - b), map = {};
    list.sort((a, b) => (one(a) || 999) - (one(b) || 999)).forEach((p, i) => map[p.id] = slots[i]);
    return p => p.pos === 'QB' ? (p[key] ? p[key][3] : null) : map[p.id] || null;
  }
  // Extra points this league's rules add on top of the standard format, over a full season.
  function bonus(p) {
    if (!p.last || p.last[0] < 4) return null;
    const year = 17 / p.last[0];
    return (s.rules.passTd - 4) * p.last[3] * year + (p.pos === 'TE' ? s.rules.tePrem * p.last[2] * year : 0);
  }

  function rebuild() {
    const keys = ['sleeper', 'espn', 'ffc', 'experts'], read = {}, far = {};
    for (const k of keys) { const r = reader(k); if (r) { read[k] = r; far[k] = Math.min(320, 1.1 * data.players.filter(r).length); } }
    const long = data.sources.experts && data.sources.experts.kind === 'long', prices = keys.filter(k => read[k] && k !== 'experts');
    // The long-term list values positions differently from a draft (young quarterbacks go sky high),
    // so only its order within a position counts: its WR9 is worth what drafters pay for the ninth receiver.
    const longRank = {};
    if (long && read.experts && prices.length) {
      const raw = read.experts, map = {};
      for (const pos of SKILL) {
        const list = data.players.filter(p => p.pos === pos), paid = list.map(p => { const v = prices.map(k => read[k](p)).filter(Boolean); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }).filter(Boolean).sort((a, b) => a - b);
        list.filter(raw).sort((a, b) => raw(a) - raw(b)).forEach((p, i) => { longRank[p.id] = i + 1; map[p.id] = paid[i] || 320; });
      }
      read.experts = p => map[p.id] || null;
    }
    const weight = k => k === 'experts' ? (long ? 0.35 : 1.5) : 1;
    // A player missing from a price list is one nobody drafts there. Missing from the long-term list only means he is older.
    const at = (k, p) => read[k](p) || (k === 'experts' ? null : far[k]);
    const blend = (p, list) => {
      let sum = 0, w = 0;
      for (const k of list) { const v = at(k, p); if (v) { sum += v * weight(k); w += weight(k); } }
      return w ? sum / w : null;
    };
    const have = keys.filter(k => read[k]), site = read[s.rules.site] ? s.rules.site : null;
    const rows = data.players.map(p => ({ p, all: blend(p, have), cost: site ? at(site, p) : blend(p, prices.length ? prices : have), rest: blend(p, have.filter(k => k !== site)) })).filter(r => r.all !== null);
    const order = (list, f) => { const m = {}; list.filter(r => f(r) !== null).sort((a, b) => f(a) - f(b)).forEach((r, i) => m[r.p.id] = i + 1); return m; };
    const skill = rows.filter(r => SKILL.includes(r.p.pos));
    const base = order(skill, r => r.all), cost = order(rows, r => r.cost);
    const siteRank = site ? order(skill, r => read[site](r.p)) : {}, restRank = order(skill.filter(r => !site || read[site](r.p)), r => r.rest);
    const by = {};
    for (const k of have) by[k] = order(skill, r => read[k](r.p));

    // Value in points above a replacement player: a smooth curve by rank, plus what your scoring adds.
    const extra = {};
    for (const pos of SKILL) {
      const list = skill.filter(r => r.p.pos === pos).sort((a, b) => base[a.p.id] - base[b.p.id]);
      const from = Math.round(s.rules.teams * (starters(pos) + (pos === 'QB' ? starters('SF') : starters('FLEX') * (pos === 'TE' ? 0.1 : 0.45))));
      const near = list.slice(Math.max(0, from - 2), from + 6).map(r => bonus(r.p)).filter(x => x !== null);
      extra[pos] = near.length ? near.reduce((a, b) => a + b, 0) / near.length : 0;
    }
    const SUFFIX = /\s+(Jr\.?|Sr\.?|II|III|IV|V)$/;
    players = rows.map(({ p }) => {
      const bare = p.name.replace(SUFFIX, ''), cut = p.pos === 'DEF' ? bare.lastIndexOf(' ') : bare.indexOf(' ');
      const kd = p.pos === 'K' || p.pos === 'DEF', v0 = kd ? 1.5 * Math.exp(-0.01 * cost[p.id]) : 180 * Math.exp(-0.027 * (base[p.id] - 1)), b = kd ? null : bonus(p);
      const range = p.experts && p.experts[2] !== null ? { sd: p.experts[2], best: p.experts[3], worst: p.experts[4] } : { sd: 0 };
      return {
        id: p.id, name: p.name, first: bare.slice(0, cut), last: bare.slice(cut + 1), pos: p.pos, team: p.team, pic: p.pic || null, inj: p.inj || '', exp: p.exp, stat: p.last || null,
        val: b === null ? v0 : Math.max(v0 * 0.3, v0 + b - extra[p.pos]), cost: cost[p.id], ...range,
        prices: Object.fromEntries(have.filter(k => by[k][p.id] && !(long && k === 'experts')).map(k => [k, by[k][p.id]])),
        longRank: longRank[p.id] || null, site: siteRank[p.id] || null, rest: restRank[p.id] || null, gap: siteRank[p.id] && restRank[p.id] ? siteRank[p.id] - restRank[p.id] : 0
      };
    }).sort((a, b) => b.val - a.val);
    byId = {};
    const seen = {};
    players.forEach((p, i) => { p.rank = i + 1; p.posRank = seen[p.pos] = (seen[p.pos] || 0) + 1; byId[p.id] = p; });
    curve = players.map(p => p.val);
    // A new tier starts when value falls well below the top of the current one.
    for (const pos of SKILL) {
      let tier = 0, top = Infinity, size = 0;
      for (const p of players) if (p.pos === pos) {
        if (tier === 0 || (p.val < top * 0.72 && size >= 2)) { tier++; top = p.val; size = 0; }
        p.tier = tier; size++;
      }
    }
    memo = {};
  }

  // Every club with its starters, strongest club first. A club's RB1 is its running back who ranks highest for your league.
  const LINE = ['QB', 'WR', 'WR', 'TE', 'RB', 'RB', 'K', 'DEF'];
  const clubs = () => cached('clubs', () => {
    const by = {}, two = pos => LINE.filter(x => x === pos).length > 1;
    for (const p of players) if (p.team !== 'FA') ((by[p.team] = by[p.team] || {})[p.pos] = by[p.team][p.pos] || []).push(p);
    return Object.keys(by).map(team => {
      const [rank, fpi, off] = (data.clubs || {})[team] || [99, null, null], n = {};
      return { team, rank, fpi, off, line: LINE.map(pos => { n[pos] = (n[pos] || 0) + 1; return { pos, slot: pos + (two(pos) || pos === 'QB' ? n[pos] : ''), p: (by[team][pos] || [])[n[pos] - 1] || null }; }) };
    }).sort((a, b) => a.rank - b.rank || (a.team < b.team ? -1 : 1));
  });

  // ---------- draft order ----------
  // Keepers sit in their round from the start. Everything else is made in order.
  const made = () => s.draft ? s.draft.picks : [];
  const total = () => s.rules.teams * rounds();
  const round = n => Math.ceil(n / s.rules.teams);
  const spot = n => (n - 1) % s.rules.teams + 1;
  const teamAt = n => round(n) % 2 ? spot(n) : s.rules.teams - spot(n) + 1;
  const pickNo = (team, r) => (r - 1) * s.rules.teams + (r % 2 ? team : s.rules.teams - team + 1);
  // Keepers beyond the current number of teams or rounds wait, in case you step back.
  const keepers = () => s.rules.keepers.filter(k => k.team <= s.rules.teams && k.round <= rounds());
  const kept = () => cached('kept', () => {
    const m = {};
    for (const k of keepers()) m[pickNo(k.team, k.round)] = k.id;
    return m;
  });
  const order = () => cached('order', () => Array.from({ length: total() }, (_, i) => i + 1).filter(n => !kept()[n]));
  const board = () => cached('board', () => { const b = { ...kept() }, o = order(); made().forEach((id, i) => { if (o[i]) b[o[i]] = id; }); return b; });
  const done = () => !!s.draft && made().length >= order().length;
  const current = () => order()[made().length] || total() + 1;
  const myPicks = () => order().filter(n => teamAt(n) === s.rules.slot);
  const myTurn = () => !done() && teamAt(current()) === s.rules.slot;
  const myNext = () => myPicks().find(n => n >= current());        // this pick, if you are up
  const myAfter = () => myPicks().find(n => n > (myNext() || 0));   // the one after that
  const between = (a, b) => order().filter(n => n >= a && n < b);
  const untilMe = () => myNext() ? between(current(), myNext()).length : 0;
  const manager = t => t === s.rules.slot ? 'You' : s.rules.names[t] || 'Team ' + t;
  const picksOf = t => cached('of' + t, () => Object.keys(board()).map(Number).sort((a, b) => a - b).filter(n => teamAt(n) === t).map(n => ({ n, p: byId[board()[n]] || null, kept: !!kept()[n] })));
  const squad = t => picksOf(t).map(x => x.p).filter(Boolean);
  const taken = () => cached('taken', () => new Set(Object.values(board())));
  const available = () => cached('free', () => players.filter(p => !taken().has(p.id)));
  const recent = k => order().slice(Math.max(0, made().length - k), made().length).map(n => ({ n, p: byId[board()[n]] || null }));

  // ---------- roster ----------
  const counts = list => { const c = { QB: 0, RB: 0, WR: 0, TE: 0, K: 0, DEF: 0 }; list.forEach(p => c[p.pos]++); return c; };
  const fits = (slot, pos) => slot === 'FLEX' ? ['RB', 'WR', 'TE'].includes(pos) : slot === 'SF' ? SKILL.includes(pos) : slot === pos;
  function roster(list = squad(s.rules.slot)) {
    const pool = [...list].sort((a, b) => b.val - a.val), out = spots().map(slot => ({ slot, p: null }));
    for (const x of out) {
      // A second quarterback belongs in the superflex spot before anyone else does.
      let i = x.slot === 'SF' ? pool.findIndex(p => p.pos === 'QB') : -1;
      if (i < 0) i = pool.findIndex(p => fits(x.slot, p.pos));
      if (i >= 0) x.p = pool.splice(i, 1)[0];
    }
    for (let i = 0; i < Math.max(L().BN, pool.length); i++) out.push({ slot: 'BN', p: pool[i] || null });
    return out;
  }
  const over = (c, pos) => Math.max(0, c[pos] - starters(pos));
  const flexUsed = c => over(c, 'RB') + over(c, 'WR') + over(c, 'TE');
  // How much another player at this position helps a team.
  function need(pos, c) {
    if (pos === 'K' || pos === 'DEF') return c[pos] < starters(pos) ? 1 : 0;
    if (!starters(pos) && !starters('SF') && (pos === 'QB' || !starters('FLEX'))) return 0;   // no spot in the lineup for him
    if (c[pos] < starters(pos)) return twoQB() ? 1 : { QB: 0.86, TE: 0.92 }[pos] || 1;   // both positions run deeper than one starter needs
    if (pos === 'QB') return over(c, 'QB') < starters('SF') ? 0.95 : over(c, 'QB') - starters('SF') > 0 ? 0.04 : twoQB() ? 0.5 : 0.28;
    if (flexUsed(c) < starters('FLEX')) return pos === 'TE' ? 0.7 : 0.94;
    return pos === 'TE' ? 0.25 : Math.max(0.35, 0.82 - 0.08 * over(c, pos));
  }
  function fills(pos, c) {
    if (c[pos] < starters(pos)) return `Fills your ${pos}${starters(pos) > 1 ? c[pos] + 1 : ''} spot`;
    if (pos === 'QB' && over(c, 'QB') < starters('SF')) return 'Fills your superflex spot';
    if (['RB', 'WR', 'TE'].includes(pos) && flexUsed(c) < starters('FLEX')) return 'Fills your flex spot';
    return `Adds depth at ${pos}`;
  }
  const open = list => roster(list).filter(x => x.slot !== 'BN' && !x.p).map(x => x.slot);
  // Kickers and defenses wait until the last picks, and nobody ends a draft with a hole in the lineup.
  function allowed(list, left) {
    const holes = open(list), late = holes.filter(h => h === 'K' || h === 'DEF').length;
    if (left <= late) return pos => holes.includes(pos) && (pos === 'K' || pos === 'DEF');
    if (left <= holes.length) return pos => pos !== 'K' && pos !== 'DEF' && holes.some(h => fits(h, pos));
    return pos => pos !== 'K' && pos !== 'DEF';
  }

  // ---------- rival needs ----------
  const wants = t => {
    const c = counts(squad(t));
    return SKILL.filter(pos => c[pos] < starters(pos)).concat(over(c, 'QB') < starters('SF') && c.QB >= starters('QB') && starters('SF') ? ['QB'] : []);
  };
  // Teams picking before your next chance, and how many still need a starter at each position.
  function rivals() {
    const to = myTurn() ? myAfter() : myNext();
    if (!to) return null;
    const list = between(current() + (myTurn() ? 1 : 0), to).filter(n => teamAt(n) !== s.rules.slot).map(n => ({ n, t: teamAt(n), wants: wants(teamAt(n)) }));
    return { to, list, count: Object.fromEntries(SKILL.map(pos => [pos, new Set(list.filter(x => x.wants.includes(pos)).map(x => x.t)).size])), teams: new Set(list.map(x => x.t)).size };
  }
  // How keen a team is on a position compared with the rest of the league: 1 is average.
  const keen = pos => cached('keen' + pos, () => {
    const all = Array.from({ length: s.rules.teams }, (_, i) => need(pos, counts(squad(i + 1)))), avg = all.reduce((a, b) => a + b, 0) / all.length || 1;
    return all.map(x => clamp(x / avg, 0.3, 1.7));
  });

  // ---------- chances ----------
  const keptAhead = p => cached('ahead', () => Object.values(kept()).filter(id => byId[id]).map(id => byId[id].cost)).filter(c => c < p.cost).length;
  const expected = p => p.cost - keptAhead(p);
  const spread = p => { const c = p.cost; return Math.min(2 + 0.13 * c, Math.max(1.5 + 0.09 * c, p.sd * 0.8)) * 0.6; };
  const tail = (p, i) => 1 / (1 + Math.exp((i - 0.5 - expected(p)) / spread(p)));
  // Picks between now and n, counted by how much those teams want the position. Beyond two rounds it evens out.
  const steps = (pos, n) => cached('st' + pos + n, () => {
    const k = keen(pos), near = 2 * s.rules.teams;
    return between(current(), n).reduce((a, x, i) => a + 1 + (k[teamAt(x) - 1] - 1) * Math.max(0, 1 - i / near), 0);
  });
  // Chance a player still on the board lasts to pick n.
  const lasts = (p, n) => { if (n <= current()) return 1; const i = made().length + 1; return Math.min(1, tail(p, i + steps(p.pos, n)) / tail(p, i)); };
  const pct = x => x > 0.985 ? '99%' : x < 0.015 ? '1%' : Math.round(x * 100) + '%';

  // Best value you would expect to find at a position if you wait until pick n.
  function later(pos, n, pool, skip) {
    let miss = 1, ev = 0, likely = null;
    for (const p of pool) {
      if (p.pos !== pos || p === skip) continue;
      const c = lasts(p, n);
      ev += p.val * c * miss; miss *= 1 - c;
      if (!likely && miss < 0.5) likely = p;
      if (miss < 0.01) break;
    }
    return { ev, likely };
  }

  // ---------- advice ----------
  const taste = p => s.marks[p.id] === 't' ? 1.2 : 1;
  function options(pool, list, at, next, left, k) {
    const c = counts(list), ok = allowed(list, left), wait = {};
    for (const pos of POS) wait[pos] = next ? later(pos, next, pool).ev : 0;
    const free = pool.filter(p => s.marks[p.id] !== 'a'), best = free.filter(p => ok(p.pos));
    return (best.length ? best : free).map(p => ({ p, chance: lasts(p, at) })).filter(o => o.chance >= 0.2)
      .map(o => ({ ...o, score: o.chance ** 0.6 * need(o.p.pos, c) * taste(o.p) * (o.p.val + 0.9 * Math.max(0, o.p.val - wait[o.p.pos])) }))
      .sort((a, b) => b.score - a.score).slice(0, k);
  }
  function advise(k = 5) {
    const now = myNext(), next = myAfter(); if (!now) return [];
    const pool = available(), mine = squad(s.rules.slot), c = counts(mine), left = myPicks().filter(n => n >= current()).length;
    return options(pool, mine, now, next, left, k).map(({ p, chance }) => ({ p, now, next, chance, lasts: next ? lasts(p, next) : 0, wait: next ? later(p.pos, next, pool, p).likely : null, fills: fills(p.pos, c) }));
  }
  // For each pick you have left: who is worth taking and likely to be there.
  const plan = (k = 6) => cached('plan' + k, () => {
    const mine = squad(s.rules.slot), gone = new Set(), left = myPicks().filter(n => n >= current());
    return left.map((n, i) => {
      const pool = available().filter(p => !gone.has(p.id)), c = counts(mine), top = options(pool, mine, n, left[i + 1], left.length - i, k);
      if (top[0]) { gone.add(top[0].p.id); mine.push(top[0].p); }
      return { n, round: round(n), fills: top[0] ? fills(top[0].p.pos, c) : '', options: top };
    });
  });

  // ---------- alerts ----------
  function alerts() {
    if (!s.draft || done()) return [];
    const out = [], c = counts(squad(s.rules.slot)), next = myTurn() ? myAfter() : myNext();
    for (const p of available()) if (s.marks[p.id] === 't' && next) {
      const odds = lasts(p, next), due = p.cost - made().length <= s.rules.teams * 1.5;
      if (due && odds < 0.6) out.push({ kind: 'target', pos: p.pos, p, title: `${p.name} is still here`, text: `Your target has a ${pct(odds)} chance of lasting to pick ${next}` });
    }
    const last = recent(8).map(x => x.p).filter(Boolean), n = counts(last), hot = SKILL.slice().sort((a, b) => n[b] - n[a])[0];
    if (last.length >= 6 && n[hot] >= 4) out.push({ kind: 'run', pos: hot, title: `Run on ${hot}s`, text: `${n[hot]} of the last ${last.length} picks were ${hot}s` });
    if (next) for (const pos of SKILL) {
      if (need(pos, c) < 0.6) continue;
      const list = available().filter(p => p.pos === pos), tier = list[0] && list[0].tier, top = list.filter(p => p.tier === tier), after = list[top.length];
      const none = top.reduce((a, p) => a * (1 - lasts(p, next)), 1);
      // Only worth interrupting for players near this point of the draft.
      if (after && top.length <= 3 && none > 0.6 && after.val < top[0].val * 0.8 && round(current()) < rounds() * 0.7 && list[0].cost - made().length <= s.rules.teams * 1.5) out.push({ kind: 'tier', pos, p: top[0], title: top.length === 1 ? `Last ${pos} in tier ${tier}` : `Last ${top.length} ${pos}s in tier ${tier}`, text: `${pct(none)} chance ${top.length === 1 ? 'he is' : 'all are'} gone by pick ${next}. Next up is ${after.name}` });
    }
    return out.slice(0, 2);
  }

  // ---------- price gaps ----------
  function gaps(k = 30) {
    const last = s.rules.teams * rounds();
    return available().filter(p => p.gap && p.rest <= last && p.gap >= Math.max(4, 0.15 * p.rest)).sort((a, b) => (Math.exp(-0.027 * b.rest) - Math.exp(-0.027 * b.site)) - (Math.exp(-0.027 * a.rest) - Math.exp(-0.027 * a.site))).slice(0, k);
  }

  // ---------- team numbers and the report ----------
  const worth = n => curve[Math.min(curve.length, n) - 1] || 0;
  const skillPicks = t => picksOf(t).filter(x => x.p && SKILL.includes(x.p.pos));
  function stats(t = s.rules.slot) {
    return cached('stats' + t, () => {
      const r = roster(squad(t)), start = r.filter(x => x.slot !== 'BN'), bn = r.filter(x => x.slot === 'BN'), list = skillPicks(t);
      const got = list.reduce((a, x) => a + x.p.val, 0), par = list.reduce((a, x) => a + worth(x.n), 0);
      return { mine: picksOf(t), roster: r, starters: start.filter(x => x.p).length, spots: start.length, bench: Math.min(L().BN, bn.filter(x => x.p).length), seats: L().BN, value: par ? got / par : 0, power: start.reduce((a, x) => a + (x.p ? x.p.val : 0), 0) + 0.3 * bn.reduce((a, x) => a + (x.p ? x.p.val : 0), 0) };
    });
  }
  const GRADES = [[1.22, 'A+'], [1.14, 'A'], [1.08, 'A-'], [1.03, 'B+'], [0.98, 'B'], [0.93, 'B-'], [0.88, 'C+'], [0.82, 'C'], [0.75, 'C-']];
  function report() {
    const T = Array.from({ length: s.rules.teams }, (_, i) => i + 1), me = s.rules.slot, all = T.map(t => stats(t)), mine = all[me - 1];
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length, power = mine.power / (mean(all.map(x => x.power)) || 1);
    const score = 0.6 * power + 0.4 * mine.value / (mean(all.map(x => x.value)) || 1);
    const place = (list, x) => 1 + list.filter(y => y > x + 1e-9).length;
    const pos = SKILL.filter(p => starters(p) || p !== 'QB').map(p => {
      const deep = Math.max(1, starters(p) + (p === 'QB' ? starters('SF') : 0)) + (p === 'RB' || p === 'WR' ? 1 : 0);
      const v = T.map(t => squad(t).filter(x => x.pos === p).sort((a, b) => b.val - a.val).slice(0, deep).reduce((a, x) => a + x.val, 0));
      const first = T.map(t => (picksOf(t).find(x => x.p && x.p.pos === p) || {}).n).filter(Boolean).map(round).sort((a, b) => a - b), own = picksOf(me).find(x => x.p && x.p.pos === p);
      return { pos: p, place: place(v, v[me - 1]), mine: v[me - 1], avg: mean(v), top: Math.max(...v), first: own ? round(own.n) : null, usual: first[Math.floor(first.length / 2)] || null };
    });
    const d = skillPicks(me).filter(x => !x.kept).map(x => ({ id: x.p.id, name: x.p.name, last: x.p.last, n: x.n, d: x.n - x.p.rank, w: x.p.val - worth(x.n) }));
    const steal = d.filter(x => x.d > 0).sort((a, b) => b.w - a.w)[0] || null, reach = d.filter(x => x.d < 0).sort((a, b) => a.w - b.w)[0] || null;
    const sorted = pos.slice().sort((a, b) => a.place - b.place || b.mine / (b.avg || 1) - a.mine / (a.avg || 1));
    return {
      id: s.draft && s.draft.id, at: s.draft && s.draft.at, kind: s.draft && s.draft.kind, teams: s.rules.teams, slot: me, format: format(), season: data.season,
      grade: (GRADES.find(g => score >= g[0]) || [0, 'D'])[1], place: place(all.map(x => x.power), mine.power), rings: { starters: mine.starters, spots: mine.spots, value: mine.value, bench: mine.bench, seats: mine.seats },
      pos, strong: sorted[0], thin: sorted[sorted.length - 1], steal, reach,
      picks: picksOf(me).map(x => ({ n: x.n, r: round(x.n), id: x.p ? x.p.id : '', name: x.p ? x.p.name : 'Player not listed', pos: x.p ? x.p.pos : '', team: x.p ? x.p.team : '', kept: x.kept, d: x.p && SKILL.includes(x.p.pos) && !x.kept ? x.n - x.p.rank : null })),
      table: T.map(t => ({ name: manager(t), me: t === me, power: all[t - 1].power / (mean(all.map(x => x.power)) || 1) })).sort((a, b) => b.power - a.power)
    };
  }
  const format = () => ({ 0: 'Standard', 0.5: 'Half PPR', 1: 'PPR' }[s.rules.ppr] + (L().QB > 1 ? ', 2 QB' : L().SF ? ', Superflex' : ''));
  // A finished draft is kept with its report, as it stood at the last pick. Later changes to
  // the league rules or the player list leave it alone. Undoing the last pick takes it out again.
  function archive() {
    if (!s.draft) return;
    const n = made().length, old = s.history.find(h => h.id === s.draft.id), was = old && (old.made || order().length);
    if (old && n !== was) s.history = s.history.filter(h => h !== old);
    if (n && done() && (!old || n !== was)) s.history = [{ ...report(), made: n }, ...s.history].slice(0, 30);
  }

  // ---------- other managers ----------
  function autoPick() {
    const n = current(), t = teamAt(n), mine = squad(t), c = counts(mine), left = order().filter(x => x >= n && teamAt(x) === t).length, r = round(n), late = r > rounds() * 0.6;
    const ok = allowed(mine, left), cap = { QB: starters('QB') + starters('SF') + (late || twoQB() ? 1 : 0), TE: Math.max(1, starters('TE')) + (late ? 1 : 0) };
    const by = available().slice().sort((a, b) => a.cost - b.cost), fit = by.filter(p => ok(p.pos) && !(p.pos in cap && c[p.pos] >= cap[p.pos])), list = (fit.length ? fit : by).slice(0, 9);
    const w = list.map((p, i) => Math.exp(-i / 1.9) * (r > 3 ? clamp(need(p.pos, c) + 0.3, 0.3, 1.4) : 1));
    let x = rnd() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < w.length - 1 && (x -= w[i]) > 0) i++;
    return list[i] || { id: '' };   // nobody is left to draft
  }
  const add = id => { if (s.draft && !done() && (id === '' || !taken().has(id))) { s.draft.picks.push(id); memo = {}; return 1; } return 0; };

  return {
    POS, SKILL, SITES, SPOTS,
    get players() { return players; }, get byId() { return byId; }, get rules() { return s.rules; }, get keepers() { return keepers(); }, get marks() { return s.marks; }, get draft() { return s.draft; }, get history() { return s.history; },
    get season() { return data.season; }, get built() { return data.built; }, get sources() { return data.sources; }, get power() { return data.power || null; }, get teams() { return s.rules.teams; }, get slot() { return s.rules.slot; },
    rounds, spots, total, current, done, round, spot, teamAt, pickNo, myPicks, myTurn, myNext, myAfter, untilMe, manager, picksOf, taken, available, recent, made, order, kept,
    clubs, roster, counts, need, fills, wants, rivals, lasts, pct, later, advise, plan, alerts, gaps, stats, report, format, twoQB, worth,
    plain,
    on(f) { subs.push(f); },
    seed(n) { seed = n; },
    load(d) {
      data = d;
      try {
        const o = JSON.parse(store.getItem(KEY));
        if (o && o.rules) s = mend(o);
        // A new season keeps your league, lists and past reports. Last season's draft and keepers would be wrong for it.
        if (o && o.season && o.season < d.season) { s.draft = null; s.rules.keepers = []; }
      } catch (e) { /* first visit, or no storage */ }
      rebuild(); emit();
    },
    // League rules can change at any time, also during a draft. A draft with more picks than the new size has room for
    // stays as it is: a finished one makes way and keeps its report, a running one keeps the old size.
    change(patch) {
      const was = s.rules, over = done();
      s.rules = { ...s.rules, ...patch, set: true, lineup: { ...s.rules.lineup, ...(patch.lineup || {}) } };
      s.rules.slot = clamp(s.rules.slot, 1, s.rules.teams);
      rebuild();
      const moved = s.rules.teams !== was.teams, spare = order().length - made().length;
      if (over && (moved || spare < 0)) s.draft = null;
      if (!over && s.draft && (spare < 0 || (!spare && moved))) { s.rules = was; rebuild(); }
      emit();
    },
    mark(id, m) { if (s.marks[id] === m) delete s.marks[id]; else s.marks[id] = m; emit(); },
    // Adds a keeper, or removes him without a team. Picks already made stay where they are: a keeper takes the place of
    // whoever was picked there, and a removed one leaves a pick without a name. A finished draft makes way and keeps its report.
    keep(id, team, r) {
      const old = kept(), was = board(), at = current(), n = made().length;
      if (done()) s.draft = null;
      s.rules.keepers = s.rules.keepers.filter(k => k.id !== id && !(k.team === team && k.round === r)).concat(team ? [{ id, team, round: r }] : []); s.rules.set = true;
      rebuild();
      if (made().length) {
        s.draft.picks = order().filter(x => x < at).map(x => old[x] ? '' : was[x] || '');
        if (made().length !== n) s.draft.log = made().map(() => 1);
      }
      emit();
    },
    start(kind, slot = s.rules.slot) { s.rules.slot = clamp(slot, 1, s.rules.teams); s.draft = { id: Date.now().toString(36), kind, at: new Date().toISOString(), picks: [], log: [] }; emit(); },
    end() { s.draft = null; emit(); },
    forget(id) { s.history = s.history.filter(h => h.id !== id); emit(); },
    pick(id) { if (add(id)) s.draft.log.push(1); emit(); },
    auto() { if (!done() && !myTurn()) { add(autoPick().id); s.draft.log.push(1); emit(); } },
    // Mock drafts only: plays the other managers until you are up.
    skip() { let n = 0; while (!done() && !myTurn()) n += add(autoPick().id); if (n) s.draft.log.push(n); emit(); },
    // Takes back the last action: one pick, or a whole skipped stretch.
    undo() { if (!s.draft || !s.draft.picks.length) return; s.draft.picks.length -= Math.min(s.draft.picks.length, s.draft.log.pop() || 1); emit(); },
    wipe() { s = { rules: RULES(), marks: {}, draft: null, history: [] }; rebuild(); emit(); }
  };
})();
if (typeof module !== 'undefined') module.exports = DA;
