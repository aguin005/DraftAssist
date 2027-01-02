// The app: Summary, Rounds, Players, NFL, Team and League, with Live opening over them during a draft.
(() => {
  const $ = q => document.querySelector(q);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const stop = t => t.endsWith('.') ? t : t + '.';   // no double period after Jr.
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  const day = d => d ? new Date(d.length === 10 ? d + 'T12:00' : d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
  // How long ago in words, so nobody has to work it out from a date.
  const age = d => Math.max(0, Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d.length === 10 ? d + 'T12:00' : d).setHours(0, 0, 0, 0)) / 864e5));
  const ago = d => ['today', 'yesterday'][age(d)] || (age(d) < 8 ? `${age(d)} days ago` : day(d));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ROLE = { QB: 'Quarterback', RB: 'Running Back', WR: 'Wide Receiver', TE: 'Tight End', K: 'Kicker', DEF: 'Defense' };
  const SPOT = { FLEX: 'FLX', SF: 'SF', BN: 'BN' };
  const colors = p => CLUBS[p && p.team] || CLUBS.FA;
  const club = p => CLUBS[p.team] ? CLUBS[p.team][0] : p.team;
  const brief = p => p.pos === 'DEF' ? 'Defense' : `${p.pos}, ${club(p)}`;
  const full = p => p.pos === 'DEF' ? 'Defense' : `${ROLE[p.pos]}, ${club(p)}`;

  const token = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const ICON = {
    rings: '<g fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="12" cy="12" r="9.4"/><circle cx="12" cy="12" r="5"/></g>',
    days: '<path fill="currentColor" d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm-1 6v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9H5Zm2.5 2.5h3v3h-3v-3Zm6 0h3v3h-3v-3Z"/>',
    players: '<path fill="currentColor" d="M4 5.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM8.5 6h12v2h-12V6ZM4 10.500a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4.5.5h12v2h-12v-2ZM4 15.500a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4.5.5h12v2h-12v-2Z"/>',
    team: '<path fill="currentColor" d="M8.5 3c1 1.5 6 1.5 7 0l3.3 1.400c1 .4 1.7 1.2 2 2.200L22 11l-3.8 1.400L17.5 11v9.500h-11V11l-.7 1.400L2 11l1.2-4.400c.3-1 1-1.8 2-2.200L8.5 3Z"/>',
    league: '<path fill="currentColor" d="M8.5 11a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.400Zm0 1.800c-3.7 0-7 1.9-7 4.6 0 1.3.9 2.1 2.2 2.100h9.600c1.3 0 2.2-.8 2.2-2.1 0-2.7-3.3-4.6-7-4.600ZM16.8 11.500a3 3 0 1 0-1.9-5.4 5.3 5.3 0 0 1-.5 4.400c.6.6 1.5 1 2.4 1Zm.2 1.500c-.6 0-1.2.1-1.8.2 1.5 1 2.4 2.5 2.4 4.2 0 .5-.1 1-.3 1.400h3.300c1.1 0 1.9-.7 1.9-1.8 0-2.3-2.7-4-5.5-4Z"/>',
    undo: '<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M9 14 4 9l5-5M4.5 9H14a5.5 5.5 0 0 1 0 11h-3"/>',
    gear: '<g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M4 7.500h8m6 0h2M4 16.500h2m6 0h8"/><circle cx="15" cy="7.5" r="2.6"/><circle cx="9" cy="16.5" r="2.6"/></g>',
    close: '<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" d="m6 6 12 12M18 6 6 18"/>',
    find: '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M16 16l4.5 4.500M11 17.500a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z"/>',
    more: '<path fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" d="m8 4 8 8-8 8"/>',
    shut: '<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="m5 9 7 7 7-7"/>',
    up: '<path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" d="M12 19V5m-6 6 6-6 6 6"/>',
    down: '<path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" d="M12 5v14m-6-6 6 6 6-6"/>',
    check: '<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="m5 12.5 4.8 4.800L19 7.5"/>',
    star: '<path fill="currentColor" d="m12 2.6 2.9 6 6.5.9-4.7 4.6 1.1 6.500L12 17.500l-5.8 3.1 1.1-6.500L2.6 9.500l6.5-.9 2.9-6Z"/>',
    no: '<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM5.8 5.800l12.4 12.4"/>',
    bell: '<path fill="currentColor" d="M12 2.500c-3.9 0-6.3 2.9-6.3 6.6 0 4.7-1.9 6-1.9 7.4 0 .7.5 1 1.3 1h13.800c.8 0 1.3-.3 1.3-1 0-1.4-1.9-2.7-1.9-7.4 0-3.7-2.4-6.6-6.3-6.600ZM9.3 19c.3 1.4 1.4 2.3 2.7 2.300s2.4-.9 2.7-2.300H9.300Z"/>',
    ball: '<g transform="rotate(-42 12 12)"><path fill="currentColor" d="M1.200 12C3.800 7 7.600 4.900 12 4.900S20.200 7 22.800 12c-2.600 5-6.400 7.100-10.800 7.100S3.800 17 1.200 12Z"/><path style="stroke:var(--ink)" stroke-width="1.700" stroke-linecap="round" d="M7.800 12h8.400M9.800 10v4M12 10v4M14.200 10v4"/></g>',
    plus: '<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M12 5v14M5 12h14"/>'
  };
  const icon = (n, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${ICON[n]}</svg>`;

  // ---------- motion ----------
  // Every movement made here goes through move(), so Reduce Motion stops all of them.
  const EASE = 'cubic-bezier(.2,.85,.2,1)', SPRING = token('--spring') || EASE;
  const move = (el, frames, ms, easing = EASE, more = {}) => calm.matches ? null : el.animate(frames, { duration: ms, easing, ...more });
  const shift = el => new DOMMatrix(getComputedStyle(el).transform).m42;
  // A number that changed rolls over like a counter: the old one leaves as the new one follows, downward when it counts down.
  const said = {};
  let drawn = 0;
  function roll(el, k) {
    const was = said[k], text = el.textContent, css = el.getAttribute('style') || '';
    said[k] = { text, css, at: drawn };
    if (!was || was.text === text || drawn - was.at > 1 || calm.matches) return;
    const old = el.cloneNode(), way = parseFloat(text) < parseFloat(was.text) ? 1 : -1, off = v => ({ transform: `translateY(${v * 105}%)`, opacity: 0 }), on = { transform: 'none', opacity: 1 };
    old.textContent = was.text; old.removeAttribute('id'); old.setAttribute('aria-hidden', 'true');
    old.style.cssText = `${was.css};position:absolute;left:${el.offsetLeft - (parseFloat(getComputedStyle(el).marginLeft) || 0)}px;top:${el.offsetTop}px;margin-top:0;pointer-events:none;animation:none`;
    el.before(old);
    if (el.matches('.line>*')) el.parentElement.classList.add('rolls');
    move(old, [on, off(way)], 480, SPRING, { fill: 'forwards' }).onfinish = () => { old.remove(); el.parentElement && el.parentElement.classList.remove('rolls'); };
    move(el, [off(-way), on], 480, SPRING);
  }
  const rollAll = () => document.querySelectorAll('[data-roll]').forEach(el => { const k = el.dataset.roll; el.removeAttribute('data-roll'); roll(el, k); });

  // The bars of a chart move from the last odds to the new ones.
  let bars = [];
  function moveBars() {
    document.querySelectorAll('.odds:not([data-ok])').forEach(el => {
      const now = [...el.children].map(b => Math.max(2, b.offsetHeight)); el.dataset.ok = 1;
      if (bars.length) [...el.children].forEach((b, i) => move(b, [{ transform: `scaleY(${(bars[i] || 2) / now[i]})` }, { transform: 'none' }], 420));
      bars = now;
    });
  }

  // A gesture introduces itself once, the first time its screen is seen: it moves a little, with one line of words that
  // leaves for good when the gesture is used or the line is closed. Kept apart from the drafts, so those stay as they are.
  const TOLD = 'draftassist-told', hints = {};
  function hint(k) {
    if (hints[k] === undefined) {
      hints[k] = false;
      try { const list = (localStorage.getItem(TOLD) || '').split(' ').filter(Boolean); if (!list.includes(k)) { localStorage.setItem(TOLD, [...list, k].join(' ')); hints[k] = true; } } catch (err) { /* without storage it would come back every time, so it stays away */ }
    }
    return hints[k];
  }
  const tip = (k, text) => hint(k) ? `<p class="tip" data-tip="${k}"><span>${text}</span><button class="ic" data-act="told:${k}" id="tip-${k}" aria-label="Close this tip">${icon('close', 16)}</button></p>` : '';
  function told(k) {
    hints[k] = false;
    document.querySelectorAll(`[data-tip="${k}"]`).forEach(e => { const a = move(e, [{ opacity: 1 }, { opacity: 0 }], 160, 'ease-out', { fill: 'forwards' }), go = () => {
      const next = e.nextElementSibling, y = next && next.getBoundingClientRect().top; e.remove();
      if (next) move(next, [{ transform: `translateY(${y - next.getBoundingClientRect().top}px)` }, { transform: 'none' }], 380);
    }; if (a) a.onfinish = go; else go(); });
  }

  // ---------- sheets that move ----------
  // A sheet goes back down where it came from. It leaves as a popover: still on top, while the page behind it already answers.
  // Browsers without popovers close it at once. v is the speed of the finger that threw it, in pixels per millisecond.
  function leave(d, gone, v = 0) {
    const shut = () => HTMLDialogElement.prototype.close.call(d);
    if (calm.matches || !d.showPopover) { shut(); return gone(); }
    const y = shift(d), far = innerHeight - d.getBoundingClientRect().top + y, kept = [...d.querySelectorAll('.in, .swipe, .hold')].map(e => [e, e.scrollTop, e.scrollLeft]);
    shut();
    d.classList.add('going'); d.popover = 'manual'; d.showPopover();
    kept.forEach(([e, t, l]) => { e.scrollTop = t; e.scrollLeft = l; });
    // The curve starts 2.25 times as fast as its average, so this length carries on at the speed of the finger.
    const a = move(d, [{ transform: `translateY(${y}px)` }, { transform: `translateY(${far}px)` }], v ? Math.max(160, Math.min(360, 2.25 * (far - y) / v)) : 360, 'cubic-bezier(.32,.72,0,1)', { fill: 'forwards' });
    d.going = a.onfinish = () => { d.going = a.onfinish = null; if (d.matches(':popover-open')) d.hidePopover(); a.cancel(); d.removeAttribute('popover'); d.classList.remove('going'); d.style.transform = ''; d.style.removeProperty('--pull'); gone(); };
  }
  // Pull it down by its top edge. It follows the finger, can be caught on its way, and a quick flick counts as much as a long pull.
  function pull(d, grip, hold, close) {
    let start = null, y0 = 0, y = 0, far = 1, trail = [];
    const put = v => { y = v; d.style.transform = `translateY(${v}px)`; d.style.setProperty('--pull', Math.max(0, Math.min(1, v / far))); };
    d.addEventListener('pointerdown', e => { if (e.isPrimary && !e.button && e.target.closest(grip)) { start = e.clientY; trail = [[e.timeStamp, e.clientY]]; } });
    d.addEventListener('pointermove', e => {
      if (start === null || !e.isPrimary) return;
      if (!d.classList.contains('held')) {
        if (Math.abs(e.clientY - start) < 6) return;
        y0 = shift(d); far = innerHeight - d.getBoundingClientRect().top + y0; start = e.clientY;
        d.getAnimations().forEach(a => a.cancel()); d.style.animation = 'none'; d.classList.add('held'); hold.setPointerCapture(e.pointerId);
      }
      trail = [...trail.filter(t => e.timeStamp - t[0] < 90), [e.timeStamp, e.clientY]];
      const v = y0 + e.clientY - start;
      put(v < 0 ? -20 * (1 - Math.exp(v / 80)) : v);   // upward it gives a little and holds
    });
    const stop = e => {
      if (start === null) return;
      start = null;
      if (!d.classList.contains('held')) return;
      d.classList.remove('held');
      const [t, at] = trail[0], v = e.type === 'pointerup' ? (e.clientY - at) / Math.max(8, e.timeStamp - t) : 0;
      if (v > 0.5 || (y > far * 0.4 && v > -0.2)) return close(v);
      const from = y; put(0);
      move(d, [{ transform: `translateY(${from}px)` }, { transform: 'none' }], 460, SPRING);
    };
    d.addEventListener('pointerup', stop); d.addEventListener('pointercancel', stop);
  }

  // ---------- rings ----------
  // Each colour has one job: chalk for starters and odds, turf for value, sky for the bench, flag yellow for the clock and what to tap next.
  // The colours themselves are in app.css. A ring runs from the dark one to the light one of the same hue.
  const HUE = Object.fromEntries(['chalk', 'turf', 'sky', 'flag'].map(k => [k, [token(`--${k}-deep`), token('--' + k)]]));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t))})`; };
  const last = {};
  function arcs(list, size, w, gap) {
    const c = size / 2, at = (r, a) => [c + r * Math.sin(a), c - r * Math.cos(a)].map(v => v.toFixed(2));
    return list.map(([hue, v], i) => {
      const r = c - w / 2 - i * (w + gap), [h0, h1] = HUE[hue], end = Math.min(v, 1.95) * 2 * Math.PI, steps = Math.max(1, Math.ceil(end / (size < 60 ? 0.3 : 0.13)));   // a small ring needs fewer steps to look round
      let s = `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${h1}" stroke-opacity=".2" stroke-width="${w}"/>`;
      if (v <= 0) return s;
      const p0 = at(r, 0);
      s += `<circle cx="${p0[0]}" cy="${p0[1]}" r="${w / 2}" fill="${h0}"/>`;
      for (let k = 0; k < steps; k++) {
        const a = end * k / steps, b = end * (k + 1) / steps, [x, y] = at(r, a), [x2, y2] = at(r, b + (k < steps - 1 ? 0.012 : 0));
        s += `<path d="M${x} ${y}A${r} ${r} 0 0 1 ${x2} ${y2}" fill="none" stroke="${mix(h0, h1, k / steps)}" stroke-width="${w}"/>`;
      }
      const e = at(r, end), sh = at(r, end + w * 0.13 / r);
      return s + (v > 0.88 ? `<circle cx="${sh[0]}" cy="${sh[1]}" r="${w / 2}" style="fill:color-mix(in srgb,${h0} 30%,var(--ink))" opacity=".5"/>` : '') + `<circle cx="${e[0]}" cy="${e[1]}" r="${w / 2}" fill="${h1}"/>`;
    }).join('');
  }
  // key: remembers the last value so the ring moves from there when a pick changes it.
  const rings = (key, list, size, w, gap = 2, label = '') => `<svg class="rings" data-key="${key}" data-r='${JSON.stringify(list)}' data-o="${size},${w},${gap}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(label)}"><g></g></svg>`;
  function paintRings() {
    const jobs = [...document.querySelectorAll('svg[data-key]')].map(el => {
      const to = JSON.parse(el.dataset.r), o = el.dataset.o.split(',').map(Number), k = el.dataset.key;
      const from = to.map(([h, v], i) => [h, k && last[k] && last[k][i] ? last[k][i][1] : 0]);
      last[k] = to; el.removeAttribute('data-key');
      return { g: el.firstChild, from, to, o, n: el.parentElement.querySelector('[data-pct]') };
    });
    // The number inside counts along with its ring.
    const put = t => jobs.forEach(j => { const v = j.to.map(([h, v], i) => [h, j.from[i][1] + (v - j.from[i][1]) * t]); j.g.innerHTML = arcs(v, ...j.o); if (j.n) j.n.textContent = DA.pct(v[0][1]); });
    if (calm.matches || !jobs.length) return put(1);
    const t0 = performance.now(), D = 800;
    const tick = n => { const x = Math.min(1, Math.max(0, n - t0) / D); put(1 - (1 - x) ** 3); if (x < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  // Small ring with the number inside, for lists.
  const mini = (v, hue = 'chalk', text = DA.pct(v), size = 44, w = 5) => {
    const r = (size - w) / 2, c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(text)}"><g fill="none" stroke="${HUE[hue][1]}" stroke-width="${w}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" opacity=".24"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-linecap="round" stroke-dasharray="${Math.max(0.01, Math.min(1, v) * c)} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/></g>${text ? `<text x="50%" y="50%" dy=".36em" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--chalk);font-family:var(--show)">${text}</text>` : ''}</svg>`;
  };
  const trio = s => [['chalk', s.starters / s.spots], ['turf', s.value], ['sky', s.seats ? s.bench / s.seats : 0]];
  const trioText = s => `Starters ${s.starters} of ${s.spots}, value ${Math.round(s.value * 100)} percent, bench ${s.bench} of ${s.seats}`;
  const legend = s => `<dl><div><dt>Starters</dt><dd class="val">${s.starters}/${s.spots}</dd></div><div><dt>Value</dt><dd class="val turf">${Math.round(s.value * 100)}<small>%</small></dd></div><div><dt>Bench</dt><dd class="val sky">${s.bench}/${s.seats}</dd></div></dl>`;

  // ---------- photos ----------
  // Player photos and club logos load straight from ESPN, or from Sleeper when ESPN has none. No copy is kept in this project.
  // The position shows until a photo loads, and stays if there is none.
  const seen = new Map();   // photo address: true once it has loaded, false if there is none
  const pic = (path, w, h) => `https://a.espncdn.com/combiner/i?img=/i/${path}.png&w=${w}&h=${h}`;
  const photos = (p, big) => p.pos === 'DEF' ? [pic('teamlogos/nfl/500-dark/' + (p.team === 'WAS' ? 'wsh' : p.team.toLowerCase()), big ? 300 : 120, big ? 300 : 120)]
    : [p.pic && pic('headshots/nfl/players/full/' + p.pic, big ? 420 : 180, big ? 305 : 131), `https://sleepercdn.com/content/nfl/players/${big ? '' : 'thumb/'}${p.id}.jpg`].filter(Boolean);
  // kind: pos is the small tile in lists, bust sits in a plate, cut is the large one beside a name.
  function shot(p, kind = 'pos') {
    const big = kind === 'cut', list = photos(p, big).filter(u => seen.get(u) !== false), [now, more = ''] = list, ok = seen.get(now);
    if (!now && big) return '';
    return `<span class="shot ${kind}${p.pos === 'DEF' ? ' logo' : ''}${ok ? ' ok' : ''}" style="${paint(p)}">${kind === 'cut' ? '' : `<i>${p.pos}</i>`}${now ? `<img src="${esc(now)}" data-more="${esc(more)}" alt="" draggable="false" referrerpolicy="no-referrer" ${ok ? 'decoding="sync"' : 'loading="lazy"'}>` : ''}</span>`;
  }
  document.addEventListener('load', e => { const i = e.target; if (i.tagName === 'IMG' && i.parentElement) { seen.set(i.getAttribute('src'), true); i.parentElement.classList.add('ok'); } }, true);
  document.addEventListener('error', e => {
    const i = e.target; if (i.tagName !== 'IMG' || !i.parentElement) return;
    seen.set(i.getAttribute('src'), false);
    if (i.dataset.more) { i.src = i.dataset.more; i.dataset.more = ''; } else if (i.parentElement.matches('.cut')) i.parentElement.remove(); else i.remove();
  }, true);

  // Photos lost to a dropped connection are asked for again once it is back.
  window.addEventListener('online', () => { for (const [u, ok] of seen) if (!ok) seen.delete(u); if (DA.players.length) render(); });

  // ---------- pieces ----------
  const ui = { tab: 'home', live: false, pos: 'All', spot: 'All', list: 'ranks', q: '', round: 1, page: 0 };
  const now = () => DA.current();
  const active = () => !!DA.draft && !DA.done();
  const mock = () => !!DA.draft && DA.draft.kind === 'mock';
  const who = () => DA.manager(DA.teamAt(now()));
  const code = n => `${DA.round(n)}.${String(DA.spot(n)).padStart(2, '0')}`;   // round 3, fifth pick reads 3.05
  const site = () => DA.SITES[DA.rules.site];
  const where = () => !DA.draft ? `${DA.season} Season` : DA.done() ? 'Draft complete' : `${mock() ? 'Mock, ' : ''}Round ${DA.round(now())}, Pick ${now()}`;
  const nav = title => `<div class="nav"><div><p>${where()}</p><h1>${title}</h1></div></div>`;
  const tag = p => DA.marks[p.id] === 't' ? `<i class="tag flag" title="Target">${icon('star', 15)}</i>` : DA.marks[p.id] === 'a' ? `<i class="tag" title="Avoid">${icon('no', 15)}</i>` : '';
  // Text that has a shorter form for when it doesn't fit: "J. Smith-Njigba" for a name, "Draft" for "Draft Smith-Njigba".
  const name = p => p.pos === 'DEF' ? `<span>${esc(p.name)}</span>` : `<span data-short="${esc(p.first[0])}. ${esc(p.last)}">${esc(p.name)}</span>`;
  const go = (id, act, text, short, cls = '') => `<button class="go${cls}" id="${id}" data-act="${act}" data-short="${esc(short)}">${esc(text)}</button>`;
  const row = (p, end = '', sub = brief(p), extra = '') => `<button class="row${DA.marks[p.id] === 'a' ? ' dim' : ''}" id="r${p.id}${extra}" data-act="player:${p.id}">${shot(p)}<span><b>${name(p)}${tag(p)}</b><small>${sub}</small></span><span class="end">${end}</span></button>`;
  // The colours of a player's club, for anything that belongs to him.
  const paint = p => `--c1:${colors(p)[1]};--c2:${colors(p)[2]}`;
  // A name set as wide as the space it has, like the plate on a jersey: s is the base size, x the largest, wide the widest letters allowed.
  const fit = (text, s, x = s, wide = 150, key = '') => `<b class="fit${/[gjpqy]/.test(text) ? '' : ' flat'}"${key && ` data-roll="${key}"`} data-s="${s}" data-x="${x}" data-wide="${wide}">${esc(text)}</b>`;
  // Your own players get a plate in their club's colours. Everyone else stays in a plain row.
  const plate = (p, lead, end, i = 0, sub = p.pos === 'DEF' ? '' : `, ${club(p)}`) => `<button class="plate" id="pl${p.id}" style="${paint(p)};--i:${i}" data-act="player:${p.id}"><span class="lead">${lead}</span><span class="who"><small><span data-short="${esc(p.first)}">${esc(p.first + sub)}</span>${tag(p)}</small><span class="line">${fit(p.last, 34)}</span></span>${shot(p, 'bust')}<span class="end">${end}</span></button>`;
  const link = (id, act, title, sub, end = icon('more', 15), pos = '') => `<button class="row${pos ? '' : ' flat'}" id="${id}" data-act="${act}">${pos ? `<span class="pos">${pos}</span>` : ''}<span><b><span class="full">${title}</span></b>${sub ? `<small>${sub}</small>` : ''}</span><span class="end">${end}</span></button>`;
  const HUEOF = { target: 'flag', run: 'sky', tier: 'pylon' };
  const alertRow = (a, i) => `<button class="alert" data-act="${a.p ? 'player:' + a.p.id : 'only:' + a.pos}" id="al${i}"><span class="pos ${HUEOF[a.kind]}">${icon(a.kind === 'target' ? 'star' : 'bell')}</span><span><b>${esc(a.title)}</b><small>${stop(esc(a.text))}</small></span></button>`;
  const alertCard = () => { const list = DA.alerts(); return list.length ? `<div class="card alerts" aria-live="polite">${list.map(alertRow).join('')}</div>` : ''; };
  const logIt = id => go(id, 'log', `Log ${who()}'s Pick`, 'Log This Pick');
  // The odds in words. When a player is unlikely to last, say how likely he is to be gone.
  const risk = (v, n) => v < 0.25 ? `${DA.pct(1 - v)} chance of being gone by pick ${n}.` : `${DA.pct(v)} chance of lasting to pick ${n}.`;
  // The next thing to do, wherever you are in the season.
  function action() {
    if (!DA.draft) return `<div class="two"><button class="go" id="mock" data-act="new:mock">Mock Draft</button><button class="go alt" id="real" data-act="new:real">Real Draft</button></div>`;
    if (DA.done()) return `<button class="go" id="report" data-act="report:${DA.draft.id}">See Draft Report</button>`;
    if (DA.myTurn()) return `<button class="go" id="open" data-act="live">You Are Up</button>`;
    if (mock()) return `<div class="two"><button class="go alt" id="open" data-act="live">Watch Live</button><button class="go" id="skip" data-act="skip">${DA.myNext() ? 'Skip to My Pick' : 'Finish Draft'}</button></div>`;
    return logIt('log');
  }

  // ---------- Summary ----------
  function gradeRow(h) {
    return `<button class="row" data-act="report:${h.id}" id="h${h.id}">${rings('h' + h.id, trio(h.rings), 44, 5, 1, trioText(h.rings))}<span><b>${h.kind === 'mock' ? 'Mock Draft' : 'Real Draft'}</b><small>${day(h.at)}, picked ${nth(h.slot)} of ${h.teams}</small></span><span class="end val">${h.grade}</span></button>`;
  }
  const gapEnd = p => `<span class="val turf" style="font-size:22px">+${p.gap}</span>`;
  const near = () => DA.rules.site === 'ffc' ? 'FFC' : site();
  // Say who the comparison comes from: only the experts until more sites open the new season.
  const rest = () => Object.entries(DA.sources).some(([k, v]) => v.date && k !== 'experts' && k !== DA.rules.site) ? 'Others' : 'Experts';
  const gapText = p => `${rest()} ${nth(p.rest)}, ${near()} ${nth(p.site)}`;
  function gapNote() {
    if (DA.rules.site === 'other') return 'Choose Sleeper, ESPN or Fantasy Football Calculator as your draft site to see who is priced too low there.';
    if (!DA.sources[DA.rules.site] || !DA.sources[DA.rules.site].date) return `${site()} has no ${DA.season} prices yet. Gaps appear here as soon as it does.`;
    return '';
  }
  function before() {
    const r = DA.rules, plan = DA.plan().slice(0, 3).filter(x => x.options[0]), gaps = DA.gaps(3);
    ui.face = plan[0] && plan[0].options[0].p;
    return `${r.set ? '' : `<button class="card setup rise" id="first" data-act="rules" style="--i:1"><span><b>Set Up Your League</b><small>Teams, scoring and lineup shape every suggestion</small></span>${icon('more', 15)}</button>`}
      <section class="poster"><p class="rise">You pick</p><button class="line" data-act="rules" id="slotbig" aria-label="You pick ${nth(r.slot)} of ${r.teams}. Change">${fit(nth(r.slot), 150, 250)}</button><p class="rise" style="--i:3">of ${r.teams} teams, ${DA.format()}. ${DA.myPicks().length > 2 ? `Your first picks are ${DA.myPicks().slice(0, 2).join(', ')} and ${DA.myPicks()[2]}.` : ''}</p><div class="rise" style="--i:4">${action()}</div></section>
      <h2 class="rise" style="--i:5">Your First Rounds</h2><p class="sub note rise" style="--i:5">Rings show the chance each player reaches you.</p><div class="plates">${plan.map((x, i) => plate(x.options[0].p, x.round, mini(x.options[0].chance), i + 5)).join('')}</div>${more('seerounds', 'tab:rounds', 'See All Rounds')}
      <h2>Price Gaps</h2>${gapNote() ? `<p class="sub">${gapNote()}</p>` : `<div class="list">${gaps.map(p => row(p, gapEnd(p), gapText(p), 'g')).join('')}</div>${more('seegaps', 'gaps', 'See All Price Gaps')}`}
      ${history()}${updated()}`;
  }
  const more = (id, act, text) => `<button class="more" id="${id}" data-act="${act}">${text}</button>`;
  const history = () => DA.history.length ? `<h2>Past Drafts</h2><div class="list">${DA.history.slice(0, 3).map(gradeRow).join('')}${DA.history.length > 3 ? link('allpast', 'past', '<span class="flag">See All and Compare</span>', '') : ''}</div>` : '';
  // Late means a missed update: they run weekly, and daily from July to September.
  const late = () => age(DA.built) > (/^0[6-8]$/.test(String(new Date().getMonth()).padStart(2, '0')) ? 2 : 9);
  const updated = () => `<button class="foot" id="src" data-act="sources">${late() ? `<b class="flag">Rankings are ${age(DA.built)} days old</b>, from ${day(DA.built)}` : `Rankings updated ${ago(DA.built)}`}</button>`;
  // Every pick from here to your second pick from now, with yours standing tall.
  function clock() {
    const n = now(), next = DA.myTurn() ? DA.myAfter() : DA.myNext();
    if (!next) return '';
    const to = Math.min(DA.total(), next + 4), from = Math.max(n + (DA.myTurn() ? 1 : 0), to - 27);
    return `<div class="card"><h3>Next Pick</h3><p class="val flag">${next}</p><p class="sub">${plural(DA.order().filter(x => x >= n && x < next).length, 'pick')} away</p><div class="bars" aria-hidden="true">${Array.from({ length: to - from + 1 }, (_, i) => { const me = DA.teamAt(from + i) === DA.slot; return `<i ${me ? 'class="me"' : ''} style="height:${me ? 100 : 30}%"></i>`; }).join('')}</div></div>`;
  }
  function runs() {
    const list = DA.recent(8).map(x => x.p).filter(Boolean), c = DA.counts(list), top = DA.SKILL.slice().sort((a, b) => c[b] - c[a])[0];
    if (!list.length) return '';
    return `<div class="card"><h3>Last ${plural(list.length, 'Pick')}</h3><p class="val sky">${c[top]}<small> ${top}</small></p><div class="bars lab">${DA.SKILL.map(p => `<span><i ${p === top ? 'class="top"' : ''} style="height:${c[p] / Math.max(1, c[top]) * 46}px"></i>${p}</span>`).join('')}</div></div>`;
  }
  function trends() {
    const n = now(), fall = DA.available().filter(p => DA.SKILL.includes(p.pos) && n - p.rank >= 3).slice(0, 2);
    const early = DA.recent(DA.teams).filter(x => x.p && DA.SKILL.includes(x.p.pos) && x.p.rank - x.n >= 5).sort((a, b) => (b.p.rank - b.n) - (a.p.rank - a.n)).slice(0, 2);
    const line = (p, up, v, t) => `<button class="row" data-act="player:${p.id}"><span class="pos ${up ? 'turf' : 'pylon'}">${icon(up ? 'up' : 'down')}</span><span><b>${name(p)}</b><small>${t}</small></span><span class="end val ${up ? 'turf' : 'pylon'}" style="font-size:22px">${v}</span></button>`;
    if (!fall.length && !early.length) return '';
    return `<h2>Trends</h2><div class="list">${fall.map(p => line(p, 1, '+' + (n - p.rank), `Still here, ranked ${nth(p.rank)}`)).join('')}${early.map(x => line(x.p, 0, x.n - x.p.rank, `Went early to ${esc(DA.manager(DA.teamAt(x.n)))}`)).join('')}</div>`;
  }
  // Look ahead. One bar for each coming pick, yours in yellow, and a lens to slide along them. The plates below drain as the
  // odds fall. Every number comes from DA.lasts(), worked out for all the picks before a finger touches it.
  const look = (() => {
    const PAD = 12, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    let picks = [], mine = [], tips = [], box, rule, lens, bars, rows, shown = [], x = 0, v = 0, goal = 0, frame = 0, last = 0, held = null, said = -1, W = 1, lag = 0, key = '', later, eye;
    const at = k => PAD + k / (picks.length - 1) * (W - 2 * PAD), list = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0];
    // From the pick on the clock, or the one after yours, past your next one. Keepers' picks are never made, so they are not here.
    function html(players) {
      const up = DA.myTurn(), all = DA.order().filter(n => up ? n > now() : n >= now()), own = all.reduce((a, n, i) => DA.teamAt(n) === DA.slot ? [...a, i] : a, []);
      picks = own.length ? all.slice(0, Math.max(own[0] + 15, own[1] + 3 < 48 ? own[1] + 3 : 0)) : []; mine = own.filter(i => i < picks.length); tips = players;
      if (picks.length < 3) { picks = []; return `<p class="sub note">Rings show the chance of lasting to pick ${up ? DA.myAfter() : DA.myNext()}.</p><div class="plates">${players.map(a => plate(a.p, a.p.pos, mini(up ? a.lasts : a.chance))).join('')}</div>`; }
      return `<div class="look mine"><p class="top2"><span>Estimated chance to reach</span><b>Pick ${picks[mine[0]]}</b></p><div class="rule" id="look" role="slider" tabindex="0" aria-label="Look ahead to a pick" aria-valuemin="${picks[0]}" aria-valuemax="${picks[picks.length - 1]}">${picks.map((n, i) => `<i${mine.includes(i) ? ' class="me"' : ''}></i>`).join('')}<span class="lens"></span></div><p class="sub turn"><span>Your next pick</span></p></div>
        <div class="plates drain">${players.map(a => plate(a.p, a.p.pos, mini(up ? a.lasts : a.chance))).join('')}</div>`;
    }
    // The page was drawn: take up the new pieces. The lens stays where it was as long as nobody has picked.
    function begin() {
      cancelAnimationFrame(frame); clearTimeout(later); if (eye) eye.disconnect(); frame = 0; held = null; v = lag = 0; said = -1; box = $('main .look');
      if (!box || !picks.length) { box = null; return; }
      const k = `${DA.draft.id}:${DA.made().length}:${picks.length}:${DA.slot}`; if (k !== key) goal = mine[0]; key = k; x = goal;
      rule = box.children[1]; lens = rule.lastChild; bars = [...rule.querySelectorAll('i')]; shown = [];
      rows = [...box.nextElementSibling.children].map((b, i) => {
        b.insertAdjacentHTML('afterbegin', '<span class="fill"></span>'); const c = b.querySelectorAll('.end circle')[1];
        return { fill: b.firstChild, who: b.querySelector('.who'), lead: b.querySelector('.lead'), ring: b.querySelector('.end svg'), arc: c, len: 2 * Math.PI * c.getAttribute('r'), txt: b.querySelector('.end text'), odds: picks.map(n => DA.lasts(tips[i].p, n)), was: '' };
      });
      size(); draw();
      rule.addEventListener('pointerdown', down);
      rule.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -99, End: 99 }[e.key]; if (d) { e.preventDefault(); used(); go(clamp(Math.round(goal) + d, 0, picks.length - 1)); } });
      if (!window.IntersectionObserver) return;
      eye = new IntersectionObserver(([e]) => { if (e.isIntersecting && hint('look')) { eye.disconnect(); said = -1; draw(); if (!calm.matches && !held) later = setTimeout(nudge, 500); } }, { threshold: 1, rootMargin: '0px 0px -150px' }); eye.observe(rule);
    }
    const size = () => { W = rule.clientWidth; bars.forEach((b, i) => { b.style.left = at(i) + 'px'; }); };
    function draw() {
      const n = picks.length, k = clamp(x, 0, n - 1), i = Math.min(n - 2, Math.floor(k)), f = k - i;
      lens.style.transform = `translateX(${at(x).toFixed(2)}px)`;
      // The picks under the lens stand taller, like under a loupe.
      bars.forEach((b, j) => { const d = j - x, g = Math.abs(d) > 4 ? 0 : Math.exp(-(d * d) / 1.1); if (shown[j] === g) return; shown[j] = g; const me = b.className === 'me'; b.style.transform = `scale(${(1 + 0.35 * g).toFixed(3)},${((me ? 0.8 : 0.34) + (me ? 0.2 : 0.42) * g).toFixed(3)})`; });
      rows.forEach(r => {
        const o = r.odds[i] + (r.odds[i + 1] - r.odds[i]) * f, t = DA.pct(o); if (r.was !== t) { r.was = t; r.txt.textContent = t; r.ring.setAttribute('aria-label', t); }
        r.arc.setAttribute('stroke-dasharray', `${Math.max(0.01, o * r.len).toFixed(2)} ${r.len.toFixed(2)}`); r.arc.style.opacity = clamp(o * 25, 0, 1);
        r.fill.style.transform = `translateX(${((o - 1) * 100).toFixed(2)}%)`; r.who.style.opacity = r.lead.style.opacity = 0.5 + 0.5 * clamp(o / 0.2, 0, 1);
      });
      const p = Math.round(k); if (p === said) return; said = p;
      const pick = picks[p], t = DA.teamAt(pick), me = t === DA.slot, w = DA.wants(t), own = mine.indexOf(p);
      const text = me ? (!own ? 'Your next pick' : mine[own - 1] === p - 1 ? 'Yours too, right after it' : 'Your pick after that') : `${DA.manager(t)} picks${pick === now() ? ' now' : ''}${w.length ? ', still needs ' + list(w) : ''}`;
      box.classList.toggle('mine', me); box.firstChild.lastChild.textContent = 'Pick ' + pick;
      box.lastElementChild.firstChild.textContent = hints.look ? 'Slide to look ahead' : text; box.classList.toggle('new', !!hints.look);
      rule.setAttribute('aria-valuenow', pick); rule.setAttribute('aria-valuetext', `Pick ${pick}. ${text}`);
    }
    function used() { clearTimeout(later); if (hints.look) { hints.look = false; said = -1; } }
    // The first time it comes into view, the lens looks ahead by itself and comes back.
    function nudge() { const home = goal; go(Math.min(picks.length - 1, home + 3)); later = setTimeout(() => go(home), 620); }
    function go(to) { goal = to; if (calm.matches) { x = to; v = 0; return draw(); } if (!frame) { last = 0; frame = requestAnimationFrame(tick); } }
    function tick(t) {
      let dt = last ? Math.min(0.034, (t - last) / 1000) : 1 / 60; last = t; frame = 0;
      if (held) {   // the lens catches up with the finger, then stays on it
        lag *= Math.exp(-dt * 22); if (Math.abs(lag) < 0.01) lag = 0; x = held.to + lag; draw(); if (lag) frame = requestAnimationFrame(tick); return;
      }
      for (; dt > 0; dt -= 0.004) { const h = Math.min(dt, 0.004); v += (-150 * (x - goal) - 19 * v) * h; x += v * h; }
      if (Math.abs(x - goal) < 0.004 && Math.abs(v) < 0.03) { x = goal; v = 0; return draw(); }
      draw(); frame = requestAnimationFrame(tick);
    }
    // Your own picks hold the lens a little.
    const sticky = k => { for (const m of mine) { const d = k - m; if (Math.abs(d) < 0.9) return m + Math.sign(d) * 0.9 * (Math.abs(d) / 0.9) ** 2.2; } return k; };
    const where = e => sticky(clamp((e.clientX - rule.getBoundingClientRect().left - PAD) / (W - 2 * PAD) * (picks.length - 1), 0, picks.length - 1));
    function down(e) {
      if (e.button > 0 || !e.isPrimary || innerWidth < 481 && (e.clientX < 20 || e.clientX > innerWidth - 20)) return;   // the edges belong to the phone's own back swipe
      try { rule.setPointerCapture(e.pointerId); } catch (err) { /* the finger is already gone */ }
      used(); const to = where(e); held = { id: e.pointerId, to, back: goal, log: [[e.timeStamp, to]] }; lag = calm.matches ? 0 : x - to; v = 0; rule.classList.add('on');
      if (calm.matches) { x = to; draw(); } else if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
    }
    addEventListener('pointermove', e => {
      if (!held || e.pointerId !== held.id) return; held.to = where(e); held.log.push([e.timeStamp, held.to]); while (held.log.length > 2 && e.timeStamp - held.log[0][0] > 90) held.log.shift();
      if (!frame) { x = held.to; draw(); }
    });
    const up = e => {
      if (!held || e.pointerId !== held.id) return; const h = held, a = h.log[0], b = h.log[h.log.length - 1], dt = b[0] - a[0]; held = null; rule.classList.remove('on');
      if (e.type !== 'pointerup') return go(h.back);   // the page scrolled, or a call came in
      v = dt > 8 && e.timeStamp - b[0] < 80 ? clamp((b[1] - a[1]) / dt * 1000, -90, 90) : 0;
      const end = x + v * 0.12; go(mine.slice().sort((p, q) => Math.abs(p - end) - Math.abs(q - end))[0]);   // it settles on one of your picks
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    addEventListener('resize', () => { if (!box || !box.isConnected) return; if (held) { const h = held; held = null; rule.classList.remove('on'); go(h.back); } shown = []; size(); draw(); });
    return { html, begin };
  })();
  function pickCard() {
    const tips = DA.advise(5);
    if (!DA.myTurn()) {
      const n = DA.untilMe(), left = DA.order().length - DA.made().length, prior = DA.recent(1)[0];
      ui.face = prior && prior.p || tips[0] && tips[0].p;
      return `<section class="poster"><p>${n ? 'You are up in' : 'Your team is set, with'}</p><div class="line">${fit(String(n || left), 150, 210, 150, 'left')}</div><p>${n ? (n === 1 ? 'pick' : 'picks') : (left === 1 ? 'pick' : 'picks') + ' left'}. ${esc(who())} is picking now.</p>${action()}</section>
        ${alertCard()}${tips.length ? `<h2>Could Reach You</h2>${look.html(tips)}` : ''}`;
    }
    if (!tips.length) { ui.face = null; return `<section class="poster"><p><b class="flag">You are up.</b> Nobody on the list is left.</p><button class="go" id="any" data-act="any">Log Your Pick</button></section>`; }
    const [a, ...rest] = tips, p = a.p;
    ui.face = p;
    return `<section class="poster"><p><b class="flag">You are up.</b> ${a.fills}.</p><button class="line" id="lead" data-act="player:${p.id}" aria-label="${esc(p.name)}, details"><span class="top"><small>${esc(p.first)}${tag(p)}</small>${shot(p, 'cut')}</span>${fit(p.last, 96, 150)}</button><p>${brief(p)}, ranked ${nth(p.rank)}. ${a.next ? risk(a.lasts, a.next) : 'This is your last pick.'}${a.wait ? ' If you wait, expect ' + stop(esc(a.wait.name)) : ''}</p>
      <div class="two"><button class="go alt" id="open" data-act="live">Open Live</button>${go('draft', 'draft:' + p.id, 'Draft ' + p.last, 'Draft')}</div></section>
      ${alertCard()}${rest.length ? `<h2>Also Consider</h2>${a.next ? look.html(rest) : `<div class="plates">${rest.map(x => plate(x.p, x.p.pos, '')).join('')}</div>`}${more('any', 'any', 'Someone Else')}` : ''}`;
  }
  const ringCard = () => { const s = DA.stats(); return `<h2>Team Rings</h2><button class="card" id="rc" data-act="tab:team"><span class="rc">${rings('sum', trio(s), 138, 17, 2, trioText(s))}${legend(s)}</span></button>`; };
  const during = () => `${pickCard()}${ringCard()}<div class="pair">${clock()}${runs()}</div>${trends()}`;
  function after() {
    const s = DA.stats(), r = DA.history.find(h => h.id === DA.draft.id) || DA.report();   // the grade you saved, also after new rankings
    ui.face = star(s);
    return `<section class="poster grade"><p>${mock() ? 'Your mock draft earned' : 'Your draft earned'}</p><div class="duo"><div class="line">${fit(r.grade, 150, 190)}</div>${rings('sum', trio(r.rings), 138, 17, 2, trioText(r.rings))}</div><p>${nth(r.place)} of ${r.teams} teams. Strongest at ${r.strong.pos}, thinnest at ${r.thin.pos}.</p>${action()}</section>
      <h2>Go Again</h2><div class="two"><button class="go alt" id="mock" data-act="new:mock">Mock Draft</button><button class="go alt" id="real" data-act="new:real">Real Draft</button></div>${history()}${updated()}`;
  }
  // The best player on a team: his club sets the colour once the team is what you are looking at.
  const star = s => s.mine.map(x => x.p).filter(Boolean).sort((a, b) => b.val - a.val)[0];
  const home = () => nav('Summary') + (!DA.draft ? before() : DA.done() ? after() : during());

  // ---------- Rounds ----------
  let count = -1, lastRound = 0;
  function roundsTab() {
    const plan = DA.plan(6), mine = DA.picksOf(DA.slot);
    const made = r => mine.find(x => DA.round(x.n) === r), ahead = r => plan.find(x => x.round === r);
    const key = DA.made().length + ':' + DA.rounds();
    if (key !== count) { count = key; const n = DA.myNext(); ui.round = n ? DA.round(n) : DA.rounds(); }
    const turned = lastRound && lastRound !== ui.round; lastRound = ui.round;   // another round: its name spreads out like in Live
    const strip = Array.from({ length: DA.rounds() }, (_, i) => {
      const r = i + 1, a = ahead(r), m = made(r), v = m ? 1 : a && a.options[0] ? a.options[0].chance : 0;
      return `<button id="rd${r}" data-act="round:${r}" ${r === ui.round ? 'aria-current="true"' : ''} aria-label="Round ${r}, ${m ? (m.p ? esc(m.p.name) : 'pick made') : 'odds ' + DA.pct(v)}">${mini(v, m ? 'turf' : 'chalk', '', 38, 4.5)}<span>${r}</span></button>`;
    }).join('');
    const slot = DA.draft ? '' : `<div class="card slot"><span><b>Draft Position</b><small>${DA.teams} teams, ${DA.format()}</small></span><span class="step"><button id="less" data-act="slot:-1" aria-label="Earlier position">&minus;</button><output>${DA.slot}</output><button id="more" data-act="slot:1" aria-label="Later position">+</button></span></div>`;
    return `${nav('Rounds')}${slot}<div class="strip">${strip}</div><div${turned ? ' class="enter"' : ''}>${roundDetail(made(ui.round), ahead(ui.round))}</div>`;
  }
  function roundDetail(m, a) {
    const foot = `<div style="margin-bottom:14px">${action()}</div>`;
    if (m) {
      ui.face = m.p;
      const d = m.p && DA.SKILL.includes(m.p.pos) && !m.kept ? m.n - m.p.rank : null;
      return `<div class="hero">${rings('hero', [['turf', 1]], 212, 25, 2, 'Pick made')}<div class="turf">${icon('check', 86)}</div></div>
        <div class="name"><div class="top"><p>${m.p ? esc(m.p.first) : ''}</p>${m.p ? shot(m.p, 'cut') : ''}</div><div class="line">${fit(m.p ? m.p.last : 'Not Listed', 72, 110)}</div><p>${m.kept ? `Your keeper in round ${DA.round(m.n)}` : `Drafted at pick ${m.n}`}</p></div>
        ${m.p ? `<div class="list"><div class="kv"><span>Position</span><span>${m.p.pos} ${m.p.posRank}, ${club(m.p)}</span></div>${DA.SKILL.includes(m.p.pos) ? `<div class="kv"><span>Rank</span><span>${nth(m.p.rank)}</span></div>` : ''}${d === null ? '' : `<div class="kv"><span>Value</span><span class="${d < 0 ? 'pylon' : 'turf'}">${d ? `${plural(Math.abs(d), 'pick')} ${d > 0 ? 'late' : 'early'}` : 'Right on rank'}</span></div>`}</div>` : ''}${foot}`;
    }
    if (!a || !a.options[0]) return `<p class="sub">No targets for this round.</p>${foot}`;
    ui.face = a.options[0].p;
    const live = active() && DA.myTurn() && a.n === now(), top = a.options[0], p = top.p, next = DA.myAfter(), odds = live ? 1 - (next ? DA.lasts(p, next) : 0) : top.chance;
    return `<div class="hero">${rings('hero', [[live ? 'flag' : 'chalk', odds]], 212, 25, 2, live && !next ? 'Your last pick' : `${DA.pct(odds)} chance`)}<div>${live && !next ? '<b>Last</b><span>pick of<br>your draft</span>' : `<b data-pct>${DA.pct(odds)}</b><span>${live ? 'odds of being' : 'to be there'}<br>${live ? `gone by pick ${next}` : `at pick ${a.n}`}</span>`}</div></div>
      <div class="name"><div class="top"><p>${esc(p.first)}${tag(p)}</p>${shot(p, 'cut')}</div><button class="line" id="rname" data-act="player:${p.id}" aria-label="${esc(p.name)}, details">${fit(p.last, 72, 110)}</button><p>${brief(p)}. ${a.fills}.</p></div>
      ${live ? `<div style="margin-bottom:14px">${go('draft', 'draft:' + p.id, 'Draft ' + p.last, 'Draft')}</div>` : foot}
      ${live && !next ? '' : chart(p, live ? next : a.n)}
      ${a.options.length > 1 ? `<h2>${live ? 'Also Consider' : 'More Targets'}</h2><div class="list">${a.options.slice(1).map(o => row(o.p, live && !next ? '' : mini(live ? DA.lasts(o.p, next) : o.chance))).join('')}</div>` : ''}`;
  }
  // How this player's odds fade from pick to pick.
  function chart(p, n) {
    const from = Math.max(now(), n - 14), to = Math.min(DA.total(), n + 10), xs = Array.from({ length: to - from + 1 }, (_, i) => from + i);
    if (xs.length < 3) return '';
    return `<div class="card"><h3>Odds by Pick<span class="val" style="font-size:20px">Pick ${n}</span></h3><div class="odds" role="img" aria-label="Odds fall from ${DA.pct(DA.lasts(p, from))} at pick ${from} to ${DA.pct(DA.lasts(p, to))} at pick ${to}">${xs.map(x => `<i class="${x === n ? 'me' : ''}" style="height:${DA.lasts(p, x) * 100}%"></i>`).join('')}</div><div class="ax"><span>Pick ${from}</span><span>Pick ${to}</span></div></div>`;
  }

  // ---------- Players ----------
  const match = (p, q) => DA.plain(p.name + ' ' + club(p) + ' ' + p.team).includes(DA.plain(q));
  const pills = (pos, act = 'pos', id = 'p') => { const all = ['All', ...DA.POS]; return `<div class="seg pills" data-k="${act}" style="--n:${all.length};--at:${all.indexOf(pos)}"><i class="thumb"></i>${all.map(x => `<button id="${id}${x}" data-act="${act}:${x}" aria-pressed="${x === pos}">${x}</button>`).join('')}</div>`; };
  const seg = (id, items, on) => `<div class="seg" role="group" data-k="${id}" style="--n:${items.length};--at:${items.findIndex(x => String(x[0]) === String(on))}"><i class="thumb"></i>${items.map(([v, t]) => `<button id="${id}-${v}" data-act="${id}:${v}" aria-pressed="${String(v) === String(on)}">${t}</button>`).join('')}</div>`;
  const field = (id = '', v = '') => `<label class="find">${icon('find', 20)}<input class="q" ${id ? `id="${id}"` : ''} type="search" autocomplete="off" enterkeyhint="search" placeholder="Search" aria-label="Search players" value="${esc(v)}"></label>`;
  function playersTab() {
    const target = DA.myTurn() && DA.draft ? DA.myAfter() : DA.myNext(), ok = p => (ui.pos === 'All' || p.pos === ui.pos) && match(p, ui.q);
    const ring = p => target ? mini(DA.lasts(p, target)) : '';
    let body = '', note = target ? `Rings show the chance of lasting to pick ${target}.` : '';
    if (ui.list === 'ranks') body = `<div class="list">${DA.available().filter(ok).slice(0, 60).map(p => row(p, ring(p), `${brief(p)}, ranked ${nth(p.rank)}`)).join('') || '<p class="kv sub">No available player matches.</p>'}</div>`;
    if (ui.list === 'gaps') {
      const list = DA.gaps(80).filter(ok), long = DA.sources.experts && DA.sources.experts.kind === 'long';
      note = gapNote() || `Players who cost less on ${near()} than their rank elsewhere. The most valuable gaps come first.${long ? ` Expert ranks are long-term until the ${DA.season} list arrives, so young players can look cheaper than they are.` : ''}`;
      body = gapNote() ? `<button class="go alt" data-act="rules">Change Draft Site</button>` : `<div class="list">${list.map(p => row(p, gapEnd(p), gapText(p))).join('') || '<p class="kv sub">No gaps for this position right now.</p>'}</div>`;
    }
    if (ui.list === 'mine') {
      const pick = m => DA.players.filter(p => DA.marks[p.id] === m && ok(p)), gone = DA.taken(), line = p => row(p, gone.has(p.id) ? '<span class="sub">Taken</span>' : ring(p));
      const t = pick('t'), a = pick('a');
      note = 'Targets move up in every suggestion. Avoided players are never suggested.';
      body = `<h2>Targets</h2><div class="list">${t.map(line).join('') || '<p class="kv sub">Open a player and tap Target.</p>'}</div><h2>Avoids</h2><div class="list">${a.map(line).join('') || '<p class="kv sub">Open a player and tap Avoid.</p>'}</div>`;
    }
    return `${nav('Players')}${seg('list', [['ranks', 'Rankings'], ['gaps', 'Price Gaps'], ['mine', 'My List']], ui.list)}${field('q', ui.q)}${pills(ui.pos)}${note ? `<p class="sub note">${note}</p>` : ''}${body}`;
  }

  // ---------- NFL ----------
  // Every club and its starters, strongest first. Players turn gray once they are drafted.
  function nflTab() {
    const list = DA.clubs(), f = DA.power, all = ui.spot === 'All', by = new Map();
    for (let t = 1; t <= DA.teams; t++) DA.picksOf(t).forEach(x => { if (x.p) by.set(x.p.id, t); });
    ui.face = list[0];
    const cell = x => {
      const p = x.p, t = p && by.get(p.id), mark = p && DA.marks[p.id];
      if (!p) return `<span class="spot gone"><small>${x.slot}</small>Open</span>`;
      return `<button class="spot${t ? ' gone' : ''}" id="nf${p.id}" data-act="player:${p.id}" aria-label="${x.slot}, ${esc(p.name)}${t ? `, taken by ${esc(DA.manager(t))}` : ''}">${shot(p, 'bust')}${t === DA.slot ? `<i class="mark1">${icon('check', 14)}</i>` : mark === 't' && !t ? `<i class="mark1">${icon('star', 14)}</i>` : ''}<small>${x.slot}</small><span class="line">${fit(p.last, 14, 14, 100)}</span></button>`;
    };
    const card = (c, i) => {
      const line = c.line.filter(x => all || x.pos === ui.spot), left = c.line.filter(x => x.p && !by.has(x.p.id)).length;
      return `<section class="club"${i > 3 ? ' data-wait' : ''} style="${paint(c)}" aria-label="${club(c)}"><header><b>${c.fpi === null ? '' : c.rank}</b><span><h2>${club(c)}</h2><small>${c.off ? `Offense ranks ${nth(c.off)}` : ''}${DA.draft ? `${c.off ? ', ' : ''}${left} of ${c.line.length} left` : ''}</small></span><b>${c.fpi === null ? '' : (c.fpi < 0 ? '&minus;' : '+') + Math.abs(c.fpi).toFixed(1)}</b></header><div class="spots${all ? '' : ' few'}" style="--n:${all ? 4 : line.length}">${line.map(cell).join('')}</div></section>`;
    };
    const note = f ? `Ranked by ESPN's ${f.season} Football Power Index, ${day(f.date)}. The number is points above or below an average team.` : 'Team strength is not available right now, so clubs are in alphabetical order.';
    return `${nav('NFL Teams')}${pills(ui.spot, 'spot', 'n')}<p class="sub note">${note}</p><div class="clubs">${list.map(card).join('')}</div>`;
  }

  // ---------- Team ----------
  // Awards wear the colour of what they reward: value, starters, bench.
  const medal = (on, hue, text) => {
    const [deep, light] = on ? HUE[hue] : ['var(--rim)', 'var(--line)'], part = (d, fill, more = '') => `<path d="${d}" style="fill:${fill}"${more}/>`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${part('M50 4 89 27v46L50 96 11 73V27Z', deep)}${part('M50 4 89 27v46L50 50Z', light)}${part('M50 4 11 27l39 23Z', 'var(--chalk)', ` opacity="${on ? 0.35 : 0.05}"`)}${part('M50 16 78.5 33v34L50 84 21.5 67V33Z', on ? 'var(--ink)' : 'var(--glass2)')}<text x="50" y="59" text-anchor="middle" font-size="25" font-weight="700" style="fill:${on ? light : 'var(--dim)'};font-family:var(--show)">${text}</text></svg>`;
  };
  function teamTab() {
    const s = DA.stats(), steal = s.mine.filter(x => x.p && !x.kept && DA.SKILL.includes(x.p.pos)).map(x => ({ ...x, d: x.n - x.p.rank })).sort((a, b) => b.d - a.d)[0], got = steal && steal.d > 0;
    ui.face = star(s) || ui.face;
    const place = x => x.slot === 'BN' && x.p ? x.p.pos : SPOT[x.slot] || x.slot, end = p => DA.SKILL.includes(p.pos) ? nth(p.rank) : '';
    const line = (x, i) => x.p ? plate(x.p, place(x), end(x.p), i) : `<div class="plate empty"><span class="lead">${place(x)}</span><span class="who">Open</span></div>`;
    const n = s.mine.length, all = DA.rounds();
    return `${nav('Team')}${DA.draft && DA.done() ? `<div style="margin-bottom:12px">${action()}</div>` : ''}<div class="card rc">${rings('team', trio(s), 150, 18, 2, trioText(s))}${legend(s)}</div>
      <p class="sub note">Value compares your players' ranks with where you picked them. Over 100% means bargains.</p>
      <h2>Starters</h2><div class="plates">${s.roster.filter(x => x.slot !== 'BN').map(line).join('')}</div>
      ${s.seats ? `<h2>Bench</h2><div class="plates">${s.roster.filter(x => x.slot === 'BN').map(line).join('')}</div>` : ''}
      <h2>Awards</h2><div class="card aw"><div>${medal(got, 'turf', got ? '+' + steal.d : '+')}<b>Best Bargain</b><small>${got ? esc(steal.p.last) : 'Not yet'}</small></div>
      <div>${medal(s.starters === s.spots, 'chalk', s.spots)}<b>Lineup Set</b><small>${s.starters} of ${s.spots}</small></div><div>${medal(n === all, 'sky', all)}<b>Full Roster</b><small>${n} of ${all}</small></div></div>`;
  }

  // ---------- League ----------
  const chips = list => list.length ? `Needs ${list.join(', ')}` : 'Lineup set, adding depth';
  function needCard(r) {
    const top = Math.max(1, ...DA.SKILL.map(p => r.count[p]));
    return `<div class="card"><h3>Before Pick ${r.to}<span class="sub">${plural(r.teams, 'team')}</span></h3><div class="bars lab need">${DA.SKILL.map(p => `<span><b>${r.count[p]}</b><i ${r.count[p] === top ? 'class="top"' : ''} style="height:${r.count[p] / top * 64}px"></i>${p}</span>`).join('')}</div><p class="sub" style="margin-top:10px">Teams that still need a starter at each position.</p></div>`;
  }
  function leagueTab() {
    const T = Array.from({ length: DA.teams }, (_, i) => i + 1);
    if (!DA.draft) return `${nav('League')}<p class="sub note">Name your rivals here. During a draft, this shows what each team still needs.</p><div class="list">${T.map(t => link('m' + t, 'team:' + t, esc(DA.manager(t)), `Pick ${DA.pickNo(t, 1)}, then ${DA.pickNo(t, 2)}`, icon('more', 15), t)).join('')}</div>`;
    const r = active() ? DA.rivals() : null, all = T.map(t => ({ t, s: DA.stats(t) })).sort((a, b) => b.s.power - a.s.power || a.t - b.t), mean = all.reduce((a, x) => a + x.s.power, 0) / all.length || 1;
    return `${nav('League')}${r && r.list.length ? `${needCard(r)}<h2>Picking Before You</h2><div class="list">${r.list.slice(0, 26).map(x => link('n' + x.n, 'team:' + x.t, esc(DA.manager(x.t)), chips(x.wants), `<span class="sub">${code(x.n)}</span>`, x.t)).join('')}</div>` : ''}
      <h2>Standings</h2><p class="sub note">Team strength so far, where 100% is the league average.</p><div class="list">${all.map(({ t, s }) => {
        const c = DA.counts(s.mine.map(x => x.p).filter(Boolean)), have = DA.POS.filter(p => c[p]).map(p => `${c[p]} ${p}`).join(', ');
        return `<button class="row" id="m${t}" data-act="team:${t}">${rings('lg' + t, trio(s), 44, 5, 1, trioText(s))}<span><b><span class="full">${esc(DA.manager(t))}</span></b><small>${have || 'No picks yet'}</small></span><span class="end val" style="font-size:22px">${s.power ? Math.round(s.power / mean * 100) + '<small>%</small>' : ''}</span></button>`;
      }).join('')}</div>`;
  }

  // ---------- Live ----------
  const liveTop = text => `<div class="head"><p class="big flag"><b data-roll="code">${code(now())}</b><span>${text}</span></p><button class="ic glass" id="shut" data-act="shut" aria-label="Close Live">${icon('shut')}</button></div>`;
  function liveUp() {
    const tips = DA.advise(5), warn = DA.alerts()[0];
    if (!tips.length) return `${liveTop('You are up')}<div class="hold"><p>Nobody on the list is left.</p></div><div class="pad"><button class="go" id="lany" data-act="any">Log Your Pick</button><button id="lundo" data-act="undo" class="plain">Undo Last Pick</button></div>`;
    ui.page = Math.min(ui.page, tips.length - 1);
    const p = tips[ui.page].p;
    return `${liveTop('You are up')}${warn ? `<button class="banner" data-act="${warn.p ? 'player:' + warn.p.id : 'any'}"><span><b>${esc(warn.title)}</b><small>${stop(esc(warn.text))}</small></span><span class="${HUEOF[warn.kind]}">${icon(warn.kind === 'target' ? 'star' : 'bell')}</span></button>` : ''}
      <div class="swipe" tabindex="0" aria-label="Suggested players">${tips.map(a => `<section class="one"><div><div class="top"><p class="first">${esc(a.p.first)}${tag(a.p)}</p>${shot(a.p, 'cut')}</div><h1 class="line">${fit(a.p.last, 104, 168)}</h1><p class="role">${full(a.p)}</p></div>
        <div class="facts"><p class="big"><b>${a.p.pos}${a.p.posRank}</b><span>${a.fills}</span></p>
        ${DA.SKILL.includes(a.p.pos) ? `<p class="big"><b>${a.p.rank}</b><span>${a.p.gap >= 4 ? `Overall rank, ${a.p.gap} spots cheaper on your site` : 'Overall rank'}</span></p>` : ''}
        ${a.next ? `<p class="big"><b>${a.lasts < 0.25 ? `${DA.pct(1 - a.lasts)}</b><span>Likely gone by` : `${DA.pct(a.lasts)}</b><span>Chance of lasting to`} pick ${a.next}</span></p>` : ''}</div>
        <p class="wait">${a.wait ? 'If you wait, expect ' + stop(esc(a.wait.name)) : a.next ? '' : 'This is your last pick.'}</p></section>`).join('')}</div>
      <div class="dots${tips.length > 1 && hint('squeeze') ? ' new' : ''}">${tips.map((a, i) => `<button data-act="page:${i}" id="dot${i}" aria-label="Suggestion ${i + 1}: ${esc(a.p.name)}" ${i === ui.page ? 'aria-current="true"' : ''}><i></i></button>`).join('')}${tips.length > 1 ? `<p class="cap" aria-hidden="true">${tips[0].next ? `Chance of lasting to pick ${tips[0].next}` : 'Your last pick'}</p>${hint('squeeze') ? '<button class="say" data-act="heard">Pull up to compare them all</button>' : ''}<button class="all" id="lall" data-act="compare" aria-pressed="false" aria-label="Compare all ${tips.length}">${icon('players')}</button>` : ''}</div>
      <div class="ctl"><button id="lundo" data-act="undo" ${DA.made().length ? '' : 'disabled'}><span class="glass">${icon('undo')}</span>Undo</button>
      <button class="main" id="ldraft" data-act="draft:${p.id}" aria-label="Draft ${esc(p.name)}"><span class="glass gold">${icon('check')}</span><b>Draft</b></button>
      <button id="lany" data-act="any"><span class="glass">${icon('find')}</span>Other</button></div>`;
  }
  function liveHold() {
    const n = DA.untilMe(), next = DA.myNext(), made = DA.order(), at = DA.made().length, left = next ? n : made.length - at;
    const prev = made.slice(0, at).reduce((a, x, i) => DA.teamAt(x) === DA.slot ? i + 1 : a, 0), prior = DA.recent(1)[0], r = DA.rivals(), tips = DA.advise(2), warn = DA.alerts()[0];
    const hot = tips[0] && r && r.teams && DA.round(now()) > 2 && DA.SKILL.includes(tips[0].p.pos) ? tips[0].p.pos : null, p = prior && prior.p;
    return `${liveTop(next || !mock() ? `${esc(who())} is picking` : 'Your team is set')}
      <div class="hold"><div class="dial">${rings('dial', [['flag', Math.max(0.02, 1 - left / Math.max(1, left + at - prev))]], 200, 22, 2, `${left} picks to go`)}<div><b data-roll="dial">${left}</b><span>${left === 1 ? 'pick' : 'picks'} ${next ? 'until you' : 'left'}</span></div></div>
      <div class="feed" aria-live="polite">${prior ? `<div class="top"><p>${DA.teamAt(prior.n) === DA.slot ? 'You' : esc(DA.manager(DA.teamAt(prior.n)))} took${p ? ' ' + esc(p.first) : ''}</p>${p ? shot(p, 'cut') : ''}</div><div class="line">${fit(p ? p.last : 'Not Listed', 72, 96)}</div><p>${p ? brief(p) : ''}</p>` : `<p>First pick of the draft</p><div class="line">${fit(who() === 'You' ? 'You' : who(), 72, 96)}</div>`}</div>
      <div class="next">${warn ? `<div class="list">${alertRow(warn, 'l')}</div>` : hot ? `<p>${r.count[hot] || 'None'} of the ${plural(r.teams, 'team')} before you ${r.count[hot] === 1 ? 'needs' : 'need'} ${hot === 'RB' ? 'an' : 'a'} ${hot}.</p>` : ''}${tips.length ? `<div class="plates">${tips.map(a => plate(a.p, a.p.pos, mini(a.chance)).replace('id="pl', 'id="hp')).join('')}</div>` : ''}</div></div>
      <div class="pad">${mock() ? `<button class="go" id="lskip" data-act="skip">${next ? 'Skip to My Pick' : 'Finish Draft'}</button>` : logIt('llog')}
      <div class="two"><button id="lundo" data-act="undo" class="plain" ${at ? '' : 'disabled'}>Undo Last Pick</button><button id="lend" data-act="end" class="plain">End Draft</button></div></div>`;
  }
  function liveEnd() {
    const r = DA.report(), s = r.rings;
    return `<div class="head"><p class="big flag"><span>Draft complete</span></p><button class="ic glass" id="shut" data-act="shut" aria-label="Close Live">${icon('shut')}</button></div>
      <div class="hold fin"><div class="feed"><p>${nth(r.place)} of ${r.teams} teams</p><div class="line">${fit(r.grade, 200, 300)}</div></div><div class="rc">${rings('end', trio(s), 150, 18, 2, trioText(s))}${legend(s)}</div></div>
      <div class="pad"><button class="go" id="lrep" data-act="report:${r.id}">See Draft Report</button><button id="lundo" data-act="undo" class="plain">Undo Last Pick</button></div>`;
  }
  const show = (i, smooth) => { const w = $('#live .swipe'); if (w) w.scrollTo({ left: i * w.clientWidth, behavior: smooth && !calm.matches ? 'smooth' : 'auto' }); };
  // Keep the Draft button and dots on the player in view.
  function sync(i) {
    const a = DA.advise(5)[i]; if (!a) return;
    ui.page = i; tint($('#live'), a.p);
    const b = $('#ldraft'); b.dataset.act = 'draft:' + a.p.id; b.setAttribute('aria-label', 'Draft ' + a.p.name);
    document.querySelectorAll('#live .dots button').forEach((d, k) => k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
  }
  // The cards of Live have no room to scroll, so that a finger can pull them. What doesn't fit takes from the photo first, then from the name.
  function snug() {
    const w = $('#live .swipe'); if (!w) return;
    const cards = [...w.children], over = () => Math.max(...cards.map(c => c.scrollHeight - c.clientHeight)), names = [...w.querySelectorAll('.fit')];
    w.classList.remove('snug', 'bare', 'over');
    names.filter(n => n.dataset.full).forEach(n => { [n.dataset.s, n.dataset.x] = n.dataset.full.split(','); delete n.dataset.full; n.removeAttribute('data-ok'); }); fitAll();
    let o = over();
    const cut = w.querySelector('.cut');
    if (o > 0 && cut) { const h = cut.offsetHeight - o; w.style.setProperty('--cut', h + 'px'); w.classList.add(h < 44 ? 'bare' : 'snug'); o = over(); }
    for (let i = 0; o > 0 && i < 3; i++, o = over()) {
      const tall = Math.max(...names.map(n => parseFloat(n.style.fontSize)));
      names.forEach(n => { n.dataset.full = n.dataset.full || `${n.dataset.s},${n.dataset.x}`; n.dataset.x = Math.max(44, tall - o - 1); n.dataset.s = Math.min(n.dataset.s, n.dataset.x); n.removeAttribute('data-ok'); }); fitAll();
    }
    w.classList.toggle('over', o > 0);   // a phone on its side: the cards scroll as they always did
  }
  // Squeeze to compare. Pull the player up and all the suggestions fold into one stack, his big name into his own plate.
  // t runs from 0, one player, to 1, the stack. It follows the finger, can be caught on its way, and a spring does the rest.
  const deck = (() => {
    const STEPS = [50, 62.5, 75, 87.5, 100, 112.5, 125, 137.5, 150], pts = new Map(), GAP = 6;
    const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), blend = (a, b, k) => a + (b - a) * k, put = (e, k, v) => { if (e[k] !== v) e[k] = v; };
    let el, swipe, cards, tips = [], plates = [], hero = 0, t = 0, v = 0, goal = 0, frame = 0, last = 0, H = 0, D = 220, big = null, held = null, moved = false, later, key = '';
    const ready = () => !!el && el.isConnected && el.previousElementSibling === swipe;
    // How wide each name is at a few letter widths, so every size in between is looked up and never measured.
    function measure(names) {
      const box = document.createElement('div'); box.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;width:0;height:0;overflow:hidden';
      box.innerHTML = names.map(n => STEPS.map(s => `<b class="fit" data-ok style="position:absolute;font-size:100px;font-stretch:${s}%">${esc(n)}</b>`).join('')).join('');
      el.append(box); const w = [...box.children].map(b => b.getBoundingClientRect().width / 100); box.remove();
      return names.map((n, i) => w.slice(i * STEPS.length, (i + 1) * STEPS.length));
    }
    const stretch = (w, want) => { if (want <= w[0]) return 50; for (let i = 1; i < w.length; i++) if (want <= w[i]) return blend(STEPS[i - 1], STEPS[i], (want - w[i - 1]) / (w[i] - w[i - 1])); return 150; };
    // Live was drawn: start over, or stay a stack if it still shows the same pick. Building waits until Live has arrived.
    function begin(k) {
      const stacked = k && k === key && goal === 1;
      clearTimeout(later); still(); cancelAnimationFrame(frame); pts.clear(); key = k; el = cards = held = null; frame = t = v = goal = 0;
      const w = $('#live .swipe'), all = $('#lall'); if (!k || !all) return;
      w.inert = false; all.setAttribute('aria-pressed', false); all.parentElement.classList.remove('stacked'); all.parentElement.style = ''; $('#ldraft b').textContent = 'Draft';
      all.hidden = w.classList.contains('over') || w.clientHeight < w.children.length * 48 + 10;   // too low for a stack: the cards stay as they are
      if (all.hidden) return heard();
      w.addEventListener('pointerdown', down); w.addEventListener('touchmove', mine, { passive: false });
      if (stacked) { build(); t = goal = 1; return draw(); }
      later = setTimeout(() => { if (!ready()) build(); if (hint('squeeze')) nudge(); }, calm.matches ? 50 : 1000);
    }
    function build() {
      clearTimeout(later); swipe = $('#live .swipe'); tips = DA.advise(5); cards = [...swipe.children]; hero = ui.page;
      el = document.createElement('div'); el.className = 'deck'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Compare the suggested players');
      el.innerHTML = tips.map((a, i) => `<button class="sq" data-i="${i}" tabindex="-1" style="${paint(a.p)}" aria-label="${esc(a.p.name)}, ${brief(a.p)}${a.next ? `, ${DA.pct(a.lasts)} chance of lasting to pick ${a.next}` : ''}. Open"><i class="bg"></i><small class="top1"><span class="fn">${esc(a.p.first)}${tag(a.p)}</span><span class="rs">${DA.marks[a.p.id] ? '  ' : ', '}${a.p.pos}${a.p.posRank}${DA.SKILL.includes(a.p.pos) ? `, ${nth(a.p.rank)} overall` : ''}</span></small><b class="fit" data-ok>${esc(a.p.last)}</b><small class="why">${a.fills}</small><span class="end">${a.next ? mini(a.lasts) : ''}</span></button>`).join('');
      swipe.after(el);
      plates = [...el.children].map(b => ({ b, bg: b.children[0], top: b.children[1], fn: b.querySelector('.fn'), rs: b.querySelector('.rs'), nm: b.children[2], why: b.children[3], end: b.children[4] }));
      measure(tips.map(a => a.p.last)).forEach((w, i) => { plates[i].w = w; });
      lay(); el.addEventListener('pointerdown', down);
      el.addEventListener('click', e => { const b = e.target.closest('.sq'); if (!b || moved && e.detail || t < 0.6 || !goal) return; pick(+b.dataset.i); go(0); if (!e.detail) $('#lall').focus(); });
    }
    function lay() {
      H = swipe.offsetHeight; D = clamp(H * 0.42, 130, 240); el.style.top = swipe.offsetTop + 'px'; el.style.height = H + 'px';
      const n = plates.length, ph = Math.min(104, Math.floor((H - 16 - GAP * (n - 1)) / n)), top = Math.max(8, (H - n * ph - (n - 1) * GAP) / 2), three = ph >= 86, ring = Math.min(48, ph - 8), W = plates[0].b.offsetWidth - 32 - (tips[0].next ? ring + 14 : 0);
      plates.forEach((p, i) => {
        p.y = top + i * (ph + GAP); p.b.style.height = ph + 'px'; p.b.style.setProperty('--rs', ring + 'px'); p.ph = ph; p.top.style.width = p.why.style.width = W + 'px';
        const wide = p.w[p.w.length - 1], S = Math.min(ph * (three ? 0.46 : 0.56), ph - 25, Math.max(ph * (three ? 0.4 : 0.5), W / wide)), small = Math.min(S, W / p.w[0]), y0 = (ph - small - 21 - (three ? 20 : 0)) / 2;
        p.S = small; p.W = Math.min(W, small * wide); p.mid = y0 + 21 + small / 2; p.ty = y0;
        p.top.style.top = y0 + 'px'; p.why.style.top = y0 + 23 + small + 'px'; p.why.style.display = three ? '' : 'none';
        name(p, p.S, p.W, 16, p.mid);
      });
      grab();
    }
    const name = (p, S, W, x, mid) => { p.nm.style.fontSize = S.toFixed(2) + 'px'; p.nm.style.fontStretch = stretch(p.w, W / S).toFixed(2) + '%'; p.nm.style.transform = `translate(${x.toFixed(2)}px,${(mid - S / 2).toFixed(2)}px)`; };
    // Where the big name and the first name stand on the card, seen from their place in the stack.
    function grab() {
      const c = cards[hero], p = plates[hero], nm = c.querySelector('.fit'), fn = c.querySelector('.first');
      nm.getAnimations().forEach(a => a.finish());
      const box = el.getBoundingClientRect(), a = nm.getBoundingClientRect(), f = fn.getBoundingClientRect(), left = c.getBoundingClientRect().left + p.b.offsetLeft;
      big = { S: parseFloat(nm.style.fontSize), W: a.width, x: a.left - left, mid: a.top - box.top + a.height / 2 - p.y, fx: f.left - left - 16, fy: f.top - box.top + f.height / 2 - p.y - (p.ty + 9), k: parseFloat(getComputedStyle(fn).fontSize) / parseFloat(getComputedStyle(p.fn).fontSize), hide: [nm, fn], fade: [...c.querySelectorAll('.cut,.role,.facts,.wait')] };
    }
    // The player who folds away or opens.
    function pick(i) {
      if (i !== hero || i !== ui.page) { still(); hero = i; swipe.style.scrollSnapType = 'none'; swipe.scrollLeft = i * swipe.clientWidth; swipe.style.scrollSnapType = ''; sync(i); }
      grab(); draw();
    }
    const still = () => { if (cards) cards.forEach(c => c.querySelectorAll('.fit,.first,.cut,.role,.facts,.wait').forEach(e => { e.style.visibility = e.style.opacity = e.style.transform = ''; })); };
    function draw() {
      const on = t > 0.0005, h = plates[hero], o = clamp((t - 0.24) / 0.5), late = clamp((t - 0.5) / 0.5), out = clamp(1 - t / 0.27), up = t > 0.5, row = $('#live .dots');
      el.classList.toggle('on', on); swipe.inert = t === 1;
      row.classList.toggle('stacked', up); $('#lall').setAttribute('aria-pressed', up);
      const say = $('#ldraft b'); put(say, 'textContent', up ? 'Draft ' + tips[hero].p.last : 'Draft');
      row.style.setProperty('--dots', clamp(1 - t * 2)); row.style.setProperty('--late', late);
      plates.forEach((p, i) => { put(p.b, 'tabIndex', up ? 0 : -1); p.b.classList.toggle('on', i === hero); });
      if (!on) return still();
      plates.forEach((p, i) => {
        if (i === hero) {
          p.b.style.transform = `translateY(${p.y}px)`; p.b.style.opacity = 1; p.b.style.zIndex = 1; p.bg.style.opacity = o; p.end.style.opacity = p.rs.style.opacity = p.why.style.opacity = late;
          name(p, big.S * (p.S / big.S) ** t, blend(big.W, p.W, t), blend(big.x, 16, t), blend(big.mid, p.mid, t));
          p.fn.style.transform = `translate(${blend(big.fx, 0, t)}px,${blend(big.fy, 0, t)}px) scale(${blend(big.k, 1, t)})`;
        } else {
          const side = i < hero ? -1 : 1, far = Math.abs(i - hero);
          p.b.style.transform = `translateY(${p.y + side * (1 - t) * (H * 0.45 + far * 54)}px)`; p.b.style.opacity = o; p.b.style.zIndex = 0; p.bg.style.opacity = p.end.style.opacity = p.rs.style.opacity = p.why.style.opacity = 1;
          if (!p.rest) { name(p, p.S, p.W, 16, p.mid); p.fn.style.transform = ''; }
        }
        p.rest = i !== hero;
      });
      big.hide.forEach(e => { e.style.visibility = 'hidden'; });
      big.fade.forEach(e => { e.style.opacity = out; e.style.transform = `translateY(${(h.mid - big.mid) * 0.35 * t}px)`; });
    }
    function go(to) {
      goal = to; if (calm.matches) { t = to; v = 0; return draw(); }
      if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
    }
    function tick(n) {
      let dt = last ? Math.min(0.034, (n - last) / 1000) : 1 / 60; last = n;
      for (; dt > 0; dt -= 0.004) { const h = Math.min(dt, 0.004); v += (-210 * (t - goal) - 25 * v) * h; t += v * h; }
      if (Math.abs(t - goal) < 0.0015 && Math.abs(v) < 0.02) { t = goal; v = 0; frame = 0; return draw(); }
      if (t < 0) { t = 0; v = Math.max(0, v); }
      draw(); frame = requestAnimationFrame(tick);
    }
    const halt = () => { cancelAnimationFrame(frame); frame = 0; v = 0; };
    // The first time, the card gives a little by itself.
    function nudge() {
      if (calm.matches || held || t || !hints.squeeze) return;
      if (document.querySelector('dialog.sheet[open], .stamp')) { later = setTimeout(nudge, 600); return; }
      pick(ui.page); v = 4.6; go(0);
    }
    const gap = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, y: (a[1] + b[1]) / 2 }; };
    const near = y => { const r = el.getBoundingClientRect(); return plates.map((p, i) => [Math.abs(r.top + p.y + p.ph / 2 - y), i]).sort((a, b) => a[0] - b[0])[0][1]; };
    const soft = x => x > 1 ? 1 + (1 - 1 / ((x - 1) * 0.6 + 1)) * 0.25 : Math.max(0, x);   // past the stack it gives a little and holds
    function down(e) {
      if (e.button > 0 || e.clientX < 20 && innerWidth < 481 || e.clientX > innerWidth - 20 && innerWidth < 481) return;   // the edges belong to the phone's own back swipe
      if (e.isPrimary) pts.clear();
      pts.set(e.pointerId, [e.clientX, e.clientY]); moved = false;
      if (!ready()) build();
      if (pts.size === 2) { const g = gap(); held = { pinch: g, t0: t, back: held ? held.back : Math.round(t) }; halt(); moved = true; pick(t < 0.5 ? ui.page : near(g.y)); return; }   // two fingers squeeze it too
      if (pts.size > 2) return;
      const mid = frame && t > 0.02 && t < 0.98, on = e.target.closest('.sq');
      held = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: t, on: false, open: t > 0.5, back: Math.round(t), i: on ? +on.dataset.i : hero, log: [[e.timeStamp, e.clientY]] };
      if (mid) { halt(); held.on = true; held.dir = held.open ? null : -1; moved = true; }   // caught on its way
    }
    // Once the pull is on, it is no longer a scroll. Without this, Chrome swallows the next tap, such as one on Draft.
    const mine = e => { if (held && (held.on || held.pinch) && e.cancelable) e.preventDefault(); };
    addEventListener('pointermove', e => {
      if (!held || !pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (held.pinch) { if (pts.size < 2) return; const r = gap().d / held.pinch.d; t = clamp(held.t0 < 0.5 ? held.t0 + (1 - r) / 0.5 : held.t0 - (r - 1) / 0.9); return draw(); }
      if (e.pointerId !== held.id) return;
      const dx = e.clientX - held.x, dy = e.clientY - held.y;
      if (!held.on) {
        if (Math.abs(dy) < 7 || Math.abs(dy) < Math.abs(dx) * 1.2 || !held.open && dy > 0) return;   // a player folds upward
        held.on = moved = true; held.y = e.clientY; held.dir = held.open ? Math.sign(dy) : -1; halt(); held.t0 = t;
        try { el.parentElement.setPointerCapture(e.pointerId); } catch (err) { /* the finger is already gone */ }
        pick(held.open ? held.i : ui.page);
      }
      if (held.dir === null) held.dir = Math.sign(dy) || null;
      held.log.push([e.timeStamp, e.clientY]); while (held.log.length > 2 && e.timeStamp - held.log[0][0] > 90) held.log.shift();
      const far = held.dir * (e.clientY - held.y) / D; t = soft(held.open ? held.t0 - far : held.t0 + far); draw();
    });
    const up = e => {
      if (!pts.delete(e.pointerId) || !held) return;
      const h = held, cancel = e.type !== 'pointerup'; if (!h.pinch && e.pointerId !== h.id) return;
      held = null;
      if (cancel) { pts.clear(); return h.on || h.pinch ? go(h.back) : undefined; }   // a call comes in: back to where it was
      if (h.pinch) { pts.clear(); return end(t > 0.45 ? 1 : 0); }
      // A tap opens him as the finger lifts: right after a pull some browsers swallow the click.
      if (!h.on) { if (h.open && goal && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 10) { const b = document.elementFromPoint(e.clientX, e.clientY), sq = b && b.closest('.sq'); if (sq && +sq.dataset.i === h.i) { pick(h.i); go(0); } } return; }
      const a = h.log[0], b = h.log[h.log.length - 1], dt = b[0] - a[0], s = dt > 8 && e.timeStamp - b[0] < 80 ? (b[1] - a[1]) / dt * 1000 / D * (h.dir || -1) * (h.open ? -1 : 1) : 0;
      v = clamp(s, -9, 9); end(t + v * 0.16 > 0.5 ? 1 : 0);
    };
    const end = to => { if (to) heard(); go(to); };
    // The words have done their job.
    const heard = () => { hints.squeeze = false; const row = $('#live .dots.new'); if (row) row.classList.remove('new'); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return {
      begin, heard,
      // The button beside the dots does the same without a pull.
      toggle() { if (!ready()) build(); held = null; heard(); if (goal === 0) { pick(ui.page); go(1); } else go(0); },
      // The screen turned or changed its size.
      again() { const was = el; if (key) begin(key); if (was) was.remove(); }
    };
  })();
  let timer, liveKey = '', flick = 0;
  function renderLive() {
    clearTimeout(timer);
    const d = $('#live');
    if (!ui.live || !DA.draft) { if (d.open) { leave(d, () => {}, flick); flick = 0; } return; }
    const first = DA.plan()[0], face = DA.done() ? star(DA.stats()) : DA.myTurn() ? (DA.advise(5)[ui.page] || DA.advise(1)[0] || {}).p : (DA.recent(1)[0] || {}).p || first && first.options[0] && first.options[0].p;
    const key = `${DA.draft.id}:${DA.made().length}`, enter = key !== liveKey; liveKey = key;
    keepFocus(d, () => d.querySelector('.stage').innerHTML = `<div class="act${enter ? ' enter' : ''}">${DA.done() ? liveEnd() : DA.myTurn() ? liveUp() : liveHold()}</div>`);
    tint(d, face);
    if (!d.open) {
      // Opened again on its way down, it turns around from there.
      const y = d.going && shift(d); if (d.going) d.going();
      d.style.setProperty('--from', y ? y + 'px' : '100%'); d.style.animation = '';
      d.showModal();
    }
    const w = d.querySelector('.swipe');
    if (w) {
      show(ui.page);
      w.addEventListener('scroll', () => { deck.heard(); const i = Math.round(w.scrollLeft / w.clientWidth); if (i !== ui.page) sync(i); }, { passive: true });
      w.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); show(Math.max(0, ui.page + k), true); } });
    }
    // In a mock draft the other managers pick one at a time while you watch.
    if (mock() && active() && !DA.myTurn()) timer = setTimeout(play, 900);
  }

  function play() { if ($('dialog.sheet[open]') || $('.stamp') || $('.held')) timer = setTimeout(play, 900); else DA.auto(); }

  // Your pick gets a moment: his colours open from the Draft button and his name fills the screen.
  // It also catches a second tap, so one press never drafts two players.
  function stamp(p, n) {
    const d = document.createElement('div');
    document.querySelectorAll('.stamp').forEach(e => e.remove());
    d.className = 'stamp'; d.setAttribute('role', 'status'); d.style = paint(p);
    d.innerHTML = `<p>${mock() ? 'You drafted' : 'Welcome to the team'}</p>${shot(p, 'cut')}<p class="first">${esc(p.first)}</p><div class="line">${fit(p.last, 104, 168)}</div><p>Round ${DA.round(n)}, pick ${n}</p>`;
    ($('#live').open ? $('#live') : document.body).append(d);
    const end = () => d.remove();
    d.onclick = end; setTimeout(end, calm.matches ? 700 : 1500);
    fitAll();
  }

  // The second tap of a double tap lands on whatever just appeared. It never drafts or logs anyone.
  let fresh = 0;
  const early = () => performance.now() - fresh < 400;

  // ---------- sheets ----------
  function sheet(title, body, after) {
    const d = document.createElement('dialog'), from = document.activeElement && document.activeElement.id;
    d.className = 'sheet';
    d.setAttribute('aria-label', title);
    d.innerHTML = `<div class="bar"><h2>${esc(title)}</h2><button class="ic" data-x aria-label="Close">${icon('close')}</button></div><div class="in">${body}</div>`;
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('button[data-x]')) d.close(); });
    d.close = v => { if (d.open) leave(d, () => d.remove(), v); };
    d.addEventListener('cancel', e => { e.preventDefault(); d.close(); });
    pull(d, '.bar', d.firstChild, d.close);
    // If the page was drawn again meanwhile, the button that opened this is a new one with the same name.
    d.onclose = () => { const b = from && document.activeElement === document.body && document.getElementById(from); if (b) b.focus({ preventScroll: true }); if (after) after(); };
    document.body.append(d); d.showModal(); finish();
    return d;
  }
  const kv = rows => `<div class="list">${rows.filter(r => r && r[1] !== null && r[1] !== '').map(r => `<div class="kv"><span>${r[0]}</span><span>${r[1]}</span></div>`).join('')}</div>`;
  const stepper = (id, label, v, sub = '') => `<div class="kv"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><div class="step"><button data-s="${id}:-1" id="s-${id}-" aria-label="${label}, lower">&minus;</button><output>${v}</output><button data-s="${id}:1" id="s-${id}+" aria-label="${label}, higher">+</button></div></div>`;

  function playerSheet(id) {
    const d = sheet((DA.byId[id] || { name: 'Player' }).name, ''), hero = DA.byId[id];
    if (hero) { d.style = paint(hero); d.classList.add('his'); d.querySelector('.bar h2').innerHTML = `<small>${esc(hero.first)}</small><span class="line">${fit(hero.last, 44, 72)}</span>`; }
    const draw = () => {
      const p = DA.byId[id]; if (!p) return d.close();
      const gone = DA.taken().has(id), up = active() && DA.myTurn(), target = up ? DA.myAfter() : DA.myNext(), odds = target ? DA.lasts(p, target) : 0;
      const wait = up && target && !gone ? DA.later(p.pos, target, DA.available(), p).likely : null, m = DA.marks[id], x = p.stat, r = DA.rules, skill = DA.SKILL.includes(p.pos);
      const by = gone ? DA.picksOf(DA.slot).concat(...Array.from({ length: DA.teams }, (_, i) => DA.picksOf(i + 1))).find(q => q.p && q.p.id === id) : null;
      const pts = x && Math.round(x[1] + x[2] * (r.ppr + (p.pos === 'TE' ? r.tePrem : 0)) + x[3] * (r.passTd - 4));
      keepFocus(d, () => d.querySelector('.in').innerHTML = `<div class="mid"><p class="sub">${full(p)}</p><div class="meet">${shot(p, 'cut')}${gone || !target ? '' : `<div class="dial num">${rings('ps' + id, [['chalk', odds]], 132, 16, 2, `${DA.pct(odds)} chance of lasting to pick ${target}`)}<div><b data-pct>${DA.pct(odds)}</b></div></div>`}</div>${gone || !target ? '' : `<p class="sub">${DA.pct(odds)} chance of lasting to pick ${target}${odds < 0.25 ? ', likely gone' : ''}</p>`}</div>
        <div class="two" style="margin-bottom:14px"><button class="go alt mark" id="mk-t" data-m="t" aria-pressed="${m === 't'}">${icon('star', 20)}Target</button><button class="go alt mark" id="mk-a" data-m="a" aria-pressed="${m === 'a'}">${icon('no', 20)}Avoid</button></div>
        ${kv([skill ? ['Rank for Your League', nth(p.rank)] : null, ['Position Rank', `${p.pos} ${p.posRank}`], p.tier ? ['Tier', p.tier] : null, ['Injury', p.inj ? `<span class="pylon">${esc(p.inj)}</span>` : null], ['If You Wait', wait ? esc(wait.name) : null], ['Drafted By', by ? `${esc(DA.manager(DA.teamAt(by.n)))}, ${by.kept ? 'keeper' : 'pick ' + by.n}` : null]])}
        ${skill ? `<h2>Prices</h2>${kv([...Object.entries(p.prices).map(([k, v]) => [DA.sources[k].name, nth(v)]), p.longRank ? ['Expert Long-Term Rank', `${p.pos} ${p.longRank}`] : null, p.gap >= 4 ? [`Cheaper on ${near()}`, `<span class="turf">${p.gap} spots</span>`] : null])}` : ''}
        ${pts ? `<h2>${DA.season - 1} Season</h2>${kv([['Points in Your Scoring', pts], ['Games', x[0]], x[2] ? ['Catches', x[2]] : null, x[3] ? ['Passing Touchdowns', x[3]] : null])}` : ''}
        ${gone || !active() ? '' : `<button class="go stick" id="take" data-short="${up ? 'Draft' : 'Taken'}">${up ? `Draft ${esc(p.last)}` : mock() ? '' : `Taken by ${esc(who())}`}</button>`}`);
      const b = d.querySelector('#take');
      if (b && !b.textContent) b.remove();
      finish();
    };
    d.addEventListener('click', e => {
      const k = e.target.closest('[data-m]');
      if (k) { DA.mark(id, k.dataset.m); draw(); }
      if (e.target.closest('#take')) { d.close(); DA.pick(id); }
    });
    draw();
  }
  // Choose anyone still available. In a real draft it stays open for one pick after another until you are up.
  function picker(mode, done) {
    const log = mode === 'log';
    fresh = performance.now();
    let pos = 'All', q = '';
    const d = sheet('', `${field()}<div class="mount"></div>`, log && (() => { hints.slide = false; })), m = d.querySelector('.mount'), input = d.querySelector('.q');
    d.classList.add('tall');
    // After a pick, his row goes up to the team that took him and the names below close the gap.
    const rows = () => new Map([...m.querySelectorAll('.row')].slice(0, 14).map(b => [b.dataset.id, b.getBoundingClientRect()]));
    const settle = (was, row) => {
      const box = d.getBoundingClientRect(), at = was.get(row.dataset.id) || row.getBoundingClientRect(), old = row.cloneNode(true), to = d.querySelector('.bar h2').getBoundingClientRect();
      old.removeAttribute('id'); old.className += ' flown'; old.style.cssText = `${row.dataset.paint || ''};left:${at.left - box.left}px;top:${at.top - box.top}px;width:${at.width}px`;
      d.append(old);
      const fly = move(old, [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.5 }, { transform: `translateY(${to.top - at.top - 10}px) scale(.8)`, opacity: 0 }], 380, 'cubic-bezier(.4,0,.2,1)', { fill: 'forwards' });
      if (fly) fly.onfinish = () => old.remove(); else old.remove();
      for (const b of [...m.querySelectorAll('.row')].slice(0, 14)) { const a = was.get(b.dataset.id), dy = a ? a.top - b.getBoundingClientRect().top : 66; if (dy) move(b, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], 380); }
    };
    const open = () => DA.available().filter(p => (pos === 'All' || p.pos === pos) && match(p, q));
    // Logged, and ready for the next team.
    const log1 = (id, row, was) => {
      DA.pick(id); fresh = performance.now();
      if (DA.done() || DA.myTurn()) return d.close();
      input.value = q = ''; pos = 'All'; draw(); d.querySelector('.in').scrollTop = 0; settle(was, row);
    };
    const rail = log && letters(d, m, () => q ? [] : open(), (id, row) => { const was = rows(); was.delete(id); log1(id, row, was); });
    const draw = () => {
      const t = mode === 'keep' ? 'Add a Keeper' : log ? `${who()}, Pick ${code(now())}` : 'Draft a Player';
      d.setAttribute('aria-label', t); const h = d.querySelector('.bar h2'); h.innerHTML = `<span>${esc(t)}</span>`; if (log) roll(h.firstChild, 'picker');
      const list = open();
      if (log) list.sort((a, b) => a.cost - b.cost);   // most likely picks first
      m.innerHTML = pills(pos) + (log ? tip('slide', 'Slide from a letter onto a player, then let go.') : '') + `<div class="list">${list.slice(0, 60).map(p => `<button class="row" data-id="${p.id}">${shot(p)}<span><b>${name(p)}</b><small>${brief(p)}</small></span><span class="end sub">${DA.SKILL.includes(p.pos) ? nth(p.rank) : ''}</span></button>`).join('')}${mode === 'keep' ? (list.length ? '' : '<p class="kv sub">No available player matches.</p>') : `<button class="row" data-id="" id="none"><span class="pos">${icon('plus')}</span><span><b>Player Not Listed</b><small>Counts the pick without a name</small></span><span></span></button>`}</div>${log && DA.made().length ? '<button class="plain" id="back">Undo Last Pick</button>' : ''}`;
      finish(); if (rail) rail();
    };
    input.oninput = () => { q = input.value; draw(); };
    m.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'back') { DA.undo(); return DA.myTurn() ? d.close() : draw(); }
      if (b.matches('.tip *')) return;
      if (b.dataset.act) { pos = b.dataset.act.split(':')[1]; e.stopPropagation(); return draw(); }
      if (early()) return;
      if (mode === 'keep') { d.close(); return done(b.dataset.id); }
      if (log) return log1(b.dataset.id, b, rows());
      d.close(); DA.pick(b.dataset.id);
    };
    draw();
  }
  // The first letters of the last names, down the right edge. Press one and its likeliest players stand beside the finger:
  // slide onto a name and let go, and he is logged. Let go anywhere else and nothing happens, except that on a letter
  // the names stay for a tap. The search field and the list do the same for VoiceOver and the keyboard, so this hides from them.
  function letters(d, m, open, take) {
    const rail = document.createElement('div'), fan = document.createElement('div'), SMALL = 0.5455;   // letters are drawn at the size they grow to, so they stay sharp
    rail.className = 'rail'; fan.className = 'fan'; rail.setAttribute('aria-hidden', 'true'); fan.setAttribute('aria-hidden', 'true');
    d.append(fan, rail);
    let spots = [], top = 0, len = 1, cur = -1, finger = null, aim = -1, list = [], base = 0, dir = 1, tall = 62, at = -1, want = -1, was = null, frame = 0, grown = 0, goal = 0, wide = 0, warm;
    const GAP = 6, first = p => { const c = (DA.plain(p.last)[0] || '').toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; };
    const big = p => p.last + (p.name.startsWith(`${p.first} ${p.last}`) ? p.name.slice(p.first.length + 1 + p.last.length) : '');   // Walker III
    const card = (p, k) => `<button class="plate" tabindex="-1" data-id="${p.id}" data-paint="${paint(p)}" style="${paint(p)}"><span class="lead">${p.pos}</span><span class="who"><small><span><b>${esc(p.first)}</b>${p.pos === 'DEF' ? '' : ', ' + esc(club(p))}</span>${tag(p)}</small><span class="line">${fit(big(p), 34)}</span></span></button>`;
    function lay() {
      if (finger !== null) return;
      const by = {};
      open().sort((a, b) => a.cost - b.cost).forEach(p => { const k = first(p); (by[k] = by[k] || []).push(p); });
      const keys = Object.keys(by).sort((a, b) => (a === '#') - (b === '#') || (a < b ? -1 : 1)), box = d.getBoundingClientRect();
      if (d.classList.contains('lettered') !== keys.length > 1 && d.classList.toggle('lettered')) trim();   // the rows are narrower now
      if (keys.length < 2) { spots = []; rail.innerHTML = ''; return; }
      // On a low screen the letters use the whole height beside the search field too.
      const low = d.offsetHeight < 590, from = low ? d.querySelector('.find').getBoundingClientRect().top : m.querySelector('.pills').getBoundingClientRect().bottom + 14;
      d.classList.toggle('low', low); top = Math.round(from + d.querySelector('.in').scrollTop - box.top); len = Math.min(d.offsetHeight - top - 22, keys.length * 44); tall = low ? 56 : 62; wide = box.width;
      rail.style.top = top + 'px'; rail.style.height = len + 'px';
      if (keys.join('') !== spots.map(s => s.k).join('')) { rail.innerHTML = '<i class="bead"></i>' + keys.map(k => `<span>${k}</span>`).join(''); spots = keys.map((k, i) => ({ k, el: rail.children[i + 1] })); }
      spots.forEach((s, i) => { s.y = (i + 0.5) / spots.length * len; s.el.style.top = s.y + 'px'; s.list = by[s.k]; s.ready = null; });
      wave(); clearTimeout(warm); warm = setTimeout(heat, 420, 0);
    }
    // Every name that can fan out is made and measured before a finger asks for it, a few letters at a time.
    function heat(i) {
      if (!d.open || i >= spots.length) return;
      const busy = finger !== null || fan.children.length;
      if (!busy) {
        const box = document.createElement('div'), some = spots.slice(i, i + 3); box.className = 'fan'; box.style.visibility = 'hidden'; d.append(box);
        box.innerHTML = some.map(s => s.list.slice(0, 5).map(card).join('')).join(''); fitAll(); some.forEach(s => { s.ready = [...box.children].splice(0, Math.min(5, s.list.length)); s.ready.forEach(b => b.remove()); }); box.remove(); i += 3;
      }
      warm = setTimeout(heat, busy ? 300 : 30, i);
    }
    // Letters lean away from the finger, the closest ones furthest, and on a short rail they make room for each other.
    function wave() {
      const step = len / spots.length, near = Math.max(58, step * 2.6), more = Math.max(0.35, Math.min(1.1, step / 22)), part = step < 21 ? 0.6 : 0;
      spots.forEach((s, i) => { const f = at < 0 ? 0 : Math.exp(-(((s.y - at) / near) ** 2)) * grown; s.el.style.transform = `translate(${(-34 * f).toFixed(2)}px,${((s.y - at) * f * part).toFixed(2)}px) scale(${(SMALL * (1 + more * f)).toFixed(3)})`; s.el.style.opacity = step < 12.5 && i % 2 ? Math.max(0, Math.min(1, f * 5 - 2)).toFixed(2) : ''; });   // so low that they would touch: every other letter waits until the finger is near
      if (rail.firstChild) rail.firstChild.style.transform = `translateY(${at}px)`;
    }
    function tick() {
      frame = 0;
      if (calm.matches) { grown = goal; at = want; }
      grown += (goal - grown) * 0.24; if (Math.abs(goal - grown) < 0.004) grown = goal;
      at += (want - at) * 0.5; if (Math.abs(want - at) < 0.2) at = want;
      wave();
      if (grown !== goal || at !== want) run();
    }
    const run = () => { if (!frame) frame = requestAnimationFrame(tick); };
    function fanOut(i) {
      const s = spots[i], anew = cur < 0; if (!s || i === cur) return;
      cur = i; spots.forEach((x, k) => x.el.classList.toggle('on', k === i));
      list = s.list.slice(0, Math.min(5, Math.floor((len + GAP + 8) / (tall + GAP))));
      // The likeliest player is level with the finger, the others follow toward the middle of the sheet.
      const mid = top + s.y, span = (list.length - 1) * (tall + GAP); dir = s.y < len * 0.5 ? 1 : -1;
      base = mid - tall / 2; base = dir > 0 ? Math.max(d.querySelector('.in').offsetTop - 4, Math.min(base, top + len - tall - span)) : Math.max(base, top + span);
      if (s.ready) s.ready.forEach(b => b.getAnimations().forEach(a => a.cancel()));
      if (s.ready) fan.replaceChildren(...s.ready.slice(0, list.length)); else { fan.innerHTML = list.map(card).join(''); fitAll(); }
      [...fan.children].forEach((b, k) => { b.style.height = tall + 'px'; b.style.translate = `0 ${base + dir * k * (tall + GAP)}px`; b.classList.remove('on'); b.inert = false; });
      [...fan.children].forEach((b, k) => anew ? move(b, [{ transform: 'translateX(54px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300, SPRING, { delay: k * 22, fill: 'backwards' }) : move(b, [{ transform: 'translateX(14px)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], 160, 'ease-out'));
    }
    function shut(ms = 170) {
      cur = aim = -1; finger = null; goal = 0; run(); d.classList.remove('fanned'); fan.classList.remove('aim', 'set');
      spots.forEach(x => x.el.classList.remove('on'));
      [...fan.children].forEach(b => { const a = move(b, [{ opacity: getComputedStyle(b).opacity }, { opacity: 0 }], ms, 'ease-out', { fill: 'forwards' }); b.inert = true; if (a) a.onfinish = () => b.remove(); else b.remove(); });
    }
    const point = k => { if (k === aim) return; aim = k; fan.classList.toggle('aim', k >= 0); [...fan.children].forEach((b, i) => b.classList.toggle('on', i === k)); };
    function follow(e) {
      const box = d.getBoundingClientRect(), y = e.clientY - box.top, x = box.right - e.clientX;
      // A finger on its way to a player keeps its letter, also when it leaves at an angle.
      if (!was) was = { x, y, l: 0, u: 0 };
      was.l = was.l * 0.5 + (x - was.x) * 0.5; was.u = was.u * 0.5 + Math.abs(y - was.y) * 0.5; was.x = x; was.y = y;
      if (x < (aim >= 0 ? 48 : 62)) {   // on the letters
        point(-1);
        if (cur >= 0 && was.l > 0.2 && was.l > was.u * 0.3) return;
        want = Math.max(2, Math.min(len - 2, y - top)); if (at < 0 || !grown) at = want;
        fanOut(Math.max(0, Math.min(spots.length - 1, Math.floor(want / len * spots.length)))); run();
      } else {   // on a player, or beside them all
        const k = Math.round((y - base - tall / 2) / (dir * (tall + GAP)));
        point(x <= box.width && k >= 0 && k < list.length && Math.abs(y - base - tall / 2 - dir * k * (tall + GAP)) < tall / 2 + 10 ? k : -1);
      }
    }
    rail.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button > 0 || !spots.length || d.classList.contains('going')) return;
      e.preventDefault(); if (document.activeElement && document.activeElement.matches('.q')) document.activeElement.blur();
      spots.forEach(s => s.el.getAnimations().forEach(a => a.cancel()));
      cur = aim = -1; fan.innerHTML = ''; fan.classList.remove('set', 'aim');
      finger = e.pointerId; was = null; goal = 1; grown = Math.max(grown, 0.01); d.classList.add('fanned');
      try { rail.setPointerCapture(e.pointerId); } catch (err) { /* the finger is already gone */ }
      follow(e);
    });
    rail.addEventListener('pointermove', e => { if (e.pointerId === finger) follow(e); });
    rail.addEventListener('pointerup', e => {
      if (e.pointerId !== finger) return;
      if (aim >= 0) return choose(fan.children[aim]);
      const box = d.getBoundingClientRect();
      if (box.right - e.clientX >= 62) return shut();
      finger = null; fan.classList.add('set');   // let go on a letter: the players stay, and a tap takes one
    });
    rail.addEventListener('pointercancel', e => { if (e.pointerId === finger) shut(); });
    function choose(b) {
      const id = b.dataset.id;
      finger = null; if (hints.slide) hints.slide = false;
      take(id, b); b.remove(); shut(90);
    }
    fan.addEventListener('click', e => { const b = e.target.closest('.plate'); if (b && !b.inert && fan.classList.contains('set')) { e.stopPropagation(); choose(b); } });
    // A second finger takes it all back. A touch beside the names that stayed open closes them, and does nothing else.
    // Its click would reach the row behind the names, which can be tapped again by then, so that click is taken away. The close button still works.
    let spent = false;
    d.addEventListener('pointerdown', e => {
      spent = false;
      if (finger !== null && e.pointerId !== finger) { spent = true; e.stopPropagation(); return shut(); }
      if (fan.classList.contains('set') && !e.target.closest('.fan, .rail')) { spent = !e.target.closest('button'); shut(); }
    }, true);
    for (const k of ['mousedown', 'click']) d.addEventListener(k, e => { if (spent && e.detail) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    addEventListener('resize', function again() { if (!d.isConnected) return removeEventListener('resize', again); if (finger !== null || fan.children.length) shut(0); requestAnimationFrame(lay); });
    // The first time, a wave runs down the letters.
    if (hint('slide')) setTimeout(() => { if (finger === null && d.open) spots.forEach((s, i) => move(s.el, [{}, { transform: `translate(-26px,0) scale(${SMALL * 1.7})`, color: 'var(--flag)' }, {}], 620, 'ease-in-out', { delay: i * 34 })); }, 620);
    return lay;
  }
  function teamSheet(t) {
    const s = DA.stats(t), me = t === DA.slot;
    const d = sheet(me ? 'Your Team' : DA.manager(t), `${me ? '' : `<label class="kv box"><span>Name</span><input id="tname" maxlength="18" autocomplete="off" placeholder="Team ${t}" value="${esc(DA.rules.names[t] || '')}"></label>`}
      ${DA.draft || s.mine.length ? `<div class="rc" style="padding:4px 0 20px">${rings('', trio(s), 136, 16, 2, trioText(s))}${legend(s)}</div>${active() ? `<p class="sub note">${chips(DA.wants(t))}</p>` : ''}
      ${s.mine.length ? `<div class="list picks">${s.mine.map(x => `<div class="kv">${x.p ? shot(x.p) : '<i class="stripe"></i>'}<span>${x.p ? esc(x.p.name) : 'Player not listed'}<small>${x.p ? x.p.pos + ', ' : ''}${x.kept ? 'keeper' : 'pick ' + x.n}</small></span></div>`).join('')}</div>` : '<p class="sub">No picks yet.</p>'}` : ''}`);
    const i = d.querySelector('#tname');
    if (i) i.onchange = () => DA.change({ names: { ...DA.rules.names, [t]: i.value.trim() } });
  }

  // League rules apply as you change them, like Settings.
  function rulesSheet() {
    const d = sheet('League Rules', ''), LABEL = { QB: 'Quarterback', RB: 'Running Back', WR: 'Wide Receiver', TE: 'Tight End', FLEX: 'Flex', SF: 'Superflex', K: 'Kicker', DEF: 'Defense', BN: 'Bench' }, MAX = { QB: 2, RB: 3, WR: 4, TE: 2, FLEX: 3, SF: 1, K: 1, DEF: 1, BN: 12 };
    const draw = () => {
      const r = DA.rules, y = d.querySelector('.in').scrollTop;
      keepFocus(d, () => d.querySelector('.in').innerHTML = `<div class="list">${stepper('teams', 'Teams', r.teams)}${stepper('slot', 'Draft Position', r.slot, `Picks ${DA.myPicks().slice(0, 3).join(', ')}`)}
        <label class="kv"><span>Draft Site</span><select id="site">${Object.entries(DA.SITES).map(([k, v]) => `<option value="${k}" ${k === r.site ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
        <h2>Scoring</h2><div class="list"><div class="kv col"><span>Points per Catch</span>${seg('ppr', [[0, '0'], [0.5, '0.5'], [1, '1']], r.ppr)}</div><div class="kv col"><span>Passing Touchdown</span>${seg('passTd', [[4, '4 Points'], [6, '6 Points']], r.passTd)}</div><div class="kv col"><span>Tight End Bonus per Catch</span>${seg('tePrem', [[0, 'None'], [0.5, '0.5'], [1, '1']], r.tePrem)}</div></div>
        <h2>Lineup</h2><div class="list">${Object.keys(LABEL).map(k => stepper(k, LABEL[k], r.lineup[k], { FLEX: 'RB, WR or TE', SF: 'Usually a second QB' }[k])).join('')}<div class="kv"><span>Rounds</span><span>${DA.rounds()}</span></div></div>
        <h2>Keepers</h2><div class="list">${DA.keepers.map(k => { const p = DA.byId[k.id]; return `<div class="kv"><span>${p ? esc(p.name) : 'Player not listed'}<small>${esc(DA.manager(k.team))}, round ${k.round}</small></span><button class="ic" data-k="${k.id}" aria-label="Remove ${p ? esc(p.name) : 'player'}">${icon('close')}</button></div>`; }).join('')}<button class="row flat" id="addk"><span><b class="flag">Add a Keeper</b></span><span></span></button></div>
        ${DA.draft && !DA.done() ? '<button class="go alt danger" id="stopit">End This Draft</button>' : ''}<button class="plain" id="srcs">About the Rankings</button>`);
      d.querySelector('.in').scrollTop = y;
    };
    d.addEventListener('click', e => {
      const b = e.target.closest('button'), r = DA.rules; if (!b) return;
      if (b.dataset.s) {
        const [k, v] = b.dataset.s.split(':');
        if (k === 'teams') DA.change({ teams: Math.max(6, Math.min(16, r.teams + +v)) });
        else if (k === 'slot') DA.change({ slot: Math.max(1, Math.min(r.teams, r.slot + +v)) });
        else DA.change({ lineup: { [k]: Math.max(k === 'BN' ? 1 : 0, Math.min(MAX[k], r.lineup[k] + +v)) } });
        draw();
      } else if (b.dataset.act) { const [k, v] = b.dataset.act.split(':'); e.stopPropagation(); DA.change({ [k]: +v }); draw(); }
      else if (b.dataset.k) { DA.keep(b.dataset.k); draw(); }
      else if (b.id === 'addk') picker('keep', id => keeperSheet(id, draw));
      else if (b.id === 'stopit') { d.close(); endSheet(); }
      else if (b.id === 'srcs') sourceSheet();
    });
    d.addEventListener('change', e => { if (e.target.id === 'site') { DA.change({ site: e.target.value }); draw(); } });
    draw();
  }
  function keeperSheet(id, after) {
    // One keeper per round for each team, so a second one starts in the next free round.
    const held = (t, r) => DA.picksOf(t).find(x => DA.round(x.n) === r), usual = Math.min(DA.rounds(), Math.max(1, DA.round(Math.min(DA.total(), DA.byId[id].rank))));
    const open = t => { let r = usual; while (r < DA.rounds() && held(t, r)) r++; return held(t, r) ? usual : r; };
    let team = DA.slot, r = open(team);
    const d = sheet(DA.byId[id].name, '');
    const draw = () => keepFocus(d, () => d.querySelector('.in').innerHTML = `<div class="list"><label class="kv"><span>Kept By</span><select id="kt">${Array.from({ length: DA.teams }, (_, i) => `<option value="${i + 1}" ${team === i + 1 ? 'selected' : ''}>${esc(DA.manager(i + 1))}</option>`).join('')}</select></label>${stepper('r', 'Costs Round', r, held(team, r) ? `Replaces ${held(team, r).p ? esc(held(team, r).p.name) : 'another player'}` : '')}</div><button class="go" id="ksave">Save Keeper</button>`);
    d.addEventListener('change', e => { if (e.target.id === 'kt') { team = +e.target.value; r = open(team); draw(); } });
    d.addEventListener('click', e => {
      const s = e.target.closest('[data-s]');
      if (s) { r = Math.max(1, Math.min(DA.rounds(), r + +s.dataset.s.split(':')[1])); draw(); }
      if (e.target.closest('#ksave')) { DA.keep(id, team, r); d.close(); after(); }
    });
    draw();
  }
  function startSheet(kind) {
    let slot = DA.slot;
    const d = sheet(kind === 'mock' ? 'Mock Draft' : 'Real Draft', '');
    const draw = () => keepFocus(d, () => d.querySelector('.in').innerHTML = `<p class="sub" style="margin-bottom:16px">${kind === 'mock' ? 'The app plays the other managers. Practice from any position.' : 'Log each pick as it happens. When you are up, the app tells you who to take.'}</p>
      <div class="list">${stepper('slot', 'Draft Position', slot, `Picks ${[1, 2, 3].map(r => DA.pickNo(slot, r)).join(', ')}`)}<div class="kv"><span>League</span><span>${DA.teams} teams, ${DA.format()}</span></div></div>
      <button class="go" id="begin">Start ${kind === 'mock' ? 'Mock' : 'Real'} Draft</button>${kind === 'mock' ? '<button class="plain" id="any1">Start from a Random Position</button>' : ''}`);
    d.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.s) { slot = Math.max(1, Math.min(DA.teams, slot + +b.dataset.s.split(':')[1])); draw(); }
      if (b.id === 'any1') slot = 1 + Math.floor(Math.random() * DA.teams);
      if (b.id === 'begin' || b.id === 'any1') { d.close(); ui.live = true; ui.page = 0; DA.start(kind, slot); }
    });
    draw();
  }
  // Before anything is erased: what goes, in words, and a button that says so.
  function ask(title, text, yes, no, then) {
    const d = sheet(title, `<p class="sub" style="margin-bottom:16px">${text}</p><button class="go alt danger" id="yes">${yes}</button><button class="plain" data-x>${no}</button>`);
    d.querySelector('#yes').onclick = () => { d.close(); then(); };
  }
  function endSheet() {
    const n = DA.made().length;
    ask('End This Draft?', n ? `${n === 1 ? 'The 1 pick' : `All ${n} picks`} made so far will be erased, and there will be no report.` : 'No picks have been made yet.', n ? `Erase ${plural(n, 'Pick')}` : 'End Draft', 'Keep Drafting', () => { ui.live = false; DA.end(); });
  }
  function sourceSheet() {
    const S = DA.sources, line = k => { const s = S[k]; return s ? [s.name, s.date ? `${s.kind === 'long' ? 'Long-term ranks' : k === 'experts' ? `${DA.season} draft ranks` : `${DA.season} prices`}, ${day(s.date)}` : `Waiting for ${DA.season}`] : null; };
    sheet('Rankings', `${kv([...['sleeper', 'espn', 'ffc', 'experts'].map(line), DA.power ? ['ESPN Football Power Index', `Club strength, ${day(DA.power.date)}`] : null])}<p class="sub">Your ranking blends every site that has ${DA.season} numbers, then adjusts for your scoring and lineup.${S.experts && S.experts.kind === 'long' ? ` The experts' long-term ranks count for less until their ${DA.season} draft ranks arrive.` : ''}</p>
      <p class="sub" style="margin-top:12px">Draft prices from <a href="https://sleeper.com" target="_blank" rel="noopener">Sleeper</a> and <a href="https://fantasyfootballcalculator.com" target="_blank" rel="noopener">Fantasy Football Calculator</a>. Expert consensus from <a href="https://www.fantasypros.com" target="_blank" rel="noopener">FantasyPros</a> through <a href="https://github.com/dynastyprocess/data" target="_blank" rel="noopener">DynastyProcess</a>. Club strength, photos and logos from <a href="https://www.espn.com/nfl/fpi" target="_blank" rel="noopener">ESPN</a>.</p>`);
  }

  // ---------- Draft Report ----------
  function reportSheet(id) {
    const r = DA.history.find(h => h.id === id); if (!r) return;
    const bar = p => `<div class="str" role="img" aria-label="${ROLE[p.pos]}, ${nth(p.place)} of ${r.teams}"><b>${p.pos}</b><span class="meter"><i style="width:${p.mine / (p.top || 1) * 100}%"></i><u style="left:${p.avg / (p.top || 1) * 100}%"></u></span><span class="sub">${nth(p.place)}</span></div>`;
    const t = r.thin, fix = t.first && t.usual && t.first > t.usual ? `You took your first ${t.pos} in round ${t.first}. Half the league had one by round ${t.usual}.` : `You rank ${nth(t.place)} of ${r.teams} there, so look for help on waivers or in trades.`;
    const d = sheet('Draft Report', `<div class="mid"><p class="sub">${r.kind === 'mock' ? 'Mock draft' : 'Real draft'}, ${day(r.at)}, ${nth(r.slot)} of ${r.teams}, ${r.format}</p><div class="duo"><div class="line">${fit(r.grade, 130, 170)}</div>${rings('rep' + r.id, trio(r.rings), 138, 17, 2, trioText(r.rings))}</div><p style="font-weight:600">${nth(r.place)} of ${r.teams} teams</p></div>
      <div class="list hl"><div><span class="pos turf">${icon('up')}</span><span><b>Strongest at ${r.strong.pos}</b><small>${nth(r.strong.place)} of ${r.teams} teams</small></span></div><div><span class="pos pylon">${icon('down')}</span><span><b>Thinnest at ${t.pos}</b><small>${fix}</small></span></div></div>
      <h2>By Position</h2><div class="list strs">${r.pos.map(bar).join('')}</div><p class="sub note">Bars show your players against the best team. The dashed line is the league average.</p>
      ${r.steal || r.reach ? `<h2>Highlights</h2>${kv([r.steal ? ['Best Bargain', `${esc(r.steal.name)}, <span class="turf">+${r.steal.d}</span>`] : null, r.reach ? ['Biggest Reach', `${esc(r.reach.name)}, <span class="pylon">${r.reach.d}</span>`] : null])}` : ''}
      <h2>Your Picks</h2><div class="list picks">${r.picks.map(p => `<div class="kv" style="${paint(p)}">${DA.byId[p.id] ? shot(DA.byId[p.id]) : '<i class="stripe"></i>'}<span>${esc(p.name)}<small>Round ${p.r}${p.pos ? `, ${p.pos}` : ''}${p.kept ? ', keeper' : ''}</small></span><span class="${p.d === null ? 'sub' : p.d < 0 ? 'pylon' : 'turf'}">${p.d === null ? '' : p.d > 0 ? '+' + p.d : p.d}</span></div>`).join('')}</div>
      <h2>League</h2><div class="list">${r.table.map((x, i) => `<div class="kv"><span class="${x.me ? 'flag' : ''}">${i + 1}. ${esc(x.name)}</span><span>${Math.round(x.power * 100)}%</span></div>`).join('')}</div>
      <p class="sub note">Percentages compare each team's strength with the league average. Grades use the same rankings as the advice, so following it scores well.</p>
      <button class="plain" id="forget">Delete This Report</button>`);
    d.querySelector('#forget').onclick = () => { const on = DA.draft && DA.draft.id === id; ask('Delete This Report?', `Your ${esc(r.grade)} ${r.kind} draft from ${day(r.at)} will be erased for good${on ? ', along with the team you drafted' : ''}.`, 'Delete Report', 'Keep Report', () => { d.close(); if (on) { ui.live = false; DA.end(); } DA.forget(id); }); };
  }
  function pastSheet() {
    const h = DA.history, by = {};
    h.forEach(x => { const k = x.slot <= x.teams / 3 ? 'Early' : x.slot <= x.teams * 2 / 3 ? 'Middle' : 'Late'; (by[k] = by[k] || []).push(x.rings.value); });
    const d = sheet('Past Drafts', `${Object.keys(by).length > 1 ? `<h2 style="margin-top:0">Average Value by Position</h2>${kv(['Early', 'Middle', 'Late'].filter(k => by[k]).map(k => [`${k} Picks<small>${plural(by[k].length, 'draft')}</small>`, `<span class="turf">${Math.round(by[k].reduce((a, b) => a + b, 0) / by[k].length * 100)}%</span>`]))}` : ''}<div class="list">${h.map(gradeRow).join('')}</div>`);
    d.addEventListener('click', e => { if (e.target.closest('[data-act]')) d.close(); });
  }

  // ---------- run ----------
  function keepFocus(root, change) {
    const a = document.activeElement, id = a && root.contains(a) ? a.id : null, caret = id === 'q' ? a.selectionStart : null;
    change();
    Glass.dress();
    const f = id && document.getElementById(id);
    if (f) { f.focus({ preventScroll: true }); if (caret !== null) f.setSelectionRange(caret, caret); }
  }
  const TABS = [['home', 'Summary', 'rings', home], ['rounds', 'Rounds', 'days', roundsTab], ['players', 'Players', 'players', playersTab], ['nfl', 'NFL', 'ball', nflTab], ['team', 'Team', 'team', teamTab], ['league', 'League', 'league', leagueTab]];
  // The app wears the colours of the player you are looking at. The change itself fades in the stylesheet.
  function tint(el, p) {
    const [, a, b] = colors(p);
    el.style.setProperty('--n1', a); el.style.setProperty('--n2', b);
    if (el === document.documentElement || ui.live) $('meta[name=theme-color]').content = a;
  }
  // Finds the letter width that makes each name as wide as its line, measuring all of them together.
  // Names only animate once they are marked as measured, because the animation changes their width.
  const LOW = 50, HIGH = 150, sizes = {};
  // Wide letters carry a margin of their own, in ems at the widest setting. Big names move left by it, so the letter itself starts on the line.
  const bear = t => /^[BDEFHKLMNPRU]/.test(t) ? 0.072 : /^I/.test(t) ? 0.12 : /^W/.test(t) ? 0.037 : /^[XY]/.test(t) ? 0.015 : 0.05;
  function fitAll() {
    const list = [...document.querySelectorAll('.fit:not([data-ok])')].filter(el => !el.closest('[data-wait]')).map(el => ({ el, w: el.parentElement.clientWidth, s: +el.dataset.s, x: +el.dataset.x, top: Math.min(HIGH, +el.dataset.wide || HIGH) })).filter(o => o.w);
    list.forEach(o => { o.in = o.s < 30 ? 0 : bear(o.el.textContent); });
    const put = (o, s, v) => { const m = (v - LOW) / (HIGH - LOW); o.el.style.fontSize = s + 'px'; o.el.style.fontStretch = v + '%'; if (o.in) o.el.style.marginLeft = -o.in * m + 'em'; o.off = (o.in && o.in + 0.03) * m * s; }, width = o => o.el.getBoundingClientRect().width - o.off;
    const todo = list.filter(o => { o.k = [o.el.textContent, o.w, o.s, o.x, o.top].join('|'); if (!sizes[o.k]) return true; put(o, ...sizes[o.k]); });
    todo.forEach(o => put(o, o.s, LOW)); todo.forEach(o => { o.a = width(o); });
    todo.forEach(o => put(o, o.s, o.top)); todo.forEach(o => { o.b = width(o); o.lo = LOW; o.hi = o.top; o.p = o.a; o.q = o.b; });
    const between = todo.filter(o => o.a < o.w && o.b > o.w);
    // Width grows almost evenly with the letters, so each guess goes straight for the line, and a hair under it is close enough.
    for (let i = 0, open = between; i < 7 && open.length; i++, open = open.filter(o => o.w - o.p > 0.7 && o.hi - o.lo > 0.8)) {
      open.forEach(o => put(o, o.s, o.mid = o.lo + (o.hi - o.lo) * Math.max(0.06, Math.min(0.94, (o.w - 0.3 - o.p) / (o.q - o.p)))));
      open.forEach(o => { const v = width(o); if (v > o.w) { o.hi = o.mid; o.q = v; } else { o.lo = o.mid; o.p = v; } });
    }
    todo.forEach(o => put(o, ...(sizes[o.k] = o.a >= o.w ? [Math.floor(o.s * o.w / o.a * 10) / 10, LOW] : o.b <= o.w ? [Math.min(o.x, Math.floor(o.s * o.w / o.b * 10) / 10), o.top] : [o.s, o.lo])));
    list.forEach(o => { o.el.dataset.ok = 1; });
  }
  // The NFL page has 256 names. Those below the screen are fitted four clubs at a time, once the page has arrived.
  let waiting;
  function fitRest(ms = 340) {
    clearTimeout(waiting);
    const list = [...document.querySelectorAll('[data-wait]')].slice(0, 4);
    if (list.length) waiting = setTimeout(() => { list.forEach(e => e.removeAttribute('data-wait')); fitAll(); fitRest(20); }, ms);
  }
  // Swaps in the short form of whatever would be cut off, reading everything first and then changing it.
  const trim = () => [...document.querySelectorAll('[data-short]')].filter(e => e.scrollWidth > e.clientWidth || (e.matches('.two>*') && e.parentElement.scrollWidth > e.parentElement.clientWidth)).forEach(e => { e.textContent = e.dataset.short; });
  const finish = () => { paintRings(); fitAll(); trim(); rollAll(); moveBars(); Glass.dress(); fitRest(); };
  let shown = 0, moveDrop, lastY = 0;
  // The floating controls stay on the page while the screens change behind them, so the glass can move.
  function shell() {
    $('#app').innerHTML = `<div class="tools glass"><button class="ic" id="undo" data-act="undo" aria-label="Undo last pick">${icon('undo')}</button><button class="ic" id="set" data-act="rules" aria-label="League rules">${icon('gear')}</button></div>
      <main></main>
      <div class="dock"><button class="pill glass" id="pill" data-act="live" hidden><b></b><span></span>${icon('up', 18)}</button>
      <nav class="tabs glass" style="--n:${TABS.length}"><i class="drop"></i>${TABS.map(([k, t, i]) => `<button id="t-${k}" data-act="tab:${k}">${icon(i)}<span>${t}</span></button>`).join('')}</nav></div>`;
    moveDrop = Glass.tabs($('.tabs'), i => { const t = TABS[i]; if (t && t[0] !== ui.tab) ACT.tab(t[0]); else moveDrop(TABS.findIndex(t => t[0] === ui.tab)); });
    // Scrolling down shrinks the tab bar to make room. Scrolling up brings it back.
    $('main').addEventListener('scroll', e => {
      const m = e.target, y = m.scrollTop, d = y - lastY;
      $('#app').classList.toggle('scrolled', y > 8);
      if (Math.abs(d) < 5 || y > m.scrollHeight - m.clientHeight - 4) return;   // ignore the bounce at the end
      lastY = y; $('#app').classList.toggle('small', d > 0 && y > 60);
    }, { passive: true });
  }
  function floating() {
    const on = active(), undo = !!DA.draft && DA.made().length > 0, pill = $('#pill');
    $('.tools').classList.toggle('both', undo); $('#undo').inert = !undo;
    pill.hidden = !on; $('#app').classList.toggle('drafting', on);
    if (on) {
      pill.classList.toggle('gold', DA.myTurn());
      const b = pill.querySelector('b:not([aria-hidden])'); b.textContent = code(now()); roll(b, 'pill');
      pill.querySelector('span').textContent = DA.myTurn() ? 'Your pick' : DA.untilMe() === 1 ? 'You are next' : DA.myNext() ? `${plural(DA.untilMe(), 'pick')} until you` : 'Your team is set';
    }
    TABS.forEach(([k], i) => { const b = $('#t-' + k); if (k === ui.tab) { b.setAttribute('aria-current', 'page'); moveDrop(i); } else b.removeAttribute('aria-current'); });
  }
  function render() {
    drawn++;
    if (ui.live && DA.draft && $('#live').open) { renderLive(); finish(); return settled(); }   // the tabs behind it can wait
    document.body.classList.toggle('intro', !shown++);   // the opening plays once
    if (!moveDrop) shell();
    const main = $('main'), from = TABS.findIndex(t => t[0] === main.dataset.tab), same = main.dataset.tab === ui.tab, y = same ? main.scrollTop : 0;
    keepFocus(main, () => { main.dataset.tab = ui.tab; main.innerHTML = TABS.find(t => t[0] === ui.tab)[3](); main.scrollTop = y; });
    lastY = main.scrollTop;
    if (!same) $('#app').classList.remove('small', 'scrolled');
    // A new screen comes from the side the droplet moves to.
    if (!same && from >= 0) move(main, [{ transform: `translateX(${TABS.findIndex(t => t[0] === ui.tab) > from ? 32 : -32}px)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], 300);
    floating();
    tint(document.documentElement, ui.face);
    renderLive();
    finish(); look.begin(); settled();
  }
  // Live is drawn and its names are fitted.
  const settled = () => { const on = ui.live && !!DA.draft; if (on) snug(); deck.begin(on ? liveKey : ''); };
  let turn = false, picks = 0;
  function update() {
    const up = active() && DA.myTurn(), n = DA.made().length, was = picks;
    if (n !== picks) ui.page = 0;
    if (up && !turn) fresh = performance.now();
    if (up && !turn && n > picks) ui.live = true;   // Live opens by itself when your turn comes
    turn = up; picks = n;
    render();
    const mine = DA.draft && n === was + 1 && DA.picksOf(DA.slot).find(x => x.n === DA.order()[n - 1]);
    if (mine && mine.p) stamp(mine.p, mine.n);
  }
  const ACT = {
    tab: v => { if (v === ui.tab) return $('main').scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); ui.tab = v; render(); }, pos: v => { ui.pos = v; render(); }, spot: v => { ui.spot = v; render(); }, list: v => { ui.list = v; render(); }, round: v => { ui.round = +v; render(); },
    gaps: () => { ui.tab = 'players'; ui.list = 'gaps'; ui.pos = 'All'; render(); }, only: v => { ui.live = false; ui.tab = 'players'; ui.list = 'ranks'; ui.pos = v; render(); },
    slot: v => DA.change({ slot: (DA.slot - 1 + +v + DA.teams) % DA.teams + 1 }), page: v => show(+v, true),
    player: playerSheet, team: v => teamSheet(+v), draft: v => { if (!early()) DA.pick(v); }, any: () => picker('any'), log: () => picker('log'), skip: () => DA.skip(), undo: () => DA.undo(),
    told, compare: () => deck.toggle(), heard: () => deck.heard(), live: () => { ui.live = true; render(); }, shut: () => { ui.live = false; render(); }, new: startSheet, end: endSheet, rules: rulesSheet, sources: sourceSheet, report: v => reportSheet(v), past: pastSheet
  };
  // While you type, only what comes after the search field is drawn again. A new field would cut off the word the keyboard is still building.
  document.addEventListener('input', e => {
    if (e.target.id !== 'q') return;
    ui.q = e.target.value;
    const old = e.target.closest('.find'), t = document.createElement('template');
    t.innerHTML = playersTab();
    while (old.nextSibling) old.nextSibling.remove();
    for (const n = t.content.querySelector('.find'); n.nextSibling;) old.parentElement.append(n.nextSibling);
    finish();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const i = b.dataset.act.indexOf(':'), a = i < 0 ? b.dataset.act : b.dataset.act.slice(0, i), v = i < 0 ? undefined : b.dataset.act.slice(i + 1);
    if (ACT[a]) ACT[a](v);
  });
  $('#live').addEventListener('cancel', e => { e.preventDefault(); ui.live = false; render(); });
  pull($('#live'), '.head', $('#live'), v => { flick = v; ui.live = false; render(); });

  let resized;
  addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(() => { document.querySelectorAll('.intro, .enter').forEach(e => e.classList.remove('intro', 'enter')); document.querySelectorAll('.fit[data-ok]').forEach(e => e.removeAttribute('data-ok')); fitAll(); snug(); deck.again(); }, 120); });

  // Names are measured, so wait for the typeface, but never for long.
  const type = Promise.race([Promise.all(['700 40px Anybody', '500 16px "Mona Sans"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  fetch('data/players.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(async d => {
    await type;
    DA.load(d);
    turn = active() && DA.myTurn(); picks = DA.made().length;
    DA.on(update); render();
  }).catch(() => { $('#app').innerHTML = '<main class="oops"><h1>Rankings Did Not Load</h1><p class="sub">Check your connection, then try again.</p><button class="go" onclick="location.reload()">Try Again</button></main>'; });
})();
