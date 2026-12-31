// Liquid glass for the controls that float over the page: the tab bar, the draft bar, the top
// buttons and the Live controls. The look is in app.css. This file bends what is behind the rim,
// lights the spot you touch, and moves the droplets.
// Only Chrome and its relatives can bend a backdrop. iPhones get the blur, colour and light.
const Glass = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const bends = !!navigator.userAgentData && navigator.userAgentData.brands.some(b => /Chrom/.test(b.brand));
  document.documentElement.classList.toggle('bends', bends);
  const spring = () => getComputedStyle(document.documentElement).getPropertyValue('--spring').trim() || 'ease-out';

  // ---------- the lens ----------
  // A picture of which way the glass bends light: near the rim each pixel looks further in, so
  // whatever passes behind the edge is squeezed and magnified. Red moves it sideways, green up and down.
  function bend(w, h, rim) {
    const c = document.createElement('canvas'), r = Math.min(w, h) / 2;
    c.width = w; c.height = h;
    const x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = i + 0.5 - w / 2, py = j + 0.5 - h / 2, qx = Math.max(Math.abs(px) - (w / 2 - r), 0), qy = Math.max(Math.abs(py) - (h / 2 - r), 0);
      const far = Math.hypot(qx, qy), deep = r - far, k = (j * w + i) * 4, t = deep < 0 || deep > rim || !far ? 0 : (1 - deep / rim) ** 2;
      d[k] = 128 - Math.sign(px) * qx / (far || 1) * t * 127; d[k + 1] = 128 - Math.sign(py) * qy / (far || 1) * t * 127; d[k + 2] = 128; d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c.toDataURL();
  }
  const made = {};
  let defs;
  function lens(w, h) {
    const id = `lens-${w}x${h}`, rim = Math.min(20, h * 0.4);
    if (!made[id]) {
      if (!defs) { document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs></defs></svg>'); defs = document.body.lastElementChild.firstElementChild; }
      defs.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${bend(w, h, rim)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${Math.round(rim * 2.2)}" xChannelSelector="R" yChannelSelector="G"/></filter>`);
      made[id] = 1;
    }
    return `url(#${id})`;
  }
  const fitLens = el => { const w = el.offsetWidth, h = el.offsetHeight; if (w > 15 && h > 15) el.style.setProperty('--lens', lens(w, h)); };
  // While a control changes size its lens would be the wrong shape, so it goes and comes back once the size settles.
  const settle = new Map(), sizes = bends && new ResizeObserver(list => list.forEach(({ target: el }) => {
    if (!el.isConnected) { settle.delete(el); return sizes.unobserve(el); }
    const first = !settle.has(el);
    clearTimeout(settle.get(el));
    if (!first) el.style.removeProperty('--lens');
    settle.set(el, setTimeout(() => el.isConnected ? fitLens(el) : settle.delete(el), first ? 0 : 140));
  }));

  // ---------- droplets ----------
  // A choice moved: slide the thumb there from where it was. Each sheet, and the page, remembers its own.
  function slide(root = document) {
    root.querySelectorAll('.thumb:not([data-ok])').forEach(t => {
      const g = t.parentElement, k = g.dataset.k, box = g.closest('dialog, #app'), was = box.was = box.was || {}, at = +g.style.getPropertyValue('--at'), from = was[k];
      t.dataset.ok = 1; was[k] = at;
      if (from !== undefined && from !== at && !calm.matches) t.animate([{ transform: `translateX(${from * 100}%)` }, { transform: `translateX(${at * 100}%)` }], { duration: 480, easing: spring() });
    });
  }
  // The tab bar: tap a tab, or hold the droplet and drag it along the bar.
  function tabs(bar, choose) {
    const drop = bar.querySelector('.drop'), all = [...bar.querySelectorAll('button')], pad = 4;
    let start = null, at = 0, moved = false;
    const put = v => { at = v; bar.style.setProperty('--at', v); };
    const near = i => all.forEach((b, k) => b.classList.toggle('near', k === i));
    const follow = e => { const r = bar.getBoundingClientRect(); put(Math.max(0, Math.min(all.length - 1, (e.clientX - r.left - pad) / (r.width - pad * 2) * all.length - 0.5))); near(Math.round(at)); };
    bar.addEventListener('pointerdown', e => { if (e.isPrimary && e.button === 0) { start = e.clientX; moved = false; } });
    bar.addEventListener('pointermove', e => {
      if (start === null || !e.isPrimary) return;
      if (!moved) {
        if (Math.abs(e.clientX - start) < 8) return;
        moved = true; bar.setPointerCapture(e.pointerId); bar.classList.add('drag');
      }
      follow(e);
    });
    const stop = e => {
      if (start === null) return;
      start = null;
      if (!moved) return;
      const up = e.type === 'pointerup';
      if (up) follow(e);
      bar.classList.remove('drag'); near(-1);
      choose(up ? Math.round(at) : -1);
      setTimeout(() => { moved = false; });
    };
    bar.addEventListener('pointerup', stop); bar.addEventListener('pointercancel', stop);
    bar.addEventListener('click', e => { if (moved) e.stopPropagation(); }, true);   // a drag is not also a tap
    return i => {
      if (i !== at && !calm.matches && Number.isInteger(at)) drop.animate([{ scale: '1 1' }, { scale: '1.28 .86', offset: 0.35 }, { scale: '1 1' }], { duration: 480, easing: 'ease-out' });
      put(i);
    };
  }

  // ---------- touch ----------
  // iPhones only show a pressed state on pages that listen for touches.
  addEventListener('touchstart', () => {}, { passive: true });
  // Glass glows from the point you press.
  addEventListener('pointerdown', e => {
    const el = e.target.closest && e.target.closest('.glass, .go'); if (!el) return;
    const r = el.getBoundingClientRect(), up = () => { el.classList.remove('lit'); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    el.style.setProperty('--tx', e.clientX - r.left + 'px'); el.style.setProperty('--ty', e.clientY - r.top + 'px');
    el.classList.add('lit');
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }, { passive: true });

  // Call after drawing: gives new glass its lens and moves the thumbs.
  const dress = () => { if (bends) document.querySelectorAll('.glass:not([data-lens])').forEach(el => { el.dataset.lens = 1; sizes.observe(el); }); slide(); };
  return { dress, tabs };
})();
