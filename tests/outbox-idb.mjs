/* Answers with a recording or a photo are also kept in IndexedDB, so a full localStorage cannot lose them.
   Serves this folder itself. Apps Script hosts are mocked. Fake key only. No snap/ file is read.
   node tests/outbox-idb.mjs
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
const KEY = 'k-test-idb';
const OUTBOX = 'hw2_outbox_s_' + KEY;
const PREVIEW_MS = Number(process.env.WAIT_MS || 20000);   // longer than the 15 s resend timer
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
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
  ver: 'ver-idb', schedule_mode: 'daily', orphan_ok: 1, streak: 2,
  student: { student_id: 'st_test', consent_at: '2020-01-01T00:00:00.000Z', tz: 'Asia/Seoul', level: 'L3', name: 'Test', allow_type: true, daily_min: 15 },
  day: {
    dayset_id: DAY, local_date: seoulToday(), ratio: 0,
    tasks: [1, 2, 3, 4, 5, 6].map((n) => ({ task_id: 't_rec' + n, type: 'speaking', group: 'sentence', status: 'todo', est: 2, title: 'say ' + n, instruction: 'record', steps: [{ step_id: 's_rec' + n, kind: 'record', label_en: 'Record' }] }))
  }
};
/* A fake recording: base64 text of about `kb` KB (a 30 s recording is 200–800 KB of text). Different for each n. */
function b64(n, kb) { return (String(n) + 'QUJD').repeat(Math.ceil(kb * 1024 / 5)).slice(0, kb * 1024); }
function recItem(n, kb, extra) {
  return Object.assign({ action: 'student.step', payload: { key: KEY, dayset_id: DAY, task_id: 't_rec' + n, step_id: 's_rec' + n, answer: { text: 'rec ' + n }, media: { b64: b64(n, kb), mime: 'audio/webm' }, media2: null, client_id: 'cid-idb-' + n }, tries: 0, at: Date.now() - (10 - n) * 60000 }, extra || {});
}
function textItem(n) {
  return { action: 'student.step', payload: { key: KEY, dayset_id: DAY, task_id: 't_rec' + n, step_id: 's_rec' + n, answer: { typed: '가요 ' + n }, client_id: 'cid-idb-text-' + n }, tries: 0, at: Date.now() - (10 - n) * 60000 };
}

async function boot(browser, opt) {
  const o = opt || {};
  const context = await browser.newContext({
    serviceWorkers: 'block', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
  });
  await context.addInitScript((a) => {
    try {
      if (a.noIdb) Object.defineProperty(window, 'indexedDB', { get: function () { return undefined; }, configurable: true });
      if (localStorage.getItem('__seeded')) return;
      localStorage.setItem('__seeded', '1');
      localStorage.setItem('hw_hello', JSON.stringify('2026-10-31'));
      Object.keys(a.store).forEach((k) => localStorage.setItem(k, a.store[k]));
    } catch (e) { /* none */ }
  }, { store: o.store || {}, noIdb: !!o.noIdb });
  const page = await context.newPage();
  const errors = [], hits = [], steps = [], snaps = [];
  const net = { down: false, already: {} };   // down = writes fail like a dead network · already[cid] = the server has this answer
  page.on('pageerror', (e) => errors.push(String(e)));
  await context.route('**/*', async (route) => {
    const u = route.request().url();
    if (u.includes('script.google.com') || u.includes('googleusercontent.com')) {
      let body = {};
      try { body = JSON.parse(route.request().postData() || '{}'); } catch (e) { body = { action: '?' }; }
      const action = body.action || '';
      hits.push(action);
      const write = READS.indexOf(action) < 0;
      if (write && net.down && action !== 'student.client_log') return route.abort('internetdisconnected');
      if (action === 'student.step') {
        if (net.already[body.client_id]) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'already submitted' }) });
        steps.push({ cid: body.client_id, media: body.media ? body.media.b64 : null, typed: body.answer && body.answer.typed });
      }
      if (action === 'student.steps') (body.items || []).forEach((it) => steps.push({ cid: it.client_id, media: it.media ? it.media.b64 : null, typed: it.answer && it.answer.typed }));
      const data = action === 'student.ver' ? { v: 'ver-idb', orphan_ok: 1 } : action === 'student.today' ? todayData
        : action === 'student.step' ? { step: { grade_status: 'pending', feedback: [], auto: null }, card: { status: 'doing' } }
        : action === 'student.steps' ? { results: (body.items || []).map(() => ({ ok: true, data: { step: { grade_status: 'pending', feedback: [], auto: null }, card: { status: 'doing' } } })) } : {};
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data }) });
    }
    if (/\/snap\/[0-9a-f]{32}\.json/.test(u)) { snaps.push(u); return route.fulfill({ status: 404, body: 'no snap' }); }
    if (!u.startsWith(ORIGIN)) return route.fulfill({ status: 404, body: 'blocked' });
    return route.continue();
  });
  const writes = () => hits.filter((a) => READS.indexOf(a) < 0 && a !== 'student.client_log');
  const queue = () => page.evaluate((k) => localStorage.getItem(k), OUTBOX);
  const dump = () => page.evaluate(() => { const o2 = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^hw2_outbox_/.test(k)) o2[k] = localStorage.getItem(k); } return o2; });
  /* What IndexedDB holds for this student: [{ cid, media }] (null = cannot open) */
  const idb = () => page.evaluate((k) => new Promise((res) => {
    let rq;
    try { rq = indexedDB.open('kwd-hw-keep', 1); } catch (e) { return res(null); }
    rq.onupgradeneeded = () => { try { rq.result.createObjectStore('q'); } catch (e) { /* there */ } };
    rq.onerror = () => res(null);
    rq.onsuccess = () => {
      const db = rq.result, g = db.transaction('q', 'readonly').objectStore('q').getAll(IDBKeyRange.bound(k + '|', k + '|\uffff'));
      g.onsuccess = () => { db.close(); res((g.result || []).map((r) => ({ cid: r.cid, media: r.item && r.item.payload && r.item.payload.media ? r.item.payload.media.b64 : null }))); };
      g.onerror = () => { db.close(); res(null); };
    };
  }), OUTBOX);
  const open = async (rest) => { await page.goto(ORIGIN + '/student.html?k=' + encodeURIComponent(KEY) + (rest || ''), { waitUntil: 'load' }); await page.waitForSelector('[data-act="hero"]', { timeout: 15000 }); };
  /* Fill localStorage until nothing bigger than `freeKb` KB fits (the names are not ones the app clears to make room). */
  const fill = (freeKb) => page.evaluate((kb) => {
    let n = 0, size = 1024 * 1024;
    while (size >= (kb ? 1024 : 8)) {
      try { localStorage.setItem('zz_fill_' + n, 'x'.repeat(size)); n++; } catch (e) { size = Math.floor(size / 2); }
    }
    localStorage.removeItem('zz_fill_0');
    try { localStorage.setItem('zz_fill_0', 'x'.repeat(Math.max(0, 1024 * 1024 - kb * 1024))); } catch (e) { /* stays free */ }
    let ok = true; try { localStorage.setItem('zz_probe', 'x'.repeat(kb * 1024 * 2)); ok = false; localStorage.removeItem('zz_probe'); } catch (e) { /* good: no room for twice that */ }
    return ok;
  }, freeKb);
  /* Submit a recording the way the screen does (App.box.send). Resolves when the app has taken it. */
  const send = (it) => page.evaluate((x) => window.KWD_APP.box.send(x.action, x.payload).then((r) => (r && r.queued ? 'queued' : 'saved'), (e) => 'error: ' + (e && e.message)), it);
  return { context, page, errors, hits, steps, snaps, net, writes, queue, dump, idb, open, fill, send };
}
/* Put records into IndexedDB before the app starts (a page of this origin that runs no app code). */
async function seedIdb(s, items) {
  await s.page.goto(ORIGIN + '/manifest.webmanifest');
  await s.page.evaluate((a) => new Promise((res, rej) => {
    const rq = indexedDB.open('kwd-hw-keep', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('q');
    rq.onerror = () => rej(new Error('idb'));
    rq.onsuccess = () => {
      const db = rq.result, t = db.transaction('q', 'readwrite');
      a.items.forEach((it) => t.objectStore('q').put({ k: a.k, cid: it.payload.client_id, at: it.at, item: { action: it.action, payload: it.payload, at: it.at } }, a.k + '|' + it.payload.client_id));
      t.oncomplete = () => { db.close(); res(); };
      t.onerror = () => rej(new Error('idb put'));
    };
  }), { k: OUTBOX, items });
}

const results = [];
function report(name, ok, detail) {
  results.push({ name, ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  ' + detail : ''));
}
const once = (steps, cid) => steps.filter((x) => x.cid === cid).length === 1;
const mediaOf = (steps, cid) => (steps.filter((x) => x.cid === cid)[0] || {}).media;
const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  // 1: storage almost full + no network, four recordings → all four are kept; after reopening online all four are saved once, with the same bytes
  {
    const s = await boot(browser);
    await s.open('');
    const tight = await s.fill(60);
    s.net.down = true;
    const recs = [1, 2, 3, 4].map((n) => recItem(n, 600));
    const took = [];
    for (const r of recs) took.push(await s.send(r));
    await until(async () => ((await s.idb()) || []).length === 4, 8000);
    const kept = await s.idb(), q1 = await s.queue();
    report('1 storage full + offline: 4 recordings are kept on the device', tight && kept && kept.length === 4 && recs.every((r) => (kept.filter((k) => k.cid === r.payload.client_id)[0] || {}).media === r.payload.media.b64) && s.steps.length === 0,
      'tight=' + tight + ' idb=' + (kept ? kept.length : 'none') + ' took=' + took.join(',') + ' queueBytes=' + (q1 || '').length);
    s.net.down = false;
    await s.page.reload({ waitUntil: 'load' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 15000 });
    await until(async () => s.steps.length >= 4 && ((await s.idb()) || [1]).length === 0, 30000);
    const left = await s.idb(), q2 = await s.queue();
    report('1 reopened online: all 4 saved once with the same recording', recs.every((r) => once(s.steps, r.payload.client_id) && mediaOf(s.steps, r.payload.client_id) === r.payload.media.b64) && s.steps.length === 4,
      'saved=' + s.steps.length + ' cids=' + s.steps.map((x) => x.cid).join(','));
    report('1 after saving: nothing left behind', left && left.length === 0 && q2 === '[]' && s.errors.length === 0, 'idb=' + (left ? left.length : 'none') + ' queue=' + String(q2).slice(0, 40) + ' ' + s.errors.slice(0, 2).join(' | '));
    await s.context.close();
  }

  // 2: a queue written by the old app (recordings inside localStorage) is moved on open, nothing is lost or sent twice
  {
    const old = [recItem(1, 300), textItem(2), recItem(3, 300, { tries: 2 })];
    const s = await boot(browser, { store: { [OUTBOX]: JSON.stringify(old) } });
    s.net.down = true;
    await s.open('');
    await until(async () => ((await s.idb()) || []).length === 2 && (await s.queue()).length < 2000, 8000);
    const kept = await s.idb(), q1 = await s.queue();
    let q1cids = [];
    try { q1cids = JSON.parse(q1).map((it) => it.payload.client_id); } catch (e) { /* bad */ }
    report('2 old queue: recordings move to IndexedDB, the text answer stays in the queue', kept && kept.length === 2 && kept.every((k) => k.media && k.media.length === 300 * 1024) && q1cids.join() === 'cid-idb-text-2' && s.steps.length === 0,
      'idb=' + (kept ? kept.map((k) => k.cid).join(',') : 'none') + ' queue=' + q1cids.join(',') + ' queueBytes=' + q1.length);
    s.net.down = false;
    await s.page.evaluate(() => window.dispatchEvent(new Event('online')));
    await until(async () => s.steps.length >= 3 && ((await s.idb()) || [1]).length === 0, 30000);
    report('2 old queue: all 3 saved once, recordings unchanged', old.every((it) => once(s.steps, it.payload.client_id)) && s.steps.length === 3 && mediaOf(s.steps, 'cid-idb-1') === old[0].payload.media.b64 && mediaOf(s.steps, 'cid-idb-3') === old[2].payload.media.b64 && (await s.queue()) === '[]',
      'saved=' + s.steps.map((x) => x.cid).join(','));
    await s.context.close();
  }

  // 3: online, a recording is saved once and nothing stays on the device
  {
    const s = await boot(browser);
    await s.open('');
    const r = recItem(1, 400);
    const took = await s.send(r);
    await until(async () => s.steps.length >= 1 && ((await s.idb()) || [1]).length === 0 && (await s.queue()) === '[]', 15000);
    report('3 online: saved once, device queue and IndexedDB empty', took === 'saved' && s.steps.length === 1 && mediaOf(s.steps, 'cid-idb-1') === r.payload.media.b64 && ((await s.idb()) || [1]).length === 0 && (await s.queue()) === '[]', 'took=' + took + ' saved=' + s.steps.length);
    await s.context.close();
  }

  // 4: no IndexedDB on this device → as before: the recording waits in localStorage and is sent on reopening
  {
    const s = await boot(browser, { noIdb: true });
    await s.open('');
    s.net.down = true;
    const r = recItem(1, 300);
    const took = await s.send(r);
    await s.page.waitForTimeout(800);
    let q = [];
    try { q = JSON.parse(await s.queue()); } catch (e) { /* bad */ }
    const inLs = q.length === 1 && q[0].payload.media && q[0].payload.media.b64 === r.payload.media.b64;
    s.net.down = false;
    await s.page.reload({ waitUntil: 'load' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 15000 });
    await until(async () => s.steps.length >= 1 && (await s.queue()) === '[]', 30000);
    report('4 no IndexedDB: recording waits in localStorage and is saved once', inLs && s.steps.length === 1 && mediaOf(s.steps, 'cid-idb-1') === r.payload.media.b64 && (await s.queue()) === '[]' && s.errors.length === 0, 'took=' + took + ' inLs=' + inLs + ' saved=' + s.steps.length + ' ' + s.errors.slice(0, 2).join(' | '));
    await s.context.close();
  }

  // 5: no IndexedDB + storage full: a new recording that does not fit must not wipe the recording already in the queue
  {
    const r0 = recItem(1, 300);
    const s = await boot(browser, { noIdb: true, store: { [OUTBOX]: JSON.stringify([r0]) } });
    s.net.down = true;
    await s.open('');
    await s.fill(60);
    await s.send(recItem(2, 600));
    await s.send(recItem(3, 600));
    await s.page.waitForTimeout(800);
    let q = [];
    try { q = JSON.parse(await s.queue()); } catch (e) { /* bad */ }
    report('5 no IndexedDB + storage full: the recording already in the queue is not wiped', q.length >= 1 && q[0].payload.client_id === 'cid-idb-1' && q[0].payload.media && q[0].payload.media.b64 === r0.payload.media.b64,
      'queue=' + q.map((it) => it.payload.client_id + (it.payload.media ? '+rec' : '')).join(','));
    await s.context.close();
  }

  // 6: a recording left in IndexedDB that the server already has (closed right after sending) → not saved twice, cleaned up
  {
    const r = recItem(1, 200);
    const s = await boot(browser);
    await seedIdb(s, [r]);
    s.net.already['cid-idb-1'] = 1;
    await s.open('');
    await until(async () => ((await s.idb()) || [1]).length === 0, 20000);
    const d = await s.dump();
    report('6 leftover the server already has: not saved again, cleaned up', s.steps.length === 0 && s.hits.filter((a) => a === 'student.step').length === 1 && ((await s.idb()) || [1]).length === 0 && (d[OUTBOX] || '[]') === '[]' && (d[OUTBOX + '_failed'] || '[]') === '[]',
      'tries=' + s.hits.filter((a) => a === 'student.step').length + ' failed=' + (d[OUTBOX + '_failed'] || '[]').slice(0, 40));
    await s.context.close();
  }

  // 8: storage completely full + no network, two typed answers (no recording) → kept in IndexedDB, saved once after reopening
  {
    const s = await boot(browser);
    await s.open('');
    /* nothing the app could clear to make room (it clears its screen copies first) */
    await s.page.evaluate(() => { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (/^hw_(prog|day|snapn)_/.test(k)) localStorage.removeItem(k); } });
    await s.fill(0);
    s.net.down = true;
    const a = textItem(1), b = textItem(2);
    await s.send(a); await s.send(b);
    await until(async () => ((await s.idb()) || []).length === 2, 8000);
    const kept = await s.idb();
    s.net.down = false;
    await s.page.reload({ waitUntil: 'load' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 15000 });
    await until(async () => s.steps.length >= 2 && ((await s.idb()) || [1]).length === 0, 30000);
    report('8 storage completely full: typed answers are kept and saved once', kept && kept.length === 2 && once(s.steps, a.payload.client_id) && once(s.steps, b.payload.client_id) && s.steps.length === 2 && ((await s.idb()) || [1]).length === 0,
      'idb=' + (kept ? kept.length : 'none') + ' saved=' + s.steps.map((x) => x.cid + ':' + x.typed).join(','));
    await s.context.close();
  }

  // 7: #preview on a device with kept recordings: IndexedDB and the queue are untouched, no write
  {
    const store = { [OUTBOX]: JSON.stringify([textItem(2)]) };
    const s = await boot(browser, { store });
    await seedIdb(s, [recItem(1, 200), recItem(3, 200)]);
    await s.open('#preview');
    await s.page.evaluate(() => { window.dispatchEvent(new Event('online')); document.dispatchEvent(new Event('visibilitychange')); });
    await s.page.waitForTimeout(PREVIEW_MS);
    const kept = await s.idb(), d = await s.dump();
    report('7 #preview: kept recordings and queue untouched after ' + PREVIEW_MS / 1000 + ' s, no write', kept && kept.length === 2 && kept.every((k) => k.media && k.media.length === 200 * 1024) && JSON.stringify(d) === JSON.stringify(store) && s.writes().length === 0 && s.snaps.length === 0,
      'idb=' + (kept ? kept.length : 'none') + ' writes=' + s.writes().join(',') + ' keys=' + Object.keys(d).length);
    await s.context.close();
  }
} finally {
  await browser.close();
  server.close();
}
const bad = results.filter((r) => !r.ok);
console.log('\n' + (results.length - bad.length) + '/' + results.length + ' passed');
process.exit(bad.length ? 1 : 0);
