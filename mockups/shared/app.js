// Everything the three layouts share: rings, rows, sheets, and the Players, Team and League tabs.
// Each layout page calls App.start({ id, tab, icon, round, home, on }).
const App = (() => {
  const $ = s => document.querySelector(s);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const stop = t => t.endsWith('.') ? t : t + '.';   // no double period after Jr.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const CLUB = { ARI: 'Cardinals', ATL: 'Falcons', BAL: 'Ravens', BUF: 'Bills', CAR: 'Panthers', CHI: 'Bears', CIN: 'Bengals', CLE: 'Browns', DAL: 'Cowboys', DEN: 'Broncos', DET: 'Lions', GBP: 'Packers', HOU: 'Texans', IND: 'Colts', JAC: 'Jaguars', KCC: 'Chiefs', LAC: 'Chargers', LAR: 'Rams', LVR: 'Raiders', MIA: 'Dolphins', MIN: 'Vikings', NEP: 'Patriots', NOS: 'Saints', NYG: 'Giants', NYJ: 'Jets', PHI: 'Eagles', PIT: 'Steelers', SEA: 'Seahawks', SFO: '49ers', TBB: 'Buccaneers', TEN: 'Titans', WAS: 'Commanders' };
  const ROLE = { QB: 'Quarterback', RB: 'Running Back', WR: 'Wide Receiver', TE: 'Tight End' };
  const club = p => CLUB[p.team] || p.team;

  const ICON = {
    rings: '<g fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="12" cy="12" r="9.4"/><circle cx="12" cy="12" r="5"/></g>',
    live: '<path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-2 6.2c0-.8.9-1.3 1.6-.8l5 3.7c.6.4.6 1.3 0 1.7l-5 3.7c-.7.5-1.6 0-1.6-.8V8.200Z"/>',
    days: '<path fill="currentColor" d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm-1 6v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9H5Zm2.500 2.500h3v3h-3v-3Zm6 0h3v3h-3v-3Z"/>',
    players: '<path fill="currentColor" d="M4 5.500A1.500 1.500 0 1 1 4 8.500a1.500 1.500 0 0 1 0-3ZM8.500 6h12v2h-12V6ZM4 10.500a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Zm4.500.5h12v2h-12v-2ZM4 15.500a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Zm4.500.5h12v2h-12v-2Z"/>',
    team: '<path fill="currentColor" d="M8.500 3c1 1.500 6 1.500 7 0l3.300 1.400c1 .4 1.700 1.200 2 2.200L22 11l-3.800 1.400L17.500 11v9.500h-11V11l-.7 1.400L2 11l1.200-4.400c.3-1 1-1.800 2-2.200L8.500 3Z"/>',
    league: '<path fill="currentColor" d="M8.500 11a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400Zm0 1.800c-3.700 0-7 1.900-7 4.600 0 1.300.9 2.100 2.200 2.100h9.600c1.300 0 2.200-.8 2.200-2.100 0-2.700-3.300-4.600-7-4.600ZM16.800 11.500a3 3 0 1 0-1.900-5.400 5.300 5.300 0 0 1-.5 4.400c.6.600 1.500 1 2.400 1Zm.2 1.500c-.6 0-1.200.1-1.800.2 1.500 1 2.400 2.500 2.400 4.200 0 .5-.1 1-.3 1.400h3.300c1.100 0 1.900-.7 1.900-1.800 0-2.300-2.700-4-5.500-4Z"/>',
    undo: '<path fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" d="M9 14 4 9l5-5M4.500 9H14a5.500 5.500 0 0 1 0 11h-3"/>',
    gear: '<g fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"><path d="M4 7.500h8m6 0h2M4 16.500h2m6 0h8"/><circle cx="15" cy="7.500" r="2.600"/><circle cx="9" cy="16.500" r="2.600"/></g>',
    close: '<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" d="m6 6 12 12M18 6 6 18"/>',
    find: '<path fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" d="M16 16l4.500 4.500M11 17.500a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13Z"/>',
    more: '<path fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" d="m8 4 8 8-8 8"/>',
    up: '<path fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" d="M12 19V5m-6 6 6-6 6 6"/>',
    down: '<path fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" d="M12 5v14m-6-6 6 6 6-6"/>',
    check: '<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="m5 12.500 4.800 4.800L19 7.500"/>'
  };
  const icon = (n, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${ICON[n]}</svg>`;

  // ---------- rings ----------
  // Each hue has one meaning: pink starters, lime value, cyan bench, purple odds, yellow the clock.
  const HUE = { pink: ['#e3003c', '#ff4a86'], lime: ['#4fd800', '#c4ff2e'], cyan: ['#00b9d6', '#1fffd1'], purple: ['#8a4dff', '#cfaeff'], yellow: ['#ffb300', '#fff04a'] };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t))})`; };
  const last = {};
  function arcs(list, size, w, gap) {
    const c = size / 2, at = (r, a) => [c + r * Math.sin(a), c - r * Math.cos(a)].map(v => v.toFixed(2));
    return list.map(([hue, v], i) => {
      const r = c - w / 2 - i * (w + gap), [h0, h1] = HUE[hue], end = Math.min(v, 1.95) * 2 * Math.PI, steps = Math.max(1, Math.ceil(end / 0.13));
      let s = `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${h1}" stroke-opacity=".2" stroke-width="${w}"/>`;
      if (v <= 0) return s;
      const p0 = at(r, 0);
      s += `<circle cx="${p0[0]}" cy="${p0[1]}" r="${w / 2}" fill="${h0}"/>`;
      for (let k = 0; k < steps; k++) {
        const a = end * k / steps, b = end * (k + 1) / steps, [x, y] = at(r, a), [x2, y2] = at(r, b + (k < steps - 1 ? 0.012 : 0));
        s += `<path d="M${x} ${y}A${r} ${r} 0 0 1 ${x2} ${y2}" fill="none" stroke="${mix(h0, h1, k / steps)}" stroke-width="${w}"/>`;
      }
      const e = at(r, end), sh = at(r, end + w * 0.13 / r);
      return s + (v > 0.88 ? `<circle cx="${sh[0]}" cy="${sh[1]}" r="${w / 2}" fill="#000" opacity=".34"/>` : '') + `<circle cx="${e[0]}" cy="${e[1]}" r="${w / 2}" fill="${h1}"/>`;
    }).join('');
  }
  // key: remembers the last value so the ring moves from there when a pick changes it.
  const rings = (key, list, size, w, gap = 2, label = '') => `<svg class="rings" data-key="${key}" data-r='${JSON.stringify(list)}' data-o="${size},${w},${gap}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(label)}"><g></g></svg>`;
  function paintRings() {
    const jobs = [...document.querySelectorAll('svg[data-key]')].map(el => {
      const to = JSON.parse(el.dataset.r), o = el.dataset.o.split(',').map(Number), k = el.dataset.key;
      const from = to.map(([h, v], i) => [h, k && last[k] && last[k][i] ? last[k][i][1] : 0]);
      last[k] = to; el.removeAttribute('data-key');
      return { g: el.firstChild, from, to, o };
    });
    const put = t => jobs.forEach(j => j.g.innerHTML = arcs(j.to.map(([h, v], i) => [h, j.from[i][1] + (v - j.from[i][1]) * t]), ...j.o));
    if (calm.matches || !jobs.length) return put(1);
    const t0 = performance.now(), D = 800;
    const tick = n => { const x = Math.min(1, (n - t0) / D); put(1 - (1 - x) ** 3); if (x < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  // Small ring with the number inside, for lists.
  const mini = (v, hue = 'purple', text = DA.pct(v), size = 46, w = 5) => {
    const r = (size - w) / 2, c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(text)}"><g fill="none" stroke="${HUE[hue][1]}" stroke-width="${w}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" opacity=".22"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-linecap="round" stroke-dasharray="${Math.max(0.01, Math.min(1, v) * c)} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/></g>${size < 40 ? '' : `<text x="50%" y="50%" dy=".36em" text-anchor="middle" fill="#fff" font-size="13" font-weight="600" style="font-family:var(--round)">${text}</text>`}</svg>`;
  };

  // ---------- team numbers ----------
  function stats(t = DA.slot) {
    const mine = DA.picksOf(t), r = DA.roster(mine.map(x => x.p));
    const got = mine.reduce((a, x) => a + x.p.val, 0), par = mine.reduce((a, x) => a + 10000 * Math.exp(-0.027 * (x.n - 1)), 0);
    return { mine, roster: r, starters: r.slice(0, 7).filter(x => x.p).length, bench: r.slice(7).filter(x => x.p).length, value: par ? got / par : 0 };
  }
  const trio = s => [['pink', s.starters / 7], ['lime', s.value], ['cyan', s.bench / 7]];
  const trioText = s => `Starters ${s.starters} of 7, value ${Math.round(s.value * 100)} percent, bench ${s.bench} of 7`;
  const legend = s => `<dl><div><dt>Starters</dt><dd class="val pink">${s.starters}/7</dd></div><div><dt>Value</dt><dd class="val lime">${Math.round(s.value * 100)}<small>%</small></dd></div><div><dt>Bench</dt><dd class="val cyan">${s.bench}/7</dd></div></dl>`;

  // ---------- pieces ----------
  const now = () => DA.current();
  const who = () => DA.manager(DA.teamAt(now()));
  const where = () => DA.done() ? 'Draft complete' : `Round ${DA.round(now())}, Pick ${now()}`;
  const nav = title => `<div class="nav"><div><p>${where()}</p><h1>${title}</h1></div>
    <button class="ic" id="undo" data-act="undo" aria-label="Undo" ${DA.picks.length ? '' : 'disabled'}>${icon('undo')}</button><button class="ic" id="set" data-act="set" aria-label="Draft setup">${icon('gear')}</button></div>`;
  const row = (p, end = '', sub = `${p.pos}, ${club(p)}`) => `<button class="row" id="r${p.id}" data-act="player:${p.id}"><span class="pos">${p.pos}</span><span><b>${esc(p.name)}</b><small>${sub}</small></span><span class="end">${end}</span></button>`;
  const waiting = () => DA.myNext()
    ? `<div class="two"><button class="go alt" id="log" data-act="log">Log ${esc(who())}'s Pick</button><button class="go" id="skip" data-act="skip">Skip to My Pick</button></div>`
    : `<div class="two"><button class="go alt" id="log" data-act="log">Log a Pick</button><button class="go" id="skip" data-act="skip">Finish Draft</button></div>`;

  // ---------- sheets ----------
  function sheet(title, body) {
    const d = document.createElement('dialog');
    d.setAttribute('aria-label', title);
    d.innerHTML = `<div class="bar"><h2>${esc(title)}</h2><button class="ic" data-x aria-label="Close">${icon('close')}</button></div><div>${body}</div>`;
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); });
    d.onclose = () => d.remove();
    document.body.append(d); d.showModal(); paintRings();
    return d;
  }
  const kv = rows => `<div class="list">${rows.filter(r => r[1] !== null).map(r => `<div class="kv"><span>${r[0]}</span><span>${r[1]}</span></div>`).join('')}</div>`;
  function playerSheet(id) {
    const p = DA.players[id], gone = DA.taken().has(id), up = DA.myTurn(), target = up ? DA.myAfter() : DA.myNext(), odds = target ? DA.lasts(p, target) : 0;
    const wait = up && target ? DA.later(p.pos, target, DA.available(), p).likely : null;
    const by = gone ? DA.picks.indexOf(id) + 1 : 0;
    const d = sheet(p.name, `<div class="mid"><p class="sub">${ROLE[p.pos]}, ${club(p)}</p>${gone || !target ? '' : `<div style="position:relative">${rings('', [['purple', odds]], 168, 20, 2, `${DA.pct(odds)} chance of lasting to pick ${target}`)}<p class="val" style="position:absolute;inset:0;display:grid;place-items:center;font-size:40px">${DA.pct(odds)}</p></div><p class="sub">chance of lasting to your pick at ${target}</p>`}</div>
      ${kv([['Expert Rank', nth(p.rank)], ['Position Rank', p.pos + ' ' + p.posRank], ['Expert Range', `${p.best} to ${p.worst}`], ['If You Wait', wait ? esc(wait.name) : null], ['Drafted By', gone ? `${esc(DA.manager(DA.teamAt(by)))}, pick ${by}` : null]])}
      ${gone || DA.done() ? '' : `<button class="go" id="take">${up ? `Draft ${esc(p.last)}` : `Taken by ${esc(who())}`}</button>`}`);
    const b = d.querySelector('#take');
    if (b) b.onclick = () => { d.close(); DA.pick(id); };
  }
  const listing = (pos, q) => DA.available().filter(p => (pos === 'All' || p.pos === pos) && (p.name + ' ' + club(p) + ' ' + p.team).toLowerCase().includes(q)).slice(0, 50);
  const pills = pos => `<div class="pills">${['All', ...DA.POS].map(x => `<button id="p${x}" data-act="pos:${x}" aria-pressed="${x === pos}">${x}</button>`).join('')}</div>`;
  const field = '<label class="find">' + icon('find', 20) + '<input class="q" type="search" autocomplete="off" placeholder="Search" aria-label="Search players"></label>';
  // Pick anyone still available.
  function picker(title) {
    let pos = 'All', q = '';
    const d = sheet(title, field + '<div class="mount"></div>');
    const m = d.querySelector('.mount');
    const show = () => m.innerHTML = pills(pos) + `<div class="list">${listing(pos, q).map(p => `<button class="row" data-id="${p.id}"><span class="pos">${p.pos}</span><span><b>${esc(p.name)}</b><small>${club(p)}</small></span><span class="end sub">${nth(p.rank)}</span></button>`).join('') || '<p class="kv sub">No available player matches.</p>'}</div>`;
    d.querySelector('.q').oninput = e => { q = e.target.value.trim().toLowerCase(); show(); };
    m.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.id) { d.close(); DA.pick(+b.dataset.id); } else { pos = b.dataset.act.split(':')[1]; show(); } };
    show();
  }
  function teamSheet(t) {
    const s = stats(t);
    sheet(t === DA.slot ? 'Your Team' : DA.manager(t), `<div class="rc" style="padding:4px 0 20px">${rings('', trio(s), 136, 16, 2, trioText(s))}${legend(s)}</div>
      ${s.mine.length ? kv(s.mine.map(x => [esc(x.p.name), `${x.p.pos}, pick ${x.n}`])) : '<p class="sub">No picks yet.</p>'}`);
  }
  function setup() {
    let teams = DA.teams, slot = DA.slot;
    const step = (id, label) => `<div class="kv"><span>${label}</span><div class="step"><button data-s="${id}-" aria-label="${label}, lower">&minus;</button><output id="${id}"></output><button data-s="${id}+" aria-label="${label}, higher">+</button></div></div>`;
    const d = sheet('Draft Setup', `<div class="list">${step('teams', 'Teams')}${step('slot', 'Draft Position')}<div class="kv"><span>Your Picks</span><span id="mine"></span></div></div><button class="go" id="restart">Start New Draft</button><p class="sub" style="text-align:center;margin-top:10px">This clears the picks made so far.</p>`);
    const show = () => { slot = Math.min(slot, teams); d.querySelector('#teams').textContent = teams; d.querySelector('#slot').textContent = slot; d.querySelector('#mine').textContent = [1, 2, 3, 4].map(r => r % 2 ? (r - 1) * teams + slot : r * teams - slot + 1).join(', '); };
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-s]'); if (!b) return;
      if (b.dataset.s === 'teams-') teams = Math.max(8, teams - 2); if (b.dataset.s === 'teams+') teams = Math.min(14, teams + 2);
      if (b.dataset.s === 'slot-') slot = Math.max(1, slot - 1); if (b.dataset.s === 'slot+') slot = Math.min(teams, slot + 1);
      show();
    });
    d.querySelector('#restart').onclick = () => { d.close(); DA.setup(teams, slot); };
    show();
  }

  // ---------- shared tabs ----------
  let pos = 'All', q = '';
  function players() {
    const target = DA.myTurn() ? DA.myAfter() : DA.myNext();
    return `${nav('Players')}<label class="find">${icon('find', 20)}<input class="q" id="q" type="search" autocomplete="off" placeholder="Search" aria-label="Search players" value="${esc(q)}"></label>${pills(pos)}
      ${target ? `<p class="sub" style="margin:0 4px 10px">Rings show the chance of lasting to pick ${target}.</p>` : ''}
      <div class="list">${listing(pos, q).map(p => row(p, target ? mini(DA.lasts(p, target)) : '', `${p.pos}, ${club(p)}, ranked ${nth(p.rank)}`)).join('') || '<p class="kv sub">No available player matches.</p>'}</div>`;
  }
  const medal = (on, a, b, text) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 89 27v46L50 96 11 73V27Z" fill="${on ? a : '#2c2c2e'}"/><path d="M50 4 89 27v46L50 50Z" fill="${on ? b : '#333336'}"/><path d="M50 4 11 27l39 23Z" fill="#fff" opacity="${on ? 0.35 : 0.05}"/><path d="M50 16 78.500 33v34L50 84 21.500 67V33Z" fill="${on ? '#141416' : '#232325'}"/><text x="50" y="59" text-anchor="middle" font-size="25" font-weight="700" fill="${on ? b : '#6e6e73'}" style="font-family:var(--round)">${text}</text></svg>`;
  function team() {
    const s = stats(), steal = s.mine.map(x => ({ ...x, d: x.n - x.p.rank })).sort((a, b) => b.d - a.d)[0];
    const slotName = x => x.slot === 'FLEX' ? 'FLX' : x.slot;
    const line = (x, i) => x.p ? `<button class="row" data-act="player:${x.p.id}"><span class="pos">${i < 7 ? slotName(x) : x.p.pos}</span><span><b>${esc(x.p.name)}</b><small>${x.p.pos}, ${club(x.p)}</small></span><span class="end sub">${nth(x.p.rank)}</span></button>`
      : `<div class="row"><span class="pos sub">${i < 7 ? slotName(x) : 'BN'}</span><span class="sub">Open</span><span></span></div>`;
    return `${nav('Team')}<div class="card rc">${rings('team', trio(s), 150, 18, 2, trioText(s))}${legend(s)}</div>
      <p class="sub" style="margin:0 4px">Value compares your players' expert ranks with where you picked them. Over 100% means bargains.</p>
      <h2>Starters</h2><div class="list">${s.roster.slice(0, 7).map(line).join('')}</div>
      <h2>Bench</h2><div class="list">${s.roster.slice(7).map((x, i) => line(x, i + 7)).join('')}</div>
      <h2>Awards</h2><div class="card aw"><div>${medal(steal && steal.d > 0, '#7bd800', '#c4ff2e', steal && steal.d > 0 ? '+' + steal.d : '+')}<b>Best Bargain</b><small>${steal && steal.d > 0 ? esc(steal.p.last) : 'Not yet'}</small></div>
      <div>${medal(s.starters === 7, '#e3003c', '#ff6a9a', '7')}<b>Lineup Set</b><small>${s.starters} of 7</small></div><div>${medal(s.mine.length === 14, '#00b9d6', '#1fffd1', '14')}<b>Full Roster</b><small>${s.mine.length} of 14</small></div></div>`;
  }
  function league() {
    const all = Array.from({ length: DA.teams }, (_, i) => ({ t: i + 1, s: stats(i + 1) }));
    all.sort((a, b) => b.s.value - a.s.value || a.t - b.t);
    return `${nav('League')}<p class="sub" style="margin:0 4px 12px">Ranked by draft value.</p><div class="list">${all.map(({ t, s }) => {
      const c = DA.counts(s.mine.map(x => x.p)), have = DA.POS.filter(p => c[p]).map(p => `${c[p]} ${p}`).join(', ');
      return `<button class="row" id="m${t}" data-act="team:${t}">${rings('lg' + t, trio(s), 46, 5.500, 1, trioText(s))}<span><b>${DA.manager(t)}</b><small>${have || 'No picks yet'}</small></span><span class="end val lime" style="font-size:22px">${Math.round(s.value * 100)}<small>%</small></span></button>`;
    }).join('')}</div>`;
  }

  // ---------- run ----------
  let cfg, tab = 'home';
  function render() {
    const app = $('#app'), old = app.querySelector('main'), y = old && old.dataset.tab === tab ? old.scrollTop : 0;
    const id = document.activeElement && document.activeElement.id, caret = id === 'q' ? document.activeElement.selectionStart : null;
    const tabs = [['home', cfg.tab, cfg.icon], ['players', 'Players', 'players'], ['team', 'Team', 'team'], ['league', 'League', 'league']];
    app.innerHTML = `<main data-tab="${tab}">${{ home: cfg.home, players, team, league }[tab]()}</main>
      <nav class="tabs">${tabs.map(([k, t, i]) => `<button id="t-${k}" data-act="tab:${k}" ${k === tab ? 'aria-current="page"' : ''}>${icon(i)}${t}</button>`).join('')}</nav>`;
    app.querySelector('main').scrollTop = y;
    const f = id && document.getElementById(id);
    if (f) { f.focus({ preventScroll: true }); if (caret !== null) f.setSelectionRange(caret, caret); }
    paintRings();
    if (cfg.after && tab === 'home') cfg.after();
  }
  function start(c) {
    cfg = c;
    const app = $('#app');
    app.addEventListener('input', e => { if (e.target.id === 'q') { q = e.target.value.trimStart().toLowerCase(); render(); } });
    app.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const [a, v] = b.dataset.act.split(':');
      if (a === 'tab') { tab = v; render(); }
      else if (a === 'pos') { pos = v; render(); }
      else if (a === 'player') playerSheet(+v);
      else if (a === 'team') teamSheet(+v);
      else if (a === 'draft') DA.pick(+v);
      else if (a === 'log') picker(`Who Did ${who()} Take?`);
      else if (a === 'any') picker('Draft a Player');
      else if (a === 'skip') DA.skip();
      else if (a === 'undo') DA.undo();
      else if (a === 'set') setup();
      else if (cfg.on) { cfg.on(a, v); render(); }
    });
    DA.on(render);
    DA.open(c.id, c.round);
  }
  return { start, esc, nth, stop, icon, rings, mini, stats, trio, trioText, legend, nav, row, waiting, who, where, club, ROLE, render };
})();
