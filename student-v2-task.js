/* student-v2-task.js — v2 문항 화면. student-task.js 가 도우미를 넣은 뒤에 붙음. */
(function () {
  'use strict';
  function install(C) {
    var App = C.App;
    var B = C.B;
    var CARD_SEE_MAX = C.CARD_SEE_MAX;
    var H = C.H;
    var U = C.U;
    var el = C.el;
    var finished = C.finished;
    var grpOf = C.grpOf;
    var ic = C.ic;
    var iconBtn = C.iconBtn;
    var long = C.long;
    var once = C.once;
    var prog = C.prog;
    var seen = C.seen;
    var L = C.L;
  /* ---------- ② 문항: ✕ + 막대 + 1/5 · 가운데 하나 · 아래 버튼 ---------- */
  App.prototype.renderTask = function () {
    var self = this, t = this.task(this.cur), ts = this.day.tasks.filter(function (x) { return grpOf(x) === self.g; });
    var i = ts.indexOf(t), r, cnt;
    var useB = cardB(t), bar = null;
    var pracOn = t.type === 'cards' && t.status !== 'skipped' && t._q && t._prac && t._q.some(function (k) { return t._prac[k]; });   // T132 연습 중 = 카드 수 그대로 (옛: 끝난 문항이라 '4/5' 문항 번호)
    if ((t.type === 'cards' || t.type === 'diag') && (!finished(t) || pracOn)) {   // T154b 진단도 문항 수로
      var dn = t.steps.filter(function (s) { return s.sub; }).length, nn = t.steps.length;
      r = dn / Math.max(1, nn); cnt = Math.min(nn, dn + 1) + '/' + nn;
    } else if (useB) {   // T146zd B안: 위 막대 = 이 문항의 카드(단계) 점, 숫자 = 지금 카드 / 카드 수
      var kB = this.bIdx(t);
      bar = dotsB(t.steps.length, kB); cnt = (kB + 1) + '/' + t.steps.length;
    } else { r = ts.filter(finished).length / Math.max(1, ts.length); cnt = (i + 1) + '/' + ts.length; }
    var top = el('header', { class: 'bar-top back' }, iconBtn('x', L.close, function () { if (U.activeKind) U.activeKind(''); self.closeTask(); }, { 'data-act': 'close-task' }), bar || prog(r), el('span', { class: 'count', 'data-act': 'count' }, cnt));
    var foot = el('footer', { class: 'foot' }), stage;
    this._skipWord = null;
    if (this._fbT === t.task_id && !finished(t) && t.steps.some(function (s) { return !s.sub; }) && H.teacherSaid(t)) stage = this.notesStage(t, foot);   // 12/25 띠에서 왔는데 아직 다 안 푼 문항(카드, 읽기, 문답, 미션): 선생님 글을 모두 먼저
    else if (t.type === 'cards' && (pracOn || (!finished(t) && t.steps.some(function (s) { return !s.sub; })))) stage = this.cardStage(t, foot);
    else if (t.type === 'diag' && !finished(t) && t.steps.some(function (s) { return !s.sub; })) stage = this.diagStage(t);
    else if (finished(t) || !t.steps.some(function (s) { return !s.sub; })) stage = this.doneStage(t, foot);
    else if (useB) stage = this.cardStageB(t, foot, ts.length > 1 ? (i + 1) + '/' + ts.length : '');
    else stage = this.stepStage(t, foot);
    var scnt = stage.getAttribute && stage.getAttribute('data-count'); if (scnt) top.querySelector('[data-act="count"]').textContent = scnt;   // T093 보여 주기 = 본 순서
    if (!finished(t)) top.appendChild(iconBtn('dots', L.more, function () { self.moreSheet(t); }, { 'data-act': 'task-more', 'aria-haspopup': 'dialog' }));   // 12/11 HW2 C5 건너뛰기 단추들 → 머리줄 ⋯ 안 (누르는 자리는 아래에서 위로)
    var app = this.shell(top, stage, foot);
    var activeSt = (t.steps || []).filter(function (s) { return !s.sub; })[0];
    if (U.activeKind) U.activeKind(activeSt ? activeSt.kind : '');
    app.setAttribute('data-task', t.task_id); app.setAttribute('data-type', H.typeKey(t));
    return app;
  };

  /* T146zo 예문 속 카드 단어(어간)를 처음 한 번 <b class="tw"> 로 — 글자 노드만 바꿈(누르기 기능 그대로) */
  function boldWord(node, c) {
    var ko = String(c.ko || c.display || '').split('/')[0].trim().replace(/[.?!]$/, ''); if (!ko || ko.charAt(0) === '-') return;
    var keys = [ko, ko.replace(/다$/, ''), ko.replace(/하다$/, ''), ko.replace(/다$/, '').slice(0, -1)].filter(function (k, i, a) { return k && k.length >= (i ? 2 : 1) && a.indexOf(k) === i; });
    var tw = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), n, list = [];
    while ((n = tw.nextNode())) list.push(n);
    for (var k = 0; k < keys.length; k++) for (var i = 0; i < list.length; i++) {
      var p = list[i].nodeValue.indexOf(keys[k]); if (p < 0) continue;
      var r = list[i].splitText(p); r.splitText(keys[k].length);
      var b = document.createElement('b'); b.className = 'tw'; r.parentNode.replaceChild(b, r); b.appendChild(r); return;
    }
  }
  /** T146j 카드 첫 예문 + 영어 뜻 (card.example_en, 없으면 web/xe) — '예문 더 보기'와 같은 꼴 */
  App.prototype.exNode = function (c, t) {
    var en = el('span', { class: 'small', lang: 'en', 'data-act': 'ex-en' }, c.example_en || '');
    if (!c.example_en) U.exEn(c.example).then(function (x) { if (x) en.textContent = x; else en.remove(); });
    var mk = this.markable(c.example, { cls: 'ex', task_id: t.task_id, where: 'card-example' });
    boldWord(mk, c);   // T146zo 기준 화면: 예문 속 그 단어 굵게·밑줄
    var box = el('div', { class: 'cn-ex exbox', 'data-act': 'card-example' }, mk, U.romanNode(c.example, true), en);
    if (!c.example_en) U.exHide(c.example, box);   // T088 입문 예문 숨김
    return box;
  };
  /** 12/10 SP1 속도: 앞면을 보는 동안 이 카드 뒷면 조각(cn 선생님 설명·xe 예문 영어·tts 소리 목록)과 다음 카드 조각(nu 뉘앙스·cn·xe·tts)을 미리 받음.
   *  ui.js 의 같은 기억(CN·XE·NU)에 들어가 뒷면·다음 카드를 그릴 때 망을 기다리지 않음. 받기만 하고 화면은 건드리지 않음 */
  App.prototype.warmCards = function (t, c) {
    try {
      var nx = t._q && t._q.length > 1 ? t.cards[t._q[1]] : null;
      [c, nx].forEach(function (x, i) {
        if (!x || !x.ko) return;
        U.cardNote(x);
        if (x.example && !x.example_en) U.exEn(x.example);
        if (H.ttsFind && H.cardForms) H.shownForms(x).forEach(function (f) { H.ttsFind(f); });   // 듣기 단추의 선생님 소리 목록(tts/<n>.json)
        if (i && !U.isPattern(x)) U.nuance(x.ko, x.en_ask || x.en);
      });
    } catch (e) { /* 미리 받기는 덤 */ }
  };
  /** 12/25 낱말 옆 발음 [익따]와 '왜 이렇게 소리 나요?' = 앱 노트의 실제 발음·규칙(T146k). 노트가 없으면 계산값 */
  App.prototype.fillSound = function (inn, c) {
    U.cardSound(c).catch(function () { return undefined; }).then(function (n) {
      if (!inn.isConnected || n === undefined) return;
      H.setSounds(inn.querySelector('[data-act="mean"]'), c, n);
      var po = inn.querySelector('[data-act="pron-box"]'), pl = po && H.pronLine(c.ko, n, c);
      if (po) { po.innerHTML = ''; if (pl) po.appendChild(pl); }
    });
  };
  /** T146g 카드 뒷면 앱 노트: 선생님 설명(t3 = 한국어, 아니면 영어 설명) · 이렇게도 써요 · 예문(앱 예문 중 카드 예문과 다른 것 2개) */
  App.prototype.fillNote = function (box, c, t, onAny) {
    var self = this;
    U.cardNote(c).then(function (n) {
      if (!n || !box.isConnected) return;
      var stg = box.closest && box.closest('[data-act="card"]');
      if (n.k === 'pattern' && stg && !stg.querySelector('[data-act="pattern-tag"]')) stg.firstChild.insertBefore(el('span', { class: 'ptag', 'data-act': 'pattern-tag' }, U.tx('Grammar pattern', '문형', 2)), stg.firstChild.firstChild);
      var ko3 = (U.TIER[U.level()] || 0) >= 3, x = ko3 ? (n.x || n.xe) : (n.xe || n.x);
      if (x) box.appendChild(el('div', { class: 'cn-card', 'data-act': 'cn-explain' }, el('b', {}, L.tNote), U.structNode(x, x === n.x ? 'ko' : 'en')));   // T146zv 줄글 → 줄마다·나열은 목록
      var fm = n.fm && (ko3 ? n.fm[0] || n.fm[1] : n.fm[1] || n.fm[0]);
      if (fm) box.appendChild(el('div', { class: 'cn-card', 'data-act': 'cn-form' }, el('b', {}, L.tForm), U.structNode(fm, fm === n.fm[0] ? 'ko' : 'en')));   // 12/25 시끄럽다 → 시끄러워요
      var exs = function (list, src) { return list.map(function (e) { return el('div', { class: 'cn-ex' }, self.markable(e[0], { cls: 'ex', task_id: t.task_id, where: 'card-example' }), U.romanNode(e[0], true), e[1] ? el('span', { class: 'small', lang: 'en' }, e[1]) : null, src && e[2] ? el('span', { class: 'cn-src', 'data-act': 'ex-src' }, e[2]) : null); }); };
      var ex = (n.e || []).filter(function (e) { return e[0] !== c.example; }).slice(0, 2), shown = [c.example].concat(ex.map(function (e) { return e[0]; }));
      if (ex.length) box.appendChild(el('div', { class: 'cn-card', 'data-act': 'cn-examples' }, el('b', {}, L.tEx), exs(ex)));
      // 12/25 사전 예문 = 우리 예문과 따로, 출처를 작게 (card_notes.py dx)
      var dx = (n.dx || []).filter(function (e) { return e && e[0] && shown.indexOf(e[0]) < 0; }).slice(0, 2);
      if (dx.length) box.appendChild(el('div', { class: 'cn-card', 'data-act': 'cn-dict' }, el('b', {}, L.tDict), exs(dx, true)));
      // T146q (선생님 S4) 표현 = 뜻밖의 쓰임(p[5] 's') · 편한 말·줄임말('c') · 그 밖(자주 쓰는 표현) 따로 — card_notes.py phrase_kinds [기본안]
      [['s', L.tAlso, 'cn-phrases'], ['', L.tCommon, 'cn-common'], ['c', L.tCasual, 'cn-casual']].forEach(function (g) {
        var ps = (n.p || []).filter(function (p) { return (p[5] || '') === g[0]; }); if (!ps.length) return;
        box.appendChild(el('div', { class: 'cn-card', 'data-act': g[2] }, el('b', {}, g[1]), ps.map(function (p) {
          var nu = ko3 ? (p[3] || p[4]) : (p[4] || p[3]);
          return el('div', { class: 'cn-ph' }, el('span', { lang: 'ko', class: 'cn-k' }, p[0]), p[1] ? el('span', { class: 'small', lang: 'en' }, p[1]) : null,
            p[2] ? self.markable(p[2], { cls: 'ex', task_id: t.task_id, where: 'card-example' }) : null, nu ? el('span', { class: 'small' }, nu) : null);
        })));
      });
      // 12/25 (선생님 11:04~11:06) 헷갈리기 쉬운 말(cf) · 비슷한 말(nr, 쓰임이 갈리는 예문 np) · 반대말(op) — 단어 앱과 같은 자료, 없으면 칸이 안 보임
      var why = function (ko, en) { var w = ko3 ? ko || en : en || ko; return w ? el('div', { class: 'cn-why' }, U.structNode(w, w === ko ? 'ko' : 'en')) : null; };
      var word = function (ko, en) { return el('span', {}, el('span', { lang: 'ko', class: 'cn-k' }, ko), en ? el('span', { class: 'small', lang: 'en' }, ' ' + en) : null); };
      if ((n.cf || []).length) box.appendChild(el('div', { class: 'cn-card', 'data-act': 'cn-mix' }, el('b', {}, L.tMix), n.cf.map(function (x) { return el('div', { class: 'cn-ph' }, word(x[0], x[1]), why(x[2], x[3])); })));
      if ((n.nr || []).length) box.appendChild(el('div', { class: 'cn-card', 'data-act': 'cn-near' }, el('b', {}, n.nr.length > 1 ? U.tx('Similar words', '비슷한 말', 2) : U.tx('Similar word', '비슷한 말', 2)),
        n.nr.map(function (x) { return el('div', { class: 'cn-ph' }, word(x[0]), why(x[1], x[2])); }),
        n.np && n.np[0] ? el('div', { class: 'cn-ex' }, [n.np[0], n.np[1]].filter(Boolean).map(function (s) { return self.markable(s, { cls: 'ex', task_id: t.task_id, where: 'card-example' }); }), n.np[2] ? el('span', { class: 'small', lang: 'en' }, n.np[2]) : null) : null));
      if ((n.op || []).length) box.appendChild(el('div', { class: 'cn-card', 'data-act': 'cn-opposite' }, el('b', {}, U.tx('Opposite', '반대말', 2)), el('div', { class: 'cn-ph' }, word(n.op.join(', ')))));
      if (onAny && box.childNodes.length) onAny();   // T146p 내용이 생겼을 때만 버튼을 보임
    });
  };
  /* 단어 카드: 단어 46px → [마이크][답 보기] → 뜻 + 「문장 속 쓰임」 → [다시][알아요] */
  App.prototype.cardStage = function (t, foot) {
    var self = this, inn = el('div', { class: 'in' }), stage = el('section', { class: 'center-stage', 'data-act': 'card' }, inn);
    t._prac = t._prac || {};   // T132 '몰랐어요' 카드 = 첫 번에 서버에 저장(목록 숫자가 바로 오름) + 이 기기에서만 다시 연습(저장 0)
    var live = function (k) { return !t.steps[k].sub || t._prac[k]; };
    if (t._q && !t._q.filter(function (k) { return !t.steps[k].sub; }).length && t.steps.some(function (s) { return !s.sub; })) t._q = null;   // T146zr 순서표가 비었는데 안 한 카드가 있으면 다시 셈 ('9 cards done' ↔ 목록 1/9)
    if (!t._q) { t._q = []; t._att = {}; t._first = {}; t.steps.forEach(function (s, k) { if (!s.sub) t._q.push(k); }); if (t.mode === 'new') mixQ(t); }
    t._q = t._q.filter(live);
    if (!t._q.length) return this.doneStage(t, foot);
    /* T093 §5 새 단어 = ① 보여 주기(점수·SRS 0, [Next]만) → ② 사이 화면 한 장 → ③ 확인(몰랐어요/알았어요·점수·SRS). 복습은 바로 ③.
       본 것은 이 기기에 hw_shown_<task_id> (다시 열어도 보여 주기를 되풀이하지 않음) */
    if (t.mode === 'new') {
      var shk = 'hw_shown_' + t.task_id, sh = t._sh || (t._sh = U.store.get(shk, {}) || {});
      var order = t.steps.map(function (s, k) { return k; }).filter(function (k) { return !t.steps[k].sub; });
      var notYet = order.filter(function (k) { return !sh[k]; });
      if (notYet.length) return this.showStage(t, foot, notYet[0], order.length - notYet.length + 1, order.length, shk);
      if (!sh.gate) return this.gateStage(t, foot, shk, order.length);
    }
    var idx = t._q[0], c = t.cards[idx], step = t.steps[idx], phase = t._phase === idx ? 'back' : 'front';
    var typedRes = t._typed && t._typed.idx === idx ? t._typed : null, rec = t._rec && t._rec.idx === idx ? t._rec.r : null;
    stage.setAttribute('data-card', c.item_id); stage.setAttribute('data-phase', phase);
    var cen = phase === 'front' ? U.cardAsk(c) : U.cardEn(c);   // T146j 형용사 = to be ___ · T125 앞면(시험 문제)엔 한글 답 없음
    if (U.isPattern(c)) inn.appendChild(el('span', { class: 'ptag', 'data-act': 'pattern-tag' }, U.tx('Grammar pattern', '문형', 2)));
    else inn.appendChild(el('p', { class: 'clabel', 'data-act': 'card-label' }, t._prac[idx] ? U.tx('Practice again — already saved', '한 번 더 연습 — 저장됨', 2) : t.mode === 'new' ? U.tx('Check', '확인', 2) : U.tx('Review', '복습', 2)));   // T132 · T093 새 단어 = 보여 주기 뒤 '확인' 단계 · 복습은 그대로   // T146j 문형은 단어 카드가 아님
    var wordEl = el('div', { class: 'word' + (long(cen) ? ' long' : '') + (phase === 'back' ? ' after' : ''), lang: 'en' }, cen);
    inn.appendChild(wordEl);
    if (phase === 'front' && !U.isPattern(c)) U.posTag(c, wordEl);   // T090b 품사·뜻 갈림 = 플래시카드 데이터 그대로
    if (phase === 'front' && !U.isPattern(c)) U.nuLine(c, wordEl);   // T130c 헷갈리는 묶음 = 구분 뉘앙스 한 줄(한글 0)
    if (phase === 'front') this.warmCards(t, c);   // 12/10 SP1 속도: 앞면을 보는 동안 뒷면·다음 카드 조각을 미리 받음
    if (c.hint) inn.appendChild(el('p', { class: 'hint1 whint', 'data-act': 'word-hint', lang: 'en' }, c.hint));   // T140 뜻 같은 다른 말 꼬리표
    // T094 (선생님 11/07) 앞면 = 글자 수 모양(□□요) + [힌트](첫 음절·첫 자음) — 옛 T146t '첫 글자' 자동 힌트 대신. 힌트 쓰면 맞아도 SRS 어려움(2)
    t._hint = t._hint || {};
    // T131b 힌트는 카드 한 번 보기(시도)마다 따로: 키 = 카드:시도. 시도·누른 시각을 서버에 남김 (학생 11/10 카드 12장 중 10장 '힌트')
    var hkey = idx + ':' + (t._att[idx] || 0), shownAt = Date.now();
    var hst = { used: !!t._hint[hkey], onHint: function () { t._hint[hkey] = 1; (t._hintLog = t._hintLog || {})[idx] = (t._hintLog[idx] || []).concat([{ att: (t._att[idx] || 0) + 1, ms: Date.now() - shownAt }]); } };
    // E 혀끝 단추(선생님 11/19): 키 = 카드:시도(힌트와 같음). 'open' = 앞면에서 힌트 보는 중 · 2/1 = [이제 알아요]/[그래도 몰라요] → 뒷면 [Next] 로 그 값을 보냄
    t._tip = t._tip || {};
    var tip = t._tip[hkey], ansSrc = H.cardForms(c)[0] || c.display || c.ko;
    var shr = phase === 'front' && tip !== 'open' ? U.shapeRow(ansSrc, Object.assign({ pos: c.pos }, hst)) : null;
    if (shr) inn.appendChild(shr);
    if (phase === 'front' && tip === 'open') inn.appendChild(el('p', { class: 'tip-hint', lang: 'ko', 'data-act': 'tip-hint' }, U.tipHint(ansSrc, { pos: c.pos })));   // 답은 안 보임: 첫 음절(짧은 말은 첫 자음) + 빈칸
    var gone = false;
    function finish(rating) {
      if (gone) return; gone = true;   // T140 서버 답을 기다리는 동안 한 번 더 누르면 같은 카드를 또 보내고 다음 카드를 건너뛰던 것
      var first = t._first[idx] !== undefined ? t._first[idx] : rating, att = (t._att[idx] || 0) + 1;
      t._tries = t._tries || {}; (t._tries[idx] = t._tries[idx] || []).push(typedRes ? typedRes.text : '');   // T131b 시도마다 쓴 답 (옛: 1·2번째 쓴 답은 버림)
      var firstHint = !!t._hint[idx + ':0'];
      // T132 (학생 11/09 '복습 11/21에서 안 넘어감') 옛: '몰랐어요'는 3번째까지 저장 안 함 + 시도 수는 이 기기 메모리에만 → 모르는 카드만 남으면
      // 숫자가 안 오르고, 앱을 닫았다 열면 시도 수가 0으로 돌아가 영영 저장 안 됨. 이제 첫 '몰랐어요'에 첫 시도 기준 답을 저장하고, 연습은 이 기기에서만
      if (t._prac[idx]) {   // 저장 끝난 카드의 연습: 다시 몰랐어요면 한 번 더(최대 3번 보기), 알았어요면 빼기. 서버 0
        t._phase = null; t._typed = null; t._rec = null; t._q.shift();
        if (rating === 1 && att < CARD_SEE_MAX) { t._att[idx] = att; t._q.push(idx); } else delete t._prac[idx];
        self.render(); return;
      }
      var again = rating === 1 && att < CARD_SEE_MAX;
      if (again) { t._first[idx] = first; t._att[idx] = att; }
      var rr = rec, typed = typedRes, tries = t._tries[idx];
      t._phase = null; t._typed = null; t._rec = null; t._q.shift();
      if (again) { t._prac[idx] = 1; t._q.push(idx); }
      var ans = { rating: first, attempts: att };
      if (tries && tries.some(Boolean)) ans.tries = tries.slice(0, 3);
      if (typed) { ans.typed = typed.text; delete ans.rating; if (typed.cf) ans.cf = typed.cf[0]; }   // T130c 서버도 틀림
      else if (att > 1 && tries && tries[0]) { ans.typed = tries[0]; delete ans.rating; }   // T131b 마지막엔 안 썼어도 처음 쓴 답으로 채점 (첫 시도 기준 = 옛 rating 과 같음)
      if (firstHint) { ans.hint = 1; if (ans.rating > 2) ans.rating = 2; }   // T094 서버도 같은 상한 · T131b 첫 시도에 누른 힌트만 (점수는 첫 시도 기준)
      if (t._tip[idx + ':0']) { var tv0 = t._tip[idx + ':0']; ans.tip = 1; ans.hint = 1; if (ans.rating > 2) ans.rating = 2; U.tipLog({ d: self.day && self.day.dayset_id, t: t.task_id, s: step.step_id, tip: tv0 === 3 ? 3 : tv0 === 2 ? 2 : 1, sent: ans.typed !== undefined ? { typed: 1, hint: 1 } : { rating: ans.rating, hint: 1 } }); }   // E 첫 시도에 '혀끝' = 서버엔 힌트 + 거의/모름(아는 값), 폰엔 혀끝 기록 · 12/18 tip 3 = 힌트 본 뒤 직접 씀(서버는 쓴 답 채점 + 힌트 상한)
      if (t._hintLog && t._hintLog[idx]) ans.hint_log = t._hintLog[idx].slice(0, 3);
      if (rr) ans.said = 1;
      self.submitStep(t, step, ans, rr ? function () { return U.blobToB64(rr.blob).then(function (b64) { return { b64: b64, mime: rr.mime }; }); } : null, null);
      self.dupCards(t, idx, ans);   // T146zy 같은 낱말 카드는 한 번만
      self.render();   // T140 다음 카드를 바로 (보내기는 줄에서 차례로)
    }
    if (phase === 'front' && tip === 'open') {   // E 힌트를 본 뒤: [그래도 몰라요]=1(다시 나옴) · [이제 알아요]=2(거의 = FSRS Hard). 누르면 답을 보여 주고 [Next]
      // 12/18 (S012 '힌트를 누르면 직접 써서 끝낼 수 없음') 힌트 뒤에도 답 칸을 둠: 쓰면 [Know it] 이 [Check] 로 바뀌고 쓴 답을 채점(힌트 표시는 그대로 → 서버 상한 2).
      //   안 쓰면 옛 그대로 [Don't know]=1 · [Know it]=2. 12/11 HW2 C1 에서 힌트 단추 둘을 하나로 합칠 때 '힌트 뒤 쓰기'(T094 칸 옆 Hint)가 함께 빠졌던 것 (kwd-ops PR #3 와 같은 고침)
      inn.appendChild(el('p', { class: 'hint1', 'data-act': 'tip-note' }, U.tx('Type it now, or tap one.', '이제 써 보거나 하나를 누르세요.', 1)));
      var pickTip = function (r) { return function () { t._tip[hkey] = r; t._phase = idx; t._draft = null; self.render(); }; };
      var yesB = null, tipDone = false, tipTyped = function (v) {
        if (tipDone) return; tipDone = true;
        var ck = U.cardCheck(v, c); t._typed = { idx: idx, text: v, status: ck.status, target: ck.target, pd: ck.pd || null, cf: ck.cf || null };
        t._tip[hkey] = 3; t._phase = idx; t._draft = null; self.render();
      };
      var tinp = U.textInput({ placeholder: /\s/.test(String(c.ko || '').trim()) ? L.typePhrase : L.typeHere, lang: 'ko', onEnter: function () { U.readKo(tinp, function (v) { if (v) tipTyped(v); }); } });
      if (t._draft && t._draft.idx === idx) tinp.value = t._draft.v;
      tinp.addEventListener('input', function () { t._draft = { idx: idx, v: tinp.value }; if (yesB) { var lb = tinp.value.trim() ? L.check : L.got; if (yesB.textContent !== lb) yesB.textContent = lb; } });
      inn.appendChild(el('div', { class: 'card-in ans-row', 'data-act': 'ans-row' }, tinp, this.micSq(t, idx)));
      if (rec) inn.appendChild(el('div', { class: 'rec-ok', 'data-act': 'rec-ok' }, el('p', { class: 'hint1' }, L.recOk), U.player(URL.createObjectURL(rec.blob), { sec: rec.sec, act: 'my-rec' })));
      foot.appendChild(B(L.again, 'bad2', pickTip(1), { 'data-rate': '1', 'data-act': 'tip-no' }));   // 12/11 HW2 C4 이름은 앱과 같게(보내는 값 1·2 는 그대로)
      yesB = B(String(tinp.value || '').trim() ? L.check : L.got, 'ok2', function () { if (tipDone) return; U.readKo(tinp, function (v) { if (v) tipTyped(v); else pickTip(2)(); }); }, { 'data-rate': '2', 'data-act': 'tip-yes' });
      foot.appendChild(yesB);
    } else if (phase === 'front') {
      if (c.chunk) inn.appendChild(el('p', { class: 'hint1' }, L.phrase));
      // 12/11 HW2 C1 'Guess first, then check' · 답 모양 예 · 손글씨 자판 안내 줄은 뺌 (안내는 칸 안 흐린 글로)
      // T146k (R20) 답 칸 한 줄 = [In Korean 입력칸][마이크]: 타자·녹음·둘 다 같은 자리. 답 보기는 그 아래 따로, 녹음만 해도 누를 수 있음
      var inp = U.textInput({ placeholder: /\s/.test(String(c.ko || '').trim()) ? L.typePhrase : L.typeHere, lang: 'ko', onEnter: function () { reveal(); } });
      if (t._draft && t._draft.idx === idx) inp.value = t._draft.v;
      inp.addEventListener('input', function () { t._draft = { idx: idx, v: inp.value }; if (showB) { var lb = inp.value.trim() ? L.check : L.show; if (showB.textContent !== lb) showB.textContent = lb; } });   // 12/11 HW2 쓰면 'Check', 안 쓰면 'Show answer' (하는 일 그대로)
      var showB = null;   // T093 §4 답 형식 줄(H.cueNode)은 12/11 HW2 C1 로 뺌
      inn.appendChild(el('div', { class: 'card-in ans-row', 'data-act': 'ans-row' }, inp, this.micSq(t, idx)));
      // T125b (선생님 11/10) 폰 자판 손글씨로 쓰면 그대로 코드 채점 — 안내 1줄 + 방법 링크, 첫 카드에만 (자판별 지원은 결과 파일)
      if (rec) inn.appendChild(el('div', { class: 'rec-ok', 'data-act': 'rec-ok' }, el('p', { class: 'hint1' }, L.recOk), U.player(URL.createObjectURL(rec.blob), { sec: rec.sec, act: 'my-rec' })));
      var revealing = false, reveal = function () {
        if (revealing) return; revealing = true;
        if (t.mode === 'new') seen('cards');
        U.readKo(inp, function (v) {   // T131b 조합 중에 눌러도 조합 끝난 값·홀자모 정리
          if (v) { var ck = U.cardCheck(v, c); t._typed = { idx: idx, text: v, status: ck.status, target: ck.target, pd: ck.pd || null, cf: ck.cf || null }; }   // T090b 품사만 다름 = 거의 맞음
          t._phase = idx; t._draft = null; self.render();
        });
      };
      // E 혀끝: [On the tip of my tongue · show a hint](보조) + [답 보기](주). 답이 다 보이는 뒷면에서는 힌트가 뜻이 없어 앞면에 둠
      foot.appendChild(B(L.hint, 'tip2', function () {   // 12/11 HW2 라절 'Hint'
        if (revealing) return;
        t._hint[hkey] = 1; t._tip[hkey] = 'open'; t._draft = { idx: idx, v: inp.value };   // 12/18 쓰던 글은 힌트 뒤 칸에 그대로
        (t._hintLog = t._hintLog || {})[idx] = (t._hintLog[idx] || []).concat([{ att: (t._att[idx] || 0) + 1, ms: Date.now() - shownAt, tip: 1 }]);
        self.render();
      }, { 'data-act': 'tip' }));
      showB = B(t._draft && t._draft.idx === idx && String(t._draft.v || '').trim() ? L.check : L.show, 'pri', reveal, { 'data-act': 'show' });
      foot.appendChild(showB);
      if (t._q.length > 1) this._skipWord = function () { self.skipWord(t, idx); };   // 12/11 HW2 C5 '이 단어 건너뛰기'는 머리줄 ⋯ 안
      else if (t._skipW && t._skipW[idx]) inn.appendChild(el('p', { class: 'hint1', 'data-act': 'skip-word-last' }, U.tx('This is the word you skipped. To stop here, tap ⋯ at the top and “Skip the rest of the words”.', '건너뛴 단어예요. 여기서 그만하려면 위의 ⋯ 에서 ‘남은 단어 건너뛰기’를 누르세요.')));
    } else {
      inn.appendChild(el('p', { class: 'mean' + (long(c.display) ? ' long' : ''), lang: 'ko', 'data-act': 'mean' }, H.formsNode(c)));   // T146q L4 두 꼴이면 꼴마다 소리 버튼
      var rn = U.romanNode(H.shownForms(c).join(' / ')); if (rn) inn.appendChild(rn);
      inn.appendChild(wordEl);   // T146zo 영어 뜻은 한국어 아래
      var wh = inn.querySelector('[data-act="word-hint"]'); if (wh) inn.appendChild(wh);
      if (typedRes && typedRes.status !== 'correct' && typedRes.status !== 'close') inn.appendChild(el('div', { class: 'res bad res2', 'data-act': 'typed-wrong', style: { textAlign: 'left', width: '100%' } },   // 12/11 HW2 C3 틀림 = 두 줄(쓴 답 / 정답)
        el('div', { class: 'r2-row', 'data-act': 'you-wrote' }, el('span', { class: 'r2-l' }, U.tx('You wrote', '쓴 답', 2)), el('b', { lang: 'ko' }, typedRes.text)),
        el('div', { class: 'r2-row', 'data-act': 'answer-is' }, el('span', { class: 'r2-l' }, U.tx('Answer', '정답', 2)), el('b', { lang: 'ko' }, String(typedRes.target || H.cardForms(c)[0] || c.ko || '')))));
      else if (typedRes) inn.appendChild(el('div', { class: 'res ' + (typedRes.status === 'correct' ? 'ok' : 'close'), style: { textAlign: 'left', width: '100%' } }, U.diffNode(typedRes.text, typedRes.target)));
      if (typedRes && typedRes.pd) inn.appendChild(U.posLine(typedRes.pd));   // T090b '뜻은 맞음, 품사 다름' 한 줄
      if (typedRes && typedRes.cf) inn.appendChild(U.cfLine(typedRes.cf, c._nu, H.cardForms(c)[0] || c.ko));   // T130c 묶음의 다른 낱말 = 틀림 + 차이
      // T146g 답을 본 뒤 = 플래시카드 앱 카드처럼 선생님 설명 · 이렇게도 써요 · 예문 (같은 데이터 web/cn)
      // T146k (R17) 발음·첫 예문·내 녹음은 보이고, 선생님 설명·예문 더 보기는 처음엔 닫힘(누르면 열림, 이 카드에서 연 것만 기억)
      var cnBox = el('div', { class: 'cn', 'data-act': 'card-note' });
      [el('div', { class: 'pron-box', 'data-act': 'pron-box' }), c.example ? this.exNode(c, t) : null,
        rec ? U.player(URL.createObjectURL(rec.blob), { sec: rec.sec, act: 'my-rec' }) : null].filter(Boolean).forEach(function (x) { inn.appendChild(x); });
      var extra = [c.note ? U.structNode(c.note, null, 'small') : null, c.explain ? U.structNode(c.explain, null, 'small') : null, cnBox].filter(Boolean);
      // T146p 설명·예문이 하나도 없으면 버튼을 안 만듦(앱 노트가 늦게 오면 그때 보임) · 있으면 접힌 채
      var shut = t._more !== idx + 1, body = el('div', { class: 'more-body', hidden: shut ? true : null }, extra), has = !!(c.note || c.explain);
      var moreBtn = el('button', { class: 'more', type: 'button', hidden: has ? null : true, 'aria-expanded': String(!shut), 'data-act': 'more', onclick: function (e) { var o = body.hasAttribute('hidden'); if (o) body.removeAttribute('hidden'); else body.setAttribute('hidden', ''); t._more = o ? idx + 1 : null; e.currentTarget.setAttribute('aria-expanded', String(o)); } }, L.cnMore);
      inn.appendChild(moreBtn);
      inn.appendChild(body);
      this.fillSound(inn, c);
      this.fillNote(cnBox, c, t, function () { moreBtn.removeAttribute('hidden'); });
      if (typedRes) {
        var rt = typedRes.status === 'correct' ? 3 : typedRes.status === 'close' ? 2 : 1;
        foot.appendChild(B(L.next, 'pri', function () { finish(rt); }, { 'data-rate': String(rt) }));
      } else if (tip === 1 || tip === 2) {   // E 혀끝에서 고른 값 그대로
        inn.insertBefore(el('p', { class: 'hint1 tip-res', 'data-act': 'tip-res', 'data-rate': String(tip) }, tip === 2 ? U.tx('Almost — with a hint. It comes back a bit sooner.', '거의 — 힌트로 떠올렸어요. 조금 더 빨리 다시 나와요.', 1) : U.tx('Not yet — this card comes back.', '아직 — 이 카드는 다시 나와요.', 1)), inn.firstChild);
        foot.appendChild(B(L.next, 'pri', function () { finish(tip); }, { 'data-rate': String(tip), 'data-act': 'tip-next' }));
      } else {
        foot.appendChild(B(L.again, 'bad2', function () { finish(1); }, { 'data-rate': '1' }));   // T146zo 플래시카드 앱과 같은 색 버튼 · 12/11 HW2 C4 이름도 앱과 같게
        foot.appendChild(B(L.got, 'ok2', function () { finish(3); }, { 'data-rate': '3' }));
      }
    }
    return stage;
  };
  /* T093 같은 묶음 안에서만 순서 섞기(과제 id 로 정해진 순서 — 다시 열어도 같음) */
  function mixQ(t) {
    var h = 0, s = String(t.task_id || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    for (var j = t._q.length - 1; j > 0; j--) { h = (h * 1103515245 + 12345) >>> 0; var r = h % (j + 1), x = t._q[j]; t._q[j] = t._q[r]; t._q[r] = x; }
  }
  /** T093 §5 ① 보여 주기 카드: 한국어·뜻·발음·예문·소리, 단추는 [Next]만 (몰랐어요/알았어요·점수·SRS 0) */
  App.prototype.showStage = function (t, foot, idx, pos, n, shk) {
    var self = this, c = t.cards[idx], inn = el('div', { class: 'in' }), stage = el('section', { class: 'center-stage learn-stage', 'data-act': 'card-show', 'data-card': c.item_id, 'data-count': pos + '/' + n }, inn);
    inn.appendChild(el('p', { class: 'clabel learn', 'data-act': 'card-label' }, U.isPattern(c) ? U.tx('New pattern', '새 문형', 2) : U.tx('New word', '새 단어', 2)));
    inn.appendChild(el('p', { class: 'mean' + (long(c.display) ? ' long' : ''), lang: 'ko', 'data-act': 'mean' }, H.formsNode(c)));
    var rn = U.romanNode(H.shownForms(c).join(' / ')); if (rn) inn.appendChild(rn);
    var cen = U.cardEn(c);
    inn.appendChild(el('div', { class: 'word after' + (long(cen) ? ' long' : ''), lang: 'en', 'data-act': 'show-en' }, cen));
    if (c.hint) inn.appendChild(el('p', { class: 'hint1 whint', 'data-act': 'word-hint', lang: 'en' }, c.hint));
    inn.appendChild(el('div', { class: 'pron-box', 'data-act': 'pron-box' }));
    this.fillSound(inn, c);
    if (c.example) inn.appendChild(this.exNode(c, t));
    foot.appendChild(B(L.next, 'pri', function () { var sh = t._sh; sh[idx] = 1; U.store.set(shk, sh); self.render(); }, { 'data-act': 'show-next' }));
    return stage;
  };
  /** T093 §5 ② 사이 화면: 보여 주기가 다 끝난 뒤 한 장 */
  App.prototype.gateStage = function (t, foot, shk, n) {
    var self = this, inn = el('div', { class: 'in' }), stage = el('section', { class: 'center-stage gate-stage', 'data-act': 'card-gate' }, inn);
    inn.appendChild(el('h2', { class: 'gate-t' }, U.tx('Do you remember them?', '기억나요?', 1)));
    inn.appendChild(el('p', { class: 'hint1 small' }, U.tx(n + (n === 1 ? ' word' : ' words'), n + '개')));
    foot.appendChild(B(L.next, 'pri', function () { var sh = t._sh; sh.gate = 1; U.store.set(shk, sh); self.render(); }, { 'data-act': 'gate-go' }));
    return stage;
  };
  /* 마이크 정사각 버튼: 누르면 녹음, 다시 누르면 멈추고 답 보기 (최대 8초) */
  App.prototype.micSq = function (t, idx) {
    var self = this, R = null, stopping = false;
    var b = el('button', { class: 'btn sq', type: 'button', 'aria-label': L.say, 'data-act': 'say' }, ic('mic'));
    function stop() {
      if (stopping || !R) return; stopping = true;
      R.stop().then(function (r) { if (r) { t._rec = { idx: idx, r: r }; if (t.mode === 'new') seen('cards'); } self.render(); });   // T146k 녹음 뒤에도 앞면 — 답 보기는 학생이 누름
    }
    b.addEventListener('click', function () {
      if (R) return stop();
      R = new U.Recorder(8, function (s) { if (s >= 8) stop(); });
      R.start().then(function () { b.classList.add('on'); b.innerHTML = ''; b.appendChild(ic('stop')); b.setAttribute('aria-label', L.stop); b.setAttribute('data-act', 'say-stop'); },
        function () { R = null; U.toast(L.noMic); });
    });
    return b;
  };

  /* T146q (선생님 K2·S5, R28) 문장 과제 = 상황 한두 줄(누가·어디서·왜) — 설정 언어(한국어 단계면 scene_ko) */
  function sceneNode(t) {
    if (t.type === 'mission' || !(t.scene_en || t.scene_ko)) return null;
    if ((t.type === 'sp_en_ko' || t.type === 'sp_ko_en') && (t.tk === 'translate' || (!t.tk && !U.isDirective(t)))) return null;   // T146w C2·R38 번역 = 문장만, 상황 줄 없음
    var ko = U.lang() === 'ko' && t.scene_ko, x = ko ? t.scene_ko : t.scene_en;   // T146w C2 영어 설정이면 scene_ko 로 대신하지 않음(R41)
    if (!x) return null;
    return el('p', { class: 'scene2', 'data-act': 'scene', lang: x === t.scene_ko ? 'ko' : 'en' }, x);
  }
  /* T146q (선생님 S2, R30) 번역 힌트 낱말 1~2개 = [[ko, en], …] 칩 */
  function hintsNode(t) {
    var h = (t.hints || []).filter(function (x) { return x && x[0]; }); if (!h.length) return null;
    return el('div', { class: 'hints2', 'data-act': 'hints' }, U.CLEAN ? null : el('span', { class: 'cap' }, U.tx('Helpful words', '도움 낱말', 1)),
      h.map(function (x) { return el('span', { class: 'chip' }, el('span', { lang: 'ko' }, x[0]), x[1] ? el('span', { class: 'small', lang: 'en' }, ' = ' + x[1]) : null); }));
  }
  /* T146q (선생님 S6, R33) 고치기 문항: 고칠 곳(t.fix = 문장 안 글자들)을 밑줄·색으로 */
  function fixMarked(node, fix) {
    var fx = [].concat(fix || []).filter(Boolean); if (!fx.length || !node) return node;
    var walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = walk.nextNode())) list.push(n);
    list.forEach(function (tn) {
      var txt = tn.nodeValue, hit = null;
      fx.forEach(function (f) { var i = txt.indexOf(f); if (i >= 0 && (!hit || i < hit[0])) hit = [i, f]; });
      if (!hit) return;
      var frag = document.createDocumentFragment();
      frag.appendChild(document.createTextNode(txt.slice(0, hit[0])));
      frag.appendChild(el('mark', { class: 'fixme', 'data-act': 'fix-mark' }, hit[1]));
      frag.appendChild(document.createTextNode(txt.slice(hit[0] + hit[1].length)));
      tn.parentNode.replaceChild(frag, tn);
    });
    return node;
  }
  /* 단어 카드 밖 문항: 문제 + 지금 단계 하나. 단계의 「완료」 버튼은 아래 고정줄로 */
  App.prototype.promptNode = function (t) {
    if (t.nt === 'say') return el('div', { class: 'pgroup lines' }, t.partner ? el('div', { class: 'bubble', lang: 'ko', 'data-act': 'partner' }, el('div', null, t.partner, t.partner_en ? el('div', { class: 'tiny', lang: 'en' }, t.partner_en) : null)) : null,
      el('div', { class: 'prompt2 en mat2', lang: 'en' }, t.en), t.form ? el('p', { class: 'dir2 form2', lang: 'en', 'data-act': 'form-hint' }, t.form) : null);   // 12/25 내 문장 말하기: 상대의 말 → 할 말
    if (t.nt && t.type === 'write') return el('div', { class: 'pgroup' }, el('div', { class: 'prompt2 en', lang: 'en' }, t.prompt), t.form ? el('p', { class: 'dir2 form2', lang: 'en', 'data-act': 'form-hint' }, t.form) : null, U.cueNode((t.cues || [])[0]));   // 12/25 내 이야기: 상황 → 말투와 문장 수 → 단서
    if (t.type === 'sp_ko_en') return this.markable(t.ko, { cls: 'prompt2 mat2' + (t.nt ? ' lines' : ''), task_id: t.task_id, where: 'sentence' });   // T146u M5 재료 상자
    if (t.type === 'sp_en_ko') { var lit2 = H.litNode ? H.litNode(t) : null; return t.form || lit2 ? el('div', { class: 'pgroup' }, el('div', { class: 'prompt2 en mat2' + (t.nt ? ' lines' : ''), lang: 'en' }, t.en), lit2, t.form ? el('p', { class: 'dir2 form2', lang: 'en', 'data-act': 'form-hint' }, t.form) : null) : el('div', { class: 'prompt2 en mat2', lang: 'en' }, t.en); }   // T146w C4 쓸 꼴 안내 · 05-C7 직역 줄
    if (t.type === 'sp_qa') return this.markable(t.q_ko, { cls: 'prompt2 mat2', task_id: t.task_id, where: 'question' });
    if (t.type === 'write' && t.frame_ko) return el('div', { class: 'pgroup', 'data-act': 'short-write' }, el('p', { class: 'dir2', lang: 'en' }, t.prompt), el('div', { class: 'prompt2 mat2', lang: 'ko', 'data-act': 'frame' }, t.frame_ko), t.frame_en ? el('p', { class: 'dir2 form2', lang: 'en' }, t.frame_en) : null);   // T093b L0~1 짧은 쓰기: 할 일 → 틀(재료 상자) → 영어 뜻
    if (t.type === 'write') return el('div', { class: 'prompt2 en', lang: 'en' }, t.prompt);
    if (t.type === 'grammar') {   // T146u M5 지시(보통 굵기) + 재료(가장 큼·한국어 글꼴·따로 상자) — 'Rewrite …: 영화를 보고 집에 갔어요.'
      var fbn = H.fbNode(t); if (fbn) return fbn;
      var ins = U.choiceIns(t);   // T093 R77 고르기 문항 = 누르기만('write the whole sentence' 지움)
      var cut = t.nt === 'fill' ? ins.search(/:/) : ins.search(/:\s*(?=[^:]*[가-힣])[^:]*$/);   // 12/25 빈칸이 대화 속에 있으면 'A:' 가 또 나옴 → 첫 자리에서 나눔
      var node = (cut > 0 && /[A-Za-z]/.test(ins.slice(0, cut))) ? el('div', { class: 'pgroup' }, el('p', { class: 'dir2', lang: 'en', 'data-act': 'directive' }, ins.slice(0, cut).trim()),
        fixMarked(this.markable(ins.slice(cut + 1).trim(), { cls: 'mat2' + (t.nt ? ' lines' : ''), task_id: t.task_id, where: 'grammar' }), t.fix))
        : fixMarked(this.markable(ins, { cls: 'prompt2 en', task_id: t.task_id, where: 'grammar' }), t.fix);
      var stem = t.stem_ko || t.sentence || '';
      if (stem && node.textContent.indexOf(stem) < 0) node = el('div', { class: 'pgroup' }, node, el('div', { class: 'prompt2 mat2', lang: 'ko', 'data-act': 'grammar-stem' }, stem));
      return node;
    }
    if (t.type === 'ctx') {   // 12/11 HW2 D1 뜻 힌트: 서버 자료에 영어 뜻(hint_en·sentence_en·en)이 있을 때만 (스스로 공부 판과 같은 자리). 지금 서버는 안 보냄 = 안 보임
      var cm = fixMarked(this.markable(t.sentence, { cls: 'prompt2 mat2', task_id: t.task_id, where: 'context' }), t.fix), ce = t.hint_en || t.sentence_en || t.en;
      return ce ? el('div', { class: 'pgroup' }, cm, el('p', { class: 'dir2 ctx-en', lang: 'en', 'data-act': 'ctx-meaning' }, ce)) : cm;
    }
    if (t.type === 'reading') return el('div', { class: 'prompt2', lang: 'ko' }, H.mainTitle(t.title));
    if (t.type === 'listen') return t.q_en ? el('div', { class: 'pgroup' }, this.listenNode(t), el('p', { class: 'dir2', lang: 'en', 'data-act': 'dialogue-q' }, t.q_en)) : this.listenNode(t);   // T146z 대화 확인 질문
    if (t.type === 'mission') {   // T146zx 나열형이면 장면 글은 단서 상자 머리말로(여기선 쓸 낱말만), 끝난 문항은 단서 상자를 여기에
      var cq = this.cuesOf(t, 0), chips = el('div', { class: 'tags', style: { marginTop: '6px' } }, (t.targets || []).filter(function (x) { return !U.CLEAN || !(t.hints || []).some(function (h) { return h && h[0] === x; }); }).map(function (x) { return el('span', { class: 'chip target', lang: 'ko' }, x); }));
      if (cq && (t.turns || []).length === 1) return finished(t) ? el('div', {}, U.cueNode(cq), chips) : chips;
      return el('div', {}, el('div', { class: 'small' }, H.scene(t)), chips);
    }
    return null;
  };
  /* ---------- T146zd B안 (선생님 11/02 "B안 괜찮고"): 읽기·듣기·말하기 = 카드 한 장에 일 하나 (읽기 → 답하기 → 소리 내 읽기), 뒤로·다음 ----------
   * 기준 시안 agents/homework/results/T146zc/B3/안B_카드한장_한정보.html. 서버·데이터 그대로(steps 와 카드 1:1).
   * 끝낸 앞 카드는 같은 화면 안에 숨겨 두고 '뒤로'로 다시 봄(지금 카드의 손글씨·녹음은 지워지지 않음). 처음 안내 문단(HOW)·단계 'n/전체 · 이름' 줄 대신 카드 위 이름표 하나. */
  /* 12/24 (선생님) 모르면 틀린 답을 내지 않고 넘어감: 아래 단추 '모르겠어요'. 문항 하나 = 서버의 건너뜀(채점·과제율에서 빠짐) + 답을 바로 보여 줌.
     읽기처럼 뒤에 할 단계가 더 있으면 이 단계만 비우고 이어 감(끝까지 마치면 그때 서버에 건너뜀) */
  function idkBtn(app, t, st) {
    if (!st || !/^(type_en|hand|ko_answer|dictation|choice)$/.test(st.kind) && !(t.nt && st.kind === 'record' && t.steps.length === 1)) return null;   // 12/25 말하기만 있는 유형에도
    return B(U.tx('I don’t know', '모르겠어요', 1), 'idk', function () { app.idk(t, st); }, { 'data-act': 'idk' });
  }
  App.prototype.idk = function (t, st) {
    var left = t.steps.filter(function (s) { return !s.sub && s !== st; }), said = t.nt === 'read_q' && t.steps.some(function (s) { return s.q !== undefined && s.sub && !s.sub._idk; });
    if (t.nt) this.ntDraft(t, st, '');
    if (t.type === 'reading' && (left.length || said)) { t._idkN = 1; st.sub = { step_id: st.step_id, kind: st.kind, grade_status: 'idk', _idk: 1, auto: null, feedback: [], answer: {} }; t._active = null; this.localCard(t); if (!left.length) { t._idkN = 0; this.sendIdk(t); } this.rerenderList(); return; }   // 12/25 새 읽기: 답한 물음이 있으면 이 물음만
    t._idk = 1; this.skipTask(t);
  };
  var CARD_B = { reading: 1, listen: 1, sp_qa: 1 };
  function cardB(t) { return !!(CARD_B[t.type] && t.steps && t.steps.length && !finished(t) && t.steps.some(function (s) { return !s.sub; })); }
  function dotsB(n, on) {
    var d = el('div', { class: 'dots2', 'data-act': 'step-dots', role: 'progressbar', 'aria-valuemin': '1', 'aria-valuemax': String(n), 'aria-valuenow': String(on + 1) });
    for (var j = 0; j < n; j++) d.appendChild(el('i', { class: j <= on ? 'on' : null }));
    return d;
  }
  function bLabel(t, st) {
    if (t.type === 'reading') {
      if (st.kind === 'read') return U.tx('Read', '읽기') + (t.part && t.part.n && t.part.of > 1 ? ' · ' + U.tx('Part ' + t.part.n + ' of ' + t.part.of, t.part.of + '부분 중 ' + t.part.n) : '');
      if (st.kind === 'ko_answer') return 'Q' + ((st.q || 0) + 1) + ' · ' + U.tx('Answer in Korean', '한국어로 대답');
      if (st.kind === 'record') return U.tx('Read it aloud', '소리 내어 읽기');
    }
    return H.stepLabel(st);
  }
  /** 읽기 뜻 3~6개 = 지문 아래 늘 보임(B안 시안), 더 많으면 낱말을 눌러서만 */
  function glossLine(t) {
    var g = t.gloss || {}, ks = Object.keys(g).filter(function (k) { var v = g[k]; return k && v && (typeof v === 'string' || v.en); });
    if (!ks.length || ks.length > 6) return null;
    var line = el('div', { class: 'gl2', 'data-act': 'gloss-line' }, ks.map(function (k) {
      var v = g[k], en = typeof v === 'string' ? v : v.en;
      return el('span', { class: 'gi' }, el('b', { lang: 'ko' }, k), U.romanNode(k, true), el('span', { lang: 'en', 'data-gk': k }, ' = ' + en));
    }));
    if (U.textGloss) U.textGloss(t.text).then(function (o) {   // T146zj 이 지문만의 뜻이 있으면 그것으로
      ks.forEach(function (k) { var x = o && o[k], sp = line.querySelector('[data-gk="' + k + '"]'); if (x && x.en && sp) sp.textContent = ' = ' + x.en; });
    });
    return line;
  }
  App.prototype.bIdx = function (t) {
    var aid = this.activeStep(t), k = t.steps.map(function (s) { return s.step_id; }).indexOf(aid);
    return k < 0 ? t.steps.length - 1 : k;
  };
  /** 끝낸 카드(읽기 전용): 지문·질문 + 그 단계 결과 */
  App.prototype.bPast = function (t, st) {
    var c = el('div', { class: 'card2', 'data-act': 'step-card', 'data-step': st.step_id, 'data-past': '1' });
    if (t.type === 'reading' && (st.kind === 'read' || st.kind === 'record')) {
      var tt = st.kind === 'read' ? H.mainTitle(t.title) : '';
      if (tt) c.appendChild(el('p', { class: 'ttl2', lang: 'ko' }, tt, U.romanNode(tt, true)));
      var dpp = H.docParts(t), mo = { cls: 'passage', gloss: t.gloss, task_id: t.task_id, where: 'reading' };   // T146zq 설명 읽기 = 설명 상자 + 문장
      if (dpp && st.kind === 'read') { c.appendChild(H.docHow(dpp)); c.appendChild(this.docSents(t, dpp, mo)); }
      else c.appendChild(this.markable(dpp ? dpp.sents.join('\n') : st.kind === 'record' ? (t.read_aloud || t.text) : t.text, mo));
    } else if (t.nt === 'read_q') {   // 12/25 물음은 결과(stepResult)에 함께 있음
    } else if (st.kind === 'ko_answer') {
      c.appendChild(H.qBox(t, st, (t.questions || [])[st.q] || {}));   // T146zq
    } else { var pn = this.promptNode(t); if (pn) c.appendChild(pn); }
    var rs = this.stepResult(t, st); if (rs) c.appendChild(rs);
    return c;
  };
  App.prototype.cardStageB = function (t, foot, pos) {
    var self = this, k = this.bIdx(t), st = t.steps[k], n = t.steps.length, last = k === n - 1;
    var inn = el('div', { class: 'in' }), stage = el('section', { class: 'center-stage flow cardb', 'data-act': 'step-stage', 'data-card': String(k + 1) }, inn);
    var views = [];
    function chip(s) { if (U.CLEAN) return t.part && t.part.n && t.part.of > 1 && s.kind === 'read' ? el('p', { class: 'chip2 steplbl', 'data-act': 'step-label', 'data-step': s.step_id, 'data-kind': s.kind }, t.part.n + ' / ' + t.part.of) : null; return el('p', { class: 'chip2 steplbl', 'data-act': 'step-label', 'data-step': s.step_id, 'data-kind': s.kind }, bLabel(t, s)); }   // T125 진행 숫자는 맨 위 하나만
    for (var j = 0; j < k; j++) {   // 끝낸 앞 카드 (숨김)
      var pv = el('div', { class: 'bview', 'data-view': String(j), hidden: true }, chip(t.steps[j]), this.bPast(t, t.steps[j]));
      views.push(pv); inn.appendChild(pv);
    }
    t._cardB = true;
    var cur = el('div', { class: 'bview', 'data-view': String(k) }, chip(st));
    var card = el('div', { class: 'card2', 'data-act': 'step-card', 'data-step': st.step_id });
    if (t.type !== 'reading') {   // 말하기·듣기: 질문(상황 줄은 첫 카드만)
      var sc = k === 0 ? sceneNode(t) : null; if (sc) card.appendChild(sc);
      var pn = this.promptNode(t); if (pn) card.appendChild(pn);
      var hn = hintsNode(t); if (hn) card.appendChild(hn);
      var pd = k > 0 ? t.steps[k - 1] : null;   // 바로 앞 카드 결과(뜻 쓰기 맞음/거의 등)
      if (pd && pd.sub) { var rs = this.stepResult(t, pd); if (rs) { [].slice.call(rs.querySelectorAll('[data-act="sending-note"]')).forEach(function (x) { x.remove(); }); if (rs.getAttribute('data-act') !== 'sending-note' && rs.textContent.trim()) cur.appendChild(rs); } }   // 12/07 hw-14: 앞 카드(소리 내어 읽기 등)의 'Sending…/Saved ✓' 줄은 다음 카드에 남기지 않음 — 보내는 상태는 끝 화면 띠가 보임
    } else if (t.nt === 'read_q' && k > 1) {   // 12/25 바로 앞 물음의 결과
      var pr = this.stepResult(t, t.steps[k - 1]); if (pr) cur.appendChild(pr);
    } else if (st.kind === 'read') {
      var tt = H.mainTitle(t.title); if (tt && !(U.CLEAN && /^(읽기|Reading)$/.test(tt))) card.appendChild(el('p', { class: 'ttl2', lang: 'ko' }, tt, U.romanNode(tt, true)));
    }
    var box = this.stepInput(t, st);
    box.setAttribute('data-step', st.step_id);
    var cue = H.cueNode(t, st); if (cue) card.appendChild(cue);   // T093 §4 답 칸 바로 위 = 답 형식 + 예
    if (cue && cue.querySelector('.ask-fmt')) { var cl = cur.querySelector('[data-act="step-label"]'); if (cl) cl.remove(); }   // 12/07 hw-14: 'Type the meaning in English' + 'Type what the Korean means…' 처럼 같은 말 두 줄 → 형식 줄 하나
    var db = box.querySelector('[data-act="done"]') || box.querySelector('[data-act="check"]');
    var holder = null;
    if (db) {
      holder = db.parentNode; db.className = 'btn pri';
      if (db.getAttribute('data-act') !== 'check' && !(U.CLEAN && st.kind === 'record')) { var lb = !U.CLEAN && (st.kind === 'hand' || st.kind === 'ko_answer') ? U.tx('Submit answer', '답 보내기') : L.next; db.textContent = lb; db.setAttribute('data-label', lb); }   // 12/11 HW2 'Done' 은 단추 이름으로 쓰지 않음
      if (st.kind === 'record') db.className = 'btn';
    }
    card.appendChild(box);
    cur.appendChild(card);
    if (t.type === 'reading' && st.kind === 'read' && !U.CLEAN) { var gl = glossLine(t); if (gl) cur.appendChild(gl); }
    if (t.type === 'reading' && st.kind !== 'read' && st.kind !== 'record' && t.text)   // 답하는 동안 지문 다시 보기 (B안 보완)
      cur.appendChild(el('details', { class: 'passage-box', 'data-act': 'passage-again', open: t.steps.some(function (s) { return s.kind === 'read'; }) ? null : true }, el('summary', {}, U.tx('See the text', '지문 보기')), this.markable(H.docParts(t) ? H.docParts(t).sents.join('\n') : t.text, { cls: 'passage', gloss: t.gloss, task_id: t.task_id, where: 'reading' })));
    if (t.part && t.part.n && t.part.of > t.part.n && last) cur.appendChild(el('p', { class: 'steplbl', 'data-act': 'part-note' }, U.tx('Part ' + (t.part.n + 1) + ' comes tomorrow.', '다음 부분은 내일 해요.')));
    if (!U.CLEAN && t.steps.some(function (s) { return H.isWaiting(s.sub); })) cur.appendChild(el('p', { class: 'steplbl', 'data-act': 'waiting' }, L.sent));
    views.push(cur); inn.appendChild(cur);
    var idk = U.CLEAN ? idkBtn(self, t, st) : null;
    var back = B(U.CLEAN ? ic('back') : U.tx('Back', '뒤로'), U.CLEAN ? 'back2 sq' : 'back2', function () { show(at - 1); }, U.CLEAN ? { 'data-act': 'card-back', 'aria-label': U.tx('Back', '뒤로') } : { 'data-act': 'card-back' });
    var nextB = B(U.tx('Next', '다음'), 'pri', function () { show(at + 1); }, { 'data-act': 'card-next' });
    foot.appendChild(back); if (idk) foot.appendChild(idk); foot.appendChild(nextB);
    if (db) { foot.appendChild(db); if (holder && holder !== box && !holder.childNodes.length) holder.remove(); }
    var at = k;
    function show(v) {
      at = Math.max(0, Math.min(k, v));
      views.forEach(function (x, j) { x.hidden = j !== at; });
      back.hidden = at === 0; nextB.hidden = at === k; if (db) db.hidden = at !== k; if (idk) idk.hidden = at !== k;
      var cn = self.root.querySelector('[data-act="count"]'); if (cn) cn.textContent = (at + 1) + '/' + n;
      var ds = self.root.querySelectorAll('[data-act="step-dots"] i'); [].forEach.call(ds, function (x, j) { x.classList.toggle('on', j <= at); });
      stage.setAttribute('data-card', String(at + 1));
      if (v !== k || views.length > 1) window.scrollTo(0, 0);
    }
    back.hidden = k === 0; nextB.hidden = true;
    return stage;
  };
  App.prototype.stepStage = function (t, foot) {
    var inn = el('div', { class: 'in' }), stage = el('section', { class: 'center-stage flow', 'data-act': 'step-stage' }, inn);
    var sc = sceneNode(t); if (sc) inn.appendChild(sc);   // T146q R28
    inn.appendChild(this.promptNode(t));
    var hn = hintsNode(t); if (hn) inn.appendChild(hn);   // T146q R30
    if (!U.CLEAN && t.part && t.part.n && t.part.of > 1) inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'part-note' }, L.part + ' ' + t.part.n + ' / ' + t.part.of));   // 맞춤 과제는 part 가 글자('preview' 등)
    var hk = (t.type === 'write' && t.frame_ko) ? 'write_short' : t.type;   // T093b
    var aid0 = this.activeStep(t), st0 = t.steps.filter(function (s) { return s.step_id === aid0; })[0], ctxPick = t.type === 'ctx' && st0 && st0.kind === 'choice';
    if (U.CLEAN) { /* 12/24 하는 법 줄 없음 */ }
    else if (ctxPick) inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'how' }, U.tx('Pick the word that fits.', '알맞은 단어를 고르세요.')));   // 12/11 HW2 라절: 지시 셋 → 한 줄
    else if (H.HOW[hk] && once('how_' + hk)) { inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'how' }, H.how(hk))); if (!U.PREVIEW) seen('how_' + hk); }
    if (t.type === 'reading' && t.text && (!t.steps[0] || t.steps[0].kind !== 'read' || t.steps[0].sub))
      inn.appendChild(el('details', { class: 'passage-box', 'data-act': 'passage-again' }, el('summary', { lang: H.mainTitle(t.title) ? 'ko' : null }, H.mainTitle(t.title) || L.text), this.markable(t.text, { cls: 'passage', gloss: t.gloss, task_id: t.task_id, where: 'reading' })));
    var doneSteps = t.steps.filter(function (s) { return s.sub; }), last = doneSteps[doneSteps.length - 1];
    if (last) { var rs = this.stepResult(t, last); if (rs) { [].slice.call(rs.querySelectorAll('[data-act="sending-note"]')).forEach(function (x) { x.remove(); }); if (rs.getAttribute('data-act') !== 'sending-note' && rs.textContent.trim()) inn.appendChild(rs); } }   // 12/07 hw-14: 앞 단계의 'Sending…/Saved ✓' 줄은 다음 단계 화면에 남기지 않음(옛: 뜻 쓰기 칸 위에 계속 남음) — 결과(맞음·거의 등)만
    if (!U.CLEAN && t.steps.some(function (s) { return H.isWaiting(s.sub); })) inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'waiting' }, L.sent));
    var aid = this.activeStep(t), st = t.steps.filter(function (s) { return s.step_id === aid; })[0], k = t.steps.indexOf(st);
    if (!ctxPick && !U.CLEAN) inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'step-label', 'data-step': st.step_id, 'data-kind': st.kind }, H.stepLabel(st)));
    if (t.steps.length > 1) stage.setAttribute('data-count', (k + 1) + '/' + t.steps.length);   // T125 진행 숫자는 맨 위 하나만 (이 문항의 단계)
    var box = this.stepInput(t, st);
    box.setAttribute('data-step', st.step_id);
    var cue = ctxPick ? null : H.cueNode(t, st); if (cue) inn.appendChild(cue);   // T093 §4 답 칸 바로 위 = 답 형식 + 예
    if (ctxPick) { var wy = box.querySelector('[data-act="why"]'); if (wy) wy.remove(); }
    if (cue && cue.querySelector('.ask-fmt')) { var sl = inn.querySelector('[data-act="step-label"][data-step="' + st.step_id + '"]'); if (sl) sl.remove(); }   // 12/07 hw-14 같은 말 두 줄 → 형식 줄 하나
    var db = box.querySelector('[data-act="done"]') || box.querySelector('[data-act="check"]');   // 12/11 HW2 고르기 'Check' 도 아래 고정 큰 단추 하나로 (cardStageB 와 같음)
    if (db) { var holder = db.parentNode; db.className = st && st.kind === 'record' ? 'btn' : 'btn pri'; var ik = U.CLEAN ? idkBtn(this, t, st) : null; if (ik) foot.appendChild(ik); if (db.getAttribute('data-act') !== 'check' && !(U.CLEAN && st && st.kind === 'record')) { var lb2 = (st && (st.kind === 'hand' || st.kind === 'ko_answer')) ? (U.CLEAN ? L.next : U.tx('Submit answer', '답 보내기')) : L.next; db.textContent = lb2; db.setAttribute('data-label', lb2); } foot.appendChild(db); if (holder && holder !== box && !holder.childNodes.length) holder.remove(); }
    inn.appendChild(box);
    var cn4 = this.stepNotes(t, last); if (cn4) inn.appendChild(cn4);   // 12/25 (채점 6) 미션처럼 차례가 셋 넘는 문항: 앞 차례에 다신 선생님 글도. 바로 앞 차례의 결과와 글은 위에 있고, 그 앞의 것은 물음과 녹음 단추를 밀어내지 않게 아래에 (채점 7의 8번)
    return stage;
  };
  /* T154b 실력 확인: 가운데 문항 하나 (student.js diagNode) — 누르면 바로 다음 문항 */
  App.prototype.diagStage = function (t) {
    var self = this, inn = el('div', { class: 'in' }), stage = el('section', { class: 'center-stage flow', 'data-act': 'diag-stage' }, inn);
    inn.appendChild(this.diagNode(t, function () { if (self.view === 'task' && self.cur === t.task_id) self.render(); }));
    return stage;
  };
  /** 12/25 단어 카드에 선생님이 다신 글 = 낱말 + 글(목소리). 전에는 카드 화면 어디에도 안 보였음. 확인 중(선생님이 다시 거둔 것)은 빼고, 없으면 null */
  App.prototype.cardNotes = function (t) {
    var self = this, rows = (t.steps || []).filter(function (s) { return H.stepSaid(s); }); if (!rows.length) return null;
    return el('div', { class: 'cnotes', 'data-act': 'card-notes' }, rows.map(function (s) {
      var c = (t.cards || []).filter(function (x) { return 'c:' + x.item_id === s.step_id; })[0];
      return el('div', { class: 'cnote', 'data-act': 'card-said', 'data-step': s.step_id }, c ? el('p', { class: 'cnote-w' }, el('b', { lang: 'ko' }, H.shownForms(c).join(' / ')), el('span', { class: 'small', lang: 'en' }, U.cardEn(c))) : null,
        s.sub.feedback.map(function (f, i) { return self.feedbackBox(f, t.task_id + '|' + s.step_id + '|' + i); }));
    }));
  };
  /** 12/25 (채점 6) 문항에 다신 선생님 글을 단계 차례대로 모두: 물음 + 내 답과 채점 + 글. 건너뛴 문항, 풀다 만 문항에서도 보이게. but = 화면에 이미 나온 단계. 없으면 null */
  App.prototype.stepNotes = function (t, but) {
    var self = this, rows = (t.steps || []).filter(function (s) { return s !== but && H.stepSaid(s); }); if (!rows.length) return null;
    if (t.type === 'cards') return this.cardNotes(t);
    return el('div', { class: 'cnotes', 'data-act': 'step-notes' }, rows.map(function (s) {
      var turn = t.type === 'mission' ? (t.turns || [])[s.turn === undefined ? t.steps.indexOf(s) : s.turn] : null;
      return el('div', { class: 'cnote', 'data-act': 'step-said', 'data-step': s.step_id }, turn ? el('div', { class: 'bubble', lang: 'en' }, turn) : null,
        t.type === 'reading' && !t.nt && s.kind === 'ko_answer' ? H.qBox(t, s, (t.questions || [])[s.q] || {}) : null,
        t.type === 'diag' ? s.sub.feedback.map(function (f, i) { return self.feedbackBox(f, t.task_id + '|' + s.step_id + '|' + i); }) : self.stepResult(t, s));
    }));
  };
  /** 단계가 아니라 문항에 다신 글 */
  App.prototype.taskNotes = function (t, to) { var self = this; (t.card_feedback || []).forEach(function (f, i) { to.appendChild(self.feedbackBox(f, t.task_id + '||' + i)); }); };
  App.prototype.notesStage = function (t, foot) {
    var self = this;
    foot.appendChild(B(L.next, 'pri', function () { self.nextTask(); }, { 'data-act': 'next' }));
    var inn = el('div', { class: 'in' }), pn = t.type === 'cards' || t.type === 'diag' ? null : this.promptNode(t), n = this.stepNotes(t);
    if (pn) inn.appendChild(pn); if (n) inn.appendChild(n); this.taskNotes(t, inn);
    return el('section', { class: 'center-stage flow', 'data-act': 'notes-stage' }, inn);
  };
  /* 끝난 문항: 결과·모범 답·선생님 의견 + 「다음」 */
  App.prototype.doneStage = function (t, foot) {
    var self = this, inn = el('div', { class: 'in' }), stage = el('section', { class: 'center-stage' + (t.type === 'cards' ? '' : ' flow'), 'data-act': 'done-stage' }, inn);
    var sbarOn = !U.PREVIEW && this.box.state().s !== 'saved', undo = function () { self._fbT = null; self.unskipTask(t); };
    if (sbarOn) inn.appendChild(this.saveNode());   // T146zx 이 화면에서도 보내는 중 → Done ✓
    if (t.status === 'skipped') {
      var pn0 = t.type === 'cards' ? null : this.promptNode(t); if (pn0) inn.appendChild(pn0);
      if (t._idk) { var mb0 = this.modelBox(t); if (mb0 && mb0.childNodes.length) inn.appendChild(mb0); var cn2 = this.stepNotes(t); if (cn2) inn.appendChild(cn2); this.taskNotes(t, inn); foot.appendChild(B(L.redo, 'ghost txt', function () { t._idk = 0; undo(); }, { 'data-act': 'redo' })); foot.appendChild(B(L.next, 'pri', function () { self.nextTask(); }, { 'data-act': 'next' })); return stage; }   // 12/24 모르겠어요 → 답을 보고 넘어감
      inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'skipped-note' }, L.skippedNote));
      var cn0 = this.stepNotes(t); if (cn0) inn.appendChild(cn0);   // 12/25 한 단계만 하고 건너뛴 문항에 다신 글도
      foot.appendChild(B(L.redo, 'pri', undo, { 'data-act': 'redo' }));
      foot.appendChild(B(L.next, '', function () { self.nextTask(); }, { 'data-act': 'next' }));
      this.taskNotes(t, inn);
      return stage;
    } else if (t.type === 'cards') {
      inn.appendChild(el('div', { class: 'big-ok' }, ic('check')));
      inn.appendChild(el('p', { class: 'prompt2' }, t.cards.length + ' ' + L.cardsDone));
      var cn1 = this.cardNotes(t); if (cn1) inn.appendChild(cn1);
    } else if (t.type === 'diag') {   // T154b 맞고 틀림은 안 보임
      inn.appendChild(el('div', { class: 'big-ok' }, ic('check')));
      inn.appendChild(el('p', { class: 'prompt2', 'data-act': 'diag-done' }, U.tx('Thank you! ' + t.steps.length + ' questions done.', '고마워요! ' + t.steps.length + '문항 끝.')));
      var cn3 = this.stepNotes(t); if (cn3) inn.appendChild(cn3);
    } else {
      var pn = this.promptNode(t); if (pn) inn.appendChild(pn);
      if (t.type === 'mission') (t.turns || []).forEach(function (q) { inn.appendChild(el('div', { class: 'bubble', 'data-act': 'kept-q', lang: 'en' }, q)); });
      if (t._lastRec && t._lastRec.url) inn.appendChild(el('div', { class: 'mine', 'data-act': 'kept-rec' }, el('p', { class: 'steplbl' }, L.yours), U.player(t._lastRec.url, { sec: t._lastRec.sec, act: 'my-rec' })));
      var lastEn = t._lastEn || (this._mineEn || {})[t.task_id];   // 12/07 hw-14: 저장 뒤 서버 값으로 다시 그려도 방금 쓴 영어 답이 남음 (옛: 'Saved ✓' 와 함께 사라짐)
      if (t.nt !== 'read_q' && (t._lastImg || t._lastTyped || lastEn)) inn.appendChild(el('div', { class: 'mine', 'data-act': 'my-answer' }, el('p', { class: 'steplbl' }, L.yours),   // T108e 이 기기에서 방금 쓴 손글씨·사진·타자 (T146u M4b 영어 타자 답도)
        t._lastImg ? el('img', { class: 'thumb', src: t._lastImg, alt: L.yours }) : t._lastTyped ? el('div', { class: 'prompt2', lang: 'ko' }, t._lastTyped) : el('div', { class: 'prompt2 en', lang: 'en' }, lastEn)));
      var pv = false;
      var pvIn = false;   // T146zb 미리 보기도 고르기는 고른 것·정답 (stepResult 안에 미리 보기 줄이 같이 있음)
      t.steps.forEach(function (s) { if (!s.sub) return; if (s.sub.grade_status === 'preview') { pv = true; if (s.kind === 'hand') { var rh = self.stepResult(t, s); if (rh && rh.getAttribute && rh.getAttribute('data-act') === 'local-check') inn.appendChild(rh); } if (s.kind === 'choice') { var rp = self.stepResult(t, s); if (rp && rp.querySelector && rp.querySelector('[data-act="local-result"]')) { inn.appendChild(rp); pvIn = true; } } return; } var rs = self.stepResult(t, s); if (!rs) return; if (rs.getAttribute && rs.getAttribute('data-act') === 'sending-note') { if (sbarOn || inn.querySelector('[data-act="sending-note"]')) return; }   /* 12/07 hw-14 위 띠가 이미 'Sending…' */ inn.appendChild(rs); });   // T146zq 'Saved ✓' 은 한 번만
      if (pv && !pvIn) inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'preview-note' }, L.previewNote));   // T119 미리 보기: 한 줄만
      var failedSend = t.steps.some(function (s) { return s.sub && s.sub.local_error; });
      var sendingNow = t.steps.some(function (s) { return s.sub && s.sub.grade_status === 'sending'; });
      if (U.CLEAN) { /* 12/24 보냄 = 팝업(U.sentPop) */ }
      else if (!failedSend && t.steps.some(function (s) { return H.isWaiting(s.sub); })) inn.appendChild(el('p', { class: 'sent-note', 'data-act': 'waiting' }, L.sent));
      else if (!failedSend && sendingNow) inn.appendChild(el('p', { class: 'sent-note', 'data-act': 'sending-note' }, U.tx('Sending…', '보내는 중…')));
      var mb = this.modelBox(t); if (mb && mb.childNodes.length) { var lab = mb.querySelector('.tiny'); inn.appendChild(mb); }   // T109e 이름표는 modelBox 가 설정 언어로 (모범 답 / 답 예시)
      if (t.type === 'mission') { var rep = null; t.steps.forEach(function (s) { if (s.sub && s.sub.auto && s.sub.auto.mission_report) rep = s.sub.auto.mission_report; }); if (rep) inn.appendChild(H.missionReport(rep)); }
    }
    this.taskNotes(t, inn);
    if (t.type !== 'diag') foot.appendChild(B(L.redo, 'ghost txt', function () { self._fbT = null; self.redoTask(t); }, { 'data-act': 'redo-done' }));   // 12/11 HW2 P2 큰 빨강은 Next 하나   // T146t 보낸 뒤에도 다시 풀기
    foot.appendChild(B(L.next, 'pri', function () { self.nextTask(); }, { 'data-act': 'next' }));
    return stage;
  };

  }
  window.__kwdV2TaskInstall = install;
  if (window.__kwdInstallV2Task) window.__kwdInstallV2Task(install);
})();
