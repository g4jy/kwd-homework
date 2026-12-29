/* The published site is the repository with comments and spare whitespace taken out of the screen code (tools/build-site.mjs).
   This checks that what is published is the same program as what is in the repository, only smaller:
   every script has the same syntax tree and line numbers, every stylesheet gives the browser the same rules,
   files that must not change are byte for byte the same, and the student screen built this way works end to end.
   Serves the built folder itself with a local mock API (config.js is served with the API address swapped to this server).
   No request can leave this machine: every host name but 127.0.0.1 fails to resolve. Fake key only.
   cd tools && npm ci && cd .. && node tests/built-site.mjs
   Needs playwright (or playwright-core + CHROME=/path/to/chrome). */
import http from 'http';
import fs from 'fs';
import os from 'os';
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
let tool;
try { tool = await import(path.join(ROOT, 'tools', 'build-site.mjs')); }
catch (e) { console.error('cannot load tools/build-site.mjs — run "npm ci" in tools/ first\n' + e.message); process.exit(2); }
const acorn = await import(path.join(ROOT, 'tools', 'node_modules', 'acorn', 'dist', 'acorn.mjs'));

const SITE = fs.mkdtempSync(path.join(os.tmpdir(), 'kwd-built-'));
const rows = tool.build(SITE, ROOT);
const KEY = 'k-test-built';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const READS = ['student.today', 'student.ver', 'student.history', 'student.progress', 'student.lessons', 'student.hub', 'teacher.preview', 'ping', 'student.client_log', 'student.open', 'student.device'];
const gz = (f) => zlib.gzipSync(fs.readFileSync(f), { level: 9 }).length;
const read = (dir, f) => fs.readFileSync(path.join(dir, f), 'utf8');

const results = [];
function report(name, ok, detail) {
  results.push({ name, ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  ' + detail : ''));
}

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const task = (id, a, b) => ({ task_id: id, type: 'grammar', group: 'sentence', status: 'todo', est: 2, title: id, instruction: 'pick one', options: [a, b], steps: [{ step_id: 's_' + id, kind: 'choice', label_en: 'Choose' }] });
const data = {
  ver: 'ver-built', schedule_mode: 'daily', orphan_ok: 1, streak: 2,
  student: { student_id: 'st_test', consent_at: '2020-01-01T00:00:00.000Z', tz: 'Asia/Seoul', level: 'L3', name: 'Test', allow_type: true, daily_min: 15 },
  day: { dayset_id: 'ds_' + today, local_date: today, ratio: 0, tasks: [task('t_choice', '가요', '가요?'), task('t_choice2', '와요', '와요?')] }
};
let ORIGIN = '', steps = [], served = {}, missing = [], serveFrom = SITE;   // serveFrom: SITE = published files, ROOT = repository files (how the site is served today)
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }); return res.end(); }
  if (p === '/mock-api') {
    let body = ''; req.on('data', (c) => { body += c; }); req.on('end', () => {
      let j = {}; try { j = JSON.parse(body || '{}'); } catch (e) { /* none */ }
      const action = j.action || '';
      if (action === 'student.step') steps.push(j);
      if (action === 'student.steps') (j.items || []).forEach((it) => steps.push(it));
      const d = action === 'student.ver' ? { v: 'ver-built', orphan_ok: 1 } : action === 'student.today' ? data
        : action === 'student.step' ? { step: { grade_status: 'pending', feedback: [], auto: null }, card: { status: 'doing' } } : {};
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify({ ok: true, data: d }));
    });
    return;
  }
  if (p === '/blank.html') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><title>blank</title>'); }
  const file = path.join(serveFrom, p === '/' ? 'index.html' : p);
  if (!file.startsWith(serveFrom) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    if (!/\/[0-9a-f]{32}\.json$/.test(p)) missing.push(p);   // the fake key has no snapshot file: that 404 is expected
    res.writeHead(404); return res.end('no');
  }
  let buf = fs.readFileSync(file);
  if (p === '/config.js') {   // never a real host
    const txt = buf.toString('utf8').replace(/https:\/\/script\.google\.com\/[^']*/g, ORIGIN + '/mock-api');
    if (/https:\/\/script\.google/.test(txt)) throw new Error('config still has a real host');
    buf = Buffer.from(txt);
  }
  served[p.replace(/^\//, '')] = (served[p.replace(/^\//, '')] || 0) + 1;
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(buf);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
ORIGIN = 'http://127.0.0.1:' + server.address().port;

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
try {
  // 1: every script and stylesheet at the top of the repository was made smaller; none fell back to the original
  {
    const kept = rows.filter((r) => r.kept && r.kept !== 'not smaller');
    const all = fs.readdirSync(ROOT).filter((f) => tool.shrinks(f));
    report('1 every screen script and stylesheet is processed, none falls back to the original', rows.length === all.length && kept.length === 0 && rows.length >= 20,
      rows.length + ' files' + (kept.length ? ', fell back: ' + kept.map((r) => r.file + ' (' + r.kept + ')').join(', ') : ''));
  }

  // 2: scripts: same syntax tree, same tokens, same number of lines, no comment left
  {
    const P = { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true };
    const strip = (k, v) => (k === 'start' || k === 'end' || k === 'loc' || k === 'range' ? undefined : typeof v === 'bigint' ? String(v) : v instanceof RegExp ? String(v) : v);
    const bad = [];
    let lines = 0;
    for (const r of rows.filter((x) => /\.js$/.test(x.file))) {
      const a = read(ROOT, r.file), b = read(SITE, r.file);
      const ta = [], tb = [], ca = [], cb = [];
      const A = acorn.parse(a, Object.assign({ onToken: ta, onComment: ca }, P)), B = acorn.parse(b, Object.assign({ onToken: tb, onComment: cb }, P));
      const tok = (src, ts) => ts.map((t) => src.slice(t.start, t.end)).join('\u0001');
      const lineOf = (src, ts) => { let n = 1, at = 0; return ts.map((t) => { for (; at < t.start; at++) if (src[at] === '\n') n++; return n; }).join(','); };
      if (JSON.stringify(A, strip) !== JSON.stringify(B, strip)) bad.push(r.file + ': tree');
      else if (tok(a, ta) !== tok(b, tb)) bad.push(r.file + ': tokens');
      else if (lineOf(a, ta) !== lineOf(b, tb)) bad.push(r.file + ': line numbers');
      else if (cb.length) bad.push(r.file + ': ' + cb.length + ' comments left');
      lines += a.split('\n').length;
    }
    report('2 scripts: same syntax tree, same tokens, every token on the same line number, no comment left', bad.length === 0, bad.length ? bad.join('; ') : lines + ' lines compared');
  }

  // 3: stylesheets: the browser reads the same rules from the published file as from the repository file
  {
    const page = await browser.newPage();
    await page.goto(ORIGIN + '/blank.html');
    const bad = [];
    let n = 0;
    for (const r of rows.filter((x) => /\.css$/.test(x.file))) {
      const out = await page.evaluate(([a, b]) => {
        const rules = (text) => { const s = new CSSStyleSheet(); s.replaceSync(text); return Array.from(s.cssRules).map((x) => x.cssText); };
        const x = rules(a), y = rules(b);
        let i = 0; while (i < x.length && x[i] === y[i]) i++;
        return { n: x.length, same: x.length === y.length && i === x.length, at: i < x.length ? String(x[i]).slice(0, 120) + ' ≠ ' + String(y[i]).slice(0, 120) : '' };
      }, [read(ROOT, r.file), read(SITE, r.file)]);
      n += out.n;
      if (!out.same || !out.n) bad.push(r.file + ': ' + out.at);
    }
    await page.close();
    report('3 stylesheets: the browser reads exactly the same rules', bad.length === 0 && n > 500, bad.length ? bad.join('; ') : n + ' rules compared');
  }

  // 4: files that must not change are byte for byte the same; nothing is missing
  {
    const same = (f) => fs.readFileSync(path.join(ROOT, f)).equals(fs.readFileSync(path.join(SITE, f)));
    const fixed = ['sw.js', 'sw-teacher.js', 'config.js', 'student.html', 'student2.html', 'me.html', 'check.html', 'teacher.html', 'index.html', 'manifest.webmanifest', 'prefs/ui.json', 'vendor/perfect-freehand.js', '.nojekyll'].filter((f) => fs.existsSync(path.join(ROOT, f)));
    const diff = fixed.filter((f) => !fs.existsSync(path.join(SITE, f)) || !same(f));
    const snaps = fs.readdirSync(path.join(ROOT, 'snap')), snapDiff = snaps.filter((f) => !fs.existsSync(path.join(SITE, 'snap', f)) || !same('snap/' + f));
    const extra = ['.github', 'tools'].filter((d) => fs.existsSync(path.join(SITE, d)));
    report('4 service workers, config.js, pages and data files are byte for byte the same; the tool and repo settings are not published', diff.length === 0 && snapDiff.length === 0 && extra.length === 0 && fixed.length >= 10,
      fixed.length + ' files + ' + snaps.length + ' snapshot files' + (diff.length ? ', changed: ' + diff.join() : '') + (extra.length ? ', published: ' + extra.join() : ''));
  }

  // 5: how much less the student downloads (gzip, as the host sends it)
  {
    const first = ['student.html', 'app.css', 'kwd-tokens.css', 'student-v2.css', 'config.js', 'ui.js', 'student.js', 'student-v2.js', 'student-boot.js'];
    const taskFiles = ['hangul.js', 'pron.js', 'ui-draw.js', 'student-task.js', 'student-v2-task.js'];
    const sum = (dir, fs_) => fs_.reduce((n, f) => n + gz(path.join(dir, f)), 0);
    const a1 = sum(ROOT, first), b1 = sum(SITE, first), a2 = sum(ROOT, taskFiles), b2 = sum(SITE, taskFiles);
    const kb = (x) => (x / 1024).toFixed(1) + ' KB';
    report('5 first screen and question screen: at least a quarter less to download', b1 < a1 * 0.75 && b2 < a2 * 0.75,
      'first screen ' + kb(a1) + ' → ' + kb(b1) + ' (-' + Math.round(100 * (1 - b1 / a1)) + '%), question screen ' + kb(a2) + ' → ' + kb(b2) + ' (-' + Math.round(100 * (1 - b2 / a2)) + '%)');
  }

  // 6: the student screen from the published files works: list, open a question, answer, one answer sent; service worker installs
  {
    const context = await browser.newContext({
      serviceWorkers: 'allow', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      userAgent: 'Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
    });
    await context.addInitScript(() => { try { if (!localStorage.getItem('hw_hello')) localStorage.setItem('hw_hello', JSON.stringify('2026-10-31')); } catch (e) { /* none */ } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/status of 404/.test(m.text())) errors.push('console: ' + m.text()); });   // 404s are counted by the server below
    steps = []; served = {}; missing = [];
    await page.goto(ORIGIN + '/student.html?k=' + KEY, { waitUntil: 'load' });
    const list = await page.waitForSelector('[data-act="continue"]', { state: 'visible', timeout: 15000 }).then(() => true, () => false);
    const ready = await page.waitForFunction(() => window.UI && window.UI.taskReady === true, null, { timeout: 8000 }).then(() => true, () => false);
    await page.locator('[data-act="continue"]').tap();
    const opened = await page.waitForSelector('[data-act="step-stage"] button.opt', { state: 'visible', timeout: 10000 }).then(() => true, () => false);
    await page.locator('[data-act="step-stage"] button.opt', { hasText: '가요?' }).first().tap();
    await page.waitForTimeout(600);
    await page.locator('[data-act="check"]').tap();
    const sent = await page.waitForFunction(() => true, null, { timeout: 100 }).then(async () => { for (let i = 0; i < 50 && steps.length < 1; i++) await page.waitForTimeout(100); return steps.length; });
    const sw = await page.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !!(r && r.active)).then((a) => a && caches.keys().then((k) => k.some((n) => n.indexOf('kwd-shell-') === 0))), null, { timeout: 30000, polling: 200 }).then(() => true, () => false);
    const small = ['ui.js', 'student.js', 'student-v2.js', 'student-task.js'].every((f) => served[f] >= 1 && !/\/\*|^\s*\/\//m.test(read(SITE, f).slice(0, 400)));
    report('6 student screen from the published files: list, question opens, answer sent once, no error', list && ready && opened && sent === 1 && steps[0].task_id === 't_choice' && errors.length === 0 && missing.length === 0 && small,
      'list=' + list + ' question files ready=' + ready + ' opened=' + opened + ' answers sent=' + sent + ' ' + errors.slice(0, 2).join(' | ') + (missing.length ? ' missing: ' + missing.join() : ''));
    report('6 the service worker installs from the published files', sw, '');
    // reload: now served by the service worker from its saved copy
    steps = [];
    await page.reload({ waitUntil: 'load' });
    const again = await page.waitForSelector('[data-act="continue"], [data-act="step-stage"], .v2-list, [data-act="task"]', { state: 'visible', timeout: 15000 }).then(() => true, () => false);
    report('6 reopening (files now come from the service worker): the screen draws, no error', again && errors.length === 0 && missing.length === 0, errors.slice(0, 2).join(' | ') + (missing.length ? ' missing: ' + missing.join() : ''));
    await context.close();
  }

  // 7: the day the site switches: a phone whose service worker saved today's (repository) files gets the published files → no mix of the two, still works
  {
    const context = await browser.newContext({
      serviceWorkers: 'allow', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      userAgent: 'Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
    });
    await context.addInitScript(() => { try { if (!localStorage.getItem('hw_hello')) localStorage.setItem('hw_hello', JSON.stringify('2026-10-31')); } catch (e) { /* none */ } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    const bundles = () => page.evaluate(() => caches.keys().then((k) => k.filter((n) => n.indexOf('kwd-shell-') === 0)));
    /* which files the page is running: 'repo' = with comments, 'published' = without (asked through the service worker like the page does) */
    const kind = () => page.evaluate(async (names) => {
      const out = {};
      for (const f of names) { const t = await (await fetch(f)).text(); out[f] = t.length; }
      return out;
    }, ['ui.js', 'student.js', 'student-v2.js', 'app.css']);
    const sizes = (dir) => { const o = {}; ['ui.js', 'student.js', 'student-v2.js', 'app.css'].forEach((f) => { o[f] = read(dir, f).length; }); return JSON.stringify(o); };
    serveFrom = ROOT; missing = [];
    await page.goto(ORIGIN + '/student.html?k=' + KEY, { waitUntil: 'load' });
    await page.waitForSelector('[data-act="continue"]', { state: 'visible', timeout: 15000 });
    await page.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !!(r && r.active && navigator.serviceWorker.controller)).then((a) => a && caches.keys().then((k) => k.some((n) => n.indexOf('kwd-shell-') === 0))), null, { timeout: 30000, polling: 200 });
    await page.reload({ waitUntil: 'load' });
    const before = JSON.stringify(await kind()) === sizes(ROOT);
    await page.waitForTimeout(11000);          // the worker looks for new files at most every 10 s
    serveFrom = SITE;                          // the switch
    await page.reload({ waitUntil: 'load' });  // this opening still runs the saved files; the worker fetches the new set behind it
    const mid = JSON.stringify(await kind());
    let two = false;
    for (let i = 0; i < 100 && !two; i++) { two = (await bundles()).length >= 2; if (!two) await page.waitForTimeout(200); }
    await page.reload({ waitUntil: 'load' });  // next opening: the new set, all at once
    const list = await page.waitForSelector('[data-act="continue"]', { state: 'visible', timeout: 15000 }).then(() => true, () => false);
    const after = JSON.stringify(await kind());
    const ready = await page.waitForFunction(() => window.UI && window.UI.taskReady === true, null, { timeout: 8000 }).then(() => true, () => false);
    report('7 switch day: the opening right after the switch still runs one complete set (the saved one)', before && mid === sizes(ROOT), 'saved set=' + before + ' after switch=' + (mid === sizes(ROOT) ? 'saved set' : mid === sizes(SITE) ? 'published set' : 'MIXED ' + mid));
    report('7 switch day: the next opening runs the published set, complete, and works', two && after === sizes(SITE) && list && ready && errors.length === 0 && missing.length === 0,
      'new set saved=' + two + ' now=' + (after === sizes(SITE) ? 'published set' : after === sizes(ROOT) ? 'saved set' : 'MIXED ' + after) + ' list=' + list + ' ' + errors.slice(0, 2).join(' | ') + (missing.length ? ' missing: ' + missing.join() : ''));
    serveFrom = SITE;
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
  fs.rmSync(SITE, { recursive: true, force: true });
}
const bad = results.filter((r) => !r.ok);
console.log('\n' + (results.length - bad.length) + '/' + results.length + ' passed');
process.exit(bad.length ? 1 : 0);
