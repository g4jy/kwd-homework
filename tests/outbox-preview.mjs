/* #preview must never touch the unsent-answer queue (hw2_outbox_*), and must send no writes.
   Serves this folder itself. Apps Script hosts are mocked. Fake key only. No snap/ file is read.
   node tests/outbox-preview.mjs
   Needs playwright (or playwright-core + CHROME=/path/to/chrome). */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
function loadPw() {
  for (const m of ['playwright', 'playwright-core', '/tmp/pw/node_modules/playwright-core/index.js']) {
    try { return require(m); } catch (e) { /* next */ }
  }
  for (const dir of (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean)) {
    try { return require(path.join(dir, 'playwright')); } catch (e) { /* next */ }
  }
  throw new Error('playwright not found');
}
const { chromium } = loadPw();
const CHROME = process.env.CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEY = 'k-test-preview';
const OUTBOX = 'hw2_outbox_s_' + KEY;
const WAIT_MS = Number(process.env.WAIT_MS || 20000);   // longer than the 15 s resend timer
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
/* Actions that change something on the server. Anything else sent to the mock is a read. */
const READS = ['student.today', 'student.ver', 'student.history', 'student.progress', 'student.lessons', 'student.hub', 'teacher.preview', 'ping'];

const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('no'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;

function seoulToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
const DAY = 'ds_' + seoulToday();
const todayData = {
  ver: 'ver-preview', schedule_mode: 'daily', orphan_ok: 1, streak: 2,
  student: { student_id: 'st_test', consent_at: '2020-01-01T00:00:00.000Z', tz: 'Asia/Seoul', level: 'L3', name: 'Test', allow_type: true, daily_min: 15 },
  day: {
    dayset_id: DAY, local_date: seoulToday(), ratio: 0,
    tasks: [
      { task_id: 't_choice', type: 'grammar', group: 'sentence', status: 'todo', est: 2, title: 'choice', instruction: 'pick one', options: ['가요', '가요?'], steps: [{ step_id: 's_choice', kind: 'choice', label_en: 'Choose' }] },
      { task_id: 't_choice2', type: 'grammar', group: 'sentence', status: 'todo', est: 2, title: 'choice two', instruction: 'pick one', options: ['와요', '와요?'], steps: [{ step_id: 's_choice2', kind: 'choice', label_en: 'Choose' }] }
    ]
  }
};
/* Two unsent answers, as the app writes them (ui.js Outbox.send). `sameDay` = answers of today's set or of another set. */
function queue(sameDay) {
  const d = sameDay ? DAY : 'ds_2020-01-01';
  return JSON.stringify([
    { action: 'student.step', payload: { key: KEY, dayset_id: d, task_id: 't_choice', step_id: 's_choice', answer: { choice: 0 }, client_id: 'cid-preview-1' }, tries: 0, at: Date.now() - 3600000 },
    { action: 'student.step', payload: { key: KEY, dayset_id: d, task_id: 't_choice2', step_id: 's_choice2', answer: { choice: 1 }, client_id: 'cid-preview-2' }, tries: 2, at: Date.now() - 1800000 }
  ]);
}

async function boot(browser, { store, sw }) {
  const context = await browser.newContext({
    serviceWorkers: sw ? 'allow' : 'block', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
  });
  /* Seed once per context (not on every load), so a reload sees what the page left behind. */
  await context.addInitScript((s) => {
    try {
      if (localStorage.getItem('__seeded')) return;
      localStorage.setItem('__seeded', '1');
      localStorage.setItem('hw_hello', JSON.stringify('2026-10-31'));
      Object.keys(s).forEach((k) => localStorage.setItem(k, s[k]));
    } catch (e) { /* none */ }
  }, store || {});
  const page = await context.newPage();
  const errors = [], hits = [], snaps = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await context.route('**/*', async (route) => {
    const u = route.request().url();
    if (u.includes('script.google.com') || u.includes('googleusercontent.com')) {
      let action = '';
      try { action = JSON.parse(route.request().postData() || '{}').action || ''; } catch (e) { action = '?'; }
      hits.push(action);
      const data = action === 'student.ver' ? { v: 'ver-preview', orphan_ok: 1 } : action === 'student.today' ? todayData
        : action === 'student.step' ? { step: { grade_status: 'pending', feedback: [], auto: null }, card: { status: 'doing' } } : {};
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data }) });
    }
    if (/\/snap\/[0-9a-f]{32}\.json/.test(u)) { snaps.push(u); return route.fulfill({ status: 404, body: 'no snap' }); }
    if (!u.startsWith(ORIGIN)) return route.fulfill({ status: 404, body: 'blocked' });
    return route.continue();
  });
  const writes = () => hits.filter((a) => READS.indexOf(a) < 0);
  const dump = () => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^hw2_outbox_/.test(k)) o[k] = localStorage.getItem(k); } return o; });
  return { context, page, errors, hits, snaps, writes, dump };
}

const results = [];
function report(name, ok, detail) {
  results.push({ name, ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  ' + detail : ''));
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const url = (rest) => ORIGIN + '/student.html?k=' + encodeURIComponent(KEY) + rest;

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  // 1 + 2: a queue on the device, opened with #preview → after 20 s every hw2_outbox_* value is byte-identical, no write, no snap
  for (const sameDay of [false, true]) {
    const tag = sameDay ? 'today set' : 'other set';
    const failed = JSON.stringify([{ action: 'student.step', payload: { key: KEY, dayset_id: 'ds_2020-01-02', task_id: 't_x', step_id: 's_x', answer: { typed: '가요' }, client_id: 'cid-preview-f1' }, tries: 0, at: Date.now() - 9 * 864e5, failed_at: Date.now() - 8 * 864e5, err: 'no day', rej: 1 }]);
    const lost = JSON.stringify([{ action: 'student.step', payload: { key: KEY, dayset_id: 'ds_2020-01-03', task_id: 't_y', step_id: 's_y', answer: { typed: '와요' }, client_id: 'cid-preview-l1' }, err: 'no task', why: 'rejected', lost_at: Date.now() - 864e5 }]);
    const store = { [OUTBOX]: queue(sameDay), [OUTBOX + '_failed']: failed, [OUTBOX + '_unsaved']: lost };
    const s = await boot(browser, { store });
    await s.page.goto(url('#preview'), { waitUntil: 'load' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 15000 });
    const at3 = (await s.page.waitForTimeout(3000), await s.dump());
    // coming back to the tab and going online both used to start a resend
    await s.page.evaluate(() => { window.dispatchEvent(new Event('online')); document.dispatchEvent(new Event('visibilitychange')); });
    await s.page.waitForTimeout(WAIT_MS - 3000);
    const end = await s.dump();
    report('preview keeps queue byte-identical after ' + WAIT_MS / 1000 + ' s (' + tag + ')', same(end, store) && same(at3, store),
      'queue=' + (end[OUTBOX] === store[OUTBOX] ? 'same' : JSON.stringify(end[OUTBOX]).slice(0, 80)) + ' keys=' + Object.keys(end).length + '/' + Object.keys(store).length);
    report('preview sends no write (' + tag + ')', s.writes().length === 0 && s.hits.length > 0, 'hits=' + s.hits.join(','));
    report('preview reads no snap, bar shown (' + tag + ')', s.snaps.length === 0 && await s.page.locator('[data-act="preview-bar"]').count() === 1 && s.errors.length === 0, s.errors.slice(0, 2).join(' | '));
    await s.context.close();
  }

  // 3: answering inside the preview writes nothing to the server and leaves the device queue alone
  {
    const store = { [OUTBOX]: queue(false) };
    const s = await boot(browser, { store });
    await s.page.goto(url('#preview'), { waitUntil: 'load' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 15000 });
    await s.page.evaluate(() => window.KWD_APP.goTask('t_choice'));
    const opt = s.page.locator('[data-act="step-stage"] button', { hasText: '가요?' }).first();
    await opt.waitFor({ timeout: 8000 });
    await opt.click();
    await s.page.waitForTimeout(700);   // the tap guard ignores a second tap within 0.5 s
    await s.page.locator('[data-act="check"]').click();
    await s.page.waitForTimeout(2500);
    const done = await s.page.evaluate(() => { const t = window.KWD_APP.day.tasks[0].steps[0]; return !!(t.sub && t.sub.grade_status === 'preview'); });
    const tried = await s.page.evaluate(() => window.KWD_APP.box.send('student.step', { key: 'x', dayset_id: 'd', task_id: 't', step_id: 's', answer: { choice: 0 } }).then(() => 'sent', (e) => (e && e.preview ? 'refused' : 'error')));
    const end = await s.dump();
    report('answering in preview: no write, queue untouched', done && s.writes().length === 0 && same(end, store) && tried === 'refused', 'answered=' + done + ' hits=' + s.hits.join(',') + ' send=' + tried);
    await s.context.close();
  }

  // 4: &busy=1#preview → the address keeps #preview (a reload stays a preview), still no write and the queue stays
  {
    const store = { [OUTBOX]: queue(true) };
    const s = await boot(browser, { store });
    await s.page.goto(url('&busy=1#preview'), { waitUntil: 'load' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 15000 });
    await s.page.waitForFunction(() => !/[?&]busy=1/.test(location.search), null, { timeout: 8000 }).catch(() => {});
    const href1 = await s.page.evaluate(() => location.search + location.hash);
    await s.page.reload({ waitUntil: 'load' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 15000 });
    await s.page.waitForTimeout(WAIT_MS);
    const href2 = await s.page.evaluate(() => location.search + location.hash);
    const pv = await s.page.evaluate(() => window.UI.PREVIEW);
    const end = await s.dump();
    report('busy=1#preview keeps #preview', href1 === '?k=' + KEY + '#preview' && href2 === href1 && pv === true, 'after=' + href1 + ' reload=' + href2);
    report('busy=1#preview: no write, queue byte-identical after reload + ' + WAIT_MS / 1000 + ' s', s.writes().length === 0 && same(end, store), 'hits=' + s.hits.join(','));
    await s.context.close();
  }

  // 5: without #preview the same queue is still sent (once each) and then emptied — the fix must not stop normal sending
  {
    const s = await boot(browser, { store: { [OUTBOX]: queue(true) } });
    await s.page.goto(url(''), { waitUntil: 'load' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 15000 });
    await s.page.waitForFunction((k) => localStorage.getItem(k) === '[]', OUTBOX, { timeout: 20000 }).catch(() => {});
    const end = await s.dump();
    const w = s.writes().filter((a) => a === 'student.steps' || a === 'student.step');
    report('no #preview: queue is sent and emptied', end[OUTBOX] === '[]' && w.length >= 1, 'writes=' + s.writes().join(','));
    await s.context.close();
  }
} finally {
  await browser.close();
  server.close();
}
const bad = results.filter((r) => !r.ok);
console.log('\n' + (results.length - bad.length) + '/' + results.length + ' passed');
process.exit(bad.length ? 1 : 0);
