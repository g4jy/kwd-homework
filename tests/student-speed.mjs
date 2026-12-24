/* Mocked checks for the student page. Does not call Apps Script and does not read snap/ .
   node tests/student-speed.mjs
   Needs playwright-core and Chrome. */
import crypto from 'crypto';
import zlib from 'zlib';
import pw from '/tmp/pw/node_modules/playwright-core/index.js';
const { chromium } = pw;

const KEY = 'k-test-speed';
const BASE = 'http://127.0.0.1:8766/student.html?k=' + encodeURIComponent(KEY);
const CHROME = '/usr/bin/google-chrome';

function seoulShift(days) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return new Date(Date.parse(today + 'T12:00:00Z') + days * 864e5).toISOString().slice(0, 10);
}

function payload(date, word, ver) {
  return {
    ver: ver,
    schedule_mode: 'daily',
    orphan_ok: 1,
    streak: 2,
    student: { student_id: 'st_test', consent_at: '2020-01-01T00:00:00.000Z', tz: 'Asia/Seoul', level: 'L3', name: 'Test', allow_type: true, daily_min: 15 },
    day: {
      dayset_id: 'ds_' + date,
      local_date: date,
      ratio: 0,
      tasks: [
        { task_id: 't_choice', type: 'grammar', group: 'sentence', status: 'todo', est: 2, title: word + ' choice', instruction: word + ' pick one', options: ['가요', '가요?'], steps: [{ step_id: 's_choice', kind: 'choice', label_en: 'Choose' }] },
        { task_id: 't_hand', type: 'sp_en_ko', group: 'en_ko', status: 'todo', est: 3, title: word + ' hand', en: 'I go to school.', steps: [{ step_id: 's_hand', kind: 'hand', label_en: 'Write it in Korean' }] },
        { task_id: 't_rec', type: 'mission', group: 'qa', status: 'todo', est: 2, title: word + ' speak', turns: ['Say hello'], steps: [{ step_id: 's_rec', kind: 'record', label_en: 'Say it', turn: 0 }] },
        { task_id: 't_diag', type: 'diag', group: 'check', status: 'todo', est: 2, title: word + ' check', steps: [{ step_id: 's_diag', kind: 'choice', q: { qtype: 'form', stem_ko: '나___학교에', choices: ['는', '을', '가', '도'] } }] }
      ]
    }
  };
}

function snapBytes(key, obj) {
  const id = crypto.createHash('sha256').update('kwd-snap-id:' + key).digest('hex').slice(0, 32);
  const aes = crypto.createHash('sha256').update('kwd-snap-key:' + key).digest();
  const iv = crypto.randomBytes(12);
  const raw = zlib.deflateSync(Buffer.from(JSON.stringify(obj)));
  const cipher = crypto.createCipheriv('aes-256-gcm', aes, iv);
  const ct = Buffer.concat([cipher.update(raw), cipher.final(), cipher.getAuthTag()]);
  const body = JSON.stringify({ v: 1, z: 1, iv: iv.toString('base64'), ct: ct.toString('base64') });
  return { id, body };
}

function stepOk() {
  return { step: { grade_status: 'pending', feedback: [], auto: null }, card: { status: 'doing' } };
}

async function boot(browser, { init, api, snap, throttle }) {
  const context = await browser.newContext({
    serviceWorkers: 'block',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
  });
  await context.addInitScript(() => {
    try { if (!localStorage.getItem('hw_hello')) localStorage.setItem('hw_hello', JSON.stringify('2026-10-31')); } catch (e) { /* 없음 */ }
  });
  if (init) await context.addInitScript(init.fn, init.arg);
  const page = await context.newPage();
  const errors = [];
  const missing = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('response', (r) => { if (r.status() === 404) missing.push(r.url().replace('http://127.0.0.1:8766', '')); });
  const hits = [];
  await page.route('**/*', async (route) => {
    const u = route.request().url();
    if (u.includes('script.google.com') || u.includes('googleusercontent.com')) {
      const body = route.request().postData() || '';
      let action = '';
      try { action = JSON.parse(body).action || ''; } catch (e) { action = ''; }
      hits.push(action);
      const spec = api(action, body) || { status: 500, data: null, delay: 0 };
      if (spec.delay) await new Promise((r) => setTimeout(r, spec.delay));
      if (spec.fail) return route.fulfill({ status: spec.status || 500, body: 'no' });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: spec.data }) });
    }
    if (/\/snap\/[0-9a-f]{32}\.json/.test(u)) {
      const spec = snap ? snap(u) : null;
      if (!spec) return route.fulfill({ status: 404, body: 'no snap' });
      if (spec.delay) await new Promise((r) => setTimeout(r, spec.delay));
      return route.fulfill({ status: 200, contentType: 'application/json', body: spec.body });
    }
    return route.continue();
  });
  if (throttle) {
    const client = await context.newCDPSession(page);
    await client.send('Network.enable');
    await client.send('Network.emulateNetworkConditions', {
      offline: false, latency: 150,
      downloadThroughput: 1.6 * 1024 * 1024 / 8,
      uploadThroughput: 750 * 1024 / 8
    });
    await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
  return { context, page, errors, hits, missing };
}

async function openTask(page, id) {
  const hello = page.locator('[data-act="hello-ok"]');
  if (await hello.count() && await hello.isVisible()) await hello.click();
  const row = page.locator('[data-task="' + id + '"]');
  if (await row.count() && await row.first().isVisible()) { await row.first().click(); return; }
  const grp = page.locator('[data-act="group"]');
  const n = await grp.count();
  for (let i = 0; i < n; i++) {
    if ((await grp.nth(i).getAttribute('aria-expanded')) !== 'true') {
      const chev = grp.nth(i).locator('.chev');
      if (await chev.count()) await chev.click(); else await grp.nth(i).click();
    }
  }
  if (await row.count() && await row.first().isVisible()) { await row.first().click(); return; }
  await page.evaluate((tid) => window.KWD_APP.goTask(tid), id);
}

const results = [];
function report(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  ' + detail : ''));
}

const TODAY = seoulShift(0);
const YDAY = seoulShift(-1);
const todayData = payload(TODAY, 'TODAYWORD', 'ver-today');
const ydayData = payload(YDAY, 'YESTERDAYWORD', 'ver-yday');
const snapToday = snapBytes(KEY, { made_at: new Date().toISOString(), ver: 'ver-today', today: todayData, hub: null, next: [] });
const snapYday = snapBytes(KEY, { made_at: new Date().toISOString(), ver: 'ver-yday', today: ydayData, hub: null, next: [] });

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

try {
  // (a) first visit: snap paints before a slow student.today
  {
    const s = await boot(browser, {
      throttle: true,
      api: (action) => action === 'student.ver' ? { data: { v: 'ver-today', orphan_ok: 1 }, delay: 8000 } : { data: todayData, delay: 8000 },
      snap: () => ({ body: snapToday.body })
    });
    const t0 = Date.now();
    await s.page.goto(BASE, { waitUntil: 'commit' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 8000 });
    const ms = Date.now() - t0;
    const perf = await s.page.evaluate(() => window.KWD_PERF || null);
    const text = await s.page.evaluate(() => document.body.textContent || '');
    report('a first visit snap', ms < 3500 && perf && perf.cache === 'snap' && text.includes('TODAYWORD') && !text.includes('YESTERDAYWORD'), 'ms=' + ms + ' perf=' + JSON.stringify(perf) + ' 404=' + s.missing.join(','));
    report('a no page errors', s.errors.length === 0, s.errors.slice(0, 3).join(' | '));
    await s.context.close();
  }

  // (b) repeat visit from device cache
  {
    const cached = JSON.stringify({ v: 'ver-today', at: Date.now(), d: todayData });
    const s = await boot(browser, {
      throttle: true,
      init: { fn: (c) => { localStorage.setItem('hw_day_k-test-speed', c); }, arg: cached },
      api: (action) => action === 'student.ver' ? { data: { v: 'ver-today', orphan_ok: 1 }, delay: 5000 } : { data: todayData, delay: 5000 },
      snap: () => ({ body: snapToday.body, delay: 5000 })
    });
    const t0 = Date.now();
    await s.page.goto(BASE, { waitUntil: 'commit' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 8000 });
    const ms = Date.now() - t0;
    const perf = await s.page.evaluate(() => window.KWD_PERF || null);
    const early = await s.page.evaluate(() => !!window.HW_EARLY);
    report('b repeat cache', ms < 4000 && perf && perf.cache === true && early === false, 'ms=' + ms + ' perf=' + JSON.stringify(perf) + ' early=' + early);
    await s.context.close();
  }

  // (c) after local midnight: yesterday cache and snap must not stay on screen
  {
    const cached = JSON.stringify({ v: 'ver-yday', at: Date.now() - 3600000, d: ydayData });
    const s = await boot(browser, {
      throttle: true,
      init: {
        fn: (c) => {
          localStorage.setItem('hw_day_k-test-speed', c);
          window.__sawYesterday = false;
          new MutationObserver(function () {
            if ((document.body && document.body.innerText || '').indexOf('YESTERDAYWORD') >= 0) window.__sawYesterday = true;
          }).observe(document.documentElement, { subtree: true, childList: true, characterData: true });
        },
        arg: cached
      },
      api: (action) => action === 'student.ver' ? { data: { v: 'ver-today', orphan_ok: 1 }, delay: 200 } : { data: todayData, delay: 300 },
      snap: () => ({ body: snapYday.body })
    });
    await s.page.goto(BASE, { waitUntil: 'commit' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 8000 });
    const text = await s.page.evaluate(() => document.body.textContent || '');
    const saw = await s.page.evaluate(() => window.__sawYesterday);
    const perf = await s.page.evaluate(() => window.KWD_PERF || null);
    report('c after midnight', text.includes('TODAYWORD') && !text.includes('YESTERDAYWORD') && !saw, 'perf=' + JSON.stringify(perf) + ' saw=' + saw);
    await s.context.close();
  }

  // midnight, snap missing and network down: error, not yesterday
  {
    const cached = JSON.stringify({ v: 'ver-yday', at: Date.now() - 3600000, d: ydayData });
    const s = await boot(browser, {
      init: { fn: (c) => { localStorage.setItem('hw_day_k-test-speed', c); }, arg: cached },
      api: () => ({ fail: true, status: 500 }),
      snap: () => null
    });
    await s.page.goto(BASE, { waitUntil: 'commit' });
    await s.page.waitForSelector('[data-act="load-error"]', { timeout: 8000 });
    const text = await s.page.evaluate(() => document.body.textContent || '');
    report('c offline after midnight', !text.includes('YESTERDAYWORD') && text.includes('Could not load'), text.slice(0, 140).replace(/\s+/g, ' '));
    await s.context.close();
  }

  // (d) failed save stays in the outbox and is sent when the network returns
  {
    let online = true;
    const sent = [];
    const s = await boot(browser, {
      init: { fn: () => { localStorage.setItem('hw_write_mode', JSON.stringify('pad')); } },
      api: (action, body) => {
        if (!online) return { fail: true, status: 500 };
        if (action === 'student.step' || action === 'student.steps') { sent.push(body); return { data: action === 'student.steps' ? { results: [] } : stepOk() }; }
        if (action === 'student.ver') return { data: { v: 'ver-today', orphan_ok: 1 } };
        return { data: todayData };
      },
      snap: () => ({ body: snapToday.body })
    });
    await s.page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 8000 });
    await s.page.evaluate(() => { if (window.UI && UI.needTask) return UI.needTask(); });
    await s.page.waitForFunction(() => window.UI && UI.taskReady, { timeout: 8000 });
    online = false;
    await s.context.setOffline(true);
    await openTask(s.page, 't_choice');
    await s.page.waitForSelector('[data-opt="0"]', { timeout: 8000 });
    await s.page.waitForTimeout(600);
    await s.page.locator('[data-opt="0"]').click();
    await s.page.waitForTimeout(600);
    await s.page.locator('[data-act="check"]').click();
    await s.page.waitForFunction(() => {
      var raw = localStorage.getItem('hw2_outbox_s_k-test-speed');
      return !!raw && raw.indexOf('t_choice') >= 0;
    }, { timeout: 8000 });
    const queued = await s.page.evaluate(() => localStorage.getItem('hw2_outbox_s_k-test-speed'));
    online = true;
    await s.context.setOffline(false);
    await s.page.evaluate(() => { if (window.KWD_APP && KWD_APP.box) { KWD_APP.box.wait = 200; KWD_APP.box.flush(); } });
    await s.page.waitForFunction(() => {
      var raw = localStorage.getItem('hw2_outbox_s_k-test-speed');
      if (!raw) return true;
      try { return JSON.parse(raw).length === 0; } catch (e) { return false; }
    }, { timeout: 8000 });
    report('d outbox resend', queued.includes('t_choice') && sent.some((b) => b.includes('t_choice')), 'sent=' + sent.length);
    await s.context.close();
  }

  // (e) recording, handwriting, choice, quick check open and submit
  {
    const sent = [];
    const s = await boot(browser, {
      init: { fn: () => { localStorage.setItem('hw_write_mode', JSON.stringify('pad')); } },
      api: (action, body) => {
        if (action === 'student.step' || action === 'student.steps') { sent.push(body); return { data: action === 'student.steps' ? { results: [{ ok: true, data: stepOk() }] } : stepOk() }; }
        if (action === 'student.ver') return { data: { v: 'ver-today', orphan_ok: 1 } };
        return { data: todayData };
      },
      snap: () => ({ body: snapToday.body })
    });
    await s.page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 8000 });
    await s.page.evaluate(() => {
      window.AudioContext = function () { throw new Error('no audio'); };
      window.webkitAudioContext = window.AudioContext;
      function Fake() { this.mimeType = 'audio/webm'; this.ondataavailable = null; this.onstop = null; }
      Fake.prototype.start = function () { var self = this; setTimeout(function () { if (self.ondataavailable) self.ondataavailable({ data: new Blob([new Uint8Array(240)], { type: 'audio/webm' }) }); }, 30); };
      Fake.prototype.stop = function () { var self = this; setTimeout(function () { if (self.onstop) self.onstop(); }, 30); };
      Fake.isTypeSupported = function () { return true; };
      window.MediaRecorder = Fake;
      navigator.mediaDevices = navigator.mediaDevices || {};
      navigator.mediaDevices.getUserMedia = function () { return Promise.resolve({ getTracks: function () { return [{ stop: function () {} }]; } }); };
    });

    await openTask(s.page, 't_choice');
    await s.page.waitForSelector('[data-act="check"]', { timeout: 8000 });
    await s.page.waitForTimeout(600);
    await s.page.locator('[data-opt="0"]').click();
    await s.page.waitForTimeout(600);
    await s.page.locator('[data-act="check"]').click();
    await s.page.waitForFunction(() => (window.__sentN = (window.__sentN || 0), true));

    await openTask(s.page, 't_hand');
    const TYPE = '[data-act="type-toggle"], [data-act="ways"] [data-way="type"]';   // CLEAN: an icon button in place of "Type instead"
    await s.page.waitForSelector(TYPE, { timeout: 8000 });
    await s.page.waitForTimeout(600);
    await s.page.locator(TYPE).first().click();
    await s.page.waitForTimeout(600);
    await s.page.locator('[data-act="type-ko"]').fill('학교에 가요');
    await s.page.locator('[data-act="done"]').click();

    await openTask(s.page, 't_rec');
    await s.page.waitForSelector('[data-act="rec"]', { timeout: 8000 });
    await s.page.waitForTimeout(600);
    await s.page.locator('[data-act="rec"]').click();
    await s.page.waitForSelector('[data-act="stop"]', { timeout: 8000 });
    await s.page.waitForTimeout(700);
    await s.page.locator('[data-act="stop"]').click();
    await s.page.waitForSelector('[data-act="my-rec"], [data-act="rerec"]', { timeout: 8000 });
    await s.page.waitForTimeout(600);
    await s.page.locator('[data-act="done"]').click();

    await openTask(s.page, 't_diag');
    await s.page.waitForSelector('[data-act="diag"]', { timeout: 8000 });
    await s.page.waitForTimeout(600);
    await s.page.locator('[data-act="diag"] [data-opt="0"]').click();
    const want = ['t_choice', 't_hand', 't_rec', 't_diag'];
    for (let i = 0; i < 30 && !want.every((id) => sent.some((b) => b.includes(id))); i++) await s.page.waitForTimeout(200);
    const okSend = want.every((id) => sent.some((b) => b.includes(id)));
    const got = want.filter((id) => sent.some((b) => b.includes(id))).join(',');
    report('e tasks open and submit', okSend, 'got=' + got + ' n=' + sent.length + (s.errors.length ? ' err=' + s.errors.slice(0, 2).join(' | ') : ''));
    if (s.errors.length) report('e no page errors', false, s.errors.slice(0, 4).join(' | '));
    else report('e no page errors', true, '');
    await s.context.close();
  }

  // no-key page still shows the link box without the big scripts blocking it
  {
    const s = await boot(browser, { api: () => ({ fail: true }), snap: () => null });
    await s.page.goto('http://127.0.0.1:8766/student.html', { waitUntil: 'commit' });
    await s.page.waitForSelector('[data-act="no-key"] h2', { timeout: 8000 });
    const early = await s.page.evaluate(() => document.querySelector('[data-act="no-key"] h2').textContent);
    report('no-key link needed', early === 'Hi! Open your homework link', early);
    await s.context.close();
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.log('\n' + (results.length - failed.length) + '/' + results.length + ' passed');
if (failed.length) process.exit(1);
