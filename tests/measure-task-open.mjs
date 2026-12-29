/* How long from "the list is on screen" to "a question can be answered"?
   Prints medians. Not a pass/fail test. Fake key, local mock server only (config.js is served with the API address swapped to this server).
   node tests/measure-task-open.mjs [repo root] [runs] [scenario name part]
   Network: the server itself limits all responses together to 1.6 Mbit/s and adds 150 ms per request (so service-worker downloads are limited too).
   CPU: 4x slowdown. Mock API answers after 2 s.
   Another network: MBIT=10 LAT_MS=50 node tests/measure-task-open.mjs … (the first line of the output says which) */
import http from 'http'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import crypto from 'crypto';
import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const require = createRequire(import.meta.url);
function loadPw() {
  for (const m of ['playwright', 'playwright-core']) { try { return require(m); } catch (e) { /* next */ } }
  for (const dir of (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean)) { try { return require(path.join(dir, 'playwright')); } catch (e) { /* next */ } }
  throw new Error('playwright not found');
}
const { chromium } = loadPw();
const CHROME = process.env.CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const ROOT = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const RUNS = Number(process.argv[3] || 5), ONLY = process.argv[4] || '';
const KEY = 'k-test-open', BPS = Number(process.env.MBIT || 1.6) * 1024 * 1024 / 8, LAT = Number(process.env.LAT_MS || 150), API_MS = 2000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let ORIGIN = '', slow = false, log = [];
/* shared bandwidth: every 10 ms the active responses split BPS/100 bytes */
const active = [];
setInterval(() => {
  if (!active.length) return;
  let budget = Math.floor(BPS / 100);
  const each = Math.max(1, Math.floor(budget / active.length));
  for (let i = active.length - 1; i >= 0; i--) {
    const a = active[i], n = Math.min(each, a.buf.length - a.off);
    a.res.write(a.buf.subarray(a.off, a.off + n)); a.off += n;
    if (a.off >= a.buf.length) { a.res.end(); active.splice(i, 1); }
  }
}, 10).unref();
function send(res, status, headers, buf) {
  if (!slow) { res.writeHead(status, headers); return res.end(buf); }
  setTimeout(() => { res.writeHead(status, headers); if (!buf || !buf.length) return res.end(); active.push({ res, buf, off: 0 }); }, LAT);
}
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const task = (id, a, b) => ({ task_id: id, type: 'grammar', group: 'sentence', status: 'todo', est: 2, title: id, instruction: 'pick one', options: [a, b], steps: [{ step_id: 's_' + id, kind: 'choice', label_en: 'Choose' }] });
const data = { ver: 'ver-open', schedule_mode: 'daily', orphan_ok: 1, streak: 2,
  student: { student_id: 'st_test', consent_at: '2020-01-01T00:00:00.000Z', tz: 'Asia/Seoul', level: 'L3', name: 'Test', allow_type: true, daily_min: 15 },
  day: { dayset_id: 'ds_' + today, local_date: today, ratio: 0, tasks: [task('t_choice', '가요', '가요?'), task('t_choice2', '와요', '와요?')] } };
function snapBytes(key, obj) {
  const id = crypto.createHash('sha256').update('kwd-snap-id:' + key).digest('hex').slice(0, 32);
  const aes = crypto.createHash('sha256').update('kwd-snap-key:' + key).digest(), iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', aes, iv);
  const ct = Buffer.concat([c.update(zlib.deflateSync(Buffer.from(JSON.stringify(obj)))), c.final(), c.getAuthTag()]);
  return { id, body: JSON.stringify({ v: 1, z: 1, iv: iv.toString('base64'), ct: ct.toString('base64') }) };
}
const SNAP = snapBytes(KEY, { made_at: new Date().toISOString(), ver: 'ver-open', today: data, hub: null, next: [] });
let snapOn = false;
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  log.push(p);
  if (p === '/mock-api') {
    let body = ''; req.on('data', (c) => { body += c; }); req.on('end', () => {
      let action = ''; try { action = JSON.parse(body || '{}').action || ''; } catch (e) { /* none */ }
      const d = action === 'student.ver' ? { v: 'ver-open', orphan_ok: 1 } : action === 'student.today' ? data : {};
      setTimeout(() => send(res, 200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, Buffer.from(JSON.stringify({ ok: true, data: d }))), slow ? API_MS : 0);
    });
    return;
  }
  if (req.method === 'OPTIONS') return send(res, 204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, null);
  if (/^\/snap\/[0-9a-f]{32}\.json$/.test(p)) return snapOn && p.indexOf(SNAP.id) > 0 ? send(res, 200, { 'Content-Type': 'application/json' }, Buffer.from(SNAP.body)) : send(res, 404, {}, Buffer.from('no snap'));
  const file = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, {}, Buffer.from('no'));
  const ext = path.extname(file);
  let buf = fs.readFileSync(file);
  if (p === '/config.js') {   // never a real host
    const txt = buf.toString('utf8').replace(/https:\/\/script\.google\.com\/[^']*/g, ORIGIN + '/mock-api');
    if (/https:\/\/script\.google/.test(txt)) throw new Error('config still has a real host');
    buf = Buffer.from(txt);
  }
  const h = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=600' };
  if (/\.(js|css|html|json|webmanifest)$/.test(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) { h['Content-Encoding'] = 'gzip'; buf = zlib.gzipSync(buf); }
  send(res, 200, h, buf);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
ORIGIN = 'http://127.0.0.1:' + server.address().port;
const URL0 = ORIGIN + '/student.html?k=' + KEY;
/* No request can leave this machine: every host name but 127.0.0.1 fails to resolve (pages and service workers alike). No routing is used, so the HTTP cache works as in a real browser. */
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
async function ctx(sw) {
  const context = await browser.newContext({ serviceWorkers: sw ? 'allow' : 'block', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36' });
  await context.addInitScript(() => { try { if (!localStorage.getItem('hw_hello')) localStorage.setItem('hw_hello', JSON.stringify('2026-10-31')); } catch (e) { /* none */ } });
  /* In the page: when the [Start] button has been painted, tap it after __TAPD ms (-1 = no tap); note when the first option has been painted. */
  await context.addInitScript(() => {
    const m = window.__m = {}, T = () => performance.now(), afterPaint = (fn) => requestAnimationFrame(() => setTimeout(fn, 0));
    const iv = setInterval(() => { if (!m.ready && window.UI && window.UI.taskReady) { m.ready = T(); clearInterval(iv); } }, 5);
    new MutationObserver(() => {
      const go = document.querySelector('[data-act="continue"]'), d = window.__TAPD === undefined ? -1 : window.__TAPD;
      if (go && !m.listDom) { m.listDom = T(); afterPaint(() => { m.list = T(); if (d >= 0) setTimeout(() => { m.tap = T(); (document.querySelector('[data-act="continue"]') || go).click(); }, d); }); }
      if (!m.optDom && document.querySelector('[data-act="step-stage"] button.opt')) { m.optDom = T(); afterPaint(() => { m.usable = T(); }); }
    }).observe(document, { childList: true, subtree: true });
  });
  return context;
}
async function load(context, { tapAfter, cpu }) {
  const p = await context.newPage(); const errors = []; p.on('pageerror', (e) => errors.push(String(e)));
  await p.addInitScript((d) => { window.__TAPD = d; }, tapAfter);
  if (cpu) { const c = await context.newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  await p.goto(URL0, { waitUntil: 'commit' });
  await p.waitForFunction((tap) => window.__m && (tap ? window.__m.usable : window.__m.list), tapAfter >= 0, { timeout: 60000, polling: 100 });
  return { p, errors };
}
async function measured(context, tapAfter) {
  slow = true; log = [];
  const { p, errors } = await load(context, { tapAfter, cpu: true });
  const fcp = await p.evaluate(() => { const e = performance.getEntriesByName('first-contentful-paint')[0]; return e ? e.startTime : 0; });
  const m = await p.evaluate(() => window.__m);
  await p.close(); slow = false;
  return { fcp, list: m.list, usable: m.usable, wait: m.usable - m.tap, ready: m.ready || 0, errors: errors.length };
}
async function warmed(sw) {   // an earlier visit at full speed: saved day (+ service worker and its files when sw)
  const c = await ctx(sw); slow = false; snapOn = false;
  const { p } = await load(c, { tapAfter: -1, cpu: false });
  if (sw) { await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => caches.keys().then((k) => k.some((n) => n.indexOf('kwd-shell-') === 0)), null, { timeout: 30000 }); }
  await p.waitForTimeout(2500); await p.close();
  return c;
}
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const f = (rows, k) => (med(rows.map((r) => r[k])) / 1000).toFixed(2);
const SCEN = [
  ['first visit + snapshot', async () => { snapOn = true; return ctx(true); }],
  ['first visit, no snapshot', async () => { snapOn = false; return ctx(true); }],
  ['repeat visit, no service worker', async () => warmed(false)],
  ['repeat visit (service worker)', async () => warmed(true)]
];
console.log('root ' + ROOT + ' · runs ' + RUNS + ' · ' + (BPS * 8 / 1048576) + ' Mbit/s + ' + LAT + ' ms per request · seconds, median · tap = how long after the list was painted the [Start] button is tapped');
try {
  for (const [name, make] of SCEN) {
    if (ONLY && name.indexOf(ONLY) < 0) continue;
    for (const tapAfter of [0, 500, 1000]) {
      const rows = [];
      for (let i = 0; i < RUNS; i++) { const c = await make(); if (name.indexOf('snapshot') > 0) snapOn = name.indexOf('+') > 0; rows.push(await measured(c, tapAfter)); await c.close(); }
      console.log(name.padEnd(32) + ' tap +' + (tapAfter / 1000).toFixed(1) + '  first paint ' + f(rows, 'fcp') + '  list ' + f(rows, 'list') + '  question usable ' + f(rows, 'usable') + '  wait after tap ' + f(rows, 'wait')
        + '  (files ready ' + f(rows, 'ready') + ')  errors ' + rows.reduce((n, r) => n + r.errors, 0) + '  waits [' + rows.map((r) => (r.wait / 1000).toFixed(2)).join(' ') + ']');
    }
  }
} finally { await browser.close(); server.close(); }
