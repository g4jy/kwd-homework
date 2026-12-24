/* small3.js — 12/24 지금 앱의 작은 것 셋 (선생님 12/24 "일단 추천대로"). student-v2.js 다음, student-boot.js 앞에 읽음. 허브(me.html)도 읽음.
 * ① 공부 알림  ② 어제 고친 말 하나  ③ 쉬다 온 날의 짧은 한 벌
 * 스위치 둘(처음 값은 둘 다 꺼짐 = 이 파일은 아무것도 하지 않음 = 옛 화면 그대로):
 *   (가) config.js 의 SMALL3: 'fixed,short' 가운데 켤 것. 서버를 다시 올리지 않아도 됨. ①은 여기서 못 켬(서버가 있어야 함)
 *   (나) 서버: student.today 의 small3 칸(서버 속성 SMALL3, admin.small3). 있으면 (가)보다 먼저. ①②③ 모두
 * 되돌리기: 켠 쪽을 비움 · 또는 이 파일을 부르는 줄을 지움.
 * 기록: 새로 쓰는 서버 값은 알림 켜기·끄기(student.push_sub, student.remind_set)뿐. 답은 모두 옛 길(student.step) 그대로.
 * 이 기기에만 두는 값: hw_s3_<키> = {plan 오늘의 짧은 한 벌, from 돌아온 날, fix 오늘 보일 고친 말, seen 이미 보인 것, last 마지막으로 답한 날, chk 그것을 서버로 확인한 날, ask 알림을 물었는지, rem 방금 바꾼 알림 값} */
(function () {
  'use strict';
  var U = window.UI; if (!U) return;
  var BUDGET = 5, CARD_MIN = 3, SHORT_ENOUGH = 7, HIDE_DAYS = 14;
  var S3 = window.KWD_S3 = {};

  /* ---------- 저장 ---------- */
  function nm(k) { return 'hw_s3_' + String(k || '').slice(0, 80); }
  function get(k) { return U.store.get(nm(k), null) || {}; }
  function put(k, o) { if (!U.PREVIEW) U.store.set(nm(k), o); }
  function addDays(ymd, n) { var d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function todayOf(d) { return U.todayIn(d && d.student && d.student.tz); }
  function finished(t) { return t.status === 'sent' || t.status === 'done' || t.status === 'skipped'; }
  function nSub(t) { return (t.steps || []).filter(function (s) { return s.sub; }).length; }

  /* ---------- 켜짐 ---------- */
  function mix(s) { var h = 2166136261; s = 's3:' + s; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }   // 뺄 학생의 번호를 공개 파일에 그대로 적지 않으려고 섞음
  S3._mix = mix;
  function on(d) {
    if (!d || !d.student) return {}; if (d.small3) return d.small3;
    var c = window.HW_CONFIG || {}, l = String(c.SMALL3 || '').split(',').map(function (x) { return x.trim(); }); if ((c.SMALL3_SKIP || []).indexOf(mix(d.student.student_id)) >= 0) return {};
    var o = {}; if (l.indexOf('fixed') >= 0) o.fixed = 1; if (l.indexOf('short') >= 0) { o.short = 1; o.local = 1; } return o;
  }

  /* ---------- ③ 쉬다 온 날 ---------- */
  /** 오늘이 쉬다 온 날인가: 서버가 준 날짜(back_on)부터. 이 기기에서 요 이틀 안에 답했으면 저장본이 낡은 것이라 아님 */
  function isBack(k, d) {
    var s = on(d); if (!s.short) return false;
    var t = todayOf(d), last = get(k).last; if (last && last > addDays(t, -3)) return false;
    if (!s.local) return !!s.back_on && t >= s.back_on;
    if (((d.day || {}).tasks || []).some(function (x) { return (x.steps || []).some(function (y) { return y.sub && dayOf(y.sub.submitted_at, d) > addDays(t, -3); }); })) return false;
    // 서버 칸이 없을 때: 지금 서버가 이미 주는 값으로. 날마다 학생 = 지난 사흘(previous)에 답이 하나도 없고 비운 날이 이틀 이상(쉬는 날은 세지 않음), 전에 푼 적이 있음(backlog)
    if (d.schedule_mode !== 'on_demand') { var p = d.previous || []; return !p.some(function (x) { return x.ratio > 0; }) && p.filter(function (x) { return x.status === 'skipped'; }).length >= 2 && (d.backlog || []).length > 0; }
    return !!last && last <= addDays(t, -4) && get(k).chk === t;   // 수시 갱신 학생 = 마지막으로 답한 날에서 사흘을 통째로 비움. 오늘 서버의 앞 세트로 확인한 뒤에만(아래 s3Last) — 다른 기기에서 풀었을 수 있음. 모르면 아님
  }
  function dayOf(iso, d) { try { return iso ? new Intl.DateTimeFormat('en-CA', { timeZone: d.student.tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso)) : ''; } catch (e) { return ''; } }
  /** 아는 것: 복습 카드 · 다시 나온 문장 · 앞 단원 */
  function known(t) { return (t.type === 'cards' && t.mode === 'review') || t.repeat === true || t.part === 'older'; }
  function light(t) { return t.type === 'ctx' || t.type === 'sp_ko_en' || t.type === 'listen'; }
  function leftMin(t) { var n = (t.steps || []).length; return (Number(t.est) || 0) * (n ? (n - nSub(t)) / n : 1); }
  /** 지금 세트에서 5분어치만 고름 → {items:[{t, cap, n0}], min} · 남은 것이 원래 짧거나(7분 안) 고를 것이 없으면 null. 세트는 바꾸지 않음 */
  function pick(day) {
    var open = (day.tasks || []).filter(function (t) { return !finished(t) && t.type !== 'diag' && t.type !== 'mission' && (t.steps || []).length; });
    if (open.reduce(function (a, t) { return a + leftMin(t); }, 0) <= SHORT_ENOUGH) return null;
    var cards = open.filter(function (t) { return t.type === 'cards' && known(t); }), sum = 0, out = [], byMin = function (a, b) { return leftMin(a) - leftMin(b); };
    var sents = open.filter(function (t) { return t.type !== 'cards' && known(t); }).sort(byMin);
    var lights = open.filter(function (t) { return !known(t) && light(t); }).sort(byMin);
    function addCards(t, room) {
      var n = t.steps.length - nSub(t), per = leftMin(t) / Math.max(1, n), k = per > 0 ? Math.min(n, Math.floor(room / per + 1e-6)) : n;
      if (k < 1) return;
      var it = out.filter(function (x) { return x.t === t.task_id; })[0];
      if (it) { sum -= it.cap * per; it.cap = k; } else out.unshift({ t: t.task_id, cap: k, n0: nSub(t) });
      sum += k * per;
    }
    function addTask(t) { var m = leftMin(t); if (sum + m > BUDGET + 0.5) return; out.push({ t: t.task_id, cap: 0, n0: nSub(t) }); sum += m; }
    if (cards[0]) addCards(cards[0], CARD_MIN);
    var kinds = {}; sents.forEach(function (t) { if (!kinds[t.type]) { kinds[t.type] = 1; addTask(t); } });   // 유형이 섞이게 하나씩 먼저
    sents.forEach(function (t) { if (!out.some(function (x) { return x.t === t.task_id; })) addTask(t); });
    if (sum < 3) lights.forEach(addTask);
    if (cards[0] && sum < BUDGET - 0.5) { var it0 = out.filter(function (x) { return x.t === cards[0].task_id; })[0], t0 = cards[0], per0 = leftMin(t0) / Math.max(1, t0.steps.length - nSub(t0)); addCards(t0, BUDGET - sum + (it0 ? it0.cap * per0 : 0)); }
    if (!out.length || sum < 1.5) return null;
    var pos = {}; day.tasks.forEach(function (t, i) { pos[t.task_id] = i; });
    out.sort(function (a, b) { return pos[a.t] - pos[b.t]; });
    return { items: out, min: Math.max(1, Math.round(sum)) };
  }
  /** 오늘의 짧은 한 벌 (있으면 그대로, 쉬다 온 날이면 새로 고름, 아니면 null) */
  function planOf(k, d, day) {
    if (!on(d).short || !day || !day.dayset_id || day.skipped_at || U.PREVIEW) return null;
    var o = get(k), t = todayOf(d), p = o.plan;
    if (p && p.date === t && p.id === day.dayset_id) return p;
    if (!isBack(k, d)) return null;
    if (o.from !== t) { o.from = t; put(k, o); }
    var x = pick(day); if (!x) return null;
    o.plan = { id: day.dayset_id, date: t, st: 'on', items: x.items, min: x.min }; put(k, o);
    return o.plan;
  }
  /** 돌아온 날 앞의 남은 과제는 보이지 않음(지우지 않음). 14일이 지나면 저절로 옛 규칙 */
  function hideBefore(k, d) {
    if (!on(d).short) return '';
    if (isBack(k, d)) return todayOf(d);
    var f = get(k).from; return f && todayOf(d) <= addDays(f, HIDE_DAYS) ? f : '';
  }
  /** 허브: 기기의 과제 저장본으로 큰 칸 글을 정함. null = 옛 그대로 */
  S3.hub = function (k) {
    try {
      var c = U.dayCache && U.dayCache.get(k), d = c && c.d; if (!d || !on(d).short || U.PREVIEW) return null;
      var from = hideBefore(k, d); if (!from) return null;
      var ok = U.dayCache.usable ? U.dayCache.usable(c) : true, p = ok && !d.day.waiting_review ? planOf(k, d, d.day) : null;
      return { from: from, meta: p && p.st === 'on' ? 'Start with a short set · about ' + p.min + ' min' : p && p.st === 'done' ? 'Short set done today' : '', st: p ? (p.st === 'on' ? 'todo' : p.st === 'done' ? 'done' : '') : '' };
    } catch (e) { return null; }
  };
  S3._pick = pick;   // 시험용

  /* ---------- 여기부터 과제 화면(student.html)에서만 ---------- */
  var SA = window.StudentApp; if (!SA || !SA.App || !window.HW_V2 || U.PREVIEW) return;
  var App = SA.App, H = SA._h, el = U.el, P = App.prototype;
  if (!P.renderList || !P.renderSettings || !P.endCard || !P.nextTask) return;   // 화면 파일의 판이 다르면 아무것도 하지 않음
  function B(label, cls, fn, attrs) { return U.btn(label, cls, fn, attrs); }
  function flags(a) { return a.dayOverride ? {} : on(a.data); }
  function plan(a) { try { return a.dayOverride ? null : planOf(a.key, a.data, a.day); } catch (e) { return null; } }
  function savePlan(a, st) { var o = get(a.key); if (o.plan) { o.plan.st = st; put(a.key, o); } }
  function itemOf(p, tid) { return p ? p.items.filter(function (x) { return x.t === tid; })[0] || null : null; }
  function itemDone(a, it) { var t = a.task(it.t); return !t || finished(t) || (it.cap > 0 && nSub(t) - it.n0 >= it.cap); }
  function markLeft(id) { var m = U.store.get('hw_left_done', {}) || {}; m[id] = Date.now(); U.store.set('hw_left_done', m); }   // 짧게 끝낸 세트를 다음 날 '하다 만 과제'로 다시 묻지 않음

  var css = document.createElement('style');
  css.textContent = '.sx.v2 .s3-h{font-size:var(--fs-l);font-weight:700;line-height:1.3;margin:4px 0 0}.sx.v2 .s3-p{font-size:var(--fs-m);color:var(--ink-2);line-height:1.5;margin:4px 0 14px}' +
    '.sx.v2 .s3-box{border:1px solid var(--line);border-radius:var(--r-l);background:var(--surface);padding:14px 16px;margin:0 0 14px;display:flex;flex-direction:column;gap:8px;text-align:left}' +
    '.sx.v2 .s3-cap{font-size:var(--fs-s);color:var(--ink-2);margin:0}.sx.v2 .s3-line{font-size:var(--fs-m);line-height:1.5;margin:0;overflow-wrap:anywhere}.sx.v2 .s3-line.new{font-weight:700}' +
    '.sx.v2 .s3-line .was{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px;text-decoration-color:var(--accent);background:none;color:inherit}.sx.v2 .s3-line .now{background:none;color:var(--accent)}' +
    '.sx.v2 .s3-why{font-size:var(--fs-s);line-height:1.5;margin:0}.sx.v2 .s3-box .btn{align-self:flex-start;min-height:48px}.sx.v2 .s3-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}' +
    '.sx.v2 .s3-sel{font:inherit;font-size:16px;min-height:48px;padding:0 12px;border:1px solid var(--line-ui,var(--line));border-radius:var(--r);background:var(--surface);color:var(--ink)}' +
    '.sx.v2 .s3-full{align-self:center}.sx.v2 .foot.s3-foot{flex-wrap:wrap}.sx.v2 .foot.s3-foot>.btn{flex:1 1 100%;text-align:center;text-decoration:none}.sx.v2 .foot.s3-foot>.linkbtn{flex:1 1 100%;justify-content:center;text-align:center}.sx.v2 .s3-lab{display:block;font-size:var(--fs-s);font-weight:400;color:var(--ink-2);line-height:1.4}';
  document.head.appendChild(css);

  /* 답을 낼 때마다 이 기기에 날짜만 남김 (저장본이 낡았을 때 '쉬다 온 날'로 잘못 보지 않게) */
  var submit0 = P.submitStep;
  P.submitStep = function () {
    if (this.data && on(this.data).short) { try { var o = get(this.key), t = todayOf(this.data); if (o.last !== t) { planOf(this.key, this.data, this.dayOverride ? null : this.day); o = get(this.key); o.last = t; put(this.key, o); } } catch (e) { /* 답 보내기를 막지 않음 */ } }
    return submit0.apply(this, arguments);
  };

  /* ---- 화면: 짧은 한 벌 ---- */
  var NAME = { words: ['Review words', '복습 단어'], ko_en: ['Translate to English', '영어로 옮기기'], en_ko: ['Translate to Korean', '한국어로 옮기기'], qa: ['Speaking', '말하기'], sentence: ['Sentences', '문장'], reading: ['Reading', '읽기'], listen: ['Listening', '듣기'], preview: ['Before class', '예습'], feedback: ['From last class', '지난 수업'] };
  function shortTop(a) { return a.topToday(U.tx('Today', '오늘', 2)); }
  P.s3List = function (p) {
    var self = this, rows = {}, order = [], scr = el('section', { class: 'screen', 'data-act': 's3-short' });
    scr.appendChild(el('h2', { class: 's3-h' }, U.tx('Welcome back', '다시 만나서 반가워요', 2)));
    scr.appendChild(el('p', { class: 's3-p', 'data-act': 's3-min' }, U.tx('Start with a short set. It takes about ' + p.min + ' minutes.', '짧은 한 벌부터 해요. ' + p.min + '분쯤 걸려요.', 3)));
    p.items.forEach(function (it) {
      var t = self.task(it.t); if (!t) return; var g = t.type === 'cards' ? 'words' : t.type === 'ctx' ? 'sentence' : U.grp(t);
      if (!rows[g]) { rows[g] = { n: 0, left: 0, first: it }; order.push(g); }
      rows[g].n += it.cap || 1; if (!itemDone(self, it)) rows[g].left++;
    });
    scr.appendChild(el('div', { class: 'list' }, order.map(function (g) {
      var r = rows[g], nmx = NAME[g] || NAME.sentence, unit = g === 'words' ? [r.n === 1 ? ' word' : ' words', '개'] : [r.n === 1 ? ' item' : ' items', '문항'];
      return el('div', { class: 'row-card static' + (r.left ? '' : ' done'), 'data-act': 's3-row', 'data-group': g }, el('span', { class: 't' }, U.tx(nmx[0], nmx[1], 2)), el('span', { class: 'n' }, r.left ? U.tx(r.n + unit[0], r.n + unit[1], 2) : U.tx('Done', '완료', 1)));
    })));
    if (p.items.some(function (it) { var t = self.task(it.t); return t && nSub(t) > it.n0; }) || (this.box.mem || []).length || this.box.state().nl) scr.appendChild(this.saveNode());
    var begun = p.items.some(function (it) { var t = self.task(it.t); return t && nSub(t) > it.n0; });
    U.activeDay(this.day.dayset_id); if (U.activeKind) U.activeKind('');
    return this.shell(shortTop(this), scr, el('footer', { class: 'foot s3-foot' },
      B(begun ? U.tx('Continue', '이어서', 1) : U.tx('Start', '시작하기', 1), 'pri', function () { self.s3Next(); }, { 'data-act': 's3-start' }), this.s3FullBtn()));
  };
  P.s3FullBtn = function (label) {
    var self = this;
    return el('button', { class: 'linkbtn s3-full', type: 'button', 'data-act': 's3-full', onclick: function () { savePlan(self, 'full'); self.view = 'list'; self.open = null; self.render(); window.scrollTo(0, 0); } }, label || U.tx('Do today’s full homework', '오늘 과제 전부 하기', 1));
  };
  P.s3Next = function () {
    var self = this, p = plan(this); if (!p) { this.view = 'list'; return this.render(); }
    var nx = p.items.filter(function (it) { return !itemDone(self, it); })[0];
    if (nx) return this.goTask(nx.t);
    savePlan(this, 'done'); markLeft(p.id); this._openG = null; this.g = null;
    this.closeTask();   // 활동 시간 적기·새 값 받기는 옛 길 그대로 → 목록 자리에 s3Done
  };
  P.s3Done = function () {
    var scr = el('section', { class: 'screen', 'data-act': 's3-done' }, this.saveNode(),
      el('div', { class: 'endcard' }, el('div', { class: 'big-ok' }, el('span', { class: 'ico v', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' })),
        el('p', { class: 'end-t' }, U.tx('Short set done', '짧은 한 벌 끝', 1)), el('p', { class: 's3-p', style: { textAlign: 'center' } }, U.tx('That is enough for today. You can do more if you like.', '오늘은 이만큼이면 돼요. 더 하고 싶으면 이어서 해요.', 3))));
    var ask = askNode(this); if (ask) scr.appendChild(ask);
    return this.shell(shortTop(this), scr, el('footer', { class: 'foot s3-foot' }, el('a', { class: 'btn pri', href: this.homeUrl(), 'data-act': 's3-home' }, U.tx('Done for today', '오늘 끝', 1)), this.s3FullBtn(U.tx('Keep going with today’s homework', '오늘 과제 이어서 하기', 1))));
  };
  var next0 = P.nextTask;
  P.nextTask = function () { var p = this.dayOverride ? null : plan(this); if (p && p.st === 'on' && itemOf(p, this.cur)) return this.s3Next(); return next0.apply(this, arguments); };
  var render0 = P.render;
  P.render = function () {
    var p = this.view === 'task' && this.data && this.data.student && this.data.student.consent_at && !this.dayOverride ? plan(this) : null, it = p && p.st === 'on' ? itemOf(p, this.cur) : null;
    if (it && it.cap && itemDone(this, it)) return this.s3Next();   // 카드 몫만큼 했으면 다음으로. 남은 카드는 그 세트에 그대로 있음
    var out = render0.apply(this, arguments);
    if (it && this.view === 'task') this.s3Count(p, it);
    return out;
  };
  /** 문항 위의 숫자와 막대를 짧은 한 벌 기준으로 (17장 가운데 3장이 아니라 8장 가운데 3장) */
  P.s3Count = function (p, it) {
    var c = this.root.querySelector('[data-act="count"]'), t = this.task(it.t), bar = this.root.querySelector('.bar-top .prog'), a, b;
    if (!c || !t || c.closest('[data-s3]')) return;
    if (it.cap) { a = nSub(t) - it.n0; b = it.cap; } else { a = p.items.indexOf(it); b = p.items.length; }
    c.textContent = Math.min(b, a + 1) + '/' + b;
    if (bar) { var r = Math.round(100 * a / b); bar.setAttribute('aria-valuenow', String(r)); var i = bar.querySelector('i'); if (i) i.style.width = r + '%'; }
  };
  var todo0 = P.todoRows;
  P.todoRows = function () { var r = todo0.apply(this, arguments), f = hideBefore(this.key, this.data); return f ? r.filter(function (x) { return x.date >= f; }) : r; };
  var left0 = P.leftAsk;
  P.leftAsk = function () { return isBack(this.key, this.data) || hideBefore(this.key, this.data) === todayOf(this.data) ? null : left0.apply(this, arguments); };

  /** 수시 갱신 학생의 '마지막으로 답한 날'을 바로 앞 세트에서 읽음 (서버 칸이 없을 때만, 하루 한 번, 이 기기에서 요 사흘 안에 답했으면 안 읽음) */
  P.s3Last = function () {
    var self = this, d = this.data, f = flags(this), o = get(this.key), t = todayOf(d); if (!f.local || d.schedule_mode !== 'on_demand' || o.chk === t || this._s3l || (o.last && o.last > addDays(t, -4))) return;
    var p = (d.previous || []).filter(function (x) { return x.ratio > 0 && x.dayset_id; })[0]; this._s3l = 1;
    function end(m) { var o2 = get(self.key); o2.chk = t; if (m && (!o2.last || o2.last < m)) o2.last = m; put(self.key, o2); self._s3l = 0; if (self.view === 'list' && !self.open && !self.dayOverride && isBack(self.key, self.data)) self.render(); }
    if (!p) { setTimeout(function () { end(''); }, 0); return; }
    U.call('student.history', { key: this.key, dayset_id: p.dayset_id }, true).then(function (h) {
      var m = ''; ((h && h.day || {}).tasks || []).forEach(function (x) { (x.steps || []).forEach(function (y) { var v = y.sub && dayOf(y.sub.submitted_at, d); if (v > m) m = v; }); }); end(m);
    }, function () { self._s3l = 0; });
  };
  var list0 = P.renderList;
  P.renderList = function () {
    try { this.s3Last(); } catch (e) { /* 덤 */ }
    var p = plan(this), day = this.day;
    if (p && day.tasks.length && !day.skipped_at && !day.tasks.every(finished)) {
      if (p.st === 'on') return this.s3List(p);
      if (p.st === 'done') return this.s3Done();
    }
    var out = list0.apply(this, arguments);
    try { this.s3Fix(); } catch (e) { /* 덤이라 목록을 막지 않음 */ }
    return out;
  };

  /* ---------- ② 어제 고친 말 하나 ---------- */
  var FINAL = { auto_checked: 1, ai_approved: 1, teacher_reviewed: 1 };
  function bare(s) { return String(s || '').replace(/[\s.,!?~…'"“”‘’]/g, ''); }
  /** 공개가 끝난 한국어 답 가운데 고친 문장이 있는 것만. 확인 중인 답은 서버가 auto 를 비워 보내고(held), 여기서도 한 번 더 막음 */
  function fixOf(t, st) {
    var s = st.sub, a = s && s.auto; if (!s || s.held !== false || !FINAL[s.grade_status] || (st.kind !== 'hand' && st.kind !== 'ko_answer') || !a || a.teacher_direct) return null;
    if (a.status === 'correct' || (a.edited && /^Correct\b/i.test(a.comment_en || '')) || (a.verdict ? a.verdict !== 'error' : a.status !== 'close' && a.status !== 'wrong')) return null;
    var mine = String(a.ocr_text || (s.answer || {}).typed || '').trim(), fix = String(a.corrected || '').trim();
    if (!/[가-힣]/.test(mine) || !/[가-힣]/.test(fix) || bare(mine) === bare(fix) || mine.length > 90 || fix.length > 90) return null;
    return { id: s.submission_id, mine: mine, fix: fix, why_en: a.why_en || (a.why_ko ? '' : a.comment_en) || '', why_ko: a.why_ko || '' };
  }
  function toks(s) { return String(s).split(/\s+/).filter(Boolean); }
  function diffN(x) { var a = toks(x.mine), b = toks(x.fix); return a.filter(function (w) { return b.indexOf(w) < 0; }).length + b.filter(function (w) { return a.indexOf(w) < 0; }).length; }
  function fromDay(day, seen) {
    var out = [], wait = false;
    (day.tasks || []).forEach(function (t) { (t.steps || []).forEach(function (st) { if (st.sub && st.sub.held) wait = true; var x = fixOf(t, st); if (x && !seen[x.id]) out.push(x); }); });
    out.sort(function (a, b) { return (b.why_en || b.why_ko ? 1 : 0) - (a.why_en || a.why_ko ? 1 : 0) || diffN(a) - diffN(b); });   // 까닭이 있고 고칠 곳이 적은 것
    return { x: out[0] || null, wait: wait };
  }
  P.s3Fix = function () {
    var self = this, d = this.data, day = this.day; if (!flags(this).fixed || !day || !day.tasks || day.tasks.every(finished)) return;
    var o = get(this.key), t = todayOf(d), f = o.fix;
    if (f && f.date === t && (f.x || !f.wait || Date.now() - f.at < 2 * 3600e3)) { if (f.x && !f.ok) this.s3FixShow(f); return; }
    if (this._s3f) return; this._s3f = 1;
    // 가장 가까운 지난 날(답이 있는 날). 그날 채점이 아직 다 안 나왔고 보일 것도 없으면 그 앞 날 하나만 더
    var q = (d.previous || []).filter(function (p) { return p.ratio > 0 && p.dayset_id; }).slice(0, 2), seen = o.seen || {}, anyWait = false;
    function save(x, date) {
      var o2 = get(self.key); o2.fix = { date: t, at: Date.now(), x: x, day: date || '', wait: anyWait };
      if (x) { var s = o2.seen || {}; s[x.id] = 1; var ks = Object.keys(s); if (ks.length > 60) ks.slice(0, ks.length - 60).forEach(function (k) { delete s[k]; }); o2.seen = s; }
      put(self.key, o2); self._s3f = 0;
      if (x && self.view === 'list' && !self.open && !self.dayOverride) self.s3FixShow(o2.fix);
    }
    (function step() {
      var p = q.shift(); if (!p) return save(null);
      U.call('student.history', { key: self.key, dayset_id: p.dayset_id }, true).then(function (h) {
        var r = fromDay(h && h.day || {}, seen); if (r.x) return save(r.x, p.local_date);
        if (!r.wait) return save(null);   // 그날 고칠 것이 없었음 → 보이지 않음
        anyWait = true; step();
      }, function () { self._s3f = 0; });
    })();
  };
  function lineOf(text, other, cls, tag) {
    var o = toks(other), out = [];
    toks(text).forEach(function (w, i) { if (i) out.push(' '); out.push(o.indexOf(w) < 0 ? el(tag, { class: cls }, w) : w); });
    return out;
  }
  P.s3FixShow = function (f) {
    var self = this, scr = this.root.querySelector('main[data-view="list"] .screen'), tl = scr && scr.querySelector('[data-act="teacher-line"]'); if (!tl || scr.querySelector('[data-act="s3-fix"]')) return;
    var why = U.lang() === 'ko' ? f.x.why_ko || f.x.why_en : f.x.why_en || f.x.why_ko;
    var box = el('section', { class: 's3-box', 'data-act': 's3-fix', 'aria-label': U.tx('One sentence we fixed', '고친 문장 하나', 2) },
      el('p', { class: 's3-cap', 'data-act': 's3-fix-day' }, U.tx('One sentence from ', '', 3) + H.dayName(f.day, this.data.day.local_date).replace(/^Yesterday$/, 'yesterday') + U.tx('', '에 쓴 문장', 3)),
      el('p', { class: 's3-line', lang: 'ko', 'data-act': 's3-mine' }, el('span', { class: 's3-lab', lang: null }, U.tx('You wrote', '쓴 문장', 2)), lineOf(f.x.mine, f.x.fix, 'was', 'span')),
      el('p', { class: 's3-line new', lang: 'ko', 'data-act': 's3-new' }, el('span', { class: 's3-lab', lang: null }, U.tx('Fixed', '고친 문장', 2)), lineOf(f.x.fix, f.x.mine, 'now', 'span')),
      why ? el('p', { class: 's3-why', lang: why === f.x.why_ko ? 'ko' : 'en' }, why) : null,
      B(U.tx('Got it', '알겠어요', 1), 'sm', function () { var o = get(self.key); if (o.fix) { o.fix.ok = 1; put(self.key, o); } box.remove(); }, { 'data-act': 's3-fix-ok' }));
    tl.insertAdjacentElement('afterend', box);
  };

  /* ---------- ① 공부 알림 ---------- */
  function perm() { return window.Notification ? Notification.permission : ''; }
  /** 이 기기에서 알림이 되나. 아이폰은 홈 화면에 넣은 앱에서만 → 아니면 단추를 아예 안 보임 */
  function can() { return U.pushCan() && !(U.pushIosHome && U.pushIosHome()); }
  function rem(a) {   // 방금 이 기기에서 바꾼 값이 저장본의 옛 값보다 먼저 (10분)
    var r = (a.data && a.data.small3 || {}).remind; if (!r) return null; var l = get(a.key).rem;
    return l && Date.now() - l.t < 600000 ? { on: l.on, at: l.at, push: l.on || r.push } : r;
  }
  function label(v) { var h = +v.slice(0, 2), m = v.slice(3); return (h % 12 || 12) + ':' + m + (h < 12 ? ' AM' : ' PM'); }
  function timeSel(at, fn) {
    var vs = [], h; for (h = 7; h <= 22; h++) vs.push(('0' + h).slice(-2) + ':00'); if (vs.indexOf(at) < 0) { vs.push(at); vs.sort(); }
    var s = el('select', { class: 's3-sel', 'aria-label': U.tx('Reminder time', '알림 시각', 2), 'data-act': 's3-time', onchange: function () { fn && fn(s.value); } }, vs.map(function (v) { return el('option', { value: v }, label(v)); }));
    s.value = at; return s;
  }
  function setRem(a, on, at) { var o = get(a.key); o.rem = { on: on, at: at, t: Date.now() }; put(a.key, o); var r = a.data && a.data.small3 && a.data.small3.remind; if (r) { r.on = on; r.at = at; if (on) r.push = true; } }
  function turnOn(a, at) {   // 허락 창은 누른 바로 그때 떠야 해서 pushOn 이 맨 앞
    return U.pushOn(function (sub) { return U.call('student.push_sub', { key: a.key, subscription: sub, ua: navigator.userAgent }); })
      .then(function () { return U.call('student.remind_set', { key: a.key, at: at, own: 1 }); }).then(function () { setRem(a, true, at); });
  }
  function saveAt(a, at) { return U.call('student.remind_set', at === 'off' ? { key: a.key, at: 'off' } : { key: a.key, at: at, own: 1 }).then(function () { setRem(a, at !== 'off', at === 'off' ? (rem(a) || {}).at || '19:00' : at); }); }
  function why(e) { return e && e.message === 'not allowed' ? U.tx('Notifications are blocked on this phone.', '이 폰에서 알림이 막혀 있어요.', 3) : U.tx('Could not save. Please try again later.', '저장하지 못했어요. 나중에 다시 해 주세요.', 3); }
  /** 이 기기에 진짜 구독이 있나 */
  function hasSub() { try { return navigator.serviceWorker.getRegistration().then(function (r) { return r && r.pushManager ? r.pushManager.getSubscription() : null; }).then(function (s) { return !!s; }, function () { return false; }); } catch (e) { return Promise.resolve(false); } }

  var set0 = P.renderSettings;
  P.renderSettings = function () {
    var out = set0.apply(this, arguments), r = rem(this); if (!r) return out;
    var self = this, b = this.root.querySelector('[data-act="set-push"]'), old = b && b.closest('.glist'), head = old && old.previousElementSibling; if (!old) return out;
    if (!can() || (perm() === 'denied' && !r.on)) { if (head) head.remove(); old.remove(); return out; }
    var here = r.on && perm() === 'granted', at = r.at || '19:00', box = el('div', { class: 'glist', 'data-act': 's3-remind' }), note = el('p', { class: 'gfoot', role: 'status', 'data-act': 's3-note' });
    var sw = el('input', { type: 'checkbox', class: 'switch', role: 'switch', 'aria-label': U.tx('Study reminder', '공부 알림', 2), 'data-act': 's3-switch', onchange: function () {
      var want = sw.checked; sw.disabled = true; note.textContent = U.tx('Saving…', '저장하는 중…', 3);
      (want ? turnOn(self, at) : saveAt(self, 'off')).then(function () { here = want; sw.disabled = false; draw(); }, function (e) { sw.checked = !want; sw.disabled = false; note.textContent = why(e); });
    } });
    function draw() {
      sw.checked = here; box.textContent = '';
      box.appendChild(el('label', { class: 'grow-row' }, el('span', { class: 'fill' }, el('span', {}, U.tx('Study reminder', '공부 알림', 2)), el('span', { class: 'sub1' }, U.tx('Once a day, only if you have not studied that day', '하루 한 번, 그날 공부를 안 했을 때만', 3))), sw));
      if (here) box.appendChild(el('div', { class: 'grow-row' }, el('span', { class: 'fill' }, U.tx('Time', '시각', 2)), timeSel(at, function (v) {
        note.textContent = U.tx('Saving…', '저장하는 중…', 3); saveAt(self, v).then(function () { at = v; note.textContent = U.tx('Saved', '저장했어요', 1); }, function (e) { note.textContent = why(e); draw(); });
      })));
      note.textContent = here ? U.tx('If you take a long break, reminders slow down and then stop by themselves.', '오래 쉬면 알림이 저절로 줄고 멈춰요.', 3) : '';
    }
    draw(); old.replaceWith(box); box.insertAdjacentElement('afterend', note);
    if (r.on) hasSub().then(function (y) { if (!y && box.isConnected && !sw.disabled) { here = false; draw(); } });   // 다른 기기에서만 켠 경우 이 기기는 꺼짐으로 보임
    return out;
  };
  /** 하루를 끝낸 화면에서 한 번만 묻는 칸 */
  function askNode(a) {
    var r = rem(a), o = get(a.key); if (!r || r.on || o.ask || !can() || perm() === 'denied') return null;
    var sel = timeSel(r.at || '19:00'), msg = el('p', { class: 's3-why', role: 'status' }), done = function () { var o2 = get(a.key); o2.ask = 1; put(a.key, o2); };
    var box = el('section', { class: 's3-box', 'data-act': 's3-ask' }, el('p', { class: 's3-line new' }, U.tx('Would you like a study reminder?', '공부 알림을 받을까요?', 2)),
      el('p', { class: 's3-why' }, U.tx('Once a day, only if you have not studied that day.', '하루 한 번, 그날 공부를 안 했을 때만 가요.', 3)), sel,
      el('div', { class: 's3-row' }, B(U.tx('Turn on', '켜기', 1), 'sm', function (e) {
        var b = e && e.currentTarget; if (b) b.disabled = true; var at = sel.value;
        turnOn(a, at).then(function () { done(); box.textContent = ''; box.appendChild(el('p', { class: 's3-why', role: 'status', 'data-act': 's3-ask-ok' }, U.tx('Your reminder is set for ' + label(at) + '. You can change it in Settings.', '알림을 ' + label(at) + '로 정했어요. 설정에서 바꿀 수 있어요.', 3))); },
          function (er) { if (b) b.disabled = false; msg.textContent = why(er); });
      }, { 'data-act': 's3-ask-on' }), B(U.tx('Not now', '나중에', 1), 'sm', function () { done(); box.remove(); }, { 'data-act': 's3-ask-no' })), msg);
    return box;
  }
  var end0 = P.endCard;
  P.endCard = function () { var out = end0.apply(this, arguments); try { var n = !this.dayOverride && askNode(this); if (n) out.appendChild(n); } catch (e) { /* 끝 화면은 그대로 */ } return out; };
})();
