/* Spacing scale check: margin / padding / gap px values should be 0, 4, 8, 16, 24, 32 or 48.
   node tests/spacing-scale.mjs      No browser, no network.
   Left on purpose (tied to a fixed element size or to text flow): see ALLOW. A new off-scale value fails the check. */
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FILES = ['app.css', 'student-v2.css', 'teacher-view.css'];
const SCALE = [0, 4, 8, 16, 24, 32, 48];
const PROP = /^(?:margin|padding)(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?$|^(?:row-|column-|grid-)?gap$/;
const ALLOW = {   // file -> { px: how many }
  'app.css': { 1: 2, 28: 1, 56: 1, 60: 1, 80: 2, 96: 2, 100: 1 },   // inline word padding 1px · -28 = half of a 56 wheel · room for fixed bars and icons
  'student-v2.css': { 56: 1 },
  'teacher-view.css': {}
};

function tokens(v) {
  const out = []; let d = 0, cur = '';
  for (const ch of v) { if (ch === '(') d++; if (ch === ')') d--; if (/\s/.test(ch) && d === 0) { if (cur) out.push(cur); cur = ''; } else cur += ch; }
  if (cur) out.push(cur);
  return out;
}

let bad = 0;
for (const f of FILES) {
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const re = /(^|[;{\s])((?:margin|padding|gap|row-gap|column-gap|grid-gap)[a-z-]*)\s*:\s*([^;{}]+)/g;
  let m, total = 0, on = 0; const off = {};
  while ((m = re.exec(text))) {
    if (!PROP.test(m[2])) continue;
    for (const t of tokens(m[3].replace('!important', '').trim())) {
      const n = /^(-?\d*\.?\d+)(px)?$/.exec(t);
      if (!n || (!n[2] && +n[1] !== 0)) continue;
      total++;
      const a = Math.abs(+n[1]);
      if (SCALE.includes(a)) on++; else off[a] = (off[a] || 0) + 1;
    }
  }
  const extra = Object.keys(off).filter((k) => off[k] > ((ALLOW[f] || {})[k] || 0));
  if (extra.length) bad++;
  console.log((extra.length ? 'FAIL' : 'PASS') + '  ' + f + '  ' + on + '/' + total + ' = ' + (100 * on / total).toFixed(1) + '%' +
    (extra.length ? '  new off-scale: ' + extra.map((k) => k + 'px x' + off[k]).join(', ') : ''));
}
process.exit(bad ? 1 : 0);
