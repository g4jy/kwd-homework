/* Student S012 fixes (same as kwd-ops PR #3), on the real student site files:
   (2) word card: after [Hint] the answer box stays — typing turns [Know it] into [Check] and the typed answer is graded.
   (1) answers that could not be sent yet: the bar says they are safe and sent automatically; the row badge says "On this phone".
   (3) Quick check: one set shows each question once, also after "I don't know" (the repeat came from the server tool, not this screen).
   Serves this folder itself. Apps Script hosts are mocked. Fake key only. No snap/ file is read.
   node tests/app-s012.mjs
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
const KEY = 'k-test-s012';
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
  ver: 'ver-s012', schedule_mode: 'daily', orphan_ok: 1, streak: 2,
  student: { student_id: 'st_test', consent_at: '2020-01-01T00:00:00.000Z', tz: 'Asia/Seoul', level: 'L3', name: 'Test', allow_type: true, daily_min: 15 },
  day: {
    dayset_id: DAY, local_date: seoulToday(), ratio: 0,
    tasks: [
      { task_id: 't_cards', type: 'cards', mode: 'review', group: 'words', status: 'todo', est: 3, title: 'Review words',
        cards: WORDS.map((w) => ({ item_id: w[0], ko: w[1], display: w[1], en: w[2], pos: 'noun' })),
        steps: WORDS.map((w) => ({ step_id: 'c:' + w[0], kind: 'card' })) },
      { task_id: 't_choice', type: 'grammar', group: 'sentence', status: 'todo', est: 2, title: 'choice', instruction: 'pick one', options: ['가요', '가요?'], steps: [{ step_id: 's_choice', kind: 'choice', label_en: 'Choose' }] }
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
      const data = action === 'student.ver' ? { v: 'ver-s012', orphan_ok: 1 } : action === 'student.today' ? todayData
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
const GAP = 600;   // the tap guard ignores a second tap within 0.5 s
const INP = '[data-act="ans-row"] input, [data-act="ans-row"] textarea';
const steps = (s) => s.bodies.filter((b) => b.action === 'student.step').map((b) => b.payload || b);
const tipLog = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('hw_tip_log') || '[]'));
async function openCards(s, hash) {
  await s.page.goto(url(hash || ''), { waitUntil: 'load' });
  await s.page.waitForSelector('[data-act="hero"]', { timeout: 15000 });
  await s.page.evaluate(() => window.KWD_APP.goTask('t_cards'));
  await s.page.waitForSelector('[data-act="card"][data-phase="front"]', { timeout: 8000 });
}
/* The Korean answer of the card on screen (the fixture's word for that item id). */
const koOf = async (page) => { const id = await page.getAttribute('[data-act="card"]', 'data-card'); return WORDS.filter((w) => w[0] === id)[0][1]; };
const tap = async (page, sel) => { await page.waitForTimeout(GAP); await page.click(sel); await page.waitForTimeout(250); };

try {
  // (2) word card: Hint, then type the answer
  {
    const s = await boot(browser, {});
    await openCards(s);
    const p = s.page;
    const id1 = await p.getAttribute('[data-act="card"]', 'data-card'), ko1 = await koOf(p);
    await p.fill(INP, 'ㅎ');
    await tap(p, '.foot [data-act="tip"]');
    report('after [Hint]: hint text + answer box stays + the draft is kept + [Don’t know][Know it]',
      await p.getAttribute('[data-act="card"]', 'data-phase') === 'front' && await p.locator('[data-act="tip-hint"]').count() === 1
      && await p.locator('[data-act="ans-row"]').count() === 1 && await p.inputValue(INP) === 'ㅎ'
      && await p.locator('.foot [data-act="tip-no"][data-rate="1"]').count() === 1 && await p.locator('.foot [data-act="tip-yes"][data-rate="2"]').count() === 1
      && /Type it now/.test(await p.locator('[data-act="tip-note"]').innerText()),
      'input=' + await p.locator('[data-act="ans-row"]').count());
    await p.fill(INP, ''); await p.waitForTimeout(50);
    const lbl0 = (await p.locator('.foot [data-act="tip-yes"]').innerText()).trim();
    await p.fill(INP, ko1); await p.waitForTimeout(50);
    const lbl1 = (await p.locator('.foot [data-act="tip-yes"]').innerText()).trim();
    report('typing turns [Know it] into [Check], clearing turns it back', lbl0 === 'Know it' && lbl1 === 'Check', lbl0 + ' → ' + lbl1);
    await tap(p, '.foot [data-act="tip-yes"]');
    report('[Check] after a hint: back side shows the typed answer as right, one [Next]',
      await p.getAttribute('[data-act="card"]', 'data-phase') === 'back' && await p.locator('[data-act="typed-wrong"]').count() === 0
      && await p.locator('.foot [data-act="tip-next"]').count() === 0 && await p.locator('.foot [data-rate="3"]').count() === 1);
    await tap(p, '.foot [data-rate="3"]');
    await p.waitForFunction(() => { try { return !JSON.parse(localStorage.getItem('hw2_outbox_s_k-test-s012') || '[]').length; } catch (e) { return false; } }, null, { timeout: 8000 }).catch(() => {});
    {
      const sent = steps(s), last = sent[sent.length - 1] || {}, a = last.answer || {}, lg = await tipLog(p), l = lg[lg.length - 1] || {};
      report('sent once: typed = what was written, no self-rating, hint 1 + tip 1 (server caps the grade), phone log tip 3',
        sent.length === 1 && last.step_id === 'c:' + id1 && a.typed === ko1 && a.rating === undefined && a.hint === 1 && a.tip === 1 && l.tip === 3 && same(l.sent, { typed: 1, hint: 1 })
        && await p.getAttribute('[data-act="card"]', 'data-card') !== id1,
        JSON.stringify(a) + ' log=' + JSON.stringify(l));
    }
    // wrong answer after a hint, sent with Enter
    await p.waitForSelector('[data-act="card"][data-phase="front"]');
    const id2 = await p.getAttribute('[data-act="card"]', 'data-card');
    await tap(p, '.foot [data-act="tip"]');
    await p.fill(INP, '가나다라마'); await p.press(INP, 'Enter'); await p.waitForTimeout(300);
    const wrongShown = await p.getAttribute('[data-act="card"]', 'data-phase') === 'back' && await p.locator('[data-act="typed-wrong"]').count() === 1;
    await tap(p, '.foot [data-rate="1"]');
    await p.waitForTimeout(800);
    {
      const sent = steps(s), last = sent[sent.length - 1] || {}, a = last.answer || {};
      report('wrong answer after a hint (Enter): back side shows wrong + answer, typed is sent with hint 1',
        wrongShown && sent.length === 2 && last.step_id === 'c:' + id2 && a.typed === '가나다라마' && a.hint === 1 && a.tip === 1, JSON.stringify(a));
    }
    // no typing: the old path is unchanged
    await p.waitForSelector('[data-act="card"][data-phase="front"]');
    await tap(p, '.foot [data-act="tip"]');
    await tap(p, '.foot [data-act="tip-yes"]');
    const rate = await p.getAttribute('.foot [data-act="tip-next"]', 'data-rate');
    await tap(p, '.foot [data-act="tip-next"]');
    await p.waitForTimeout(800);
    {
      const sent = steps(s), last = sent[sent.length - 1] || {}, a = last.answer || {}, lg = await tipLog(p), l = lg[lg.length - 1] || {};
      report('no typing + [Know it]: as before (rating 2, hint 1, tip 1, phone log tip 2)',
        rate === '2' && a.rating === 2 && a.hint === 1 && a.tip === 1 && a.typed === undefined && l.tip === 2 && same(l.sent, { rating: 2, hint: 1 }), JSON.stringify(a) + ' log=' + JSON.stringify(l));
    }
    // no typing + [Don't know]: as before
    await p.waitForSelector('[data-act="card"][data-phase="front"]');
    await tap(p, '.foot [data-act="tip"]');
    await tap(p, '.foot [data-act="tip-no"]');
    const rate1 = await p.getAttribute('.foot [data-act="tip-next"]', 'data-rate');
    await tap(p, '.foot [data-act="tip-next"]');
    await p.waitForTimeout(800);
    {
      const sent = steps(s), last = sent[sent.length - 1] || {}, a = last.answer || {};
      report('no typing + [Don’t know]: as before (rating 1, hint 1, tip 1)', rate1 === '1' && a.rating === 1 && a.hint === 1 && a.tip === 1 && a.typed === undefined, JSON.stringify(a));
    }
    const ids = steps(s).map((x) => x.client_id);
    report('every answer sent once (4 answers, 4 different client_id), 390px: no sideways overflow, no page error',
      ids.length === 4 && new Set(ids).size === 4 && !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) && s.errors.length === 0, s.errors.slice(0, 2).join(' | '));
    await s.context.close();
  }

  // (2) in #preview: the same path writes nothing
  {
    const s = await boot(browser, {});
    await openCards(s, '#preview');
    const p = s.page;
    await tap(p, '.foot [data-act="tip"]');
    await p.fill(INP, await koOf(p));
    await tap(p, '.foot [data-act="tip-yes"]');
    const back = await p.getAttribute('[data-act="card"]', 'data-phase') === 'back';
    await tap(p, '.foot [data-rate="3"]');
    await p.waitForTimeout(1500);
    report('#preview: hint + typed answer works on screen, sends no write, leaves no queue', back && s.writes().length === 0 && Object.keys(await s.dump()).length === 0 && s.errors.length === 0, 'hits=' + s.hits.join(','));
    await s.context.close();
  }

  // (1) answers that could not be sent for a while (3 tries): what the student is told
  {
    const q = JSON.stringify([
      { action: 'student.step', payload: { key: KEY, dayset_id: DAY, task_id: 't_choice', step_id: 's_choice', answer: { choice: 0 }, client_id: 'cid-s012-1' }, tries: 3, at: Date.now() - 3600000 },
      { action: 'student.step', payload: { key: KEY, dayset_id: DAY, task_id: 't_cards', step_id: 'c:w1', answer: { rating: 3, attempts: 1 }, client_id: 'cid-s012-2' }, tries: 3, at: Date.now() - 1800000 }
    ]);
    const s = await boot(browser, { store: { [OUTBOX]: q } });
    const p = s.page;
    s.net.down = 'writes';   // the first screen loads, answers cannot go out
    await p.goto(url(''), { waitUntil: 'load' });
    await p.waitForSelector('[data-act="hero"]', { timeout: 15000 });
    await p.waitForSelector('[data-act="save-state"]', { timeout: 8000 });
    await p.waitForTimeout(1500);
    const bar = await p.locator('[data-act="save-state"]').first().innerText();
    report('stuck bar: "Not sent yet — your answers are safe", the count, sent automatically, nothing is lost, [Send again]',
      /Not sent yet — your answers are safe/.test(bar) && /2 answers are saved on this phone/.test(bar) && /sent automatically/.test(bar) && /nothing is lost/.test(bar)
      && await p.locator('[data-act="resend-now"]').count() >= 1 && !/\p{Emoji_Presentation}/u.test(bar), bar.replace(/\s+/g, ' ').slice(0, 200));
    const badges = await p.locator('[data-act="row-sending"]').evaluateAll((xs) => xs.map((x) => x.textContent.trim()));
    report('list rows of unsent answers say "On this phone" (not "Sending")', badges.length >= 2 && badges.every((x) => x === 'On this phone'), JSON.stringify(badges));
    const kept = (await s.dump())[OUTBOX] || '[]';
    report('while stuck the two answers stay on the phone', JSON.parse(kept).map((x) => x.payload.client_id).sort().join() === 'cid-s012-1,cid-s012-2', JSON.parse(kept).map((x) => x.payload.client_id + ' tries ' + x.tries).join(', '));
    const lab = await p.evaluate(() => {
      const app = window.KWD_APP, b = app.box, st0 = b.state, pi0 = app.pendingIds;
      app.pendingIds = function () { return { X1: 'wait' }; };
      const S = (s) => function () { return { q: 2, nf: 0, nl: 0, tries: s === 'stuck' ? 3 : 0, held: 0, hAge: 0, media: 0, s: s }; };
      b.state = S('saving'); const a = app.sendBadge(['X1']).textContent;
      b.state = S('retry'); const r = app.sendBadge(['X1']).textContent;
      b.state = S('stuck'); const c = app.sendBadge(['X1']).textContent;
      b.state = S('held'); const h = app.sendBadge(['X1']).textContent;
      b.state = st0; app.pendingIds = pi0;
      return [a, r, c, h].join('|');
    });
    report('row badge by state: sending/retry = "Sending", stuck/held = "On this phone"', lab === 'Sending|Sending|On this phone|On this phone', lab);
    s.net.down = false;
    await p.waitForTimeout(GAP);
    await p.locator('[data-act="resend-now"]').first().click();
    await p.waitForFunction((k) => { try { return !JSON.parse(localStorage.getItem(k) || '[]').length; } catch (e) { return false; } }, OUTBOX, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(800);
    const ids = steps(s).map((x) => x.client_id).sort().join();
    report('[Send again] once the network is back: both answers sent once, queue empty, "On this phone" badges gone',
      ids === 'cid-s012-1,cid-s012-2' && !JSON.parse((await s.dump())[OUTBOX] || '[]').length && await p.locator('[data-act="row-sending"]').count() === 0 && s.errors.length === 0, 'sent=' + ids + ' ' + s.errors.slice(0, 2).join(' | '));
    await s.context.close();
  }

  // (3) Quick check: one set shows each question once, also when every answer is "I don't know"
  {
    const s = await boot(browser, {});
    await s.page.goto(url(''), { waitUntil: 'load' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 15000 });
    await s.page.evaluate(() => window.UI.needTask());   // the question screens load on demand
    const r = await s.page.evaluate(async () => {
      const app = window.KWD_APP, seen = [], sent = [];
      const q = (k) => ({ kind: 'word', qtype: 'meaning', unit: 2, stem_ko: '낱말' + k, word_help: {}, prompt_en: 'What does this word mean?', choices: ['a', 'b', 'c', 'd'] });
      const t = { task_id: 'dg_test', type: 'diag', steps: [1, 2, 3].map((k) => ({ step_id: 'D-T' + k, kind: 'dq', q: q(k) })) };
      app.submitStep = function (tt, st, ans) { sent.push([st.step_id, ans.choice]); st.sub = { grade_status: 'saved' }; };
      const box = document.createElement('div'); document.body.appendChild(box);
      for (let i = 0; i < 6; i++) {
        box.textContent = ''; const nd = app.diagNode(t, function () {}); box.appendChild(nd);
        const id = nd.getAttribute('data-step'); if (!id) break; seen.push(id);
        nd.querySelector('[data-act="dq-unknown"]').click();
        await new Promise((ok) => setTimeout(ok, 600));   // the tap guard ignores a second tap within 0.5 s
      }
      delete app.submitStep; box.remove();
      return { seen, sent };
    });
    report('Quick check screen: 3 questions, all "I don’t know" → each shown once, each sent once with choice -1',
      same(r.seen, ['D-T1', 'D-T2', 'D-T3']) && same(r.sent, [['D-T1', -1], ['D-T2', -1], ['D-T3', -1]]) && s.errors.length === 0, JSON.stringify(r));
    await s.context.close();
  }
} finally {
  await browser.close();
  server.close();
}
const bad = results.filter((r) => !r.ok).length;
console.log('\n' + (results.length - bad) + '/' + results.length + ' passed');
process.exit(bad ? 1 : 0);
