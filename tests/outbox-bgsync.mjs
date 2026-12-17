/* Background Sync: answers that could not be sent go out even when the app is closed (browsers that support it, e.g. Chrome on Android).
   Where it is not supported the app sends at once when the screen comes back.
   The page keeps a copy of the queue in IndexedDB ('kwd-hw-sync'); the service worker sends it and notes what the server took.
   Checked here: nothing is lost, nothing is sent twice, the order is kept, #preview writes nothing.
   Serves this folder itself with a local mock API (config.js is served with the API address swapped to this server).
   No request can leave this machine: every host name but 127.0.0.1 fails to resolve. Fake key only.
   node tests/outbox-bgsync.mjs
   Needs playwright (or playwright-core + CHROME=/path/to/chrome). */
import http from 'http';
import fs from 'fs';
import path from 'path';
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
const KEY = 'k-test-bgsync', QKEY = 'hw2_outbox_s_' + KEY, TAG = 'kwd-outbox';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const READS = ['student.today', 'student.ver', 'student.history', 'student.progress', 'student.lessons', 'student.hub', 'teacher.preview', 'ping', 'student.client_log', 'student.open', 'student.device'];
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const PREVIEW_MS = Number(process.env.PREVIEW_MS || 20000);

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const DAY = 'ds_' + today;
const task = (id, a, b) => ({ task_id: id, type: 'grammar', group: 'sentence', status: 'todo', est: 2, title: id, instruction: 'pick one', options: [a, b], steps: [{ step_id: 's_' + id, kind: 'choice', label_en: 'Choose' }] });
const data = {
  ver: 'ver-bg', schedule_mode: 'daily', orphan_ok: 1, streak: 2,
  student: { student_id: 'st_test', consent_at: '2020-01-01T00:00:00.000Z', tz: 'Asia/Seoul', level: 'L3', name: 'Test', allow_type: true, daily_min: 15 },
  day: { dayset_id: DAY, local_date: today, ratio: 0, tasks: [task('t1', '가요', '가요?'), task('t2', '와요', '와요?'), task('t3', '해요', '해요?'), task('t4', '봐요', '봐요?')] }
};

/* One server = the site + the mock API.
   net.mode: 'ok' | 'drop' (writes die like a dead network, after net.slowMs) | '503' (server busy) | 'reject' (server says no: ok:false) | 'slow' (answers after net.slowMs)
   The mock keeps one row per client_id like the real server (rows) and counts every arrival (hits[cid] = [{ via, mode }]).
   via = 'sw' when the request was made by the service worker (its Referer is sw.js), 'page' otherwise. */
let ORIGIN = '';
const net = { mode: 'ok', slowMs: 0, dead: false };   // dead = reads die too
let rows = [], hits = {}, writes = [];
const note = (cid, via, action) => { (hits[cid] = hits[cid] || []).push({ via, mode: net.mode, action }); };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
  res.setHeader('Connection', 'close');   // one request per connection: Chrome re-sends by itself a request whose reused connection died, which would blur the counts
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }); return res.end(); }
  if (p === '/mock-api') {
    const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => {
      let j = {}; try { j = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (e) { /* none */ }
      const action = j.action || '', via = /\/sw\.js/.test(req.headers.referer || '') ? 'sw' : 'page';
      const write = READS.indexOf(action) < 0;
      const send = (obj) => { res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(obj)); };
      if (!write && net.dead) return req.socket.destroy();
      if (!write) return send({ ok: true, data: action === 'student.ver' ? { v: 'ver-bg', orphan_ok: 1 } : action === 'student.today' ? data : {} });
      const items = action === 'student.steps' ? (j.items || []).map((it) => Object.assign({ key: j.key }, it)) : [j];
      items.forEach((it) => note(it.client_id || '(none)', via, action));
      writes.push({ action, via, mode: net.mode, cids: items.map((it) => it.client_id) });
      if (net.mode === 'drop') return setTimeout(() => req.socket.destroy(), net.slowMs);
      if (net.mode === '503') { res.writeHead(503, { 'Access-Control-Allow-Origin': '*' }); return res.end('no'); }
      if (net.mode === 'reject') return send(action === 'student.steps' ? { ok: true, data: { results: items.map(() => ({ ok: false, error: 'no day' })) } } : { ok: false, error: 'no day' });
      const take = (it) => {   // one row per client_id
        const had = rows.filter((r) => r.cid === it.client_id)[0];
        if (had) return { dup: true, step: { grade_status: 'pending', feedback: [], auto: null } };
        rows.push({ cid: it.client_id, action, via, task: it.task_id, media: it.media ? it.media.b64 : null, tz: j.tz_client || null, key: it.key, at: Date.now(), body: it });
        return { step: { grade_status: 'pending', feedback: [], auto: null }, card: { status: 'doing' }, day: { status: 'doing', ratio: 0.1 } };
      };
      const out = action === 'student.steps' ? { ok: true, data: { results: items.map((it) => ({ ok: true, data: take(it) })) } } : { ok: true, data: take(items[0]) };
      if (net.mode === 'slow') return setTimeout(() => send(out), net.slowMs);
      send(out);
    });
    return;
  }
  if (p === '/blank.html') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><title>blank</title>'); }
  const file = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('no'); }
  let buf = fs.readFileSync(file);
  if (p === '/config.js') {   // never a real host
    const txt = buf.toString('utf8').replace(/https:\/\/script\.google\.com\/[^']*/g, ORIGIN + '/mock-api');
    if (/https:\/\/script\.google/.test(txt)) throw new Error('config still has a real host');
    buf = Buffer.from(txt);
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(buf);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
ORIGIN = 'http://127.0.0.1:' + server.address().port;
const url = (rest) => ORIGIN + '/student.html' + rest;
const reset = () => { rows = []; hits = {}; writes = []; net.mode = 'ok'; net.slowMs = 0; net.dead = false; };
const okHits = (cid) => (hits[cid] || []).filter((h) => h.mode === 'ok' || h.mode === 'slow');
const rowsOf = (cid) => rows.filter((r) => r.cid === cid);

const b64 = (n, kb) => { let s = ''; const unit = 'REC' + n + 'abcdefghijklmnopqrstuvwxyz0123456789+/'; while (s.length < kb * 1024) s += unit; return s.slice(0, kb * 1024); };
const stepOf = (n, extra) => ({ action: 'student.step', payload: Object.assign({ key: KEY, dayset_id: DAY, task_id: 't' + n, step_id: 's_t' + n, answer: { choice: 0, text: 'answer ' + n }, time_ms: 1000, client_id: 'cid-bg-' + n }, extra || {}) });

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
/* A fresh browser profile. opt.noSync = a browser without Background Sync (iOS Safari, Firefox): SyncManager is taken away before the app starts. */
async function boot(opt) {
  const o = opt || {};
  const context = await browser.newContext({
    serviceWorkers: 'allow', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
  });
  await context.addInitScript((a) => {
    try {
      if (a.noSync) { try { delete window.SyncManager; } catch (e) { /* none */ } Object.defineProperty(window, 'SyncManager', { get: function () { return undefined; }, configurable: true }); }
      /* "The app goes to the background" without closing it: the page says it is hidden and gets the event (window.__hide(true|false)). */
      let hid = false;
      Object.defineProperty(document, 'hidden', { get: function () { return hid; }, configurable: true });
      Object.defineProperty(document, 'visibilityState', { get: function () { return hid ? 'hidden' : 'visible'; }, configurable: true });
      window.__hide = function (v) { hid = !!v; document.dispatchEvent(new Event('visibilitychange')); };
      if (!localStorage.getItem('hw_hello')) localStorage.setItem('hw_hello', JSON.stringify('2026-10-31'));
    } catch (e) { /* none */ }
  }, { noSync: !!o.noSync });
  const errors = [];
  const s = { context, errors };
  /* Open the student screen and wait until the app and the service worker are ready. */
  s.open = async (hash) => {
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('dialog', (d) => d.accept().catch(() => {}));   // "leave site?" asked when answers are still unsent
    await page.goto(url('?k=' + KEY + (hash || '')), { waitUntil: 'load' });
    await page.waitForFunction(() => window.KWD_APP && window.KWD_APP.box && window.KWD_APP.day, null, { timeout: 20000 });
    if (!hash) await page.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !!(r && r.active && navigator.serviceWorker.controller)), null, { timeout: 30000, polling: 200 });
    s.page = page;
    return page;
  };
  /* The student leaves: the tab goes to a page of another kind (the app is no longer open anywhere). */
  s.hide = (v) => s.page.evaluate((x) => window.__hide(x), v);
  s.leave = async () => { await s.page.goto('about:blank').catch(() => {}); await sleep(200); };
  s.send = (it) => s.page.evaluate((x) => { window.__sent = window.__sent || {}; window.KWD_APP.box.send(x.action, x.payload).then((r) => { window.__sent[x.payload.client_id] = r && r.queued ? 'queued' : 'saved'; }, (e) => { window.__sent[x.payload.client_id] = 'error: ' + (e && e.message); }); }, it);
  s.sent = (cid) => s.page.evaluate((c) => (window.__sent || {})[c] || null, cid);
  s.queue = () => s.page.evaluate((k) => localStorage.getItem(k), QKEY);
  s.qcids = async () => (JSON.parse((await s.queue()) || '[]')).map((it) => it.payload.client_id);
  /* What the browser holds, read from a page of this origin that runs no app code: { plan, done, keep, tags } */
  s.disk = async () => {
    const p = await context.newPage();
    await p.goto(ORIGIN + '/blank.html');
    const out = await p.evaluate(async (k) => {
      const names = (await indexedDB.databases()).map((d) => d.name);
      const all = (db, store, keysOnly) => new Promise((res) => {
        if (names.indexOf(db) < 0) return res(null);
        const rq = indexedDB.open(db);
        rq.onerror = () => res(null);
        rq.onsuccess = () => {
          const d = rq.result;
          if (!d.objectStoreNames.contains(store)) { d.close(); return res(null); }
          const g = keysOnly ? d.transaction(store).objectStore(store).getAllKeys() : d.transaction(store).objectStore(store).getAll();
          g.onsuccess = () => { d.close(); res(g.result); }; g.onerror = () => { d.close(); res(null); };
        };
      });
      const plan = ((await all('kwd-hw-sync', 'plan')) || []).filter((r) => r.k === k)[0] || null;
      const reg = await navigator.serviceWorker.getRegistration();
      return {
        dbs: names, queue: localStorage.getItem(k),
        plan: plan ? plan.items.map((x) => x.cid + (x.ref ? ':ref' : x.wait ? ':wait' : '')) : null,
        done: ((await all('kwd-hw-sync', 'done', true)) || []).map((x) => String(x).slice(k.length + 1)),
        keep: ((await all('kwd-hw-keep', 'q')) || []).map((r) => r.cid),
        tags: reg && reg.sync ? await reg.sync.getTags() : null
      };
    }, QKEY);
    await p.close();
    return out;
  };
  /* The browser calls the service worker's sync event again (what Chrome does by itself when the network is back). Sent through DevTools, from a page that is not the app. */
  s.fireSync = async (lastChance) => {
    const p = await context.newPage();
    const cdp = await context.newCDPSession(p);
    let regId = null;
    cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => { (e.registrations || []).forEach((r) => { if (r.scopeURL.indexOf(ORIGIN) === 0 && !r.isDeleted) regId = r.registrationId; }); });
    await cdp.send('ServiceWorker.enable');
    for (let i = 0; i < 50 && !regId; i++) await sleep(100);
    if (!regId) { await p.close(); throw new Error('no service worker registration seen'); }
    await cdp.send('ServiceWorker.dispatchSyncEvent', { origin: ORIGIN, registrationId: regId, tag: TAG, lastChance: !!lastChance });
    await sleep(300);
    await cdp.detach().catch(() => {});
    await p.close();
  };
  s.close = () => context.close();
  return s;
}
const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 10000)) { if (await fn()) return true; await sleep(100); } return false; };
const results = [];
function report(name, ok, detail) {
  results.push({ name, ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  ' + detail : ''));
}
const only = process.argv[2] ? process.argv[2].split(',') : null;
const run = async (id, fn) => { if (only && only.indexOf(String(id)) < 0) return; reset(); try { await fn(); } catch (e) { report(id + ' (threw)', false, String(e && e.stack || e).slice(0, 400)); } };
const via = (cid) => (hits[cid] || []).map((h) => h.via + ':' + h.mode).join(' ');

try {
  // 1: sending fails (no network) → the app goes to the background → the student closes it → the network is back → the answer goes out without opening the app
  await run(1, async () => {
    const s = await boot();
    await s.open();
    net.mode = 'drop';
    const a = stepOf(1);
    await s.send(a);
    const queued = await until(async () => (await s.sent('cid-bg-1')) === 'queued', 8000);
    const q0 = await s.qcids();
    await s.hide(true);                    // app to the background: Chrome itself calls the service worker, which tries and fails (network still dead)
    const tried = await until(() => (hits['cid-bg-1'] || []).some((h) => h.via === 'sw' && h.mode === 'drop'), 8000);
    await s.leave();                       // app closed
    const d0 = await s.disk();
    report('1 offline answer: kept on the device, handed to Background Sync when the app goes to the background', queued && q0.join() === 'cid-bg-1' && tried && rows.length === 0 && (d0.plan || []).join() === 'cid-bg-1' && d0.queue === JSON.stringify(JSON.parse(d0.queue)) && JSON.parse(d0.queue).length === 1,
      'queue=' + q0.join() + ', service worker tried by itself=' + tried + ', saved while offline=' + rows.length + ', copy=' + JSON.stringify(d0.plan));
    net.mode = 'ok';                       // network back; the app stays closed. Chrome calls the sync event again.
    await s.fireSync();
    const got = await until(() => rowsOf('cid-bg-1').length === 1, 8000);
    await sleep(300);
    const d = await s.disk();
    report('1 network back, app still closed: the service worker sends it, saved once', got && rows.length === 1 && rows[0].via === 'sw' && okHits('cid-bg-1').length === 1 && d.done.join() === 'cid-bg-1',
      'rows=' + rows.length + ' arrivals=' + via('cid-bg-1') + ' noted=' + d.done.join());
    const want = Object.keys(Object.assign({ action: 1, tz_client: 1 }, a.payload)).sort().join(',');
    const sameBody = got && Object.keys(rows[0].body).sort().join(',') === want && rows[0].body.action === 'student.step' && rows[0].key === KEY && JSON.stringify(rows[0].body.answer) === JSON.stringify(a.payload.answer) && !!rows[0].tz;
    report('1 the service worker sends the same request the screen sends (action, key, answer, client_id, time zone)', !!sameBody, got ? Object.keys(rows[0].body).sort().join(',') : '');
    await s.open();                        // reopening: the screen takes the answer out of the queue without sending it again
    const empty = await until(async () => (await s.queue()) === '[]', 8000);
    await sleep(800);
    const d2 = await s.disk();
    report('1 reopening the app: queue empty, nothing sent again, notes cleaned up', empty && okHits('cid-bg-1').length === 1 && rows.length === 1 && d2.done.length === 0 && d2.plan === null && s.errors.length === 0,
      'queue=' + (await s.queue()) + ' arrivals after network back=' + okHits('cid-bg-1').length + ' noted=' + d2.done.join() + ' copy=' + JSON.stringify(d2.plan) + ' ' + s.errors.slice(0, 1).join());
    await s.close();
  });

  // 2: the app is in the background (not closed) and the network works → Chrome calls the service worker by itself, no help from the test
  await run(2, async () => {
    const s = await boot();
    await s.open();
    net.mode = 'drop';
    await s.send(stepOf(1));
    await until(async () => (await s.sent('cid-bg-1')) === 'queued', 8000);
    net.mode = 'ok';
    await s.hide(true);
    const got = await until(() => rowsOf('cid-bg-1').length === 1, 10000);
    const empty = await until(async () => (await s.queue()) === '[]', 5000);
    await sleep(500);
    const d = await s.disk();
    report('2 app in the background: Chrome fires the sync by itself, saved once by the service worker', got && rows.length === 1 && rows[0].via === 'sw' && okHits('cid-bg-1').length === 1, 'arrivals=' + via('cid-bg-1'));
    report('2 the screen learns it and empties its queue without sending again', empty && d.done.length === 0 && d.plan === null && (d.tags || []).length === 0 && okHits('cid-bg-1').length === 1, 'queue=' + (await s.queue()) + ' noted=' + d.done.join() + ' tags=' + JSON.stringify(d.tags));
    await s.hide(false);                   // back to the app, then one more sync call: nothing is sent again
    await sleep(500);
    await s.fireSync();
    await sleep(1500);
    report('2 later sync calls and coming back to the app send nothing more', okHits('cid-bg-1').length === 1 && rows.length === 1 && s.errors.length === 0, 'arrivals=' + via('cid-bg-1') + ' ' + s.errors.slice(0, 1).join());
    await s.close();
  });

  // 3: the screen is in the middle of sending when the app goes to the background → the service worker waits for it, the answer arrives once
  await run(3, async () => {
    const s = await boot();
    await s.open();
    net.mode = 'slow'; net.slowMs = 2500;
    await s.send(stepOf(1));
    await until(() => (hits['cid-bg-1'] || []).length === 1, 5000);
    await s.hide(true);                    // sync fires while the screen's request is still on its way
    const saved = await until(async () => (await s.sent('cid-bg-1')) === 'saved', 8000);
    await sleep(2000);
    const d = await s.disk();
    report('3 screen mid-send + sync: one arrival only (the service worker waited for the screen)', saved && (hits['cid-bg-1'] || []).length === 1 && hits['cid-bg-1'][0].via === 'page' && rows.length === 1 && d.queue === '[]' && d.done.length === 0,
      'arrivals=' + via('cid-bg-1') + ' queue=' + d.queue);
    await s.close();
  });

  // 4: three answers, one with a recording, app closed → all three sent in order, once each, recording unchanged
  await run(4, async () => {
    const s = await boot();
    await s.open();
    net.mode = 'drop'; net.slowMs = 1500;   // the first try is still on its way while the next answers are given
    const rec = stepOf(2, { media: { b64: b64(2, 300), mime: 'audio/webm' } });
    await s.send(stepOf(1)); await sleep(150);
    await s.send(rec); await sleep(150);
    await s.send(stepOf(3));
    await until(async () => (await s.sent('cid-bg-3')) === 'queued' && (await s.sent('cid-bg-2')) === 'queued', 10000);
    await until(async () => ((await s.disk()).plan || []).join() === 'cid-bg-1,cid-bg-2:ref,cid-bg-3', 5000);
    const d0 = await s.disk();
    net.slowMs = 0;
    await s.hide(true);
    await sleep(800);
    await s.leave();
    net.mode = 'ok';
    await s.fireSync();
    const got = await until(() => rows.length === 3, 10000);
    await sleep(300);
    const order = rows.map((r) => r.cid).join();
    report('4 text + recording + text, app closed: the copy points at the recording kept in IndexedDB', d0.plan && d0.plan.join() === 'cid-bg-1,cid-bg-2:ref,cid-bg-3' && d0.keep.join() === 'cid-bg-2', 'copy=' + JSON.stringify(d0.plan) + ' kept=' + d0.keep.join());
    report('4 all three saved once, in order, by the service worker; recording unchanged', got && order === 'cid-bg-1,cid-bg-2,cid-bg-3' && rows.every((r) => r.via === 'sw' && okHits(r.cid).length === 1) && rows[1].media === rec.payload.media.b64,
      'order=' + order + ' recording bytes=' + (rows[1] && rows[1].media ? rows[1].media.length : 0) + '/' + rec.payload.media.b64.length);
    await s.open();
    const empty = await until(async () => (await s.queue()) === '[]', 8000);
    await sleep(800);
    const d = await s.disk();
    report('4 reopening: queue and IndexedDB empty, nothing sent again', empty && d.keep.length === 0 && d.done.length === 0 && d.plan === null && rows.length === 3 && rows.every((r) => okHits(r.cid).length === 1) && s.errors.length === 0,
      'queue=' + (await s.queue()) + ' kept=' + d.keep.join() + ' noted=' + d.done.join() + ' ' + s.errors.slice(0, 1).join());
    await s.close();
  });

  // 5: order: answer, "skip this task", answer → the service worker sends only what is safe to repeat (answers) and stops before the skip; the screen sends the rest in order
  await run(5, async () => {
    const s = await boot();
    await s.open();
    net.mode = 'drop'; net.dead = true; net.slowMs = 1500;
    const skip = { action: 'student.skip_task', payload: { key: KEY, dayset_id: DAY, task_id: 't2', dwell_ms: 5, client_id: 'cid-bg-skip' } };
    const held = stepOf(4, { dayset_id: 'ds_next_set', client_id: 'cid-bg-held' });
    await s.page.evaluate((a) => { window.UI.adv.set(a.key, { from: a.day, to_id: 'ds_next_set', at: Date.now(), sent: Date.now() }); }, { key: KEY, day: DAY });   // "next set" is still being confirmed: its answers must wait
    await s.send(stepOf(1)); await sleep(150);
    await s.send(skip); await sleep(150);
    await s.send(stepOf(3)); await sleep(150);
    await s.send(held);
    await until(async () => (await s.sent('cid-bg-3')) === 'queued', 10000);
    await sleep(500);
    net.slowMs = 0;
    await s.hide(true);
    await sleep(800);
    const d0 = await s.disk();
    await s.leave();
    net.mode = 'ok'; net.dead = false;
    await s.fireSync();
    await until(() => rows.length >= 1, 8000);
    await sleep(2000);
    const bySw = rows.map((r) => r.cid + ':' + r.via).join();
    report('5 the copy leaves out the answer that waits for "next set" and marks the skip as "stop here"', d0.plan && d0.plan.join() === 'cid-bg-1,cid-bg-skip:wait,cid-bg-3', 'copy=' + JSON.stringify(d0.plan));
    report('5 app closed: the service worker sends the first answer only and stops before the skip', bySw === 'cid-bg-1:sw' && !(hits['cid-bg-skip'] || []).some((h) => h.via === 'sw') && !(hits['cid-bg-3'] || []).some((h) => h.via === 'sw') && !(hits['cid-bg-held'] || []).some((h) => h.via === 'sw'), 'saved=' + bySw);
    await s.page.goto(ORIGIN + '/blank.html'); await s.page.evaluate((k) => localStorage.removeItem('hw_adv_' + k), KEY);   // "next set" confirmed meanwhile
    await s.open();
    const all = await until(() => rows.length === 4, 10000);
    await until(async () => (await s.queue()) === '[]', 5000);
    const order = rows.map((r) => r.cid + ':' + r.via).join();
    const pos = (c) => rows.findIndex((r) => r.cid === c);
    report('5 reopening: the screen sends the rest, skip before the later answer; every one saved once', all && pos('cid-bg-skip') < pos('cid-bg-3') && rows.every((r) => okHits(r.cid).length === 1) && (await s.queue()) === '[]' && s.errors.length === 0,
      'order=' + order + ' ' + s.errors.slice(0, 1).join());
    await s.close();
  });

  // 6: the server is busy (HTTP 503) or says no while the app is closed → nothing is marked as sent, nothing is lost
  await run(6, async () => {
    const s = await boot();
    await s.open();
    net.mode = 'drop';
    await s.send(stepOf(1));
    await until(async () => (await s.sent('cid-bg-1')) === 'queued', 8000);
    await s.hide(true); await sleep(800);
    await s.leave();
    const q0 = (await s.disk()).queue;
    net.mode = '503';
    await s.fireSync();
    await until(() => (hits['cid-bg-1'] || []).filter((h) => h.via === 'sw' && h.mode === '503').length >= 1, 8000);
    await sleep(3500);                     // the service worker tries three times (after 0.7 s and 2 s) like the screen
    const d1 = await s.disk();
    const n503 = (hits['cid-bg-1'] || []).filter((h) => h.via === 'sw' && h.mode === '503').length;
    net.mode = 'reject';
    await s.fireSync();
    await until(() => (hits['cid-bg-1'] || []).some((h) => h.via === 'sw' && h.mode === 'reject'), 8000);
    await sleep(500);
    const d2 = await s.disk();
    report('6 server busy (503) while closed: tried three times, not marked as sent, queue untouched', n503 === 3 && d1.done.length === 0 && d1.queue === q0 && rows.length === 0, 'tries=' + n503 + ' noted=' + d1.done.join());
    report('6 server says no while closed: left for the screen, not marked as sent, queue untouched', d2.done.length === 0 && d2.queue === q0 && (d2.plan || []).join() === 'cid-bg-1', 'noted=' + d2.done.join() + ' copy=' + JSON.stringify(d2.plan));
    net.mode = 'ok';
    await s.fireSync();
    const got = await until(() => rows.length === 1, 8000);
    report('6 server fine again: saved once', got && rows[0].via === 'sw' && okHits('cid-bg-1').length === 1, 'arrivals=' + via('cid-bg-1'));
    await s.close();
  });

  // 7: the app is open and on screen when the sync is called → the service worker sends nothing, the screen does
  await run(7, async () => {
    const s = await boot();
    await s.open();
    net.mode = 'drop';
    await s.send(stepOf(1));
    await until(async () => (await s.sent('cid-bg-1')) === 'queued', 8000);
    net.mode = 'ok';
    await s.fireSync();
    await sleep(1500);
    const swSent = (hits['cid-bg-1'] || []).filter((h) => h.via === 'sw').length;
    const got = await until(() => rows.length === 1, 12000);   // the screen's own retry (a few seconds after the failure)
    report('7 app on screen + sync call: the service worker stays out, the screen sends it once', swSent === 0 && got && rows[0].via === 'page' && okHits('cid-bg-1').length === 1 && (await s.queue()) === '[]', 'sent by service worker=' + swSent + ' arrivals=' + via('cid-bg-1'));
    await s.close();
  });

  // 8: #preview on a device with unsent answers: no write at all, the queue and the copy stay byte for byte, even when the sync is called
  await run(8, async () => {
    const s = await boot();
    await s.open();
    net.mode = 'drop';
    await s.send(stepOf(1));
    await until(async () => (await s.sent('cid-bg-1')) === 'queued', 8000);
    await s.hide(true); await sleep(800);
    await s.leave();
    const d0 = await s.disk();
    net.mode = 'ok'; writes = [];
    await s.open('#preview');
    await sleep(1000);
    await s.fireSync();
    await sleep(PREVIEW_MS);
    const d1 = await s.disk();
    const prev = await s.page.evaluate(() => ({ preview: window.UI.PREVIEW, ro: window.KWD_APP.box.ro, bg: window.KWD_APP.box.bg }));
    report('8 #preview open ' + PREVIEW_MS / 1000 + ' s + sync call: nothing written, queue and copy unchanged', prev.preview && prev.ro && !prev.bg && writes.length === 0 && rows.length === 0 && d1.queue === d0.queue && JSON.stringify(d1.plan) === JSON.stringify(d0.plan) && d1.done.length === 0 && JSON.parse(d1.queue).length === 1,
      'writes=' + writes.length + ' queue same=' + (d1.queue === d0.queue) + ' copy=' + JSON.stringify(d1.plan));
    await s.leave();
    await s.fireSync();
    const got = await until(() => rows.length === 1, 8000);
    report('8 preview closed: the answer still goes out, once', got && rows[0].via === 'sw' && okHits('cid-bg-1').length === 1 && s.errors.length === 0, 'arrivals=' + via('cid-bg-1') + ' ' + s.errors.slice(0, 1).join());
    await s.close();
  });

  // 9: a browser without Background Sync (iOS Safari, Firefox): nothing new is stored, and coming back to the screen sends at once
  await run(9, async () => {
    const s = await boot({ noSync: true });
    await s.open();
    net.mode = 'drop';
    await s.page.evaluate(() => { window.KWD_APP.box.wait = 30000; });   // as after several failures: the next automatic try is a minute away
    await s.send(stepOf(1));
    await until(async () => (await s.sent('cid-bg-1')) === 'queued', 8000);
    const wait = await s.page.evaluate(() => window.KWD_APP.box.next - Date.now());
    await s.hide(true);
    await sleep(500);
    net.mode = 'ok';
    const t0 = Date.now();
    await s.hide(false);                   // back to the app
    const got = await until(() => rows.length === 1, 3000);
    const took = Date.now() - t0;
    const d = await s.disk();
    const st = await s.page.evaluate(() => ({ bg: window.KWD_APP.box.bg, sm: typeof window.SyncManager }));
    report('9 no Background Sync: coming back to the screen sends at once (not after the waiting time)', got && took < 2000 && wait > 20000 && rows[0].via === 'page' && okHits('cid-bg-1').length === 1 && (await s.queue()) === '[]', 'sent ' + took + ' ms after coming back; the automatic retry was ' + Math.round(wait / 1000) + ' s away');
    report('9 no Background Sync: no copy database, no sync tag, old path only', st.bg === false && st.sm === 'undefined' && d.dbs.indexOf('kwd-hw-sync') < 0 && s.errors.length === 0, 'databases=' + d.dbs.join() + ' ' + s.errors.slice(0, 1).join());
    await s.close();
  });
} finally {
  await browser.close();
  server.close();
}
const bad = results.filter((r) => !r.ok);
console.log('\n' + (results.length - bad.length) + '/' + results.length + ' passed');
process.exit(bad.length ? 1 : 0);
