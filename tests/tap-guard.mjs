/* The 0.5 s double-tap guard only blocks the same button (or a button drawn in its place), not other buttons.
   Before: after picking an option, a tap on [Check] within 0.5 s was ignored, so the answer was not sent.
   Serves this folder itself. Apps Script hosts are mocked. Fake key only. No snap/ file is read.
   node tests/tap-guard.mjs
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
const KEY = 'k-test-tap';
const OUTBOX = 'hw2_outbox_s_' + KEY;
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
const WORDS = [['w1', '학교', 'school'], ['w2', '친구', 'friend'], ['w3', '시간', 'time'], ['w4', '음식', 'food']];
const todayData = {
  ver: 'ver-tap', schedule_mode: 'daily', orphan_ok: 1, streak: 2,
  student: { student_id: 'st_test', consent_at: '2020-01-01T00:00:00.000Z', tz: 'Asia/Seoul', level: 'L3', name: 'Test', allow_type: true, daily_min: 15 },
  day: {
    dayset_id: DAY, local_date: seoulToday(), ratio: 0,
    tasks: [
      { task_id: 't_choice', type: 'grammar', group: 'sentence', status: 'todo', est: 2, title: 'choice', instruction: 'pick one', options: ['가요', '가요?', '갔어요'], steps: [{ step_id: 's_choice', kind: 'choice', label_en: 'Choose' }] },
      { task_id: 't_choice2', type: 'grammar', group: 'sentence', status: 'todo', est: 2, title: 'choice two', instruction: 'pick one', options: ['와요', '와요?', '왔어요'], steps: [{ step_id: 's_choice2', kind: 'choice', label_en: 'Choose' }] },
      { task_id: 't_choice3', type: 'grammar', group: 'sentence', status: 'todo', est: 2, title: 'choice three', instruction: 'pick one', options: ['해요', '해요?', '했어요'], steps: [{ step_id: 's_choice3', kind: 'choice', label_en: 'Choose' }] },
      { task_id: 't_cards', type: 'cards', mode: 'review', group: 'words', status: 'todo', est: 3, title: 'Review words',
        cards: WORDS.map((w) => ({ item_id: w[0], ko: w[1], display: w[1], en: w[2], pos: 'noun' })),
        steps: WORDS.map((w) => ({ step_id: 'c:' + w[0], kind: 'card' })) }
    ]
  }
};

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
  const errors = [], hits = [], snaps = [], bodies = [], net = { down: false };
  page.on('pageerror', (e) => errors.push(String(e)));
  await context.route('**/*', async (route) => {
    const u = route.request().url();
    if (u.includes('script.google.com') || u.includes('googleusercontent.com')) {
      let action = '';
      try { action = JSON.parse(route.request().postData() || '{}').action || ''; } catch (e) { action = '?'; }
      if (net.down === true || (net.down === 'writes' && READS.indexOf(action) < 0)) return route.abort('internetdisconnected');
      hits.push(action);
      try { bodies.push(JSON.parse(route.request().postData() || '{}')); } catch (e) { /* none */ }
      const data = action === 'student.ver' ? { v: 'ver-tap', orphan_ok: 1 } : action === 'student.today' ? todayData
        : action === 'student.step' ? { step: { grade_status: 'pending', feedback: [], auto: null }, card: { status: 'doing' } } : {};
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data }) });
    }
    if (/\/snap\/[0-9a-f]{32}\.json/.test(u)) { snaps.push(u); return route.fulfill({ status: 404, body: 'no snap' }); }
    if (!u.startsWith(ORIGIN)) return route.fulfill({ status: 404, body: 'blocked' });
    return route.continue();
  });
  const writes = () => hits.filter((a) => READS.indexOf(a) < 0);
  const dump = () => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^hw2_outbox_/.test(k)) o[k] = localStorage.getItem(k); } return o; });
  return { context, page, errors, hits, snaps, bodies, net, writes, dump };
}

const results = [];
function report(name, ok, detail) {
  results.push({ name, ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  ' + detail : ''));
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const url = (rest) => ORIGIN + '/student.html?k=' + encodeURIComponent(KEY) + rest;

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const steps = (s) => s.bodies.filter((b) => b.action === 'student.step').map((b) => b.payload || b);
async function open(s, tid, hash) {
  await s.page.goto(url(hash || ''), { waitUntil: 'load' });
  await s.page.waitForSelector('[data-act="hero"]', { timeout: 15000 });
  await s.page.evaluate((t) => window.KWD_APP.goTask(t), tid);
  await s.page.waitForSelector(tid === 't_cards' ? '[data-act="card"][data-phase="front"]' : '[data-act="step-stage"] button.opt', { timeout: 8000 });
  await s.page.waitForTimeout(1600);   // past the guard's "just drawn" window
}
const centre = async (loc) => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
/* Real pointer taps at screen points, `gap` ms apart (a tap = touch on this phone-sized context). */
async function tapAt(page, pts, gap) {
  for (let i = 0; i < pts.length; i++) { if (i) await page.waitForTimeout(gap); await page.touchscreen.tap(pts[i].x, pts[i].y); }
}
const picked = (page) => page.evaluate(() => [].map.call(document.querySelectorAll('[data-act="step-stage"] button.opt'), (b) => (b.getAttribute('aria-checked') === 'true' || b.getAttribute('aria-pressed') === 'true' || /\b(on|sel|picked|active)\b/.test(b.className)) ? b.textContent.trim() : null).filter(Boolean));

try {
  // 1: option → 0.3 s → [Check] (another button) → the answer is sent once
  for (const gap of [300, 120]) {
    const s = await boot(browser, {});
    const p = s.page;
    await open(s, 't_choice');
    const opt = await centre(p.locator('[data-act="step-stage"] button.opt', { hasText: '가요?' }).first());
    const chk = await centre(p.locator('[data-act="check"]'));
    await tapAt(p, [opt, chk], gap);
    await p.waitForTimeout(2500);
    const sent = steps(s).filter((x) => x.step_id === 's_choice');
    report('option, then [Check] ' + gap / 1000 + ' s later: answer sent once', sent.length === 1 && sent[0].answer && sent[0].answer.choice === 1 && s.errors.length === 0, 'sent=' + sent.length + ' ' + JSON.stringify(sent[0] && sent[0].answer) + ' ' + s.errors.slice(0, 1).join());
    await s.context.close();
  }

  // 2: option A → 0.2 s → option B (another button) → B is the answer
  {
    const s = await boot(browser, {});
    const p = s.page;
    await open(s, 't_choice');
    const a = await centre(p.locator('[data-act="step-stage"] button.opt', { hasText: '갔어요' }).first());
    const b = await centre(p.locator('[data-act="step-stage"] button.opt', { hasText: '가요?' }).first());
    const chk = await centre(p.locator('[data-act="check"]'));
    await tapAt(p, [a, b], 200);
    await p.waitForTimeout(250);
    await tapAt(p, [chk], 0);
    await p.waitForTimeout(2500);
    const sent = steps(s).filter((x) => x.step_id === 's_choice');
    report('option A, then option B 0.2 s later, then [Check]: B is sent once', sent.length === 1 && sent[0].answer.choice === 1, 'sent=' + sent.length + ' ' + JSON.stringify(sent[0] && sent[0].answer));
    await s.context.close();
  }

  // 3: [Check] tapped twice fast (same button) → still one answer, and the next screen's button is not pressed by the second tap
  {
    const s = await boot(browser, {});
    const p = s.page;
    await open(s, 't_choice');
    const opt = await centre(p.locator('[data-act="step-stage"] button.opt', { hasText: '가요?' }).first());
    const chk = await centre(p.locator('[data-act="check"]'));
    await tapAt(p, [opt], 0);
    await p.waitForTimeout(700);
    await tapAt(p, [chk, chk, chk], 90);
    await p.waitForTimeout(2500);
    const all = steps(s), ids = all.map((x) => x.client_id);
    report('[Check] tapped 3 times fast: one answer, nothing else sent or skipped', all.length === 1 && all[0].step_id === 's_choice' && new Set(ids).size === 1 && s.writes().filter((a) => /skip/.test(a)).length === 0 && s.errors.length === 0,
      'steps=' + all.map((x) => x.step_id).join() + ' writes=' + s.writes().join());
    await s.context.close();
  }

  // 4: word card — double tap on [Show answer]: the answer shows, the button drawn in the same place is not pressed
  {
    const s = await boot(browser, {});
    const p = s.page;
    await open(s, 't_cards');
    const id1 = await p.getAttribute('[data-act="card"]', 'data-card');
    const show = await centre(p.locator('.foot [data-act="show"]'));
    await tapAt(p, [show, show], 100);
    await p.waitForTimeout(1200);
    const phase = await p.getAttribute('[data-act="card"]', 'data-phase'), idNow = await p.getAttribute('[data-act="card"]', 'data-card');
    report('double tap on [Show answer]: back side stays, no rating sent by the second tap', phase === 'back' && idNow === id1 && steps(s).length === 0, 'phase=' + phase + ' sent=' + steps(s).length);
    // the same place works again after the guard time
    await p.waitForTimeout(600);
    const btns = p.locator('.foot button');
    const last = await centre(btns.last());
    await tapAt(p, [last, last], 100);   // rating button, double tap: one card only
    await p.waitForTimeout(1500);
    const sent = steps(s);
    report('double tap on a rating button: one card sent, the next card is not answered', sent.length === 1 && sent[0].step_id === 'c:' + id1
      && await p.getAttribute('[data-act="card"]', 'data-phase') === 'front' && await p.getAttribute('[data-act="card"]', 'data-card') !== id1, 'sent=' + sent.map((x) => x.step_id).join());
    await s.context.close();
  }

  // 5: the same button is ignored inside 0.5 s and works again after it (a toggle would flip twice otherwise)
  {
    const s = await boot(browser, {});
    const p = s.page;
    await open(s, 't_choice');
    const r = await p.evaluate(async () => {
      const host = document.querySelector('[data-act="step-stage"]'), b = document.createElement('button'), c = document.createElement('button');
      b.className = 'btn'; b.textContent = 'one'; c.className = 'btn'; c.textContent = 'two';
      let nb = 0, nc = 0; b.onclick = () => nb++; c.onclick = () => nc++;
      host.appendChild(b); host.appendChild(c);
      await new Promise((ok) => setTimeout(ok, 1700));
      const at = (el) => { const q = el.getBoundingClientRect(); return { bubbles: true, cancelable: true, clientX: q.left + q.width / 2, clientY: q.top + q.height / 2, detail: 1 }; };
      const hit = (el) => el.dispatchEvent(new MouseEvent('click', at(el)));
      hit(b); hit(b); hit(c); hit(c);                       // same instant: b once, c once
      await new Promise((ok) => setTimeout(ok, 300)); hit(b);   // 0.3 s: still inside the gap for b
      await new Promise((ok) => setTimeout(ok, 400)); hit(b);   // 0.7 s after the first: works again
      b.remove(); c.remove();
      return nb + ',' + nc;
    });
    report('same button: second tap inside 0.5 s ignored, works after it; another button right away', r === '2,1', 'one,two=' + r);
    // keyboard (Enter → click without a pointer place): a second Enter inside 0.5 s is ignored as before
    const k = await p.evaluate(async () => {
      const host = document.querySelector('[data-act="step-stage"]'), b = document.createElement('button'), c = document.createElement('button');
      b.className = 'btn'; c.className = 'btn'; let nb = 0, nc = 0; b.onclick = () => nb++; c.onclick = () => nc++;
      host.appendChild(b); host.appendChild(c);
      await new Promise((ok) => setTimeout(ok, 1700));
      b.click(); c.click();
      await new Promise((ok) => setTimeout(ok, 600)); c.click();
      b.remove(); c.remove();
      return nb + ',' + nc;
    });
    report('no pointer place (Enter key path): two presses inside 0.5 s still count once', k === '1,1', 'one,two=' + k);
    await s.context.close();
  }

  // 6: #preview — the quick [Check] works on screen and still writes nothing
  {
    const s = await boot(browser, {});
    const p = s.page;
    await open(s, 't_choice', '#preview');
    const opt = await centre(p.locator('[data-act="step-stage"] button.opt', { hasText: '가요?' }).first());
    const chk = await centre(p.locator('[data-act="check"]'));
    await tapAt(p, [opt, chk], 300);
    await p.waitForTimeout(2000);
    const done = await p.evaluate(() => { const t = window.KWD_APP.day.tasks[0].steps[0]; return !!(t.sub && t.sub.grade_status === 'preview'); });
    report('#preview: quick [Check] answers on screen, no write, no queue', done && s.writes().length === 0 && Object.keys(await s.dump()).length === 0, 'answered=' + done + ' hits=' + s.hits.join(','));
    await s.context.close();
  }
} finally {
  await browser.close();
  server.close();
}
const bad = results.filter((r) => !r.ok).length;
console.log('\n' + (results.length - bad) + '/' + results.length + ' passed');
process.exit(bad ? 1 : 0);
