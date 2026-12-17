/* student-v2-more.js — v2 진척·단원. unit-meta.js 다음에 불러옴. */
(function () {
  'use strict';
  function install(C) {
    var App = C.App;
    var B = C.B;
    var U = C.U;
    var el = C.el;
    var grpOf = C.grpOf;
    var ic = C.ic;
    var iconBtn = C.iconBtn;
    var itemText = C.itemText;
    var prog = C.prog;
    var progCache = C.progCache;
    var realDone = C.realDone;
    var state = C.state;
    var L = C.L;
  function agoText(at) {
    var m = Math.max(0, Math.round((Date.now() - at) / 60000));
    if (m < 1) return U.tx('just now', '방금', 2);
    if (m < 60) return U.tx(m + ' min ago', m + '분 전', 2);
    var h = Math.round(m / 60);
    if (h < 24) return U.tx(h + ' h ago', h + '시간 전', 2);
    var d = new Date(at);
    return U.tx(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), (d.getMonth() + 1) + '월 ' + d.getDate() + '일', 2);
  }
  App.prototype.renderProgress = function () {
    var self = this, key = this.key;
    this.view = 'progress'; this._prog = null; this._pFold = {}; this._pStamp = null; this._pPatched = 0; this._pPatchedWhat = [];
    var gen = this._progGen = (this._progGen || 0) + 1;
    var top = el('header', { class: 'bar-top back' }, iconBtn('back', L.back, function () { self.view = 'list'; self._prog = null; self.render(); }, { 'data-act': 'close' }), el('h1', {}, L.prog));
    var c = progCache.get(key), slow = function () {};
    if (c) {   // 저장본 먼저 (서버를 기다리지 않음)
      var p0 = Object.assign({}, c.p); p0.lessons = c.ls ? c.ls : undefined;
      this._prog = p0; this._pStamp = { k: 'saved', at: c.pat }; this.drawProgress(p0);
    } else {
      this.shell(top, el('section', { class: 'screen', 'aria-busy': 'true', 'data-act': 'loading' }, el('div', { class: 'skel', style: { minHeight: '96px' } }), el('div', { class: 'skel', style: { minHeight: '200px' } }), el('div', { class: 'skel' })));
      slow = U.slowWatch(this.root, function () { self.renderProgress(); });   // T117
    }
    var live = function () { return gen === self._progGen; };
    var show = function () { if (self.view === 'progress') self.patchProgress(self._prog); };
    // 두 호출을 동시에 보냄. 진척이 오면 바로 그리고, 단원은 오는 대로 채움 (12/06). 저장본을 그렸으면 뒤에서 받기(줄·알약 안 보임)
    var bg = !!c, ls, lsDone = false;
    U.call('student.lessons', { key: key }, bg).then(function (x) { return x; }, function () { return null; }).then(function (x) {
      ls = x; lsDone = true;
      if (x) { if (U.todo) U.todo.setBase(key, x, null); progCache.put(key, null, x); }
      if (!live()) return;
      if (self._prog) { if (x) self._prog.lessons = x; else if (self._prog.lessons === undefined) self._prog.lessons = null; show(); }
      else if (x && self.view === 'progress') { self._prog = { _wait: 1, lessons: x }; show(); }   // 저장본 없음 + 단원이 먼저 옴: 단원부터 채움
    });
    U.call('student.progress', { key: key }, bg).then(function (p) {
      slow(); progCache.put(key, p, null);
      if (U.todo) U.todo.setBase(key, null, p);
      if (!live()) return;
      var keep = self._prog && self._prog.lessons;
      p.lessons = lsDone ? (ls || keep || null) : (keep || undefined);
      self._prog = p; self._pStamp = null; show();
    }, function (e) {
      slow(); if (e && e.message === 'unknown key') progCache.drop(key);
      if (!live() || self.view !== 'progress') return;
      if (self._prog && !self._prog._wait && !(e && e.message === 'unknown key')) { self._pStamp = { k: 'fail', at: (c && c.pat) || Date.now() }; return show(); }   // 저장본 그대로 + 한 줄
      self._prog = null;
      self.shell(top, state('wifi', L.err, 'load-error'), el('footer', { class: 'foot' }, B(L.retry, 'pri', function () { self.renderProgress(); }, { 'data-act': 'retry' })));
    });
  };
  /** 지금 진척 화면이 떠 있으면 바뀐 칸만 바꿔 끼움 (펼친 줄·스크롤 그대로). 아니면 새로 그림 */
  App.prototype.patchProgress = function (p) {
    var cur = this.root.querySelector('main.app[data-view="progress"] > [data-act="progress"]');
    if (!cur) return this.drawProgress(p);
    var self = this, nx = this.progScreen(p), olds = [].slice.call(cur.children), news = [].slice.call(nx.children), n = 0;
    news.forEach(function (c2, i) {
      var o = olds[i];
      if (o && o.outerHTML === c2.outerHTML) return;
      n++; (self._pPatchedWhat || (self._pPatchedWhat = [])).push(c2.getAttribute('data-act') || c2.className);
      if (o) cur.replaceChild(c2, o); else cur.appendChild(c2);
    });
    olds.slice(news.length).forEach(function (o) { n++; cur.removeChild(o); });
    cur.removeAttribute('aria-busy');
    this._pPatched = (this._pPatched || 0) + n;   // 시험용: 바꿔 낀 칸 수
    return cur;
  };
  /** 단원 줄 → 지금 값(뒤에서 새로 받았으면 새 값)의 그 단원 */
  App.prototype.lessonNow = function (id) {
    var Ls = (this._prog && this._prog.lessons) || {};
    return (Ls.units || []).filter(function (u) { return u.unit_id === id; }).map(function (u) { return { u: u }; })[0]
      || (Ls.reviews || []).filter(function (r) { return 'review-' + r.lesson_date === id; }).map(function (r) { return { r: r }; })[0] || null;
  };
  App.prototype.drawProgress = function (p) {
    var self = this;
    var top = el('header', { class: 'bar-top back' }, iconBtn('back', L.back, function () { self.view = 'list'; self._prog = null; self.render(); }, { 'data-act': 'close' }), el('h1', {}, L.prog));
    return this.shell(top, this.progScreen(p), null);
  };
  App.prototype.progScreen = function (p) {
    var self = this, DONE = { on_time: 1, late: 1, partial: 1 }, pWait = !!p._wait;
    var cal = p.calendar || [], weeks = [];
    for (var e = cal.length; e > 0 && weeks.length < 6; e -= 7) weeks.unshift(cal.slice(Math.max(0, e - 7), e));
    var cnt = weeks.map(function (w) { return w.filter(function (c) { return DONE[c.status]; }).length; });
    var thisWeek = cnt.length ? cnt[cnt.length - 1] : 0;
    var scr = el('section', { class: 'screen', 'data-act': 'progress', 'aria-busy': pWait ? 'true' : null });
    var st = this._pStamp;
    // 언제 것인지 한 줄 (늘 첫 칸에 둠: 비었을 때도 자리를 지켜 아래 칸 순서가 그대로 → 바뀐 칸만 바꿔 낌)
    scr.appendChild(!st ? el('p', { class: 'cap p-stamp', hidden: true, 'data-act': 'p-stamp' }) : el('p', { class: 'cap p-stamp' + (st.k === 'fail' ? ' fail' : ''), role: 'status', 'data-act': 'p-stamp', 'data-k': st.k },
      st.k === 'fail' ? U.tx('Could not update · saved ' + agoText(st.at), '업데이트하지 못했어요 · ' + agoText(st.at) + ' 저장본', 3) : U.tx('Saved ' + agoText(st.at) + ' · updating…', agoText(st.at) + ' 저장본 · 새로 받는 중…', 3),
      st.k === 'fail' ? el('button', { class: 'linkbtn p-stamp-retry', type: 'button', 'data-act': 'p-retry', onclick: function () { self.renderProgress(); } }, L.retry) : null));
    var lsWait = p.lessons === undefined, LsPre = p.lessons || { units: [], reviews: [] }, doneUnitsN = (LsPre.units || []).filter(function (u) { return u.total && u.done >= u.total; }).length;
    var maxUnitN = (LsPre.units || []).reduce(function (m, u) { return Math.max(m, Number(umeta(u).n || u.n || 0)); }, 0);
    var curUnitN = Math.max(doneUnitsN, maxUnitN), totalUnits = 261;
    var coursePct = Math.min(100, Math.round((curUnitN / totalUnits) * 100));
    var knownW = Number(p.words_known || 0), nextWordGoal = knownW < 50 ? 50 : knownW < 150 ? 150 : knownW < 300 ? 300 : Math.ceil((knownW + 1) / 200) * 200;
    var wordToGo = Math.max(1, nextWordGoal - knownW);
    if (U.syncSharedProgress && !lsWait && !pWait) U.syncSharedProgress({ hw_streak: p.streak || 0, hw_words_known: knownW, hw_units_done: curUnitN, hw_course_pct: coursePct, hw_week_days: thisWeek });
    var sharedP = U.readSharedProgress ? U.readSharedProgress() : {};
    var crossBits = [];
    if (sharedP.fc_known) crossBits.push(U.tx('Word cards mastered: ', '단어장 외운 단어: ') + sharedP.fc_known);
    if (sharedP.fc_pct) crossBits.push(U.tx('Path: ', '코스 진행률: ') + sharedP.fc_pct + '%');
    if (lsWait || pWait) scr.appendChild(el('div', { class: 'skel', style: { minHeight: '112px' }, 'data-act': 'p-goal-wait' }));
    else scr.appendChild(el('div', { class: 'card2 goal-card', 'data-act': 'p-goal-card' },
      el('div', { class: 'goal-head' },
        el('b', {}, U.tx('Course progress · Korean Lv.1–500', '전체 한국어 과정 진도 (261단원)')),
        el('span', { class: 'goal-pct', 'data-act': 'p-course-pct' }, coursePct + '%')),
      el('div', { class: 'prog goal-bar', 'data-act': 'p-course-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(coursePct) },
        el('i', { style: { width: Math.max(3, coursePct) + '%' } })),
      el('div', { class: 'goal-meta' },
        el('span', {}, U.tx('Units reached: ', '도달 단원: ') + curUnitN + ' / ' + totalUnits),
        el('span', {}, U.tx(wordToGo + ' words to ', '다음 ') + nextWordGoal + U.tx(' milestone', '단어 목표까지 ' + wordToGo + '개'))),
      crossBits.length ? el('div', { class: 'goal-cross', 'data-act': 'p-cross-app' }, crossBits.join(' · ')) : null));
    if (pWait) { scr.appendChild(el('div', { class: 'skel', style: { minHeight: '96px' }, 'data-act': 'p-stats-wait' })); scr.appendChild(el('div', { class: 'skel', style: { minHeight: '200px' } })); }
    else scr.appendChild(el('div', { class: 'card2' }, el('div', { class: 'big-n', 'data-act': 'p-streak' }, ic('flame'), String(p.streak || 0)), el('p', { class: 'cap' }, L.streak)));
    if (!pWait) scr.appendChild(el('div', { class: 'card2' },
      el('div', { class: 'pair' }, el('div', {}, el('b', { 'data-act': 'p-known' }, String(p.words_known || 0)), el('p', { class: 'cap' }, L.known)),
        el('div', {}, el('b', { 'data-act': 'p-week' }, thisWeek + '/7'), el('p', { class: 'cap' }, L.week))),
      el('div', { class: 'bars', 'data-act': 'p-bars' }, cnt.map(function (n, k) { return el('span', { class: 'bar-i' }, el('i', { class: k === cnt.length - 1 ? 'on' : '', style: { height: Math.max(4, Math.round(n / 7 * 100)) + '%' } }), el('span', { class: 'bar-n' }, String(n))); })),
      el('p', { class: 'cap', style: { marginTop: '10px' } }, L.weeks)));
    var mk = this.data.marks || [];
    var fs = this._pFold || (this._pFold = {});   // 12/07 펼친 줄은 다시 그려도(뒤에서 새 값) 그대로
    function fold(label, n, body, act, open0) {
      var open = fs[act] !== undefined ? fs[act] : !!open0, box = el('div', { class: 'fold', hidden: open ? null : true, 'data-act': act + '-body' }, body);
      var row = el('button', { class: 'row-card', type: 'button', 'aria-expanded': String(open), 'data-act': act, onclick: function () { open = !open; fs[act] = open; if (open) box.removeAttribute('hidden'); else box.setAttribute('hidden', ''); row.setAttribute('aria-expanded', String(open)); } },
        el('span', { class: 't' }, label), n !== null ? el('span', { class: 'n' }, String(n)) : null, el('span', { class: 'chev' }, ic('chev')));
      return [row, box];
    }
    var qBody = mk.length ? mk.map(function (m) { return el('div', {}, el('b', { lang: 'ko' }, m.text), ' · ', m.status === 'approved' ? '✓' : m.status === 'dismissed' ? '✓' : '…'); }) : [el('div', { class: 'cap' }, L.noneYet)];
    // T146j 단원: 단원마다 한 줄(여러 날이어도) + 수업 복습 따로 한 줄. 누르면 단원 상세
    // 12/06 단원은 단원 번호 순(1과 → 2과 …), 수업 복습은 그 뒤에 최근 것부터
    var Ls = p.lessons || { units: [], reviews: [] }, uN = function (u) { return Number(umeta(u).n || u.n || 0); };
    var items = (Ls.units || []).slice().sort(function (a, b) { return uN(a) - uN(b); }).map(function (u) { return { u: u }; })
      .concat((Ls.reviews || []).slice().sort(function (a, b) { return a.lesson_date < b.lesson_date ? 1 : a.lesson_date > b.lesson_date ? -1 : 0; }).map(function (r) { return { r: r }; }));
    var uBody = items.length ? items.map(function (x) {
      var o = x.u || x.r, r = o.total ? o.done / o.total : 0;
      var lid = x.u ? x.u.unit_id : 'review-' + x.r.lesson_date;
      return el('button', { class: 'ls-row', type: 'button', 'data-act': 'lesson', 'data-unit': lid, onclick: function () { self.renderLesson(self.lessonNow(lid) || x); } },
        el('span', { class: 'ls-t' }, x.u ? unitLabel(x.u) : reviewLabel(x.r)), el('span', { class: 'prog' }, el('i', { style: { width: Math.round(r * 100) + '%' } })), el('span', { class: 'cap' }, o.done + '/' + o.total));
    }) : [el('div', { class: 'cap', 'data-act': lsWait ? 'p-lessons-wait' : null }, lsWait ? U.tx('Loading…', '불러오는 중…', 2) : L.noneYet)];
    scr.appendChild(el('div', { class: 'list' }, fold(L.qs, mk.length, qBody, 'p-questions'), fold(L.ls, lsWait ? null : items.length, uBody, 'p-lessons', true)));
    return scr;
  };

  /* T146j 단원 이름 = 학생 언어로 ("Unit 44 · Places — 어디에 있어요?" / "44과 · 어디에 있어요?"). 내부 이름(st_·예습·MY-) 안 씀 */
  function umeta(u) { return (window.UNIT_META || {})[u.unit_id] || {}; }
  function unitLabel(u) {
    var m = umeta(u), t = m.t || (/st_|예습|MY-/.test(u.title_ko || '') ? '' : u.title_ko || ''), n = m.n || u.n;
    return U.tx('Unit ' + n + (m.te ? ' · ' + m.te : '') + (t ? ' — ' + t : ''), n + '과' + (t ? ' · ' + t : ''), 2);
  }
  function mdy(s) { var p = String(s || '').split('-'); return Number(p[1]) + '/' + Number(p[2]); }
  function reviewLabel(r) {
    var us = (r.units || []).slice().sort(function (a, b) { return a - b; });
    return U.tx(mdy(r.lesson_date) + ' lesson review · ' + (us.length ? 'words from units ' + us.join(', ') : 'words from several units'),
      mdy(r.lesson_date) + ' 수업 복습 · ' + (us.length ? us.join(', ') + '과 단어' : '여러 단원 단어'), 2);
  }
  var FLASH_BASE = 'https://g4jy.github.io/kwd-app-preview/';   // T146q = 서버 FLASHCARD_URL_DEFAULT
  /** 12/06 허브 저장본(me.html hw_hub_<키>)의 단어 카드 주소에서 학생 표 m 과 앱 주소 → {m, base} 또는 null */
  function flashMark(key) {
    try {
      var h = U.store.get('hw_hub_' + String(key).slice(0, 80), null), u = h && h.d && h.d.flashcard_url ? String(h.d.flashcard_url) : '';
      var mm = /[?&]m=([a-z0-9]{8,40})(?=&|#|$)/.exec(u);
      return mm ? { m: mm[1], base: /^https:\/\//.test(u) ? u.split(/[?#]/)[0] : FLASH_BASE } : null;
    } catch (e) { return null; }
  }
  function flashHref(key, sets) { var f = flashMark(key); return (f ? f.base : FLASH_BASE) + '?sets=' + encodeURIComponent(sets.join(',')) + (f ? '&m=' + f.m : ''); }
  /** 12/06 과제 하나 → 단원 열쇠 (서버 lessonKeyOf_ 와 같은 규칙: 화면이 받는 문항 값만으로) */
  function unitKeyOf(t) {
    var tid = String(t.task_id || ''), iid = String(t.item_id || ''), u = String(t.unit_id || '');
    if (/^cw_/.test(tid) || /^ls_/.test(tid) || t.part === 'feedback' || /(^|:)(FB-|MYFB)/.test(iid)) return 'review';
    var mm = u.match(/^KWD-U(\d{3})/) || iid.match(/KWD-U(\d{3})/) || iid.match(/(?:^|:)C(\d{3})-/);
    if (!mm && t.type === 'cards') {
      var cnt = {}; (t.cards || []).forEach(function (c) { var k = String(c.unit_id || '').match(/^KWD-U(\d{3})/); if (k) cnt[k[1]] = (cnt[k[1]] || 0) + 1; });
      var best = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0]; if (best) mm = [0, best];
    }
    return mm ? 'KWD-U' + mm[1] : 'review';
  }
  /** 12/06 그 날 세트 하나 (이번 열기에 받은 것은 다시 안 받음) */
  App.prototype.dayObj = function (id) {
    var self = this, cur = (this.data || {}).day;
    if (cur && cur.dayset_id === id && !this.dayOverride && this.day) return Promise.resolve(this.day);
    this._dayMem = this._dayMem || {};
    if (this._dayMem[id]) return Promise.resolve(this._dayMem[id]);
    return U.call('student.history', { key: this.key, dayset_id: id }, true).then(function (h) { if (h && h.day) { self._dayMem[id] = h.day; if (U.todo) U.todo.note(self.key, h.day); } return h && h.day; });
  };
  /** 12/06 받은 세트로 그 날 목록을 바로 그림 (goDay 처럼 서버를 두 번 더 부르지 않음). g = 펼칠 묶음 */
  App.prototype.openDayObj = function (id, day, g, tid) {
    var cur = (this.data || {}).day;
    this.open = null; this.view = 'list'; this._openG = g || null; this._posDone = true;
    this.dayOverride = cur && cur.dayset_id === id ? null : id;
    if (this.day !== day) { this.day = day; if (this.overlayOutbox) this.overlayOutbox(); }
    if (tid && this.task(tid)) return this.goTask(tid);
    this.render(); window.scrollTo(0, 0);
  };
  App.prototype.practiceUnit = function (x, btn) {
    var self = this, o = x.u || x.r, want = x.u ? x.u.unit_id : 'review', label = btn ? btn.textContent : '';
    var dl = (o.days || []).slice().sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }), got = [];
    if (btn) { btn.disabled = true; btn.textContent = U.tx('Opening…', '여는 중…', 1); }
    var undo = function () { if (btn) { btn.disabled = false; btn.textContent = label; } };
    (function next(i) {
      if (i >= dl.length) { undo(); return self.renderUnitTasks(x, got); }
      self.dayObj(dl[i][1]).then(function (day) {
        if (self.view !== 'lesson') return undo();
        var mine = day ? day.tasks.filter(function (t) { return unitKeyOf(t) === want; }) : [];
        mine.forEach(function (t) { got.push({ id: dl[i][1], date: dl[i][0], day: day, t: t }); });
        var left = mine.filter(function (t) { return !realDone(t); })[0];
        if (left) { undo(); self._fromTodo = dl[i][1]; return self.openDayObj(dl[i][1], day, grpOf(left)); }
        next(i + 1);
      }, function () { undo(); U.toast(L.err); });
    })(0);
  };
  /** 12/06 단원을 다 했을 때: 'All done' 한 줄 대신 이 단원 문항 목록 + 'Do again' */
  App.prototype.renderUnitTasks = function (x, got) {
    var self = this;
    this.view = 'unittasks';
    var top = el('header', { class: 'bar-top back' }, iconBtn('back', L.back, function () { self.renderLesson(x); }, { 'data-act': 'unit-tasks-back' }), el('h1', {}, L.ls));
    var scr = el('section', { class: 'screen', 'data-act': 'unit-tasks' });
    scr.appendChild(el('p', { class: 'hint1', style: { textAlign: 'left' } }, U.tx('You did every question in this unit.', '이 단원 문항을 다 했어요.', 2)));
    scr.appendChild(el('div', { class: 'list' }, got.map(function (g) {
      var it = itemText(g.t);
      return el('button', { class: 'sub-row done', type: 'button', 'data-act': 'unit-task', 'data-date': g.date, onclick: function () { self.openDayObj(g.id, g.day, grpOf(g.t), g.t.task_id); } },
        el('span', { class: 't', lang: it.lang }, it.s || (L.g[grpOf(g.t)] || '')), el('span', { class: 'n' }, mdy(g.date)));
    })));
    if (got.length) scr.appendChild(el('button', { class: 'linkbtn', type: 'button', 'data-act': 'unit-again', onclick: function () { var g = got[0]; self.openDayObj(g.id, g.day, grpOf(g.t), g.t.task_id); } }, U.tx('Do again', '다시 하기', 1)));
    return this.shell(top, scr, null);
  };
  /** 단원 상세: 이름 · 진행(끝낸 문항/전체) · 문형 · 배울 단어 · 예문 · 그 날 과제로 가기 */
  App.prototype.renderLesson = function (x) {
    var self = this, o = x.u || x.r, m = x.u ? umeta(x.u) : {};
    this.view = 'lesson';
    var top = el('header', { class: 'bar-top back' }, iconBtn('back', L.back, function () { self.view = 'progress'; self.drawProgress(self._prog); }, { 'data-act': 'lesson-back' }), el('h1', {}, L.ls));
    var scr = el('section', { class: 'screen', 'data-act': 'lesson-detail' });
    scr.appendChild(el('div', { class: 'card2' }, el('h2', { class: 'ls-h' }, x.u ? unitLabel(x.u) : reviewLabel(x.r)),
      prog(o.total ? o.done / o.total : 0), el('p', { class: 'cap', 'data-act': 'lesson-progress' }, o.done + ' / ' + o.total + ' ' + U.tx('items done', '문항 끝'))));
    if (m.g) scr.appendChild(el('div', { class: 'card2', 'data-act': 'lesson-pattern' }, el('b', {}, U.tx('Pattern', '문형', 2)), el('p', { lang: 'ko', class: 'ls-k' }, m.g), m.ge ? el('p', { class: 'small', lang: 'en' }, m.ge) : null));
    var ws = x.u ? (x.u.words || []) : (x.r.words || []).map(function (k) { return [k, '', '']; });
    if (ws.length) scr.appendChild(el('div', { class: 'card2', 'data-act': 'lesson-words' }, el('b', {}, U.tx('Words', '단어', 2)),
      el('div', { class: 'ls-words' }, ws.map(function (w) { return el('span', { class: 'ls-w' }, el('span', { lang: 'ko' }, w[0]), w[1] ? el('span', { class: 'small', lang: 'en' }, U.cardEn({ en: w[1], pos: w[2] })) : null); }))));
    var exs = x.u ? (x.u.examples || []) : [];
    if (exs.length) scr.appendChild(el('div', { class: 'card2', 'data-act': 'lesson-examples' }, el('b', {}, U.tx('Examples', '예문', 2)), exs.map(function (e) {
      var en = el('span', { class: 'small', lang: 'en' }, e[1] || '');
      if (!e[1]) U.exEn(e[0]).then(function (v) { if (v) en.textContent = v; else en.remove(); });
      var row = el('div', { class: 'cn-ex' }, el('span', { lang: 'ko' }, e[0]), en); if (!e[1]) U.exHide(e[0], row); return row;   // T088
    })));
    // T146q (선생님 A11) 이 단원 공부하기: 앱 단어 카드(그 단원 K세트, 링크 꼴은 앱 T155 와 맞춤 [기본안]) · 연습 = 이 단원 과제 날 중 오늘까지 가장 최근 날
    var study = el('div', { class: 'ls-study', 'data-act': 'lesson-study' });
    // 12/06 단어 카드 링크에 학생 표(m = 허브 링크와 같은 단어 키) → 앱 진도가 허브에서 연 것과 같은 칸에 이어지고 서버로도 감
    if ((m.k || []).length) {
      var fl = el('a', { class: 'btn pri', href: flashHref(this.key, m.k), target: '_blank', rel: 'noopener', 'data-act': 'lesson-flash' }, U.tx('Study these words with flashcards', '이 단원 단어 카드로 공부', 1));
      study.appendChild(fl);
      if (!flashMark(this.key) && !U.PREVIEW) U.call('student.hub', { key: this.key }, true).then(function (h) {
        if (h && h.flashcard_url) { U.store.set('hw_hub_' + String(self.key).slice(0, 80), { at: Date.now(), d: h }); fl.setAttribute('href', flashHref(self.key, m.k)); }
      }, function () {});
    }
    // 12/06 연습 = 이 단원 문항이 남은 가장 이른 날 (다 했으면 이 단원 문항 목록 + 'Do again')
    var dl = (o.days || []).slice().sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
    if (dl.length) { var pb = B(U.tx('Practice this unit', '이 단원 연습 문제', 1), '', function () { self.practiceUnit(x, pb); }, { 'data-act': 'lesson-practice' }); study.appendChild(pb); }
    if (study.childNodes.length) scr.appendChild(study);
    scr.appendChild(el('div', { class: 'card2', 'data-act': 'lesson-days' }, el('b', {}, U.tx('Homework days', '과제 날', 2)),
      el('div', { class: 'ls-days' }, (o.days || []).slice().reverse().map(function (dd) {
        return B(mdy(dd[0]), 'ghost sm', function () { self.dayOverride = dd[1]; self.view = 'list'; self.load(true); }, { 'data-act': 'lesson-day', 'data-date': dd[0] });
      }))));
    return this.shell(top, scr, null);
  };

  }
  window.__kwdV2MoreInstall = install;
  if (window.__kwdInstallV2More) window.__kwdInstallV2More(install);
})();
