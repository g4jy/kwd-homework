/* The question-screen files are fetched early and run right after the list is drawn, so a tap opens the question at once.
   Before: they were fetched only at window load + 0.6 s (or at the first tap), and on a first visit the service worker
   install started first and took the network.
   Serves this folder itself with a local mock API (config.js is served with the API address swapped to this server).
   No request can leave this machine: every host name but 127.0.0.1 fails to resolve. Fake key only.
   node tests/task-open.mjs
   Needs playwright (or playwright-core + CHROME=/path/to/chrome). */
import http from 'http';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
function loadPw() {
  for (const m of ['playwright', 'playwright-core']) { try { return require(m); } catch (e) { /* next */ } }
  for (const dir of (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean)) { try { return require(path.join(dir, 'playwright')); } catch (e) { /* next */ } }
  throw new Error('playwright not found');
}
const { chromium } = loadPw();
const CHROME = process.env.CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEY = 'k-test-open';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const TASK_FILES = ['hangul.js', 'pron.js', 'ui-draw.js', 'student-task.js', 'student-v2-task.js'];
const READS = ['student.today', 'student.ver', 'student.history', 'student.progress', 'student.lessons', 'student.hub', 'teacher.preview', 'ping'];

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const task = (id, a, b) => ({ task_id: id, type: 'grammar', group: 'sentence', status: 'todo', est: 2, title: id, instruction: 'pick one', options: [a, b], steps: [{ step_id: 's_' + id, kind: 'choice', label_en: 'Choose' }] });
const data = {
  ver: 'ver-open', schedule_mode: 'daily', orphan_ok: 1, streak: 2,
  student: { student_id: 'st_test', consent_at: '2020-01-01T00:00:00.000Z', tz: 'Asia/Seoul', level: 'L3', name: 'Test', allow_type: true, daily_min: 15 },
  day: { dayset_id: 'ds_' + today, local_date: today, ratio: 0, tasks: [task('t_choice', '가요', '가요?'), task('t_choice2', '와요', '와요?')] }
};

/* One server = the site + the mock API. `log` = every request in arrival order; `api` = actions; `failOnce` = file name → how many times it is answered 500 first. */
let ORIGIN = '', log = [], api = [], steps = [], failOnce = {};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
  log.push(p + u.search);
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }); return res.end(); }
  if (p === '/mock-api') {
    let body = ''; req.on('data', (c) => { body += c; }); req.on('end', () => {
      let j = {}; try { j = JSON.parse(body || '{}'); } catch (e) { /* none */ }
      const action = j.action || ''; api.push(action);
      if (action === 'student.step') steps.push(j.payload || j);
      const d = action === 'student.ver' ? { v: 'ver-open', orphan_ok: 1 } : action === 'student.today' ? data
        : action === 'student.step' ? { step: { grade_status: 'pending', feedback: [], auto: null }, card: { status: 'doing' } } : {};
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify({ ok: true, data: d }));
    });
    return;
  }
  const name = p.replace(/^\//, '');
  if (failOnce[name] > 0) { failOnce[name]--; res.writeHead(500); return res.end('no'); }
  const file = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('no'); }
  const ext = path.extname(file);
  let buf = fs.readFileSync(file);
  if (p === '/config.js') {   // never a real host
    const txt = buf.toString('utf8').replace(/https:\/\/script\.google\.com\/[^']*/g, ORIGIN + '/mock-api');
    if (/https:\/\/script\.google/.test(txt)) throw new Error('config still has a real host');
    buf = Buffer.from(txt);
  }
  const h = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=600' };
  if (/\.(js|css|html|json|webmanifest)$/.test(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) { h['Content-Encoding'] = 'gzip'; buf = zlib.gzipSync(buf); }
  res.writeHead(200, h); res.end(buf);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
ORIGIN = 'http://127.0.0.1:' + server.address().port;
const url = (rest) => ORIGIN + '/student.html' + rest;
const reset = () => { log = []; api = []; steps = []; failOnce = {}; };
/* requests for a file: by the page (with ?v=) and by the service worker install (plain name) */
const pageHits = (f) => log.filter((x) => x.indexOf('/' + f + '?v=') === 0).length;
const firstAt = (test) => log.findIndex(test);
const writes = () => api.filter((a) => READS.indexOf(a) < 0);

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
async function boot({ sw, tapAfter }) {
  const context = await browser.newContext({
    serviceWorkers: sw ? 'allow' : 'block', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
  });
  await context.addInitScript((d) => {
    try { if (!localStorage.getItem('hw_hello')) localStorage.setItem('hw_hello', JSON.stringify('2026-10-31')); } catch (e) { /* none */ }
    /* When the [Start] button has been painted: note the time, and tap it after d ms (-1 = no tap). Note when the first option has been painted. */
    const m = window.__m = {}, T = () => performance.now(), afterPaint = (fn) => requestAnimationFrame(() => setTimeout(fn, 0));
    const iv = setInterval(() => { if (!m.ready && window.UI && window.UI.taskReady) { m.ready = T(); clearInterval(iv); } }, 5);
    window.addEventListener('load', () => { m.load = T(); });
    new MutationObserver(() => {
      const go = document.querySelector('[data-act="continue"]');
      if (go && !m.listDom) { m.listDom = T(); afterPaint(() => { m.list = T(); if (d >= 0) setTimeout(() => { m.tap = T(); (document.querySelector('[data-act="continue"]') || go).click(); }, d); }); }
      if (!m.optDom && document.querySelector('[data-act="step-stage"] button.opt')) { m.optDom = T(); afterPaint(() => { m.usable = T(); }); }
    }).observe(document, { childList: true, subtree: true });
  }, tapAfter === undefined ? -1 : tapAfter);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  return { context, page, errors };
}
const results = [];
function report(name, ok, detail) {
  results.push({ name, ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  ' + detail : ''));
}
const ms = (x) => (x === undefined || x === null ? '-' : Math.round(x) + ' ms');

try {
  // 1: no tap at all → the five files are fetched (once each) and run by themselves, right after the list is drawn
  {
    reset();
    const s = await boot({ sw: false });
    await s.page.goto(url('?k=' + KEY), { waitUntil: 'load' });
    await s.page.waitForFunction(() => window.__m && window.__m.list, null, { timeout: 15000 });
    const ready = await s.page.waitForFunction(() => window.UI && window.UI.taskReady === true, null, { timeout: 5000 }).then(() => true, () => false);
    const m = await s.page.evaluate(() => window.__m);
    const once = TASK_FILES.map((f) => pageHits(f));
    report('no tap: the question-screen files run by themselves after the list is drawn', ready && m.ready >= m.listDom && m.ready - m.list < 1000 && s.errors.length === 0,
      'list ' + ms(m.list) + ', files ready ' + ms(m.ready) + ', window load ' + ms(m.load) + ' ' + s.errors.slice(0, 1).join());
    report('each file is downloaded once (the early fetch and the script tag share it)', once.every((n) => n === 1), TASK_FILES.map((f, i) => f + '×' + once[i]).join(' '));
    report('the files are ready before "window load + 0.6 s" (the old start time)', ready && m.ready < m.load + 600, 'ready ' + ms(m.ready) + ' < load ' + ms(m.load) + ' + 600');
    await s.context.close();
  }

  // 2: first visit with the service worker allowed → the page's files are asked for before sw.js, and the worker still installs
  {
    reset();
    const s = await boot({ sw: true });
    await s.page.goto(url('?k=' + KEY), { waitUntil: 'load' });
    await s.page.waitForFunction(() => window.UI && window.UI.taskReady === true, null, { timeout: 8000 }).catch(() => {});
    const installed = await s.page.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !!(r && r.active)).then((a) => a && caches.keys().then((k) => k.some((n) => n.indexOf('kwd-shell-') === 0))), null, { timeout: 20000, polling: 200 }).then(() => true, () => false);
    const swAt = firstAt((x) => x.indexOf('/sw.js') === 0);
    const lastTask = Math.max.apply(null, TASK_FILES.map((f) => firstAt((x) => x.indexOf('/' + f + '?v=') === 0)));
    const missing = TASK_FILES.filter((f) => pageHits(f) !== 1);
    report('first visit: the question-screen files are requested before the service worker starts', swAt > lastTask && lastTask >= 0 && !missing.length, 'last task file = request #' + lastTask + ', sw.js = request #' + swAt + (missing.length ? ' missing ' + missing.join() : ''));
    report('first visit: the service worker still installs and stores its files', installed && s.errors.length === 0, 'installed=' + installed + ' ' + s.errors.slice(0, 1).join());

    // 3: next visit in the same browser (worker in control) → works, files ready, list first
    reset();
    const p2 = await s.context.newPage();
    const errs2 = []; p2.on('pageerror', (e) => errs2.push(String(e)));
    await p2.goto(url('?k=' + KEY), { waitUntil: 'load' });
    const ready2 = await p2.waitForFunction(() => window.UI && window.UI.taskReady === true && window.__m && window.__m.list, null, { timeout: 8000 }).then(() => true, () => false);
    const m2 = ready2 ? await p2.evaluate(() => window.__m) : {};
    const ctl = await p2.evaluate(() => !!navigator.serviceWorker.controller);
    report('next visit (service worker in control): the files are ready without a tap, not before the list is in the page', ready2 && ctl && m2.ready >= m2.listDom && errs2.length === 0,
      'controller=' + ctl + ' list ' + ms(m2.list) + ', files ready ' + ms(m2.ready) + ' ' + errs2.slice(0, 1).join());
    await s.context.close();
  }

  // 4: tap [Start] the moment the list is painted → the question opens, and an answer is sent once
  {
    reset();
    const s = await boot({ sw: false, tapAfter: 0 });
    await s.page.goto(url('?k=' + KEY), { waitUntil: 'commit' });
    const opened = await s.page.waitForFunction(() => window.__m && window.__m.usable, null, { timeout: 15000 }).then(() => true, () => false);
    const m = opened ? await s.page.evaluate(() => window.__m) : {};
    await s.page.waitForTimeout(700);
    await s.page.locator('[data-act="step-stage"] button.opt', { hasText: '가요?' }).first().tap();
    await s.page.locator('[data-act="check"]').tap();
    await s.page.waitForTimeout(2000);
    const mine = steps.filter((x) => x.step_id === 's_t_choice');
    report('tap at once when the list appears: the question opens and the answer is sent once', opened && mine.length === 1 && TASK_FILES.every((f) => pageHits(f) === 1) && s.errors.length === 0,
      'tap ' + ms(m.tap) + ' → usable ' + ms(m.usable) + ', sent=' + mine.length + ' ' + s.errors.slice(0, 1).join());
    await s.context.close();
  }

  // 5a: one file fails to download once → nothing breaks; the page fetches it again by itself
  {
    reset(); failOnce = { 'student-task.js': 1 };
    const s = await boot({ sw: false });
    await s.page.goto(url('?k=' + KEY), { waitUntil: 'load' });
    await s.page.waitForFunction(() => window.__m && window.__m.list, null, { timeout: 15000 });
    const ready = await s.page.waitForFunction(() => window.UI.taskReady === true, null, { timeout: 5000 }).then(() => true, () => false);
    report('a file fails to download once: it is fetched again without a tap', ready && pageHits('student-task.js') === 2 && s.errors.length === 0, 'ready=' + ready + ' student-task.js×' + pageHits('student-task.js') + ' ' + s.errors.slice(0, 1).join());
    await s.context.close();
  }
  // 5b: the file keeps failing → the list still works and shows no error; when the network is back, a tap fetches it and the question opens
  {
    reset(); failOnce = { 'student-task.js': 99 };
    const s = await boot({ sw: false });
    await s.page.goto(url('?k=' + KEY), { waitUntil: 'load' });
    await s.page.waitForFunction(() => window.__m && window.__m.list, null, { timeout: 15000 });
    await s.page.waitForTimeout(2500);
    const before = await s.page.evaluate(() => !!window.UI.taskReady), listOk = await s.page.locator('[data-act="continue"]').first().isVisible();
    failOnce = {};
    await s.page.locator('[data-act="continue"]').first().tap();
    const opened = await s.page.waitForSelector('[data-act="step-stage"] button.opt', { state: 'visible', timeout: 10000 }).then(() => true, () => false);
    report('a file keeps failing: the list still works; once the network is back a tap fetches it and the question opens', !before && listOk && opened && s.errors.length === 0, 'ready before tap=' + before + ' list=' + listOk + ' opened=' + opened + ' ' + s.errors.slice(0, 1).join());
    await s.context.close();
  }

  // 6: no key → the guide screen only; none of the question-screen files, no service worker
  {
    reset();
    const s = await boot({ sw: true });
    await s.page.goto(url(''), { waitUntil: 'load' });
    await s.page.waitForTimeout(3000);
    const got = TASK_FILES.filter((f) => log.some((x) => x.indexOf('/' + f) === 0));
    report('no key: nothing is fetched early (guide screen only)', got.length === 0 && await s.page.locator('[data-act="no-key"]').count() === 1 && !log.some((x) => x.indexOf('/sw.js') === 0) && api.length === 0, 'fetched=' + got.join() + ' api=' + api.join());
    await s.context.close();
  }

  // 7: #preview → files are fetched early too, but still no write and no service worker
  {
    reset();
    const s = await boot({ sw: true, tapAfter: 0 });
    await s.page.goto(url('?k=' + KEY + '#preview'), { waitUntil: 'load' });
    const opened = await s.page.waitForFunction(() => window.__m && window.__m.usable, null, { timeout: 15000 }).then(() => true, () => false);
    await s.page.waitForTimeout(4500);   // past the 4 s "register anyway" timer
    const keys = await s.page.evaluate(() => { const o = []; for (let i = 0; i < localStorage.length; i++) if (/^hw2_outbox_/.test(localStorage.key(i))) o.push(localStorage.key(i)); return o; });
    report('#preview: the question opens at once, no write, no queue, no service worker', opened && writes().length === 0 && keys.length === 0 && !log.some((x) => x.indexOf('/sw.js') === 0) && s.errors.length === 0, 'api=' + api.join() + ' ' + s.errors.slice(0, 1).join());
    await s.context.close();
  }
} finally {
  await browser.close();
  server.close();
}
const bad = results.filter((r) => !r.ok).length;
console.log('\n' + (results.length - bad) + '/' + results.length + ' passed');
process.exit(bad ? 1 : 0);
