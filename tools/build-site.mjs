/* 배포용 사이트 만들기: 저장소 파일을 그대로 복사하되, 화면 코드(.js·.css)에서 주석과 빈칸만 뺀다.
 *
 * 왜: 화면 파일의 압축 크기 가운데 약 3분의 1이 주석이다(느린 망의 첫 방문에서 받는 양 123KB → 약 84KB).
 *     저장소의 파일은 주석이 있는 그대로 두고(고치는 곳은 전과 같음), 내보낼 때만 뺀다.
 *
 * 안전 장치:
 *  - JS: 글자(토큰)는 한 자도 바꾸지 않고 사이의 주석·빈칸만 뺀다. 뺀 뒤 원본과 문법 나무(AST)가 완전히 같은지 대조하고,
 *        다르거나 읽다 오류가 나면 그 파일은 원본 그대로 내보낸다.
 *  - CSS: 문자열 밖의 주석을 빼고, 빈칸은 { } ; 옆과 줄 처음·끝에서만 뺀다(나머지는 한 칸으로). 뺀 뒤 "빈칸·주석을 모두 뺀 글"이
 *        원본과 같은지 대조하고, 다르면 원본 그대로 내보낸다.
 *  - 그대로 두는 파일: 서비스 워커(sw.js·sw-teacher.js — 바이트가 달라지면 브라우저가 새 판으로 봄), config.js(다른 도구가 글자로 읽음),
 *    HTML, 자료(.json), tests/ 와 그 밖의 모든 것.
 *  - 이 도구가 통째로 실패해도 배포는 막지 않게 워크플로가 원본 복사로 넘어간다(.github/workflows/pages.yml).
 *
 * 쓰기:  node tools/build-site.mjs <내보낼 폴더> [--check]
 *        --check = 원본 그대로 나간 파일이 하나라도 있으면 실패(끝 코드 1). PR 확인용.
 * 필요: node 18+, tools/ 에서 npm ci (acorn 하나: JS 를 읽는 데만 씀. 학생 화면에는 들어가지 않음) */
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import * as acorn from 'acorn';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEEP_AS_IS = ['sw.js', 'sw-teacher.js', 'config.js'];
/** 줄일 파일: 저장소 맨 위의 .js·.css (폴더 안의 것·위 목록은 그대로) */
export const shrinks = (rel) => rel.indexOf('/') < 0 && /\.(js|css)$/.test(rel) && KEEP_AS_IS.indexOf(rel) < 0;
/** 내보내지 않는 것: 저장소 설정·이 도구 */
const skips = (rel) => rel.indexOf('.github/') === 0 || rel.indexOf('tools/') === 0;

const PARSE = { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true };
const tree = (code) => JSON.stringify(acorn.parse(code, PARSE), (k, v) => (k === 'start' || k === 'end' || k === 'loc' || k === 'range' ? undefined : typeof v === 'bigint' ? String(v) : v instanceof RegExp ? String(v) : v));
const isWord = (c) => /[A-Za-z0-9_$\\]/.test(c) || c > '\x7f';
const isOp = (c) => '+-*/%<>=!&|^?:~.#@'.indexOf(c) >= 0;

/** JS: 토큰 글자는 그대로, 사이의 주석·빈칸만 뺌. 줄바꿈은 하나도 빼지 않음 →
 *  줄 번호가 저장소 파일과 같고(오류 기록의 'ui.js:1210' 이 그대로 그 줄), 세미콜론 자동 넣기도 달라질 수 없음. */
export function shrinkJs(src) {
  const toks = [];
  acorn.parse(src, Object.assign({ onToken: toks }, PARSE));
  const lines = (gap) => (gap.match(/\r\n|[\n\r\u2028\u2029]/g) || []).length;
  let out = '', prevEnd = 0, prevText = '';
  for (const t of toks) {
    if (t.type.label === 'eof') break;
    const text = src.slice(t.start, t.end), gap = src.slice(prevEnd, t.start), nl = lines(gap);
    if (nl) out += '\n'.repeat(nl);
    else if (prevText && gap) {
      const a = prevText[prevText.length - 1], b = text[0];
      if ((isWord(a) && isWord(b)) || (isOp(a) && isOp(b)) || (/[0-9]/.test(a) && b === '.') || (a === '.' && /[0-9]/.test(b))) out += ' ';
    }
    out += text; prevEnd = t.end; prevText = text;
  }
  if (tree(out) !== tree(src)) throw new Error('syntax tree differs');
  return out + '\n';
}

/** CSS: 문자열·url() 밖의 주석을 빼고, 빈칸은 한 칸으로. { } ; 옆과 처음·끝의 빈칸은 뺌.
 *  주석이 두 글자 사이에 빈칸 없이 끼어 있으면(a/* *\/b) 뜻이 달라질 수 있어 손대지 않음(그 파일은 원본 그대로).
 *  빈 값 '--x: ;' 의 빈칸은 남김(옛 브라우저는 '--x:;' 를 틀린 값으로 봄). */
export function shrinkCss(src) {
  let out = '', i = 0;
  const n = src.length, push = (s) => { out += s; };
  const space = () => { if (out && !/[\s{};]$/.test(out)) out += ' '; };
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2); if (e < 0) throw new Error('open comment');
      const before = out ? out[out.length - 1] : ' ', after = e + 2 < n ? src[e + 2] : ' ';
      if (!/[\s{};]/.test(before) && !/[\s{};]/.test(after)) throw new Error('comment between two tokens');
      i = e + 2; continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c) { if (src[j] === '\\') j++; if (src[j] === '\n') throw new Error('open string'); j++; }
      if (j >= n) throw new Error('open string');
      push(src.slice(i, j + 1)); i = j + 1; continue;
    }
    if (/\s/.test(c)) { space(); i++; continue; }
    if (c === '{' || c === '}' || c === ';') { if (!/: $/.test(out)) out = out.replace(/ $/, ''); push(c); i++; continue; }
    if (/^url\(/i.test(src.slice(i, i + 4)) && !/^url\(\s*["']/i.test(src.slice(i, i + 12))) {   // 따옴표 없는 url(...) 은 통째로
      const e = src.indexOf(')', i); if (e < 0) throw new Error('open url'); push(src.slice(i, e + 1)); i = e + 1; continue;
    }
    push(c); i++;
  }
  out = out.trim();
  const bare = (s) => stripCssComments(s).replace(/\s+/g, '');
  if (bare(out) !== bare(src)) throw new Error('text differs');
  return out + '\n';
}
/** 대조용: 문자열 밖의 주석만 뺀 글 (위 함수와 따로 짠 것) */
function stripCssComments(s) {
  return s.replace(/("(?:[^"\\\n]|\\[\s\S])*"|'(?:[^'\\\n]|\\[\s\S])*')|\/\*[\s\S]*?\*\//g, (m, str) => str || '');
}

const gz = (buf) => zlib.gzipSync(buf, { level: 9 }).length;

/** 저장소(root)의 추적 파일을 out 으로. → [{ file, before, after, gzBefore, gzAfter, kept: 이유 | null }] */
export function build(out, root) {
  const from = root || ROOT;
  let files;
  try { files = execFileSync('git', ['ls-files', '-z'], { cwd: from, maxBuffer: 64 << 20 }).toString('utf8').split('\0').filter(Boolean); }
  catch (e) { files = walk(from, ''); }
  const rows = [];
  for (const rel of files) {
    if (skips(rel)) continue;
    const src = path.join(from, rel), dst = path.join(out, rel);
    if (!fs.existsSync(src) || !fs.statSync(src).isFile()) continue;
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    const buf = fs.readFileSync(src);
    if (!shrinks(rel)) { fs.writeFileSync(dst, buf); continue; }
    const row = { file: rel, before: buf.length, after: buf.length, gzBefore: gz(buf), gzAfter: 0, kept: null };
    let res = buf;
    try {
      const text = buf.toString('utf8');
      if (Buffer.from(text, 'utf8').compare(buf) !== 0) throw new Error('not utf-8');
      const small = Buffer.from(/\.css$/.test(rel) ? shrinkCss(text) : shrinkJs(text), 'utf8');
      if (small.length < buf.length) res = small; else row.kept = 'not smaller';
    } catch (e) { row.kept = String((e && e.message) || e).slice(0, 120); }
    fs.writeFileSync(dst, res);
    row.after = res.length; row.gzAfter = gz(res);
    rows.push(row);
  }
  return rows;
}
function walk(root, rel) {
  let out = [];
  for (const d of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
    if (d.name === '.git' || d.name === 'node_modules') continue;
    const r = rel ? rel + '/' + d.name : d.name;
    if (d.isDirectory()) out = out.concat(walk(root, r)); else if (d.isFile()) out.push(r);
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), check = args.indexOf('--check') >= 0, out = args.filter((a) => a.indexOf('--') !== 0)[0];
  if (!out) { console.error('usage: node tools/build-site.mjs <out-dir> [--check]'); process.exit(2); }
  const abs = path.resolve(out);
  if (abs === ROOT || ROOT.indexOf(abs + path.sep) === 0) { console.error('out-dir must not be the repository itself'); process.exit(2); }
  fs.mkdirSync(abs, { recursive: true });
  const rows = build(abs);
  const kb = (x) => (x / 1024).toFixed(1).padStart(7);
  console.log('file'.padEnd(24) + ' gzip KB before   after   saved');
  let a = 0, b = 0;
  rows.forEach((r) => { a += r.gzBefore; b += r.gzAfter; console.log(r.file.padEnd(24) + '        ' + kb(r.gzBefore) + ' ' + kb(r.gzAfter) + ' ' + String(Math.round(100 * (1 - r.gzAfter / r.gzBefore))).padStart(5) + '%' + (r.kept ? '   KEPT AS IS: ' + r.kept : '')); });
  console.log('total'.padEnd(24) + '        ' + kb(a) + ' ' + kb(b) + ' ' + String(Math.round(100 * (1 - b / a))).padStart(5) + '%');
  const kept = rows.filter((r) => r.kept);
  if (kept.length) console.log(kept.length + ' file(s) kept as is: ' + kept.map((r) => r.file).join(', '));
  if (check && kept.length) process.exit(1);
}
