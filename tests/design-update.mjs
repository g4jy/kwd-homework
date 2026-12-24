/* Design update checks. Local files only. Apps Script is mocked. Fake keys only.
   node tests/design-update.mjs
   Covers Level Check order/scoring, grammar context, submit success/failure,
   service-worker upgrade keeping unsent answers, and #preview never writing. */
import http from 'http';
import fs from 'fs';
import path from 'path';
import pw from '/tmp/pw/node_modules/playwright-core/index.js';

const { chromium } = pw;
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PORT = 8793;
const ORIGIN = 'http://127.0.0.1:' + PORT;
const CHROME = '/usr/bin/google-chrome';
const DATE = '2026-12-17';
const WRITES = new Set(['student.open', 'student.notif', 'student.step', 'student.steps', 'student.skip', 'student.skip_task', 'student.mark', 'student.consent', 'student.push_sub', 'student.device', 'student.check_save', 'student.next_set', 'student.day_end']);
const reads = [];
const writes = [];
const google = [];
let swVer = 'v111';

function todayPayload(word) {
  return {
    ver: 'ver-design',
    schedule_mode: 'daily',
    orphan_ok: 1,
    streak: 1,
    student: { student_id: 'st_design', consent_at: '2020-01-01T00:00:00.000Z', tz: 'Asia/Seoul', level: 'L3', name: 'Design', allow_type: true, daily_min: 10 },
    day: {
      dayset_id: 'ds_design',
      local_date: DATE,
      ratio: 0,
      tasks: [
        { task_id: 't_choice', type: 'grammar', group: 'sentence', mode: 'choice', status: 'todo', est: 2, title: word + ' choice', instruction: 'Choose the particle that marks the destination.', stem_ko: '저는 학교___ 가요.', options: ['에', '를', '는', '도'], steps: [{ step_id: 's_choice', kind: 'choice', label_en: 'Choose' }] },
        { task_id: 't_hand', type: 'sp_en_ko', group: 'en_ko', status: 'todo', est: 3, title: word + ' hand', en: 'I go to school.', steps: [{ step_id: 's_hand', kind: 'hand', label_en: 'Write it in Korean' }] },
        { task_id: 't_rec', type: 'mission', group: 'qa', status: 'todo', est: 2, title: word + ' speak', turns: ['Say hello'], steps: [{ step_id: 's_rec', kind: 'record', label_en: 'Say it', turn: 0 }] },
        { task_id: 't_diag', type: 'diag', group: 'check', status: 'todo', est: 2, title: word + ' check', steps: [{ step_id: 's_diag', kind: 'choice', q: { qtype: 'form', prompt_en: 'Choose one', stem_ko: '나___학교에', choices: ['는', '을', '가', '도'] } }] }
      ]
    }
  };
}
function checkPayload() {
  const words = [
    { w: 'w1', ko: '학교', a: 0, mean: 'school' },
    { w: 'w2', ko: '물', a: 1, mean: 'water' },
    { w: 'w3', ko: '친구', a: 2, mean: 'friend' },
    { w: 'w4', ko: '책', a: 3, mean: 'book' }
  ];
  const base = ['school', 'water', 'friend', 'book'];
  const re = {};
  words.forEach(function (x) { re[x.w] = { c: base.slice(), a: x.a }; });
  return {
    date: DATE,
    done: false,
    quick: { status: 'todo' },
    items: {
      min: 2,
      notice: { en: 'Some are not real Korean words.', ko: '없는 말도 있어요.' },
      sweep: { level: 'L3', n_re: 4, f_stop: 0.9, cards: words.map(function (x) { return { w: x.w, ko: x.ko }; }), re: re },
      grammar: [
        { id: 'g1', unit: 'u1', prompt_en: 'Choose the particle that marks the destination.', stem_ko: '저는 학교___ 가요.', stem_en: 'I go to school.', choices: ['에', '에서', '에게', '의'], answer: 0, card_en: '에 marks a destination.', example_ko: '학교에 가요.', example_en: 'I go to school.' },
        { id: 'g2', unit: 'u2', prompt_en: 'Choose the particle that marks the object.', stem_ko: '물___ 마셔요.', stem_en: 'I drink water.', choices: ['을', '에서', '에게', '의'], answer: 0 },
        { id: 'g3', unit: 'u3', prompt_en: 'Choose the particle that marks the topic.', stem_ko: '저___ 학생이에요.', stem_en: 'I am a student.', choices: ['는', '을', '에', '의'], answer: 0 }
      ]
    }
  };
}
function dataFor(action) {
  if (action === 'student.today' || action === 'student.history') return todayPayload('WORD');
  if (action === 'student.ver') return { v: 'ver-design', orphan_ok: 1 };
  if (action === 'student.hub') return { first_name: 'Design', today: { n_tasks: 4, n_left: 4, min_left: 9, date: DATE }, check: { ready: true, done: false, min: 2 }, classroom_url: '', flashcard_sets: [], flashcard_url: '' };
  if (action === 'student.check') return checkPayload();
  if (action === 'student.progress') return { streak: 1, words_known: 3, calendar: [] };
  if (action === 'student.lessons') return { units: [], reviews: [] };
  if (action === 'student.step' || action === 'student.steps') return { step: { grade_status: 'pending', feedback: [], auto: null }, card: { status: 'sent' }, day: { ratio: 1 } };
  if (action === 'student.check_save') return { ok: true };
  return {};
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.wav': 'audio/wav' };
let failStep = false;
const server = http.createServer((req, res) => {
  const host = req.headers.host || '';
  if (/script\.google/.test(host) || /googleusercontent/.test(host)) { google.push(req.url); res.writeHead(599); res.end('blocked'); return; }
  const url = new URL(req.url, ORIGIN);
  if (req.method === 'POST' && url.pathname === '/mock') {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      let action = '';
      try { action = JSON.parse(raw).action || ''; } catch (e) { action = ''; }
      const rec = { action: action, body: raw };
      if (WRITES.has(action)) writes.push(rec); else reads.push(rec);
      if (failStep && (action === 'student.step' || action === 'student.steps')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'could not save this answer' }));
        return;
      }
      const delay = action === 'student.step' ? 400 : 0;
      setTimeout(() => {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, data: dataFor(action) }));
      }, delay);
    });
    return;
  }
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/student.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end('no'); return; }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); res.end('missing ' + rel); return; }
    let text = null;
    if (path.basename(file) === 'config.js') text = buf.toString('utf8').replace(/https:\/\/script\.google\.com[^'"]+/g, ORIGIN + '/mock');
    if (path.basename(file) === 'sw.js' && swVer === 'v102') text = buf.toString('utf8').replace(/kwd-shell-v111/g, 'kwd-shell-v102');
    const body = text ? Buffer.from(text) : buf;
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  });
});

const wav = Buffer.alloc(44 + 800);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + 800, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(16000, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
wav.write('data', 36); wav.writeUInt32LE(800, 40);
fs.writeFileSync('/tmp/tiny-design.wav', wav);

const results = [];
function report(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  ' + detail : ''));
}
function resetLog() { reads.length = 0; writes.length = 0; google.length = 0; }
function writeActions() { return writes.map((w) => w.action); }

async function contextFor(browser, extra) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: extra && extra.sw ? 'allow' : 'block', permissions: [] });
  await context.addInitScript(() => {
    let s = 123456789;
    Math.random = function () { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; };
    try { localStorage.setItem('hw_hello', JSON.stringify('2026-10-31')); } catch (e) { /* 없음 */ }
    try { localStorage.setItem('hw_write_mode', JSON.stringify('pad')); } catch (e) { /* 없음 */ }
    if (navigator.permissions && navigator.permissions.query) {
      const orig = navigator.permissions.query.bind(navigator.permissions);
      navigator.permissions.query = function (d) {
        if (d && d.name === 'microphone') return Promise.resolve({ state: 'denied', addEventListener: function () {} });
        return orig(d);
      };
    }
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => {
    const u = r.url();
    if (u.includes('script.google.com') || u.includes('script.googleusercontent.com') || u.includes('googleusercontent.com')) google.push(u);
  });
  return { context, page, errors };
}

await new Promise((ok) => server.listen(PORT, '127.0.0.1', ok));
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

try {
  resetLog();
  {
    const s = await contextFor(browser);
    const key = 'k-design-check';
    await s.page.goto(ORIGIN + '/check.html?k=' + key, { waitUntil: 'domcontentloaded' });
    await s.page.waitForSelector('[data-act="ck-start"]', { timeout: 8000 });
    const intro = await s.page.locator('[data-act="ck-notice"]').innerText();
    report('check intro mentions meaning', /meaning|뜻/.test(intro), intro.slice(0, 180));
    await s.page.click('[data-act="ck-start"]');
    for (let n = 0; n < 6; n++) {
      const know = s.page.locator('[data-act="ck-know"]');
      if (!(await know.count())) break;
      await know.click();
      await s.page.waitForTimeout(50);
    }
    await s.page.waitForSelector('[data-act="ck-recheck"]', { timeout: 8000 });
    const order1 = await s.page.locator('[data-act="ck-re-opt"]').evaluateAll((ns) => ns.map((b) => b.getAttribute('data-orig') + ':' + b.textContent));
    await s.page.reload({ waitUntil: 'domcontentloaded' });
    await s.page.waitForSelector('[data-act="ck-recheck"]', { timeout: 8000 });
    const order2 = await s.page.locator('[data-act="ck-re-opt"]').evaluateAll((ns) => ns.map((b) => b.getAttribute('data-orig') + ':' + b.textContent));
    report('reload keeps meaning order', order1.join('|') === order2.join('|') && order1.length === 4, order1.join(',') + ' -> ' + order2.join(','));
    const positions = [];
    for (let q = 0; q < 4; q++) {
      await s.page.waitForSelector('[data-act="ck-recheck"]', { timeout: 8000 });
      const info = await s.page.evaluate(() => {
        const ko = document.querySelector('[data-act="ck-recheck"] .ck-word').textContent.trim();
        const mean = { '학교': 'school', '물': 'water', '친구': 'friend', '책': 'book' }[ko];
        const buttons = Array.from(document.querySelectorAll('[data-act="ck-re-opt"]'));
        return { ko: ko, hit: buttons.findIndex((b) => b.textContent.trim() === mean), texts: buttons.map((b) => b.textContent.trim()) };
      });
      positions.push(info.hit);
      await s.page.locator('[data-act="ck-re-opt"]').nth(info.hit).click();
      await s.page.waitForFunction((prev) => {
        const w = document.querySelector('[data-act="ck-recheck"] .ck-word');
        return !w || w.textContent.trim() !== prev;
      }, info.ko, { timeout: 8000 });
    }
    const uniq = positions.filter((p, i) => positions.indexOf(p) === i);
    report('correct positions vary', uniq.length > 1 && positions.every((p) => p >= 0 && p < 4), positions.join(','));
    await s.page.waitForSelector('[data-act="ck-grammar"]', { timeout: 8000 });
    const ctx = await s.page.locator('[data-act="ck-g-ctx"]').innerText();
    const en = await s.page.locator('[data-act="ck-g-en"]').innerText();
    report('grammar shows context', /destination/.test(ctx) && /school/.test(en), ctx + ' | ' + en);
    const slot0 = await s.page.locator('.ck-dock').boundingBox();
    await s.page.locator('[data-act="ck-g-opt"][data-orig="0"]').click();
    await s.page.waitForSelector('[data-act="ck-next"]');
    const slot1 = await s.page.locator('.ck-dock').boundingBox();
    report('grammar next does not jump the dock', !!(slot0 && slot1 && Math.abs(slot0.y - slot1.y) < 8), 'y ' + (slot0 && slot0.y) + ' -> ' + (slot1 && slot1.y));
    await s.page.click('[data-act="ck-next"]');
    await s.page.waitForSelector('[data-act="ck-grammar"]');
    await s.page.locator('[data-act="ck-g-opt"][data-orig="1"]').click();
    await s.page.click('[data-act="ck-next"]');
    await s.page.waitForSelector('[data-act="ck-grammar"]');
    await s.page.click('[data-act="ck-g-dk"]');
    await s.page.click('[data-act="ck-next"]');
    await s.page.waitForSelector('[data-act="ck-end"]', { timeout: 8000 });
    await s.page.waitForFunction(() => /Your answers are saved/.test(document.body.innerText), null, { timeout: 8000 });
    const endText = await s.page.locator('[data-act="ck-end"]').innerText();
    const saved = await s.page.evaluate((k) => localStorage.getItem('hw_ck_' + k + '_2026-12-17'), key);
    const parsed = JSON.parse(saved || '{}');
    const reOk = (parsed.re || []).map((x) => x.ok);
    const gram = (parsed.gram || []).map((x) => x.a + ':' + x.id);
    report('meaning scored by identity', reOk.length === 4 && reOk.every(Boolean), JSON.stringify(reOk));
    report('grammar saved values', gram.join(',') === 'correct:g1,wrong:g2,unknown:g3', gram.join(','));
    report('completion copy', /Check complete/.test(endText) && /saved/i.test(endText) && /word cards/i.test(endText), endText.slice(0, 220));
    report('check page errors', s.errors.length === 0, s.errors.slice(0, 2).join(' | '));
    await s.context.close();
  }

  resetLog();
  {
    const s = await contextFor(browser);
    const key = 'k-old-check';
    const old = { step: 're', i: 4, cards: [{ w: 'w1', a: 'know' }], fakeYes: 0, re: [], reIdx: ['w1'], reAt: 0, g: 0, gram: [] };
    await s.page.addInitScript((raw) => { localStorage.setItem('hw_ck_k-old-check_2026-12-17', raw); }, JSON.stringify(old));
    await s.page.goto(ORIGIN + '/check.html?k=' + key, { waitUntil: 'domcontentloaded' });
    await s.page.waitForSelector('[data-act="ck-re-opt"]', { timeout: 8000 });
    const n = await s.page.locator('[data-act="ck-re-opt"]').count();
    const stored = await s.page.evaluate(() => JSON.parse(localStorage.getItem('hw_ck_k-old-check_2026-12-17') || '{}'));
    report('old check state loads and stores order', n === 4 && stored.reOrd && stored.reOrd.w1 && stored.reOrd.w1.length === 4, 'n=' + n);
    await s.context.close();
  }

  resetLog();
  {
    const s = await contextFor(browser);
    await s.page.goto(ORIGIN + '/check.html?k=k-preview-check#preview', { waitUntil: 'domcontentloaded' });
    await s.page.waitForSelector('[data-act="ck-start"]', { timeout: 8000 });
    await s.page.click('[data-act="ck-start"]');
    await s.page.click('[data-act="ck-know"]');
    await s.page.waitForTimeout(200);
    const ck = await s.page.evaluate(() => Object.keys(localStorage).filter((k) => k.indexOf('hw_ck_') === 0));
    report('preview check does not store progress', ck.length === 0 && !writeActions().includes('student.check_save'), 'keys=' + ck.join(',') + ' writes=' + writeActions().join(','));
    await s.context.close();
  }

  resetLog();
  failStep = false;
  {
    const s = await contextFor(browser);
    const before = writes.length;
    await s.page.goto(ORIGIN + '/student.html?k=k-design-student#preview', { waitUntil: 'domcontentloaded' });
    await s.page.waitForSelector('[data-act="preview-bar"]', { timeout: 8000 });
    await s.page.waitForSelector('[data-act="teacher-line"]', { timeout: 8000 });
    const line = await s.page.locator('[data-act="teacher-line"]').innerText();
    report('preview shows the same teacher line', /Dongjae checks/.test(line), line);
    await s.page.evaluate(() => window.KWD_APP.goTask('t_choice'));
    await s.page.waitForSelector('[data-act="grammar-stem"]', { timeout: 8000 });
    const stem = await s.page.locator('[data-act="grammar-stem"]').innerText();
    report('preview grammar sentence stays', /학교/.test(stem), stem);
    await s.page.locator('[data-opt="0"]').click();
    await s.page.locator('[data-act="check"]').click();
    await s.page.waitForTimeout(700);
    const keys1 = await s.page.evaluate(() => Object.keys(localStorage).filter((k) => /hw2_outbox_|hw_done_|hw_ck_/.test(k)));
    await s.page.reload({ waitUntil: 'domcontentloaded' });
    await s.page.waitForSelector('[data-act="preview-bar"]', { timeout: 8000 });
    const keys2 = await s.page.evaluate(() => Object.keys(localStorage).filter((k) => /hw2_outbox_|hw_done_|hw_ck_/.test(k)));
    const pvWrites = writeActions();
    report('preview answer submit reload writes nothing', writes.length === before && pvWrites.length === 0 && keys1.length === 0 && keys2.length === 0 && google.length === 0, 'writes=' + pvWrites.join(',') + ' keys=' + keys2.join(',') + ' google=' + google.length + ' err=' + s.errors.slice(0, 2).join(' | '));
    await s.context.close();
  }

  resetLog();
  failStep = false;
  {
    const s = await contextFor(browser);
    await s.page.goto(ORIGIN + '/student.html?k=k-design-rec', { waitUntil: 'domcontentloaded' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 8000 });
    await s.page.evaluate(() => window.KWD_APP.goTask('t_rec'));
    await s.page.waitForSelector('[data-act="no-mic"] input[type="file"], [data-act="rec"]', { timeout: 8000 });
    const file = s.page.locator('input[type="file"]');
    if (await file.count()) await file.setInputFiles('/tmp/tiny-design.wav');
    await s.page.waitForSelector('[data-act="my-rec"], [data-act="done"]', { timeout: 8000 });
    const clicks = await s.page.evaluate(() => {
      const b = document.querySelector('[data-act="done"]');
      if (!b) return 'no-button';
      b.disabled = false;
      b.click(); b.click();
      return 'clicked';
    });
    const SENT = '[data-act="waiting"], [data-act="sent-pop"]';   // CLEAN: the "Sent" line is now a popup that goes away after 2 s
    await s.page.waitForSelector(SENT, { timeout: 8000 });
    const sent = await s.page.locator(SENT).count();
    const kept = await s.page.locator('[data-act="kept-rec"]').count();
    const steps = writeActions().filter((a) => a === 'student.step' || a === 'student.steps');
    report('submit keeps the recording and does not double send', clicks === 'clicked' && kept > 0 && sent > 0 && steps.length === 1, 'clicks=' + clicks + ' kept=' + kept + ' sent=' + sent + ' steps=' + steps.length + ' err=' + s.errors.slice(0, 2).join(' | '));
    await s.context.close();
  }

  resetLog();
  failStep = true;
  {
    const s = await contextFor(browser);
    await s.page.goto(ORIGIN + '/student.html?k=k-design-fail', { waitUntil: 'domcontentloaded' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 8000 });
    await s.page.evaluate(() => window.KWD_APP.goTask('t_rec'));
    await s.page.waitForSelector('input[type="file"]', { timeout: 8000 });
    await s.page.locator('input[type="file"]').setInputFiles('/tmp/tiny-design.wav');
    await s.page.waitForSelector('[data-act="done"]', { timeout: 8000 });
    await s.page.evaluate(() => { const b = document.querySelector('[data-act="done"]'); b.disabled = false; b.click(); });
    await s.page.waitForSelector('[data-act="send-failed"]', { timeout: 8000 });
    const kept = await s.page.locator('[data-act="kept-rec"]').count();
    const q = await s.page.locator('[data-act="kept-q"]').innerText();
    const msg = await s.page.locator('[data-act="send-failed"]').innerText();
    report('failed submit keeps the answer and a fix', kept > 0 && /hello/i.test(q) && /not sent|다시 보내기|Send again/i.test(msg), q + ' | ' + msg.slice(0, 120));
    await s.context.close();
  }
  failStep = false;

  resetLog();
  {
    const s = await contextFor(browser);
    await s.page.goto(ORIGIN + '/student.html?k=k-design-ui', { waitUntil: 'domcontentloaded' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 8000 });
    await s.page.evaluate(() => window.KWD_APP.goTask('t_diag'));
    await s.page.waitForSelector('[data-act="diag-advance"]', { timeout: 8000 });
    const note = await s.page.locator('[data-act="diag-advance"]').innerText();
    report('quick check says tap to continue', /Tap an answer/.test(note), note);
    await s.page.evaluate(() => window.KWD_APP.goTask('t_hand'));
    await s.page.waitForSelector('[data-act="undo"]', { state: 'attached', timeout: 8000 });
    const label = await s.page.locator('[data-act="done"]').innerText();
    const more = s.page.locator('[data-act="pad-more"]');
    const moreHidden = (await more.count()) ? await more.getAttribute('hidden') : 'gone';   // CLEAN: no "More" at all, the ways are icon buttons
    const undo = await s.page.locator('[data-act="undo"]').count();
    report('handwriting folds extra tools', /Submit answer|^Next$/.test(label.trim()) && moreHidden !== null && undo > 0, 'label=' + label + ' hidden=' + moreHidden);
    await s.context.close();
  }

  resetLog();
  swVer = 'v102';
  {
    const s = await contextFor(browser, { sw: true });
    const key = 'k-sw-keep';
    await s.page.goto(ORIGIN + '/student.html?k=' + key, { waitUntil: 'domcontentloaded' });
    await s.page.waitForSelector('[data-act="hero"]', { timeout: 8000 });
    await s.page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 });
    const outKey = 'hw2_outbox_s_' + key;
    const ckKey = 'hw_ck_' + key + '_' + DATE;
    await s.page.evaluate(({ outKey, ckKey }) => {
      localStorage.setItem(outKey, JSON.stringify([{ action: 'student.step', payload: { client_id: 'cid-keep-1', answer: { text: 'unsent' } }, tries: 0 }]));
      localStorage.setItem(ckKey, JSON.stringify({ step: 're', i: 1, reIdx: ['w1'], reAt: 0, reOrd: { w1: [1, 0, 2, 3] }, cards: [], gram: [] }));
    }, { outKey, ckKey });
    swVer = 'v111';
    await s.page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg.update();
    });
    await s.page.waitForTimeout(1500);
    await s.page.reload({ waitUntil: 'domcontentloaded' });
    await s.page.waitForFunction(() => navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL, null, { timeout: 20000 });
    const kept = await s.page.evaluate(({ outKey, ckKey }) => ({
      out: localStorage.getItem(outKey),
      ck: localStorage.getItem(ckKey)
    }), { outKey, ckKey });
    const ver = await s.page.evaluate(async () => {
      const rs = await caches.keys();
      return rs.filter((n) => n.indexOf('kwd-shell-') === 0);
    });
    report('sw update keeps unsent answer and check', kept.out && kept.out.indexOf('cid-keep-1') >= 0 && kept.ck && kept.ck.indexOf('reOrd') >= 0 && ver.some((n) => n.indexOf('kwd-shell-v111.') === 0), 'caches=' + ver.join(',') + ' google=' + google.length);
    await s.context.close();
  }

  report('no real google host', google.length === 0, String(google.length));
} finally {
  await browser.close();
  server.close();
}

const failed = results.filter((r) => !r.ok);
console.log('\n' + (results.length - failed.length) + '/' + results.length + ' passed');
if (failed.length) process.exit(1);
