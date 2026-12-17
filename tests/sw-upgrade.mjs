/* Service worker upgrade: kwd-shell-v100 (main 66f70eb) -> kwd-shell-v104 (this branch).
   Serves local files only. Apps Script hosts are mocked. Fake key only.
   node tests/sw-upgrade.mjs
   The server root is /tmp/kwd-serve-root (the file contains the directory).

   Stock v100 fetchAll waits on every shell response before reading a body. Chrome
   will not send more than about 6 of those fetches (HTTP/2 included), so install
   stays "installing" and no kwd-shell-v100 cache appears. The hang check uses the
   untouched 66f70eb tree. The upgrade check then serves that same tree with only
   fetchAll changed to read each body immediately (VER and SHELL_FILES unchanged),
   because otherwise no v100 worker can become active in this browser. */
import http2 from 'http2';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import pw from '/tmp/pw/node_modules/playwright-core/index.js';

const { chromium } = pw;
const KEY = 'k-sw-upgrade';
const CID = 'cid-sw-upgrade-1';
const PORT = 8771;
const ORIGIN = 'https://127.0.0.1:' + PORT;
const ROOT_FILE = '/tmp/kwd-serve-root';
const MAIN_ROOT = '/tmp/kwd-main';
const V100_ROOT = '/tmp/kwd-v100';
const PR_ROOT = '/workspace';
const CHROME = '/usr/bin/google-chrome';

function seoulToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

const TODAY = seoulToday();
const DAY_ID = 'ds_' + TODAY;
const todayData = {
  ver: 'ver-sw-upgrade',
  schedule_mode: 'daily',
  orphan_ok: 1,
  streak: 2,
  student: { student_id: 'st_sw_upgrade', consent_at: '2020-01-01T00:00:00.000Z', tz: 'Asia/Seoul', level: 'L3', name: 'SW Test', allow_type: true, daily_min: 15 },
  day: {
    dayset_id: DAY_ID,
    local_date: TODAY,
    ratio: 0,
    tasks: [
      { task_id: 't_hand', type: 'sp_en_ko', group: 'en_ko', status: 'todo', est: 3, title: 'SWWORD hand', en: 'I go to school.', steps: [{ step_id: 's_hand', kind: 'hand', label_en: 'Write it in Korean' }] },
      { task_id: 't_rec', type: 'mission', group: 'qa', status: 'todo', est: 2, title: 'SWWORD speak', turns: ['Say hello'], steps: [{ step_id: 's_rec', kind: 'record', label_en: 'Say it', turn: 0 }] }
    ]
  }
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json'
};

function serveRoot() {
  return fs.readFileSync(ROOT_FILE, 'utf8').trim();
}

const certDir = '/tmp/kwd-cert';
fs.mkdirSync(certDir, { recursive: true });
const keyPath = certDir + '/key.pem';
const certPath = certDir + '/cert.pem';
if (!fs.existsSync(certPath)) {
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-keyout', keyPath, '-out', certPath, '-days', '2', '-nodes', '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1'], { stdio: 'ignore' });
}
const serverLog = [];
const inflight = new Set();
const server = http2.createSecureServer({
  key: fs.readFileSync(keyPath),
  cert: fs.readFileSync(certPath)
}, (req, res) => {
  const url = new URL(req.url, ORIGIN);
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const root = serveRoot();
  const file = path.normalize(path.join(root, rel));
  const id = req.method + ' ' + rel;
  inflight.add(id);
  const t0 = Date.now();
  const done = (code) => {
    inflight.delete(id);
    serverLog.push(code + ' ' + (req.httpVersion || '?') + ' ' + id + ' ' + (Date.now() - t0) + 'ms <- ' + path.basename(root));
  };
  if (!file.startsWith(root)) { res.writeHead(403); res.end('no'); done(403); return; }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); res.end('missing ' + rel); done(404); return; }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'Content-Length': buf.length
    });
    res.end(buf);
    done(200);
  });
});

function setRoot(dir) {
  fs.writeFileSync(ROOT_FILE, dir);
}

/* Copy of 66f70eb whose install can finish. VER and the shell list stay v100. */
function prepareV100() {
  fs.rmSync(V100_ROOT, { recursive: true, force: true });
  fs.cpSync(MAIN_ROOT, V100_ROOT, { recursive: true });
  const swPath = path.join(V100_ROOT, 'sw.js');
  const src = fs.readFileSync(swPath, 'utf8');
  const oldFn = `function fetchAll(mode) {
  return Promise.all(SHELL_FILES.map(function (f) {
    return fetch(new Request(f, { cache: mode })).then(function (r) {
      if (!r || r.status !== 200 || r.redirected) throw new Error('shell ' + f + ' ' + (r && r.status));
      return [f, r];
    });
  }));
}`;
  const newFn = `function fetchAll(mode) {
  return Promise.all(SHELL_FILES.map(function (f) {
    return fetch(new Request(f, { cache: mode })).then(function (r) {
      var bad = !r || r.status !== 200 || r.redirected;
      var read = r && r.arrayBuffer ? r.arrayBuffer() : Promise.resolve(new ArrayBuffer(0));
      return read.then(function (buf) {
        if (bad) throw new Error('shell ' + f + ' ' + (r && r.status));
        var h = new Headers(r.headers); h.set('Cache-Control', 'no-cache');
        return [f, new Response(buf, { status: r.status, statusText: r.statusText, headers: h })];
      }, function () { throw new Error('shell ' + f + ' body'); });
    });
  }));
}`;
  if (src.indexOf(oldFn) < 0) throw new Error('v100 fetchAll shape changed');
  if (src.indexOf("var VER = 'kwd-shell-v100'") < 0) throw new Error('v100 VER missing');
  fs.writeFileSync(swPath, src.replace(oldFn, newFn));
}

async function launch(userData) {
  return chromium.launchPersistentContext(userData, {
    executablePath: CHROME,
    headless: true,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-certificate-errors'],
    ignoreHTTPSErrors: true,
    serviceWorkers: 'allow'
  });
}

const results = [];
function report(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  ' + detail : ''));
}

await new Promise((ok) => server.listen(PORT, '127.0.0.1', ok));
setRoot(MAIN_ROOT);

const hangData = fs.mkdtempSync('/tmp/kwd-sw-hang-');
const hangCtx = await launch(hangData);
const hangPage = hangCtx.pages()[0] || await hangCtx.newPage();
await hangCtx.route(/https:\/\/script\.google(usercontent)?\.com\/.*/, (route) => route.fulfill({
  status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: todayData })
}));
await hangPage.goto(ORIGIN + '/student.html?k=' + encodeURIComponent(KEY), { waitUntil: 'domcontentloaded', timeout: 30000 });
await hangPage.waitForTimeout(7000);
const hung = await Promise.race([
  hangPage.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    const keys = await Promise.race([
      caches.keys(),
      new Promise((ok) => setTimeout(() => ok(['caches-keys-stalled']), 2000))
    ]);
    return {
      controlled: !!navigator.serviceWorker.controller,
      activeState: reg && reg.active ? reg.active.state : null,
      installing: !!(reg && reg.installing),
      caches: keys
    };
  }),
  new Promise((ok) => setTimeout(() => ok({ stalled: true, controlled: false, installing: true, caches: [] }), 5000))
]);
const shellAfterSw = serverLog.filter((l) => /GET \/sw\.js /.test(l)).length;
const hungOk = !hung.controlled && hung.installing && !hung.caches.some((k) => k.indexOf('kwd-shell-v100') === 0);
report('0 stock v100 install hangs', hungOk, JSON.stringify(hung) + ' swFetches=' + shellAfterSw);
await hangCtx.close();
serverLog.length = 0;

prepareV100();
setRoot(V100_ROOT);

const userData = fs.mkdtempSync('/tmp/kwd-sw-profile-');
const context = await launch(userData);

const page = context.pages()[0] || await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('dialog', (d) => d.accept().catch(() => {}));

let releaseSend = false;
const stepPosts = [];
await context.route(/https:\/\/script\.google(usercontent)?\.com\/.*/, async (route) => {
  const raw = route.request().postData() || '';
  let body = {};
  try { body = JSON.parse(raw); } catch (e) { body = {}; }
  const action = body.action || '';
  if (action === 'student.step' || action === 'student.steps') {
    stepPosts.push({ action, raw, status: releaseSend ? 200 : 500 });
    if (!releaseSend) {
      return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'offline' }) });
    }
    const data = action === 'student.steps'
      ? { results: [{ ok: true, data: { step: { grade_status: 'pending' }, card: { status: 'doing' } } }] }
      : { step: { grade_status: 'pending', feedback: [], auto: null }, card: { status: 'doing' } };
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data }) });
  }
  if (action === 'student.ver') {
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { v: 'ver-sw-upgrade', orphan_ok: 1 } }) });
  }
  if (action === 'student.today' || action === 'student.history') {
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: todayData }) });
  }
  return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: {} }) });
});

async function swInfo() {
  return Promise.race([
    page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      const keys = typeof caches === 'undefined' ? [] : await caches.keys();
      return {
        controlled: !!navigator.serviceWorker.controller,
        activeState: reg && reg.active ? reg.active.state : null,
        waiting: !!(reg && reg.waiting),
        installing: !!(reg && reg.installing),
        caches: keys
      };
    }),
    new Promise((_, no) => setTimeout(() => no(new Error('swInfo timeout')), 4000))
  ]);
}

async function waitForCache(prefix, timeout) {
  const t0 = Date.now();
  let last = null;
  while (Date.now() - t0 < timeout) {
    last = await swInfo().catch((e) => ({ error: String(e) }));
    if (last && last.caches && last.caches.some((k) => k.indexOf(prefix) === 0) && last.controlled && !last.installing) return last;
    await page.waitForTimeout(250);
  }
  return last;
}

try {
  await page.goto(ORIGIN + '/student.html?k=' + encodeURIComponent(KEY), { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('[data-act="hero"], [data-act="load-error"], h1', { timeout: 20000 });
  const v100 = await waitForCache('kwd-shell-v100.', 12000);
  const v100Names = (v100 && v100.caches || []).filter((k) => k.indexOf('kwd-shell-v100.') === 0);
  report('1 v100 active with cache', !!(v100 && v100.controlled && v100Names.length), JSON.stringify(v100));

  const seeded = await page.evaluate(({ key, cid, dayId, today, data }) => {
    const slice = key.slice(0, 80);
    localStorage.setItem('hw_hello', JSON.stringify('2026-10-31'));
    localStorage.setItem('hw_write_mode', JSON.stringify('pad'));
    localStorage.setItem('hw_day_' + slice, JSON.stringify({ v: data.ver, at: Date.now(), d: data }));
    const done = { ['ds_old|t_old|s_old']: 1710000000000 };
    // l:1 t:1 matches what the page stores once the queued handwriting answer counts as touched.
    // note() then leaves the bytes alone. A fresh l:2 t:0 seed is rewritten on the first paint.
    const dstat = { [dayId]: { d: today, n: 2, l: 1, s: 0, t: 1, r: 0, at: 1710000000000 } };
    const pos = { d: dayId, v: 'list', t: null, g: null, at: 1710000000000 };
    const out = [{
      action: 'student.step',
      payload: { key: key, client_id: cid, dayset_id: dayId, task_id: 't_hand', step_id: 's_hand', answer: { text: '학교에 가요' } },
      tries: 0,
      at: 1710000000000
    }];
    localStorage.setItem('hw_done_' + slice, JSON.stringify(done));
    localStorage.setItem('hw_dstat_' + slice, JSON.stringify(dstat));
    localStorage.setItem('hw_pos_' + slice, JSON.stringify(pos));
    localStorage.setItem('hw2_outbox_s_' + key, JSON.stringify(out));
    return {
      done: localStorage.getItem('hw_done_' + slice),
      dstat: localStorage.getItem('hw_dstat_' + slice),
      pos: localStorage.getItem('hw_pos_' + slice),
      out: localStorage.getItem('hw2_outbox_s_' + key)
    };
  }, { key: KEY, cid: CID, dayId: DAY_ID, today: TODAY, data: todayData });

  setRoot(PR_ROOT);
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) throw new Error('no registration');
    await reg.update();
    const newbie = reg.installing || reg.waiting;
    if (!newbie) throw new Error('update did not install');
    await new Promise((ok, no) => {
      const t = setTimeout(() => no(new Error('worker ' + newbie.state)), 20000);
      const fin = () => {
        if (newbie.state === 'activated') { clearTimeout(t); ok(); }
        if (newbie.state === 'redundant') { clearTimeout(t); no(new Error('redundant')); }
      };
      newbie.addEventListener('statechange', fin);
      fin();
    });
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  let v104 = await waitForCache('kwd-shell-v104.', 25000);
  if (!v104 || !(v104.caches || []).some((k) => k.indexOf('kwd-shell-v104.') === 0)) {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    v104 = await waitForCache('kwd-shell-v104.', 25000);
  }
  const names = (v104 && v104.caches) || [];
  const v104Names = names.filter((k) => k.indexOf('kwd-shell-v104.') === 0);
  const v100Left = names.filter((k) => k.indexOf('kwd-shell-v100') === 0);
  report('2 v104 activates', !!(v104 && v104.controlled && v104Names.length && !v104.installing), JSON.stringify({ controlled: v104 && v104.controlled, v104: v104Names, waiting: v104 && v104.waiting }));
  report('3 v100 caches gone', v100Left.length === 0, JSON.stringify(names));

  await page.waitForSelector('[data-act="hero"]', { timeout: 20000 });
  const shown = await page.evaluate(() => ({
    date: window.KWD_APP && KWD_APP.day && KWD_APP.day.local_date,
    text: (document.body.textContent || '').indexOf('I go to school') >= 0,
    hero: !!document.querySelector('[data-act="hero"]')
  }));
  report('4 today homework shows', !!(shown.hero && shown.date === TODAY && shown.text), JSON.stringify(shown));

  const after = await page.evaluate((key) => {
    const slice = key.slice(0, 80);
    return {
      done: localStorage.getItem('hw_done_' + slice),
      dstat: localStorage.getItem('hw_dstat_' + slice),
      pos: localStorage.getItem('hw_pos_' + slice),
      out: localStorage.getItem('hw2_outbox_s_' + key)
    };
  }, KEY);
  const pos = JSON.parse(after.pos || 'null');
  const keysSame = after.done === seeded.done && after.dstat === seeded.dstat && pos && pos.d === DAY_ID && pos.v === 'list' && after.out && after.out.indexOf(CID) >= 0;
  report('5 progress keys unchanged and outbox still queued', keysSame, JSON.stringify({
    done: after.done === seeded.done,
    dstat: after.dstat === seeded.dstat,
    dstatNow: after.dstat,
    posDay: pos && pos.d,
    posV: pos && pos.v,
    outHasCid: !!(after.out && after.out.indexOf(CID) >= 0)
  }));

  releaseSend = true;
  await page.evaluate(() => { if (window.KWD_APP && KWD_APP.box) { KWD_APP.box.wait = 200; KWD_APP.box.flush(); } });
  const tSend = Date.now();
  let sentOk = false;
  while (Date.now() - tSend < 10000) {
    const okPosts = stepPosts.filter((p) => p.status === 200 && p.raw.indexOf(CID) >= 0);
    if (okPosts.length === 1) { sentOk = true; break; }
    if (okPosts.length > 1) break;
    await page.waitForTimeout(200);
  }
  const okPosts = stepPosts.filter((p) => p.status === 200 && p.raw.indexOf(CID) >= 0);
  const parsed = okPosts[0] ? JSON.parse(okPosts[0].raw) : null;
  report('6 outbox sent once with same client_id', sentOk && parsed && parsed.client_id === CID, 'ok=' + okPosts.length + ' held=' + stepPosts.filter((p) => p.status === 500).length + ' cid=' + (parsed && parsed.client_id));

  const errorsBeforeOffline = errors.slice();
  report('7 no page errors after upgrade', errorsBeforeOffline.length === 0, errorsBeforeOffline.slice(0, 4).join(' | '));

  await context.setOffline(true);
  const swHits = [];
  page.on('response', (r) => {
    const u = r.url();
    if (/ui-draw\.js|student-task\.js|student-v2-task\.js|hangul\.js/.test(u)) {
      swHits.push({ url: u.replace(ORIGIN, ''), status: r.status(), sw: r.fromServiceWorker() });
    }
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 }).catch((e) => errors.push('reload ' + e.message));
  const offlineHero = await page.waitForSelector('[data-act="hero"]', { timeout: 15000 }).then(() => true).catch(() => false);
  async function openTask(id) {
    const hello = page.locator('[data-act="hello-ok"]');
    if (await hello.count() && await hello.isVisible().catch(() => false)) await hello.click();
    await page.evaluate((tid) => {
      document.querySelectorAll('[data-act="group"]').forEach((g) => {
        if (g.getAttribute('aria-expanded') !== 'true') g.click();
      });
      const row = document.querySelector('[data-task="' + tid + '"]');
      if (row) row.click();
      else if (window.KWD_APP) window.KWD_APP.goTask(tid);
    }, id);
  }
  await page.waitForTimeout(600);
  await openTask('t_hand');
  const handOk = await page.waitForSelector('canvas, [data-act="type-toggle"], [data-act="paper-box"]', { timeout: 10000 }).then(() => true).catch(() => false);
  await page.evaluate(() => { if (window.KWD_APP) { KWD_APP.view = 'list'; KWD_APP.open = null; KWD_APP.render(); } });
  await openTask('t_rec');
  const recOk = await page.waitForSelector('[data-act="rec"]', { timeout: 10000 }).then(() => true).catch(() => false);
  const fromSw = swHits.filter((h) => h.sw && h.status === 200).map((h) => h.url.split('?')[0]);
  report('8 offline handwriting opens from SW cache', !!(offlineHero && handOk), JSON.stringify({ offlineHero, handOk, swHits }));
  report('9 offline recording opens from SW cache', !!(offlineHero && recOk && fromSw.length), JSON.stringify({ recOk, fromSw, errors: errors.slice(errorsBeforeOffline.length) }));
} catch (e) {
  report('run', false, e && e.stack ? e.stack.split('\n').slice(0, 6).join(' | ') : String(e));
} finally {
  console.log('--- last server requests ---');
  serverLog.slice(-25).forEach((l) => console.log(l));
  await context.close().catch(() => {});
  server.close();
}

const failed = results.filter((r) => !r.ok);
console.log('\n' + (results.length - failed.length) + '/' + results.length + ' passed');
if (failed.length) process.exit(1);
