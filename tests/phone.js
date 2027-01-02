// A phone with the app in a real browser, for the tests that try the gestures by finger.
// They need Playwright, which the publishing workflow does not have, so there they are skipped.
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
// The pick that is up.
const now = p => p.evaluate(() => DA.current());
module.exports = { test, assert, skip, phone, now };
