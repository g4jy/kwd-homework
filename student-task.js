/* student-task.js — 문항 화면(카드·단계·손글씨·녹음·진단).
   목록을 그린 뒤, 문항을 열 때 불러옴. 서버로 보내는 줄(submitStep)과 기기 저장 줄은 student.js 에 그대로. */
(function () {
  'use strict';
  function install(C) {
    var App = C.App;
    var HOW = C.HOW;
    var TYPE = C.TYPE;
    var U = C.U;
    var askHow = C.askHow;
    var btn = C.btn;
    var dropHand = C.dropHand;
    var el = C.el;
    var finished = C.finished;
    var mainTitle = C.mainTitle;
    var recAgain = C.recAgain;
    var subTitle = C.subTitle;
    var typeKey = C.typeKey;
  function fbNode(t) {
    var f = t.fb; if (!f || !(f.said || f.situation_en)) return null;
    var box = el('div', { class: 'fbctx', 'data-act': 'fb-context' });
    if (f.situation_en) box.appendChild(el('p', { class: 'fb-sit', lang: 'en', 'data-act': 'fb-situation' }, el('span', { class: 'lab' }, U.tx('In class', '수업에서')), String(f.situation_en)));
    var tg = (f.together || []).filter(function (w) { return w && w.ko; }).slice(0, 4);
    if (tg.length) box.appendChild(el('div', { 'data-act': 'fb-together' }, el('span', { class: 'lab' }, U.tx('Words from that talk', '그때 함께 배운 말')),
      el('div', { class: 'tags fb-words' }, tg.map(function (w) { return el('span', { class: 'chip' }, el('b', { lang: 'ko' }, String(w.ko)), w.en ? el('span', { lang: 'en' }, String(w.en)) : null); }))));
    if (f.said) {   // T146q R33 고칠 곳(t.fix 첫 글자 묶음)에 밑줄·색
      var sd = String(f.said), fx = [].concat(t.fix || []).filter(function (x) { return x && sd.indexOf(x) >= 0; })[0], sp = el('span', { class: 'said', lang: 'ko' });
      if (fx) { var i = sd.indexOf(fx); sp.appendChild(document.createTextNode(sd.slice(0, i))); sp.appendChild(el('mark', { class: 'fixme', 'data-act': 'fix-mark' }, fx)); sp.appendChild(document.createTextNode(sd.slice(i + fx.length))); }
      else sp.textContent = sd;
      box.appendChild(el('p', { class: 'fb-said', 'data-act': 'fb-said' }, el('span', { class: 'lab' }, U.tx('You said', '내가 한 말')), sp));
    }
    if (f.mistake_en) box.appendChild(el('p', { class: 'fb-why', lang: 'en', 'data-act': 'fb-mistake' }, String(f.mistake_en)));
    box.appendChild(el('p', { class: 'prompt2', 'data-act': 'fb-task' }, U.tx('Write it correctly.', '바르게 고쳐 써 보세요.')));
    return box;
  }
  var KINDS = [['word', 'Word', '단어'], ['grammar', 'Grammar', '어법'], ['pron', 'Sound', '발음'], ['meaning', 'Meaning', '뜻 모름']];

  /* ---------- '모르겠어요' 표시: 낱말 누르기(다시 누르면 닫힘) 또는 끌어서 고르기 ---------- */
  function sentOf(full, w) {   // T107c #31 누른 낱말이 든 문장(≤200자). 옛 코드 = 글 앞 200자 → 뒤쪽 낱말은 문장이 빠짐
    var i = w ? full.indexOf(w) : -1;
    if (i < 0) return full.slice(0, 200);
    var a = Math.max(full.lastIndexOf('.', i), full.lastIndexOf('?', i), full.lastIndexOf('!', i), full.lastIndexOf('\n', i)) + 1, b = full.slice(i).search(/[.?!\n]/);
    var s = full.slice(a, b < 0 ? full.length : i + b + 1).trim();
    return s.length <= 200 ? s : full.slice(Math.max(0, i - 90), i + w.length + 90);
  }
  App.prototype.markable = function (text, opts) {
    opts = opts || {};
    var self = this, wrap = el('div', { class: 'mk' }), box = el('div', { class: opts.cls || 'passage', lang: 'ko' }), bar = el('div', { class: 'mark-bar hidden', role: 'status' });
    var active = null, tapped = opts.tapped || {}, lookup = 'gloss' in opts && !!U.readGloss;   // T146zh 읽기 지문만 (번역 문장은 뜻 = 답이라 안 보임)
    var over = {};   // T146zj 이 지문만의 뜻(web/glr) — 과제 gloss·gl 보다 먼저
    if (lookup && U.textGloss) U.textGloss(text).then(function (o) { over = o || {}; });
    String(text || '').split(/(\s+)/).forEach(function (tok) {
      if (!tok || /^\s+$/.test(tok)) { box.appendChild(document.createTextNode(tok)); return; }
      var core = (tok.match(/[가-힣]+/) || [''])[0], g = (opts.gloss || {})[core];
      if (g && U.glossOk && !U.glossOk(core, g)) g = null;   // T146t R35
      var sp = el('span', { class: 'w' + (g && !g.p ? ' g' : ''), 'data-w': core, onclick: function (e) {
        if (!core) return;
        var sel = window.getSelection && window.getSelection(); if (sel && String(sel).trim().length > 1) return;   // 끌어서 고르는 중
        e.stopPropagation();
        if (active === sp) { sp.classList.remove('on'); active = null; bar.classList.add('hidden'); return; }   // 다시 누르면 닫힘
        if (active) active.classList.remove('on');
        active = sp; sp.classList.add('on'); tapped[core] = 1;
        var g1 = over[core] && over[core].en ? over[core] : g;
        show(core, g1);
        if (!g1 && lookup) U.readGloss(core, text).then(function (g2) { if (g2) tapped[core] = 2; if (active === sp) show(core, g2, true); });   // T146zh R48 과제 gloss 에 없으면 gl 파일
      } }, tok);
      box.appendChild(sp);
    });
    function show(span, g, looked) {
      if (U.CLEAN && looked !== 'sel') U.store.set('hw_tapped', 1);
      bar.classList.remove('hidden'); bar.innerHTML = '';
      bar.appendChild(el('div', { class: 'row wrapr', style: { gap: '8px' } },
        g ? el('span', { class: 'grow' }, el('b', { lang: 'ko' }, g.display), ' — ' + g.en) : el('span', { class: 'grow' }, el('b', { lang: 'ko' }, span), !lookup || looked === 'sel' ? null : el('span', { class: 'tiny', 'data-act': 'gloss-wait' }, ' — ' + (looked ? U.tx('no meaning saved yet. Tap “I don’t get this” to ask Dongjae.', '아직 뜻이 없어요. “모르겠어요”로 선생님께 물어요.') : '…'))),
        btn(U.tx('I don’t get this', '모르겠어요'), 'xs', function () { ask(span); }, { 'data-act': 'mark-open' }),
        btn('✕', 'ghost xs', function () { if (active) active.classList.remove('on'); active = null; bar.classList.add('hidden'); }, { 'aria-label': U.tx('Close', '닫기'), 'data-act': 'mark-close' })));
    }
    function ask(span) {
      var kind = '';
      bar.innerHTML = '';
      var kinds = el('div', { class: 'tags', role: 'group', 'aria-label': U.tx('What is hard?', '무엇이 어려워요?') }, KINDS.map(function (k) {
        return el('button', { type: 'button', class: 'tagc', 'data-kind': k[0], onclick: function (e) { kind = kind === k[0] ? '' : k[0]; kinds.querySelectorAll('.tagc').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-kind') === kind); }); e.stopPropagation(); } }, U.tx(k[1], k[2]));
      }));
      bar.appendChild(U.lang() === 'ko' ? el('div', { class: 'small' }, '“', el('b', { lang: 'ko' }, span), '”을(를) 선생님께 보낼까요? (어떤 점이 어려운지 골라도 돼요)')
        : el('div', { class: 'small' }, 'Send “', el('b', { lang: 'ko' }, span), '” to Dongjae? (optional: what kind)'));
      bar.appendChild(kinds);
      bar.appendChild(el('div', { class: 'actions' }, btn(U.tx('Send', '보내기'), 'primary xs', function () {
        U.call('student.mark', { key: self.key, dayset_id: self.day.dayset_id, task_id: opts.task_id || '', text: span, kind: kind, context: sentOf(String(text), span), where: opts.where || '' })
          .then(function () { box.querySelectorAll('.w').forEach(function (w) { if (span.indexOf(w.getAttribute('data-w')) >= 0 && w.getAttribute('data-w')) w.classList.add('marked'); }); if (opts.onMark) opts.onMark(span); bar.classList.add('hidden'); if (active) active.classList.remove('on'); active = null; U.toast(U.tx('Sent to Dongjae — he will explain.', '선생님께 보냈어요. 설명해 줄 거예요.')); }, function (e) { U.toast(e.message); });
      }, { 'data-act': 'mark-send' }), btn(U.tx('Cancel', '취소'), 'ghost xs', function () { bar.classList.add('hidden'); }, {})));
    }
    function onSelect() {
      var sel = window.getSelection && window.getSelection(); if (!sel || sel.isCollapsed) return;
      var txt = String(sel).replace(/\s*\n\s*/g, ' ').trim();
      if (txt.length < 1 || txt.length > 40 || !box.contains(sel.anchorNode) || !/[가-힣]/.test(txt)) return;
      if (active) { active.classList.remove('on'); active = null; }
      show(txt, null, 'sel');
    }
    box.addEventListener('mouseup', function () { setTimeout(onSelect, 0); });
    box.addEventListener('touchend', function () { setTimeout(onSelect, 250); });
    wrap.appendChild(box); wrap.appendChild(bar);
    wrap.tapped = tapped;
    return wrap;
  };
  /* T146c 듣기 = 선생님 목소리만(선생님 녹음·Dongjae 클론, 앱 T150 소리 창고). 목록 tts/<n>.json(tools/tts_map.py)에 있으면 틀고,
     없으면 버튼을 흐리게 + 누르면 1.5초 '준비 중'(바깥 누르면 닫힘). 녹음할 말 목록은 PC가 만듦(_want_hw.json). 브라우저 음성은 안 씀 */
  var TTS = { base: 'https://g4jy.github.io/kwd-app-preview/a/', bk: {}, au: null, toast: 0 };
  function ttsNorm(s) { return String(s || '').trim().replace(/[\s.?!,~]+$/, ''); }
  function ttsFind(text) {
    var k = ttsNorm(text); if (!k) return Promise.resolve(null);
    var b = (k.charCodeAt(0) % 16).toString(16);
    if (!TTS.bk[b]) TTS.bk[b] = fetch('tts/' + b + '.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { delete TTS.bk[b]; return {}; });
    return TTS.bk[b].then(function (m) { return m[k] || null; });
  }
  function ttsSoon() {
    U.toast(U.tx("Dongjae is recording this one — coming soon", '선생님 목소리로 준비 중이에요'), 1500); TTS.toast = Date.now();
  }
  document.addEventListener('click', function (e) {
    if (TTS.toast && Date.now() - TTS.toast < 1500 && !(e.target.closest && e.target.closest('[data-act=listen]'))) {
      document.querySelectorAll('.toast').forEach(function (x) { x.remove(); }); TTS.toast = 0;
    }
  }, true);
  /* T146k 두 꼴(읽다 / 읽어요)이 같이 보이면 둘 다 차례로(R19). 없는 꼴은 '준비 중' 알림(녹음할 말 목록은 tools/tts_map.py 가 카드 표시 꼴까지 넣음) */
  function speakBtn(text) {
    var list = [].concat(text).map(ttsNorm).filter(function (x, i, a) { return x && a.indexOf(x) === i; }), ids = list.map(function () { return null; });
    var b = btn(U.icon('speaker'), 'ghost xs off', function () {
      if (!ids.some(Boolean)) { ttsSoon(); return; }
      if (TTS.au) TTS.au.pause();
      var k = 0, miss = false;
      (function next() {
        while (k < ids.length && !ids[k]) { miss = true; k++; }
        if (k >= ids.length) { if (miss) ttsSoon(); return; }
        var au = TTS.au = new Audio(TTS.base + 'w/' + ids[k++] + '.mp3');
        au.onended = function () { if (TTS.au === au) next(); };
        U.playSafe(au, function () { U.toast(U.tx("Can't play the sound", '소리를 틀 수 없어요'), 1500); }, function () { return TTS.au === au; });   // T146zv 진짜 실패만 알림
      })();
    }, { 'aria-label': U.tx('Listen', '듣기'), 'data-act': 'listen', 'data-forms': String(list.length) });
    var pill = U.speedPill('off');   // T090 속도 알약 = 소리가 있을 때만 보임(소리 단추 바로 오른쪽)
    list.forEach(function (x, i) { ttsFind(x).then(function (id) { ids[i] = id; if (id) { b.classList.remove('off'); pill.classList.remove('off'); } }); });
    var fr = document.createDocumentFragment(); fr.appendChild(b); fr.appendChild(pill);
    return fr;
  }
  /** 카드에 보이는 꼴들: '읽다 / 읽어요' → [읽다, 읽어요] (표시가 한 꼴이면 c.ko 하나) */
  function cardForms(c) { var f = String(c.display || '').split(' / ').map(function (x) { return x.trim(); }).filter(Boolean); return f.length > 1 ? f : [c.ko]; }
  /* T146k 발음(R18) = 실제 소리 [익따]. T146q L3: 규칙 설명은 줄글로 펼치지 않고 '왜?' 버튼(처음 닫힘) 안에 —
     앱 노트에 자모 움직임 재료(web/cn wc·wl = 앱 pron_why.ch·long)가 있으면 플래시카드 앱 '왜?'처럼 받침이 옮겨 가는 움직임 + 규칙 한 줄 */
  var CHO_ = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split(''), JUNG_ = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split(''),
    JONG_ = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'],
    DBL_ = { 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ' };
  function jamoOf(ch) { var c = String(ch || '').charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 ? [CHO_[Math.floor(c / 588)], JUNG_[Math.floor(c % 588 / 28)], JONG_[c % 28]] : null; }
  function whyStage(ko, wl) {
    var st = el('div', { class: 'stage', 'data-act': 'pron-stage' });
    ko.split('').forEach(function (ch, i) {
      var j = jamoOf(ch), syl = el('span', { class: 'syl' });
      if (!j) syl.appendChild(el('i', { class: 't x' }, ch));
      else ['c', 'v', 'f'].forEach(function (s, k) { var x = k === 1 ? j[1] + ((wl || []).indexOf(i) >= 0 ? 'ː' : '') : j[k]; if (x) syl.appendChild(el('i', { class: 't ' + s, 'data-i': String(i), 'data-s': s }, x)); });
      st.appendChild(syl);
    });
    return st;
  }
  function runWhy(box, ko, pr, wc, wl) {
    var st = box.querySelector('.stage'), res = box.querySelector('.res'); if (!st) return;
    wl = wl || [];
    [].forEach.call(st.querySelectorAll('.fly'), function (f) { f.remove(); }); res.classList.remove('on');
    function T(i, s) { return st.querySelector('.t[data-i="' + i + '"][data-s="' + s + '"]'); }
    function sp(i) { return jamoOf(pr[i]) || ['', '', '']; }
    var d = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1, tt = 500 * d;
    [].forEach.call(st.querySelectorAll('.t'), function (x) { var i = +x.getAttribute('data-i'), s = x.getAttribute('data-s'), j = jamoOf(ko[i]); if (!j) return; x.className = 't ' + s; x.style.transform = ''; x.textContent = s === 'c' ? j[0] : s === 'v' ? j[1] + (wl.indexOf(i) >= 0 ? 'ː' : '') : j[2]; });
    wc.forEach(function (w) { var x = T(w[0], w[1]); if (x) x.classList.add('will'); });
    wc.forEach(function (w) {
      var i = w[0], s = w[1], to = w[3], x = T(i, s); if (!x) return; var b = sp(i);
      if (s === 'f' && to >= 0) {
        var tgt = T(to, 'c'), j = jamoOf(ko[i]), mv = DBL_[j[2]] ? DBL_[j[2]][1] : j[2];
        setTimeout(function () {
          if (!tgt || !x.isConnected) return; tgt.classList.add('ghost');
          var fly = x.cloneNode(true), r0 = x.getBoundingClientRect(), r1 = tgt.getBoundingClientRect(), rs = st.getBoundingClientRect();
          fly.className = 't fly'; fly.textContent = mv; fly.style.left = (r0.left - rs.left) + 'px'; fly.style.top = (r0.top - rs.top) + 'px';
          st.appendChild(fly); x.textContent = b[2];
          requestAnimationFrame(function () { fly.style.transform = 'translate(' + (r1.left - r0.left) + 'px,' + (r1.top - r0.top) + 'px)'; });
          setTimeout(function () { if (!b[2]) x.classList.add('gone'); fly.remove(); tgt.classList.remove('ghost'); tgt.classList.add('new'); tgt.textContent = sp(to)[0]; }, 650 * d);
        }, tt); tt += 800 * d;
      } else {
        setTimeout(function () { x.classList.add('hot'); setTimeout(function () { x.classList.remove('hot'); x.classList.add('new'); x.textContent = s === 'c' ? b[0] : s === 'v' ? b[1] + (wl.indexOf(i) >= 0 ? 'ː' : '') : b[2]; if (s === 'f' && !b[2]) x.classList.add('gone'); }, 350 * d); }, tt); tt += 500 * d;
      }
    });
    setTimeout(function () { res.classList.add('on'); }, tt + 100 * d);
  }
  function baseKo(text) { return String(text || '').split('/')[0].trim().replace(/[?!.]+$/, ''); }
  /** 단어 앱 노트의 발음이 사전과 다른 낱말(pron.js KNOWN)이면 노트의 발음·규칙을 안 씀. 구는 단어마다 사전과 견준 소리(pron.js look)와 같을 때만 씀 */
  function soundNote(ko, note) {
    var P = window.Pron, K = P.KNOWN && P.KNOWN[ko], r; if (!note || !note.pr) return note;
    if (/ /.test(ko) && !K) { r = P.pron(ko); return r.sure && r.text === note.pr.replace(/[?!.]+$/, '') ? note : null; }
    return K && note.pr !== K ? null : note;
  }
  function baseSound(ko, note, verb) {   // 이 낱말의 실제 소리: 사전(KNOWN) > 앱 노트의 발음 > 계산값. 카드(verb 를 줌)는 계산이 확실하지 않으면 ''
    var r = window.Pron.pron(ko), t = r.text, pr = note && note.pr ? note.pr.replace(/[?!.]+$/, '') : '';
    if (window.Pron.KNOWN && window.Pron.KNOWN[ko]) return window.Pron.KNOWN[ko];
    if (pr && (pr.length === ko.length || t.length !== ko.length)) return pr;   // T146zv 노트 발음이 다른 꼴(배웅하다 → [배웅])이거나 띄어쓰기를 붙였으면 이 낱말 계산값으로
    if (verb !== undefined && r.sure === false) return '';
    var st = (verb || / /.test(ko)) && /다$/.test(ko) && ko.length > 1 ? (ko.charCodeAt(ko.length - 2) - 0xAC00) % 28 : 0;   // 12/25 계산이 모르는 것: 동사·형용사 어간 받침 ㄴㅁㄻ 뒤의 '다'는 [따] (신다 [신따])
    return ['ㄴ', 'ㅁ', 'ㄻ'].indexOf(JONG_[st]) >= 0 && /다$/.test(t) ? t.slice(0, -1) + '따' : t;
  }
  function pronLine(text, note, c) {   // c = 단어 카드: 발음 [..]이 낱말 옆에 이미 있으면(formsNode) 여기는 '왜?' 단추만 · 설정에서 발음을 끄면 없음
    if (!window.Pron || (c && !U.showPron())) return null;
    var P = window.Pron, ko = baseKo(text), p = P.pron(ko), side = !!c && soundBeside(c), pr; note = soundNote(ko, note); pr = baseSound(ko, note, c ? yoOf(c) : undefined);
    if (!pr) return null;
    var ids = (note && note.w ? note.w : P.KNOWN && P.KNOWN[ko] && pr !== p.text ? ['other'] : p.rules.map(P.ruleId)).filter(function (x, i, a) { return x && P.RULES[x] && a.indexOf(x) === i; });
    if (pr === ko && !ids.length) return null;
    var line = el('div', { class: 'pron', 'data-act': 'pron' }, side ? null : el('span', { lang: 'ko' }, '[' + pr + ']'), note && note.pn ? el('span', { class: 'small', lang: 'ko', 'data-act': 'pron-note' }, ' ' + note.pn) : null);   // T146u M2 '[머딛따]도 표준 발음이에요.'
    var wc = note && note.wc && note.wc.length ? note.wc : P.changes ? P.changes(ko, pr) : [], wl = note && note.wl || [];   // T146zv wc 없는 카드도 글자↔소리 비교로 움직임
    var anim = !!(wc.length && ko.length === pr.length);
    if (!ids.length && !anim) return line.childNodes.length ? line : null;
    var panel = el('div', { class: 'why2', hidden: true, 'data-act': 'pron-panel' });
    if (anim) { panel.appendChild(whyStage(ko, wl)); panel.appendChild(el('div', { class: 'res', lang: 'ko', 'aria-live': 'polite' }, '[' + pr + ']')); }
    ids.forEach(function (id) { var R = P.RULES[id]; panel.appendChild(el('div', { class: 'pron-why', 'data-act': 'pron-why', 'data-rule': id }, el('p', {}, U.tx(R[1], R[0], 3)), R[2] ? el('p', { class: 'pron-ex', lang: 'ko' }, U.tx('e.g. ', '예: '), R[2]) : null)); });   // T146zv 규칙 한 줄 + 예 한 줄(줄글 0)
    if (anim) panel.appendChild(el('button', { class: 'more', type: 'button', 'data-act': 'pron-replay', onclick: function () { runWhy(panel, ko, pr, wc, wl); } }, U.tx('Replay', '다시 보기', 1)));
    var wb = el('button', { class: 'more why-btn', type: 'button', 'aria-expanded': 'false', 'data-act': 'pron-why-btn', onclick: function (e) {
      var o = panel.hasAttribute('hidden');
      if (o) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', '');
      e.currentTarget.setAttribute('aria-expanded', String(o));
      if (o && anim) runWhy(panel, ko, pr, wc, wl);
    } }, U.tx('Why does it sound like this?', '왜 이렇게 소리 나요?', 1));
    line.appendChild(wb); line.appendChild(panel);
    return line;
  }
  /* 12/25 (선생님 11:04~11:06) 카드 머리 = 기본형 크게 + 해요체 작게(읽다 / 읽어요), 글자와 소리가 다르면 꼴마다 [익따] 작게 */
  /** 이 카드의 해요체(동사·형용사만): 표시 둘째 칸, 표시가 한 꼴이면 card.yo. 명사의 yo('취미' → '취미가 같아요')는 아님 */
  function yoOf(c) {
    var f = cardForms(c), k = String(f[0] || '').trim(), y = f.length > 1 ? f[1] : String(c.yo || '').split(' / ')[0].trim();
    return /다$/.test(k) && /요$/.test(y) && y.indexOf(k) !== 0 ? y : '';
  }
  /** 지금 화면에 보일 꼴들 = cardForms + 해요체 (설정에서 해요체를 끄면 뺌) */
  function shownForms(c) {
    var f = cardForms(c), y = yoOf(c); if (!y) return f;
    return U.showYo() ? (f.length > 1 ? f : [f[0], y]) : f.filter(function (x) { return x !== y; });
  }
  /** 발음을 낱말 옆에 붙일 수 있는 카드(보이는 글 = 한국어 꼴 그대로). '하나 → 한' · '와/과' · 문형('-고 싶다')은 옛 줄(pronLine) */
  function soundBeside(c) {
    var f = cardForms(c), d = String(c.display || '').trim();
    return /^[가-힣 ]+[?!.]*$/.test(f[0]) && (f.length > 1 || !d || d === String(c.ko || '').trim());
  }
  /** 한 꼴의 소리(글자와 같으면 ''). 해요체는 계산값인데, 기본형과 같은 앞 글자는 기본형의 소리를 따름(실수하다 [실쑤하다] → 실수해요 [실쑤해요]) */
  function soundOf(c, x, note) {
    var t = baseKo(x), k = baseKo(cardForms(c)[0]), y = yoOf(c), s;
    if (k !== baseKo(c.ko)) note = null;   // 노트의 발음은 c.ko 의 것
    note = soundNote(k, note);
    if (!window.Pron || !/^[가-힣 ]+$/.test(t)) return '';
    if (t === k) s = baseSound(t, note, y);
    else {
      if (window.Pron.KNOWN && window.Pron.KNOWN[t]) return window.Pron.KNOWN[t];
      var r = window.Pron.pron(t, k, baseSound(k, note, y));   // 기본형의 소리를 모르면('') 해요체도 모름
      if (r.sure === false) return '';
      s = r.text;
    }
    return s && s !== t ? s : '';
  }
  /** 낱말 옆 발음 칸을 채움(note = 앱 노트 또는 null). 노트가 온 뒤에 부름 → 계산값이 잠깐 보였다 바뀌지 않음 */
  function setSounds(root, c, note) {
    if (!root) return;
    [].forEach.call(root.querySelectorAll('[data-act="form-pron"]'), function (sp) { var s = U.showPron() && soundOf(c, sp.getAttribute('data-ko'), note); sp.textContent = s ? '[' + s + ']' : ''; });
  }
  /* T146q L4 두 꼴 카드(계획하다 / 계획해요) = 꼴마다 소리 버튼 하나씩, 늘 보임. 녹음 없는 꼴은 흐린 버튼 + 누르면 '준비 중' */
  function formsNode(c) {
    var f = shownForms(c), side = soundBeside(c);
    function pr1(x) { return side ? el('span', { class: 'pr1', lang: 'ko', 'data-act': 'form-pron', 'data-ko': x }) : null; }
    function spk(l) { return el('span', { class: 'spk' }, speakBtn(l)); }   // 소리 단추 + 속도 알약은 줄이 넘어가도 함께
    if (f.length < 2) return el('span', {}, cardForms(c).length > 1 ? f[0] : c.display || c.ko, ' ', pr1(f[0]), ' ', spk(f));
    return el('span', { class: 'forms', 'data-act': 'forms' }, f.map(function (x, i) { return el('span', { class: 'form1', 'data-form': String(i) }, i ? el('span', { class: 'sep', 'aria-hidden': 'true' }, '/') : null, x, ' ', pr1(x), ' ', spk([x])); }));
  }


  /* ---------- 카드 몸통 ---------- */
  App.prototype.renderBody = function (t) {
    var self = this, body = el('div', { class: 'acc-body' });
    if (t.type === 'cards') { body.appendChild(this.renderCards(t)); if (!finished(t)) body.appendChild(this.skipRow(t)); return body; }
    if (t.type === 'diag') { body.appendChild(this.diagNode(t, function () { self.rerenderList(); })); if (!finished(t)) body.appendChild(this.skipRow(t)); return body; }
    if (t.type === 'sp_ko_en') body.appendChild(this.markable(t.ko, { cls: 'prompt-big', task_id: t.task_id, where: 'sentence' }));
    if (t.type === 'sp_en_ko') { body.appendChild(el('div', { class: 'prompt-big en', lang: 'en' }, t.en)); var lit0 = litNode(t); if (lit0) body.appendChild(lit0); }   // 05-C7 직역 둘째 줄
    if (t.type === 'sp_qa') body.appendChild(this.markable(t.q_ko, { cls: 'prompt-big', task_id: t.task_id, where: 'question' }));
    if (t.type === 'write' && t.frame_ko) body.appendChild(el('div', { 'data-act': 'short-write' }, el('div', { class: 'small', lang: 'en' }, t.prompt), el('div', { class: 'prompt-big', lang: 'ko', 'data-act': 'frame' }, t.frame_ko), t.frame_en ? el('div', { class: 'small', lang: 'en' }, t.frame_en) : null));   // T093b 짧은 쓰기
    else if (t.type === 'write') body.appendChild(el('div', { class: 'prompt-big en', lang: 'en', style: { fontSize: '17px' } }, t.prompt));
    if (t.type === 'grammar') body.appendChild(fbNode(t) || this.markable(U.choiceIns(t), { cls: 'prompt-big en', task_id: t.task_id, where: 'grammar' }));
    if (t.type === 'ctx') body.appendChild(this.markable(t.sentence, { cls: 'prompt-big', task_id: t.task_id, where: 'context' }));
    if (t.type === 'mission') {
      body.appendChild(el('div', { class: 'small', style: { marginTop: '8px' } }, t.scene_en));
      body.appendChild(el('div', { class: 'tags', style: { margin: '6px 0' } }, el('span', { class: 'tiny' }, 'Try to use:'), (t.targets || []).map(function (x) { return el('span', { class: 'chip target', lang: 'ko' }, x); })));
    }
    if (t.type === 'listen') body.appendChild(this.listenNode(t));
    if (t.type === 'listen' && t.q_en) body.appendChild(el('div', { class: 'prompt', lang: 'en', style: { marginTop: '8px', fontWeight: 600 }, 'data-act': 'dialogue-q' }, t.q_en));   // T146z 대화 확인 질문
    if (t.type === 'reading') body.appendChild(el('div', { style: { marginTop: '8px' } }, el('div', { lang: 'ko', style: { fontWeight: 700, fontSize: '18px' } }, mainTitle(t.title)), subTitle(t.title) ? el('div', { class: 'tiny' }, subTitle(t.title)) : null));
    if (t.part) body.appendChild(el('div', { class: 'chip k', style: { margin: '6px 0 2px' }, 'data-act': 'part-note' }, 'Part ' + t.part.n + ' of ' + t.part.of + (t.part.n < t.part.of ? ' · the rest comes tomorrow' : ' · finish it today')));
    if (HOW[t.type] && !t.part) body.appendChild(el('div', { class: 'tiny' }, askHow(t) || HOW[t.type]));
    // 읽기: 질문에 답할 때도 글을 다시 볼 수 있게 (읽기 단계를 끝냈거나, 이틀째 부분이면)
    if (t.type === 'reading' && t.text && (!t.steps[0] || t.steps[0].kind !== 'read' || t.steps[0].sub)) {
      body.appendChild(el('details', { class: 'passage-box', 'data-act': 'passage-again', open: t.part && t.part.n > 1 && !t.steps.some(function (x) { return x.sub; }) ? true : null },
        el('summary', {}, 'The text · 글 다시 보기'), this.markable(t.text, { cls: 'passage', gloss: t.gloss, task_id: t.task_id, where: 'reading' })));
    }
    var steps = el('ol', { class: 'steps' }), active = this.activeStep(t);
    t.steps.forEach(function (st, i) {
      var done = !!st.sub, isAct = st.step_id === active;
      var li = el('li', { class: 'step' + (done ? ' done' : '') + (isAct ? ' active' : ''), 'data-step': st.step_id, 'data-kind': st.kind });
      li.appendChild(el('div', { class: 'step-h', onclick: function () { if (!done) { t._active = st.step_id; self.rerenderList(); } } },
        el('span', { class: 'n' }, done ? '✓' : String(i + 1)), el('span', { class: 'grow' }, st.label_en),
        done ? el('span', { class: 'tiny' }, isWaiting(st.sub) ? U.tx('Dongjae is checking', '선생님 확인 중') : st.kind === 'record' ? 'recorded' : st.kind === 'hand' ? 'written' : 'done') : null));
      if (done) { var rs = self.stepResult(t, st); if (rs) li.appendChild(rs); }
      else if (isAct) li.appendChild(self.stepInput(t, st));
      steps.appendChild(li);
    });
    body.appendChild(steps);
    if (t.steps.some(function (x) { return isWaiting(x.sub); })) body.appendChild(el('div', { class: 'res wait', style: { marginTop: '10px' } }, U.tx('Sent. Dongjae is checking it and will reply here.', '보냈어요. 선생님이 확인 중이에요.')));
    if (finished(t)) body.appendChild(this.modelBox(t));
    (t.card_feedback || []).forEach(function (f) { body.appendChild(self.feedbackBox(f)); });
    if (t.type === 'mission') { var rep = null; t.steps.forEach(function (s) { if (s.sub && s.sub.auto && s.sub.auto.mission_report) rep = s.sub.auto.mission_report; }); var mr = rep ? missionReport(rep, t) : null; if (mr) body.appendChild(mr); }   // 12/08 줄이 모두 비면 상자 없음
    var next = this.day.tasks.filter(function (x) { return x.task_id !== t.task_id && !finished(x); })[0];
    if (finished(t) && next) body.appendChild(el('div', { class: 'actions' }, el('span', { class: 'grow' }), btn('Next: ' + (TYPE[typeKey(next)] || '') + ' ›', 'ghost sm', function () { self.toggle(next.task_id); }, { 'data-act': 'next' })));
    if (!finished(t)) body.appendChild(this.skipRow(t));
    return body;
  };
  function missionReport(r, t) {   // 12/08 t = 그 과제(있으면): 초록 낱말(targets) 없는 미션은 '그 밖' 줄만 · 보일 줄이 없으면 빈 조각(상자 없음 · student-v2.js 가 바로 appendChild 해도 안 죽음)
    function row(ic, label, xs) { return xs && xs.length ? el('div', {}, ic + ' ' + label + ': ', el('b', { lang: 'ko' }, xs.join(', '))) : null; }
    if (t && !(t.targets || []).length) r = { other: r.other };
    if (![r.used, r.tried, r.not_tried, r.other].some(function (xs) { return xs && xs.length; })) return document.createDocumentFragment();
    return el('div', { class: 'res ok', style: { marginTop: '10px' }, 'data-act': 'mission-report' }, el('div', { class: 'tiny' }, U.tx('Mission report', '미션 결과')),
      row('✓', U.tx('Used well', '잘 썼어요'), r.used), row('△', U.tx('Tried — small error', '써 봤어요 (작은 실수)'), r.tried), row('○', U.tx('Not tried yet', '아직 안 썼어요'), r.not_tried), row('•', U.tx('Other', '그 밖'), r.other));
  }
  /** 12/25 선생님 글이 달린 단계 · 문항인가 (새 피드백 띠가 데려갈 곳 = 서버 previous.feedback 이 세는 것과 같은 글) */
  function stepSaid(s) { return !!(s && s.sub && !isWaiting(s.sub) && (s.sub.feedback || []).length); }
  function teacherSaid(t) { return (t.steps || []).some(stepSaid) || (t.card_feedback || []).length > 0; }
  App.prototype.feedbackBox = function (f, id) {   // id = 어느 글인가 (띠에서 왔을 때 보였는지 셈, student-v2.js fbShown)
    var self = this, box = el('div', { class: 'fb', 'data-act': 'card-feedback', 'data-fb': id || null }, el('div', { class: 'row' }, el('b', {}, U.tx('Dongjae', '선생님')), f.score5 ? U.stars(f.score5) : null),
      (f.tags || []).length ? el('div', { class: 'tags', style: { margin: '4px 0' } }, f.tags.map(function (x) { return el('span', { class: 'chip k' }, x); })) : null,
      f.comment ? el('div', { lang: 'ko', class: 'fb-cmt' }, f.comment) : null);
    if (f.audio_file_id) {
      var slot = el('div', { class: 'recbox', style: { marginTop: '6px' } }, btn([U.icon('speaker'), U.tx('Dongjae’s voice', '선생님 목소리')], 'xs', function () {
        slot.innerHTML = '<span class="tiny">…</span>';
        U.call('student.media', { key: self.key, file_id: f.audio_file_id }).then(function (m) { slot.innerHTML = ''; slot.appendChild(U.player(blobUrl(m), { auto: true, act: 'teacher-voice-player' })); }, function () { slot.textContent = U.tx('Could not load.', '불러오지 못했어요.'); });
      }, { 'data-act': 'teacher-voice' }));
      box.appendChild(slot);
    }
    return box;
  };
  /** data: 주소 소리는 Chrome 이 범위 요청 오류를 콘솔에 남김 → Blob 주소로 */
  function blobUrl(m) { try { var bin = atob(m.b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([u], { type: m.mime })); } catch (e) { return U.b64Url(m); } }
  /** T114 듣기 소리: 누르면 student.media 로 받아 재생 (한 번 받은 소리는 다시 쓰고, 다시 누르면 처음부터) */
  var LA = null;   // 듣기 소리는 화면 밖 Audio 하나로 (화면을 다시 그려도 끊기거나 다시 받지 않음)
  U._rateHook = function () { U.applyRate(LA); U.applyRate(TTS.au); };   // T090 재생 중 알약을 누르면 화면 밖 소리도 바로
  App.prototype.listenNode = function (t) {
    var self = this, slot = el('div', { class: 'listen-box', 'data-act': 'listen-audio' }), msg = el('div', { class: 'tiny', role: 'status', 'aria-live': 'polite' });
    function play(url) {
      if (!LA) {
        LA = new Audio();
        // 다 들으면 소리를 놓음 — 붙잡고 있으면 뒤에 마이크를 켤 때 Chrome 이 이 소리를 다시 읽으며 범위 오류를 남김
        LA.addEventListener('ended', function () { LA.removeAttribute('src'); LA.setAttribute('data-src', ''); try { LA.load(); } catch (e) { /* 무시 */ } });
      }
      if (LA.getAttribute('data-src') !== url) { LA.setAttribute('data-src', url); LA.src = url; } else { try { LA.currentTime = 0; } catch (e) { /* 아직 안 열림 */ } }
      window.KWD_LISTEN = LA;   // 시험용
      U.applyRate(LA);   // T090 속도
      var pr = LA.play(); if (pr && pr.catch) pr.catch(function () { msg.textContent = U.tx('Tap again to play.', '한 번 더 눌러 주세요.'); });
      msg.textContent = U.tx('Playing… tap to hear it again.', '재생 중… 다시 들으려면 또 누르세요.');
    }
    var b = btn([U.icon('speaker'), U.tx('Play the sound', '소리 듣기')], 'sm', function () {
      if (t._audioUrl) return play(t._audioUrl);
      b.disabled = true;
      U.call('student.media', { key: self.key, file_id: t.audio_file_id }).then(function (m) { b.disabled = false; t._audioUrl = blobUrl(m); play(t._audioUrl); },
        function () { b.disabled = false; msg.textContent = U.tx('Could not load the sound. Try again.', '소리를 불러오지 못했어요. 다시 눌러 보세요.'); });
    }, { 'data-act': 'listen-play' });
    slot.appendChild(el('div', { class: 'row listen-row' }, b, U.speedPill())); slot.appendChild(msg);   // T090 속도 알약
    return slot;
  };
  App.prototype.activeStep = function (t) {
    if (t._active && t.steps.some(function (s) { return s.step_id === t._active && !s.sub; })) return t._active;
    var s = t.steps.filter(function (x) { return !x.sub; })[0];
    return s ? s.step_id : null;
  };
  /** T146u M4b 서버가 섞어 보낸 모범 답·고르기 정답(Code.gs mkPack_) — 보낸 단계가 있을 때만 풂 */
  function unmk(t) {
    if (t._mkd !== undefined) return t._mkd;
    try { t._mkd = t._mk ? JSON.parse(String(t._mk).split('.').map(function (x) { return String.fromCharCode(parseInt(x, 36) ^ 90); }).join('')) : null; } catch (e) { t._mkd = null; }
    return t._mkd;
  }
  /** T146zq 단원 설명 읽기(preview_plan DOC: text = 핵심 한 줄 + 빈 줄 + 예문, 질문 q_en = 문형 이름 — 영어 설명 — 할 일) → 나눈 조각. 아니면 null */
  function docParts(t) {
    if (!t || t.type !== 'reading' || !/-DOC$/.test(String(t.item_id || ''))) return null;
    var tx = String(t.text || ''), cut = tx.indexOf('\n\n');
    if (cut < 0) return null;
    var sents = tx.slice(cut + 2).split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!sents.length) return null;
    var q = (t.questions || [])[0] || {}, parts = String(q.q_en || '').split(' — '), task = parts.length > 1 ? parts.pop() : String(q.q_en || '');
    var name = parts.length > 1 ? parts.shift() : '', expl = parts.join(' — ').trim();
    var nk = name.split(' ')[0];
    if (nk && expl.indexOf(nk + ':') === 0) expl = expl.slice(nk.length + 1).trim();   // 'N(으)로: 로 after…' 이름 되풀이 뺌
    var m = expl.match(/^.{20,110}?[.!?](?=\s|$)/), short = m ? m[0] : expl;
    var um = String(t.item_id || '').match(/(KWD-U\d+)-DOC$/);
    return { key: tx.slice(0, cut).trim(), sents: sents, name: name, expl: expl, short: short, task_en: task, task_ko: q.q || '', unit: um ? um[1] : '' };
  }
  /** T146zu 단원별 형태 표(tools/doc_how.py → web/dh/units.json {unit: {r: [[붙는 말, 영어, 모양, 예]], c: 머리|null, me, mk}}) → Promise(단원 또는 null) */
  var DH = null;
  function docHowData(unit) {
    if (!unit) return Promise.resolve(null);
    if (!DH) DH = fetch('dh/units.json', { cache: 'force-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { DH = null; return {}; });
    return DH.then(function (d) { return d[unit] || null; });
  }
  /** T146zu 형태 표: 줄마다 하나 (붙는 말 | 모양 | 예). 꼴 표가 아닌 단원은 그 표 머리 그대로 */
  function docTable(o) {
    var en = U.lang() !== 'ko', head, rows;
    if (o.c) {
      head = o.c.map(function (c) { return en && c[1] ? c[1] : c[0]; });
      rows = o.r.map(function (r) { return r.slice(0, head.length); });
    } else {
      head = [U.tx('With', '붙는 말'), U.tx('Form', '모양'), U.tx('Example', '예')];
      rows = o.r.map(function (r) { return [en && r[1] ? r[1] : r[0], r[2], r[3]]; });
    }
    return el('table', { class: 'doc-tbl', 'data-act': 'doc-table' },
      el('thead', null, el('tr', null, head.map(function (h) { return el('th', { scope: 'col' }, h); }))),
      el('tbody', null, rows.map(function (r) {
        return el('tr', null, r.map(function (x, i) { return el('td', { lang: !o.c && i === 0 && en ? 'en' : 'ko', class: !o.c && i === 1 ? 'doc-form' : null }, x); }));
      })));
  }
  /** T146zq 설명 상자: 문형 이름 + 설명 · T146zu: 단원 형태 표가 있으면 = 이름 → 뜻 한 줄 → 표 (한 문단 나열 0) */
  function docHow(dp) {
    var en = U.lang() !== 'ko' && dp.expl;
    var expl = en ? U.structNode(dp.expl, 'en', 'doc-expl') : U.structNode(dp.key, 'ko', 'doc-expl');   // T146zv 나열은 목록
    var box = el('div', { class: 'doc-how', 'data-act': 'doc-how' },
      el('p', { class: 'doc-lbl' }, U.tx('How it works', '문형')),
      dp.name ? el('p', { class: 'doc-name', lang: 'ko' }, dp.name.replace(/\s*\(([^)]*[가-힣][^)]*)\)\s*$/, '')) : null,
      expl);
    docHowData(dp.unit).then(function (o) {
      if (!o || !o.r || !o.r.length) return;
      var m = U.lang() !== 'ko' ? o.me : o.mk || dp.key;
      if (m) { var nx = U.structNode(m, U.lang() !== 'ko' ? 'en' : 'ko', 'doc-expl doc-mean'); expl.replaceWith(nx); expl = nx; } else expl.remove();
      box.appendChild(docTable(o));
    });
    return box;
  }
  /** T146zq 읽을 문장: 한 줄씩 [문장 + (선생님 소리 있으면) 소리] + 영어 뜻 한 줄. 낱말 누르기·끌어 표시는 그대로 */
  App.prototype.docSents = function (t, dp, opts) {
    var self = this, list = el('div', { class: 'doc-sents', 'data-act': 'doc-sents' });
    dp.sents.forEach(function (s) {
      var row = el('div', { class: 'doc-s' }), top = el('div', { class: 'doc-top' }, self.markable(s, Object.assign({}, opts, { cls: 'passage doc-p' })));
      row.appendChild(top);
      ttsFind(s).then(function (id) { if (id) top.appendChild(speakBtn(s)); });   // R53 선생님 소리만 (없으면 단추 없음)
      var en = el('div', { class: 'tiny doc-en', lang: 'en', 'data-act': 'doc-en' });
      U.exEn(s).then(function (v) { if (v) en.textContent = v; else en.remove(); });
      row.appendChild(en);
      list.appendChild(row);
      U.exHide(s, row);   // T088 입문 예문 숨김(xe '#hide')
    });
    return list;
  };
  /* T093 §4 (선생님 11/07) 문항마다 같은 자리(답 칸 바로 위): 답 형식 한 줄 + 형식 예 1개(다른 낱말, 이 문제 답과 겹치지 않음).
     정답 첫 글자·글자 수·정답 낱말 든 예 금지. 예는 아래 고정 목록에서 이 문항 글(정답·보기·지문)과 낱말이 겹치지 않는 첫 것. 검사 tests/test_t093_cue.js */
  var CUE_EX = {
    ko1: ['학교', '사과', '물', '친구', '가방', '책상'],
    kop: ['책을 읽다', '물을 마시다', '음악을 듣다', '친구를 만나다', '길이 막히다'],   // T093 구 카드 형식 예
    ko: ['물을 마셔요.', '책이 있어요.', '친구를 만나요.', '사과가 좋아요.'],
    kocop: ['이것은 책이에요.', '여기는 학교예요.', '오늘은 월요일이에요.', '그 사람은 의사예요.'],   // T125 답이 N이에요/예요면 같은 문형·다른 상황
    en: ['I drink water.', 'I have a bag.', 'My friend is here.', 'I like apples.', 'The cat sleeps.', 'We eat bread.', 'Birds sing.'],
    en1: ['school', 'apple', 'water', 'friend'],
    enq: ['Where is the bank?', 'What time is it?', 'Do you like tea?', 'Who is that?', 'Is it cold today?']
  };
  function cueWords(t) {
    var mk_ = (t.frame_ko || typeof unmk !== 'function' ? null : unmk(t)) || {};   // 짧은 쓰기 틀(sw_)은 '틀에 다른 낱말' 예라 틀 낱말이 겹치는 게 맞음   // T125 안 낸 과제의 정답은 mk 안에만 있음 → 예시가 정답과 겹치는지 여기까지 봄
    var parts = [t.ko, t.en, t.q_ko, t.model_a, t.model, t.full, t.sentence, t.text_ko, t.answer, t.instruction, t.text, t.prompt, mk_.m]
      .concat(mk_.a || [], t.ko_answers || [], t.en_answers || [], t.options || [], t.model_answers || [], (t.questions || []).map(function (q) { return q.q + ' ' + (q.q_en || ''); }));
    var w = {}; parts.forEach(function (p) { String(p == null ? '' : p).toLowerCase().split(/[^a-z가-힣]+/).forEach(function (x) { if (x.length >= 1) w[x] = 1; }); });
    return w;
  }
  function cueStem(x) { return x.replace(/(이에요|예요|해요|어요|아요|요|를|을|이|가|은|는|도)$/, ''); }
  function cuePick(list, t) {
    var w = cueWords(t), ks = Object.keys(w);
    for (var i = 0; i < list.length; i++) {
      var toks = list[i].toLowerCase().split(/[^a-z가-힣]+/).filter(Boolean), bad = false;
      toks.forEach(function (x) { var s = cueStem(x); if (w[x] || (s.length >= 1 && ks.some(function (k) { return /[가-힣]/.test(s) && (k.indexOf(s) === 0 || (s.length >= 2 && k.indexOf(s) >= 0)); }))) bad = true; });   // T125 '학생' ⊂ '대학생'도 겹침
      if (!bad) return list[i];
    }
    return null;
  }
  /** T094 글자 수 모양을 보일 정답(대표 정답 하나) — 정해진 답이 있는 칸만. 자유 쓰기(write·sp_qa·짧은 쓰기 틀)·글 질문은 null */
  function koTarget(t, st) {
    var k = st && st.kind, mk = unmk(t) || {};
    if (k === 'dictation') return t.answer || t.text_ko || mk.m || null;
    if (k !== 'hand') return null;
    // T094c 정답 여럿이면 ' / ' 로 모두 넘김 → U.koShape 가 모양이 다르면 '답 여러 개 가능'. 안 낸 과제는 서버가 답을 mk(m 첫 답, a 다른 답)로만 줌
    var al = [];
    function add(x) { x = String(x || '').trim(); if (x && al.indexOf(x) < 0) al.push(x); }
    if (t.type === 'sp_en_ko') { ((t.ko_answers || []).length ? t.ko_answers : [mk.m].concat(mk.a || [])).forEach(add); }
    else if (t.type === 'grammar') return null;   // T125b 문형 점검 = 시험하는 꼴(에/에서 등)이 있어 글자 수가 답을 알려 줌 → 칸 모양 없음 (= ko_shape.task_target)
    else if (t.type === 'ctx') add(t.full || mk.m);
    return al.length ? al.join(' / ') : null;
  }
  function koMask(t) { return t && t.type === 'sp_en_ko' ? U.formMask([t.form, t.instruction].filter(Boolean).join(' ')) : []; }   // T125b = ko_shape.task_mask
  function cueOneWord(t) { var m = (t.ko_answers || [])[0] || t.model || ''; return m && !/\s/.test(String(m).trim().replace(/[.?!]$/, '')); }
  /** → { fmt: [en, ko], ex: 예 글 | null, exLang } — 화면·시험 같은 규칙 */
  function cueOf(t, st) {
    var k = st && st.kind, ty = t.type, one = cueOneWord(t);
    var sts = t.steps || [], ix = sts.indexOf(st), prev = ix > 0 ? sts[ix - 1] : null;   // T093 단계 차례 따라 (앞 단계에서 쓴·고른 것을 말하기 등)
    if (k === 'record') {
      if (prev && /^(hand|choice|ko_answer)$/.test(prev.kind)) return { fmt: [prev.kind === 'choice' ? 'Say the sentence you chose out loud: tap the mic, speak, tap stop' : 'Say what you wrote out loud: tap the mic, speak, tap stop', prev.kind === 'choice' ? '고른 문장을 소리 내어 말하기: 마이크 누르고 말한 뒤 멈춤' : '방금 쓴 것을 소리 내어 말하기: 마이크 누르고 말한 뒤 멈춤'], ex: null };
      if (!prev && (t.ko || t.q_ko || t.text)) return { fmt: [ty === 'sp_qa' ? 'Read the Korean question out loud. You answer it in a later step' : 'Read the Korean out loud. The meaning comes next', ty === 'sp_qa' ? '한국어 질문을 소리 내어 읽기. 답은 다음 단계에서' : '한국어를 소리 내어 읽기. 뜻은 다음 단계에서'], ex: null };
      return { fmt: ['Say it out loud: tap the mic, speak, tap stop', '소리 내어 말하기: 마이크 누르고 말한 뒤 멈춤'], ex: null };
    }
    if (k === 'type_en') { var isQ = /\?\s*$/.test(String(t.ko || t.q_ko || '')); return { fmt: [isQ ? 'Type what the Korean question means in English' : 'Type what the Korean means in English (a full sentence)', isQ ? '한국어 질문의 뜻을 영어로 타자' : '한국어 뜻을 영어로 문장 하나 (타자)'], ex: cuePick(isQ ? CUE_EX.enq : CUE_EX.en, t), exLang: 'en' }; }
    if (k === 'hand' && ty === 'write' && t.frame_ko) return { fmt: ['Answer in Korean: one sentence. Put your own word in the blank, by hand', '한국어로: 빈칸에 내 낱말을 넣어 문장 하나, 손글씨'], ex: t.ex || null, exLang: 'ko' };   // T093b 짧은 쓰기(예 = 틀에 다른 낱말)
    if (k === 'hand') return ty === 'write' ? { fmt: ['Answer in Korean: a few sentences, by hand', '한국어로: 문장 몇 개, 손글씨'], ex: cuePick(CUE_EX.ko, t), exLang: 'ko' }
      : one ? { fmt: ['Answer in Korean: one word, by hand', '한국어로: 낱말 하나, 손글씨'], ex: cuePick(CUE_EX.ko1, t), exLang: 'ko' }
      : { fmt: ['Answer in Korean: a full sentence, by hand', '한국어로: 문장 하나, 손글씨'], ex: (/(이에요|예요)[.?!]?\s*$/.test(String((t.ko_answers || [])[0] || (typeof unmk === 'function' ? unmk(t) || {} : {}).m || t.model || '')) && cuePick(CUE_EX.kocop, t)) || cuePick(CUE_EX.ko, t), exLang: 'ko' };
    var q_ = k === 'ko_answer' ? ((t.questions || [])[st.q || 0] || {}) : null;
    if (q_ && q_.type === 'content' && /^L[01]$/.test(String(t.band || ''))) return { fmt: ['Answer in Korean: a few words are OK (write it, then say it)', '한국어로: 낱말 몇 개도 돼요 (쓰고 말하기)'], ex: cuePick(CUE_EX.ko1, t), exLang: 'ko' };   // T093 §3 L0~1 글 내용 질문(학생 11/02 건너뜀)
    if (k === 'ko_answer') return { fmt: ['Answer in Korean: a short sentence (write it, then say it)', '한국어로: 짧은 문장 (쓰고 말하기)'], ex: cuePick(CUE_EX.ko, t), exLang: 'ko' };
    if (k === 'choice') return { fmt: ['Tap one answer. No writing on this step', '답 하나 누르기. 이 단계는 쓰지 않아요'], ex: null };
    if (k === 'dq') return { fmt: ['Tap one answer, or “I don’t know”', '답 하나 누르기. 모르면 ‘모르겠어요’'], ex: null };
    if (k === 'dictation') return { fmt: ['Type in Korean exactly what you hear', '들은 한국어를 그대로 타자'], ex: cuePick(CUE_EX.ko, t), exLang: 'ko' };
    if (k === 'read') return { fmt: ['Read it. Tap any word you don’t know', '읽기만 해요. 모르는 낱말은 누르기'], ex: null };
    var cd_ = k === 'card' ? (t.cards || []).filter(function (c) { return st && 'c:' + c.item_id === st.step_id; })[0] : null;
    if (cd_ && /\s/.test(String(cd_.ko || '').trim())) return { fmt: ['Answer in Korean: a short phrase (type it or say it)', '한국어로: 짧은 말 (타자 또는 말하기)'], ex: cuePick(CUE_EX.kop, t), exLang: 'ko' };   // T093 '안경을 쓰다' 같은 구 = 낱말 하나 아님
    if (k === 'card') return { fmt: ['Answer in Korean: one word (type it or say it)', '한국어로: 낱말 하나 (타자 또는 말하기)'], ex: cuePick(CUE_EX.ko1, t), exLang: 'ko' };
    return null;
  }
  function cueNode(t, st) {
    if (U.CLEAN) return null;   // 12/24 답 형식 설명·예 줄 없음 (칸 안 글자와 그림 단추로)
    var c = cueOf(t, st); if (!c) return null;
    return el('div', { class: 'ask-cue', 'data-act': 'ask-cue' }, el('p', { class: 'ask-fmt', 'data-act': 'ask-fmt' }, st && st.kind === 'hand' ? dropHand(U.tx(c.fmt[0], c.fmt[1])) : U.tx(c.fmt[0], c.fmt[1])),
      c.ex ? el('p', { class: 'ask-ex tiny', 'data-act': 'ask-ex' }, U.tx('Answer looks like: ', '답 모양 예: '), el('span', { lang: c.exLang }, c.ex), U.tx(' (only an example)', ' (모양만 보는 예)')) : null);
  }
  /** T146zq 읽기 질문 상자: 'About you' 이름표 → 할 일 한 줄(굵게) → (설명 읽기) 문형 설명 한 줄 + 예 1개 / (보통) 한국어 질문 밑 영어 */
  function qBox(t, st, q2) {
    var lbl = U.CLEAN && q2.type === 'content' ? null : el('p', { class: 'doc-lbl', 'data-act': 'q-kind' }, q2.type === 'content' ? U.tx('About the text', '글 내용') : U.tx('About you', '내 이야기'));
    var dp = st.q === 0 ? docParts(t) : null;
    if (dp) {
      var task = U.lang() !== 'ko' && dp.task_en ? dp.task_en : dp.task_ko || dp.task_en, ex = dp.sents[0];
      var exEn = el('span', { class: 'tiny', lang: 'en' });
      U.exEn(ex).then(function (v) { if (v) exEn.textContent = ' = ' + v; });
      // T146zv 문형 = 이름 한 줄 → (단원 형태 표 있으면) 붙는 말|모양|예 표 · 없으면 설명을 줄마다·나열은 목록 (한 문단 나열 0)
      var pat = el('div', { class: 'small doc-pat', 'data-act': 'q-pattern' }, dp.name ? el('p', { class: 'doc-name', lang: 'ko' }, dp.name.replace(/\s*\(([^)]*[가-힣][^)]*)\)\s*$/, '')) : null);
      var ex0 = U.lang() !== 'ko' && dp.expl ? U.structNode(dp.expl, 'en', 'doc-expl') : null;
      if (ex0) pat.appendChild(ex0);
      docHowData(dp.unit).then(function (o) {
        if (!o || !o.r || !o.r.length) return;
        var m = U.lang() !== 'ko' ? o.me : o.mk || dp.key, nx = m ? U.structNode(m, U.lang() !== 'ko' ? 'en' : 'ko', 'doc-expl doc-mean') : null;
        if (ex0) ex0.remove();
        if (nx) pat.appendChild(nx);
        pat.appendChild(docTable(o));
      });
      // T093 §3 설명 읽기 질문이 진짜 질문(…?)이면 영어 화면에도 한국어 질문 + 영어 뜻(xe)을 보임 (학생 11/07 '주말은 보통 뭐 안 해요?'가 안 보였음)
      var realQ = task !== dp.task_ko && /\?\s*$/.test(dp.task_ko) ? dp.task_ko : '', qEn = el('span', { class: 'tiny', lang: 'en' });
      if (realQ) U.exEn(realQ).then(function (v) { if (v) qEn.textContent = v; });
      return el('div', { class: 'qbox doc-q' }, lbl, el('div', { lang: task === dp.task_ko ? 'ko' : 'en', 'data-act': 'q-main', class: 'doc-task' }, task, task === dp.task_ko && U.romanNode ? U.romanNode(task, true) : null),
        realQ ? el('div', { class: 'doc-realq', 'data-act': 'q-real' }, el('b', { lang: 'ko' }, realQ), U.romanNode ? U.romanNode(realQ, true) : null, el('div', null, qEn)) : null,
        dp.name || ex0 ? pat : null,
        el('div', { class: 'small doc-ex', 'data-act': 'q-example' }, U.tx('Example: ', '예: '), el('b', { lang: 'ko' }, ex), exEn), ideasNode(q2));
    }
    var qm = U.dirTx(q2.q, q2.q_en);
    return el('div', { class: 'qbox' }, lbl, el('div', { lang: qm === q2.q ? 'ko' : 'en', class: 'doc-task', 'data-act': 'q-main' }, qm, qm === q2.q && U.romanNode ? U.romanNode(qm, true) : null), q2.q_en && q2.q_en !== q2.q && qm === q2.q ? el('div', { class: 'tiny' }, q2.q_en) : null, ideasNode(q2));
  }
  /** T146zv 내 문장(About you) 예시 영어 3개 — 떠올리기 어려우면 하나 골라 한국어로 (서버 question.ideas, tools/own_ideas.py) */
  function ideasNode(q2) {
    var xs = ((q2 && q2.ideas) || []).map(function (x) { return typeof x === 'string' ? x : x && x.en; }).filter(Boolean).slice(0, 3);
    if (!xs.length) return null;
    return el('div', { class: 'doc-ideas', 'data-act': 'q-ideas' }, el('p', { class: 'doc-lbl' }, U.tx('Stuck? Pick one and write it in Korean', '떠오르지 않으면 하나 골라 한국어로 써 보세요', 2)),
      el('ul', { class: 'st-list' }, xs.map(function (x) { return el('li', { lang: 'en' }, x); })));
  }
  /** 05-C7 직역 둘째 줄(en_lit): 자연스러운 영어와 한국어 짜임이 다를 때 'lit. …' 한 줄. 정답이 아님. 서버가 칸을 줄 때만(EN_LIT=1) */
  function litNode(t) {
    var x = t && String(t.en_lit || '').replace(/^\(?\s*(?:lit\.|literally)\s*/i, '').replace(/\)\s*$/, '').trim();
    return x ? el('div', { class: 'tiny lit-line', lang: 'en', 'data-act': 'en-lit', style: { marginTop: '4px', fontStyle: 'italic', overflowWrap: 'anywhere' } }, 'lit. ' + x) : null;
  }
  App.prototype.modelBox = function (t) {
    var self = this;
    if (t.nt === 'read_q') return t._idk ? el('div', { 'data-act': 'read-answers' }, t.steps.filter(function (s) { return s.q !== undefined; }).map(function (s) { return readRes(t, s, s.sub ? self.stepResult0(t, s) : null); })) : el('span');   // 12/25 마지막 물음에서 모르겠어요
    var mk = t._idk || t.steps.some(function (s) { return s.sub; }) ? unmk(t) || {} : {};
    if (mk.m || mk.s || mk.e) { t = Object.create(t); if (t.type === 'sp_ko_en' && !(t.en_answers || []).length) t.en_answers = [mk.m]; if (t.type === 'sp_en_ko' && !(t.ko_answers || []).length) t.ko_answers = [mk.m]; if (t.type === 'sp_qa' && !t.model_a) t.model_a = mk.m; if ((t.type === 'grammar' || t.type === 'write') && !t.model) t.model = mk.m; if (t.type === 'ctx' && !t.full) { t.full = mk.m; t.sentence_en = t.sentence_en || mk.s; } if (t.type === 'listen' && !t.text_ko) { t.text_ko = mk.m; t.en = t.en || mk.e; } }
    var m = null;
    if (t.type === 'sp_ko_en') m = (t.en_answers || [])[0];
    if (t.type === 'sp_en_ko') m = (t.ko_answers || [])[0];
    if (t.type === 'sp_qa') m = t.model_a || null;
    if (t.type === 'grammar' && t.mode === 'hand') m = t.model;
    if (t.type === 'write') m = t.model || null;
    if (t.type === 'ctx') m = t.full;
    if (t.type === 'listen') m = t.text_ko || null;
    var dl = t.type === 'listen' && t.mode === 'dialogue' ? t.lines || mk.l || null : null;   // T146z 대화: 화자 + 한국어 + 영어 줄마다
    if (dl && dl.length) return el('div', { class: 'res wait', style: { marginTop: '10px' }, 'data-act': 'dialogue-lines' }, el('span', { class: 'tiny' }, U.tx('The conversation', '들은 대화')),
      dl.map(function (x) { return el('div', { style: { marginTop: '6px' } }, el('span', { class: 'tiny' }, x.speaker === 'student' ? U.tx('Student', '학생') : U.tx('Teacher', '선생님')), el('div', { lang: 'ko' }, x.text_ko), x.en ? el('div', { class: 'tiny', lang: 'en' }, x.en) : null); }));
    if (!m) return el('span');
    var korean = /[가-힣]/.test(m), mLine = el('div', { class: 'model-line' + (t.nt ? ' lines' : ''), 'data-act': 'model-line' }, el('span', { lang: 'ko' }, m));
    if (korean && t.type !== 'listen') ttsFind(m).then(function (id) { if (id) mLine.appendChild(speakBtn(m)); });   // T146zq 모범 답 소리 = 선생님 소리 있을 때만(R53)
    return el('div', { class: 'res wait', style: { marginTop: '10px' }, 'data-act': 'model-box' }, el('span', { class: 'tiny' }, (t.type === 'sp_qa' || t.type === 'write') ? (t.steps.some(function (s) { return s.sub && s.sub.auto && /^(error|meaning_diff)$/.test(s.sub.auto.verdict || ''); }) ? U.tx('Example answer', '답 예시') : U.tx('Another possible answer', '다른 답 예')) : t.type === 'listen' ? U.tx('What you heard', '들은 문장') : U.tx('Model answer', '모범 답')), mLine,
      korean && !/^(trm|own_write|own_say|listen_q)$/.test(t.nt || '') ? pronLine(m) : null, t.nt && t.type === 'listen' && t._idk && (mk.k || [])[0] ? el('div', { class: 'small', 'data-act': 'right-answer' }, U.tx('Answer ', '정답 '), el('b', { lang: 'en' }, mk.k[0])) : null, t.type === 'ctx' && t.sentence_en ? el('div', { class: 'tiny', lang: 'en' }, t.sentence_en) : null, t.type === 'sp_ko_en' ? litNode(t) : null, t.type === 'listen' && t.en ? el('div', { class: 'tiny', lang: 'en' }, t.en) : null);
  };
  /** T109e AI 한 줄 의견: 한국어 설정이면 comment_ko (채점기가 줌). 선생님이 고친 의견(edited)은 선생님 글 그대로 */
  function cmt(a) { return U.lang() === 'ko' && a.comment_ko && !a.edited ? a.comment_ko : a.comment_en; }
  /** T140 AI 의견은 학습 내용(영어 글에 한국어 낱말 섞임) — 언어 표시를 달아 틀 글자와 구분 */
  function cmtNode(a, cls) { var c = cmt(a); return c ? el('div', { class: cls, lang: c === a.comment_ko ? 'ko' : 'en', style: cls ? { marginTop: '4px' } : null }, c) : null; }
  /** 미션 장면: scene_ko 가 없으면 정해진 안내 문장만 한국어로 */
  var SCENE_KO = { "Talk with Dongjae's assistant. Answer each question out loud in Korean.": '선생님 도우미와 이야기해요. 질문마다 한국어로 소리 내어 대답하세요.' };
  function scene(t) { return U.lang() === 'ko' ? t.scene_ko || SCENE_KO[t.scene_en] || t.scene_en : t.scene_en; }
  /* T146zb 고르기 결과 = 맞음/아쉬움 + '고른 것' + (틀리면) '정답' 두 줄 */
  function choiceRes(t, chosen, ok, answer, act) {
    var lg = optLang(t, answer || chosen);
    return el('div', { class: 'res ' + (ok ? 'ok' : 'bad'), 'data-act': act, 'data-ok': ok ? '1' : '0' },
      el('div', { style: { fontWeight: 600 } }, ok ? U.tx('Correct', '맞아요') : U.tx('Not this one', '아쉬워요')),   // 12/11 HW2 새 짜임 라절 문구 (탓하지 않는 말, 느낌표 없음)
      chosen != null ? el('div', { class: 'small', 'data-act': 'your-choice' }, U.tx('You picked ', '고른 답 '), el('b', { lang: lg }, chosen)) : null,
      !ok && answer ? el('div', { class: 'small', 'data-act': 'right-answer' }, U.tx('Answer ', '정답 '), el('b', { lang: lg }, answer)) : null);
  }
  /* T146zg 자동 채점 카드: 판정 한 줄 + 쓴 문장(틀린 곳 표시) + 고친 문장/모범 문장 + 짧은 설명. 녹음 = 들린 말 + 다르게 들린 낱말 */
  var VERDICT = { same: ['ok', 'Correct!', '맞아요!'], ok_nuance: ['ok', 'Correct — the nuance is a little different', '맞아요 — 느낌이 조금 달라요'],
    error: ['close', 'Almost — fix the marked part', '거의 맞아요 — 표시한 곳을 고쳐요'], meaning_diff: ['bad', 'The meaning is different', '뜻이 달라요'] };
  function marked(text, wrong) {
    text = String(text || ''); var parts = [text];
    (wrong || []).forEach(function (w) {
      if (!w) return; var out = [];
      parts.forEach(function (p) { if (typeof p !== 'string') { out.push(p); return; } var i = p.indexOf(w); if (i < 0) { out.push(p); return; } out.push(p.slice(0, i), el('mark', { 'data-act': 'wrong-part' }, w), p.slice(i + w.length)); });
      parts = out;
    });
    return el('span', { lang: 'ko' }, parts.filter(function (p) { return p !== ''; }));
  }
  /* ---------- 12/25 새 문항 유형 (t.nt). 이름과 규칙 = kwd-ops tools/task_types.py, 단계 = Code.gs NT_. nt 가 없는 과제는 아무것도 안 바뀜 ---------- */
  function optsOf(t, st) { var q = t.nt === 'read_q' && st && st.q !== undefined ? (t.questions || [])[st.q] : null; return q ? q.options || null : t.options || null; }
  function optLang(t, x) { return t.nt ? (/[가-힣]/.test(String(x)) ? 'ko' : 'en') : t.type === 'listen' ? 'en' : 'ko'; }
  /** 맞는 보기의 글 (읽기는 물음마다). 서버가 섞어 보낸 정답 묶음에서 */
  function rightOf(t, st) { var mk = unmk(t) || {}; if (t.nt !== 'read_q') return mk.k || null; var x = ((t.model_answers || []).length ? t.model_answers : mk.q || [])[st.q]; return x ? [x] : null; }
  function isIdk(s) { return !!s && (!!s._idk || (s.auto || {}).status === 'idk'); }   // 모르겠어요로 비운 물음 (이 기기에서 방금 · 서버에서)
  /** 새 유형의 쓰는 칸: 글에 맞춰 늘어나고, 쓰던 글을 폰에 남겨 다시 열면 이어서 씀 */
  function keepWriting(app, t, st, box) {
    var ta = box.querySelector('textarea'); if (!ta) return;
    var fit = function () { if (!ta.offsetParent) return; ta.style.overflowY = 'hidden'; ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + ta.offsetHeight - ta.clientHeight) + 'px'; };
    var old = app.ntDraft(t, st); if (old && !ta.value) { ta.value = old; ta.dispatchEvent(new Event('input', { bubbles: true })); }
    ta.addEventListener('input', function () { fit(); app.ntDraft(t, st, ta.value.trim() ? ta.value : ''); });
    ta.addEventListener('focus', fit); [0, 60, 300].forEach(function (ms) { setTimeout(fit, ms); });
  }
  /** 여러 문장: 어느 문장이 틀렸나 */
  function sentsNode(a) {
    var bad = (a.sents || []).filter(function (x) { return x && x.ok === false; }); if (!bad.length || (a.sents || []).length < 2) return null;
    return el('div', { class: 'small', 'data-act': 'sents' }, bad.slice(0, 3).map(function (x) { var w = U.lang() === 'ko' ? x.why_ko || x.why_en : x.why_en || x.why_ko; return el('div', null, el('b', null, U.tx('Sentence ' + x.n, x.n + '번째 문장')), w ? ': ' + w : ''); }));
  }
  /** 읽기의 물음 하나: 물음 + 내가 쓴 답 + 결과 + 모범 답 */
  function readRes(t, st, rs) {
    var s = st.sub || {}, q = (t.questions || [])[st.q] || {}, m = (rightOf(t, st) || [])[0], idk = isIdk(s) || t._idk && !s.answer, mine = (s.answer || {}).typed || (s.answer || {}).text || s._typed || (t._ntMine || {})[st.step_id];
    var box = el('div', { class: 'lines', 'data-act': 'read-res', 'data-step': st.step_id }, el('p', { class: 'steplbl', lang: /[가-힣]/.test(q.q || '') ? 'ko' : 'en' }, q.q || ''));
    if (rs) [].slice.call(rs.querySelectorAll('[data-act="sending-note"]')).forEach(function (x) { x.remove(); });
    var has = rs && rs.getAttribute('data-act') !== 'sending-note' && rs.textContent.trim();
    if (mine && !(has && rs.querySelector('[data-act="your-sentence"]')) && st.kind !== 'choice') box.appendChild(el('div', { class: 'small', 'data-act': 'your-answer' }, U.tx('You wrote: ', '쓴 답: '), el('b', { lang: /[가-힣]/.test(mine) ? 'ko' : 'en' }, mine)));
    if (has) box.appendChild(rs);
    if (m && (st.kind !== 'choice' || idk) && !(has && rs.querySelector('[data-act="model"]'))) box.appendChild(el('div', { class: 'res wait', 'data-act': 'model-box' }, el('span', { class: 'tiny' }, U.tx('Model answer', '모범 답')), el('div', { lang: /[가-힣]/.test(m) ? 'ko' : 'en' }, m)));
    return box;
  }
  function why(a) { return U.lang() === 'ko' ? a.why_ko || a.why_en : a.why_en || a.why_ko; }
  function verdictCard(t, st, a) {
    var vk = (a.status === 'correct' || (a.edited && /^Correct\b/i.test(a.comment_en || ''))) && (a.verdict === 'error' || a.verdict === 'meaning_diff') ? 'same' : a.verdict;
    var v = VERDICT[vk]; if (!v) return null;
    var free = t.type === 'sp_qa' || t.type === 'write' || st.kind === 'ko_answer', w = why(a), mine = a.by_meaning ? a.transcript : a.ocr_text || ((st.sub && st.sub.answer && st.sub.answer.typed) || '');
    var cTx = cmt(a), showCmt = cTx && cTx !== w && (a.edited || a.text_by === 'ai_review' || !w && !t.nt);
    return el('div', { class: 'res ' + v[0] + (t.nt ? ' lines' : ''), 'data-act': 'verdict', 'data-v': vk },
      el('div', { style: { fontWeight: 600 } }, free && v[0] === 'ok' ? U.tx('Your answer works ✓', '좋은 답이에요 ✓') : U.tx(v[1], v[2])),   // T125 열린 답 = 판정 먼저, 예시는 다른 답 예
      mine ? el('div', { class: 'small', 'data-act': 'your-sentence' }, a.by_meaning ? U.tx('We heard: ', '들린 말: ') : (a.typed || !a.ocr_text) ? U.tx('You wrote: ', '쓴 답: ') : U.tx('We read: ', '읽은 글자: '), marked(mine, vk === 'same' ? [] : a.wrong)) : null,
      vk === 'error' && a.corrected && a.corrected !== mine ? el('div', { class: 'small', 'data-act': 'fixed' }, U.tx('Fixed: ', '고친 문장: '), U.diffNode(mine, a.corrected)) : null,
      vk !== 'same' && a.model && (!t.nt || t.nt === 'read_q') ? el('div', { class: 'small', 'data-act': 'model' }, free ? U.tx('Example: ', '답 예시: ') : U.tx('Model: ', '모범 문장: '), el('span', { lang: 'ko' }, a.model)) : null,
      (v[0] !== 'ok' && sentsNode(a)) || (w ? el('div', { class: 'small', 'data-act': 'why', lang: w === a.why_ko ? 'ko' : 'en' }, w) : null),
      showCmt ? cmtNode(a, 'small') : null);
  }
  /* T146zj 녹음 결과 '모범 소리 듣고 다시': 선생님 녹음(또는 선생님 클론, tts/ 목록)에 있는 문장일 때만 단추. 없으면 단추 없음(브라우저 TTS 안 씀).
     문장 = 모범 문장(mkPack_ m) → 고친 문장 → 녹음 목표(target) 순서로 첫 번째로 소리가 있는 것. 누르면 듣고 → 이 녹음 단계만 다시(student.skip_task redo + step_id) */
  function modelRedo(self, t, st, a, card) {
    if (!self || !t || !st || t.type === 'reading' || t.type === 'mission') return;
    var mk = unmk(t) || {}, cand = [mk.m, a.corrected, a.target].map(ttsNorm).filter(function (x, i, l) { return x && /[가-힣]/.test(x) && l.indexOf(x) === i; });
    (function tryAt(i) {
      if (i >= cand.length) return;
      ttsFind(cand[i]).then(function (id) {
        if (!id) { tryAt(i + 1); return; }
        var row = el('div', { class: 'actions', 'data-act': 'model-redo-row' });
        var b = btn(U.tx('Hear Dongjae, try again', '모범 소리 듣고 다시'), 'sm', function () {
          if (TTS.au) TTS.au.pause();
          b.disabled = true;
          var au = TTS.au = new Audio(TTS.base + 'w/' + id + '.mp3'), went = false;
          function go() { if (went) return; went = true; self._fbT = null; self.redoStep(t, st); }
          au.onended = go;
          U.playSafe(au, function () { b.disabled = false; U.toast(U.tx("Can't play the sound", '소리를 틀 수 없어요'), 1500); }, function () { return TTS.au === au; });   // T146zv
        }, { 'data-act': 'model-redo', 'data-say': cand[i] });
        row.appendChild(b); card.appendChild(row);
      });
    })(0);
  }
  /* T146zw 음절별 '다르게 들림': 내 문장에서 diff_syl 번호(한글 음절 순서) 음절만 표시 */
  function sylMarked(text, idx) {
    text = String(text || ''); var on = {}, k = 0, out = [], buf = '';
    (idx || []).forEach(function (i) { on[i] = 1; });
    for (var i = 0; i < text.length; i++) {
      var c = text.charAt(i), h = c >= '가' && c <= '힣';
      if (h && on[k]) { if (buf) out.push(buf); buf = ''; out.push(el('mark', { 'data-act': 'diff-syl' }, c)); } else buf += c;
      if (h) k++;
    }
    if (buf) out.push(buf);
    return el('span', { lang: 'ko' }, out);
  }
  function pitchSvgNode(stuSt, refSt) {
    if (!Array.isArray(stuSt) || stuSt.length < 4 || !document.createElementNS) return null;
    var ns = 'http://www.w3.org/2000/svg', W = 180, H = 36, svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('class', 'pitch-svg');
    svg.setAttribute('data-act', 'pitch-svg');
    svg.setAttribute('aria-hidden', 'true');
    function pts(arr) {
      return arr.map(function (v, i) {
        var x = Math.round((i / Math.max(1, arr.length - 1)) * (W - 8) + 4);
        var cl = Math.max(-7, Math.min(7, Number(v) || 0));
        var y = Math.round(H / 2 - (cl / 7) * (H / 2 - 4));
        return x + ',' + y;
      }).join(' ');
    }
    if (Array.isArray(refSt) && refSt.length >= 4) {
      var pRef = document.createElementNS(ns, 'polyline');
      pRef.setAttribute('fill', 'none'); pRef.setAttribute('stroke', 'currentColor'); pRef.setAttribute('stroke-opacity', '0.3');
      pRef.setAttribute('stroke-width', '2'); pRef.setAttribute('stroke-dasharray', '3 3'); pRef.setAttribute('points', pts(refSt));
      svg.appendChild(pRef);
    }
    var pStu = document.createElementNS(ns, 'polyline');
    pStu.setAttribute('fill', 'none'); pStu.setAttribute('stroke', 'var(--accent)');
    pStu.setAttribute('stroke-width', '2.2'); pStu.setAttribute('stroke-linecap', 'round'); pStu.setAttribute('points', pts(stuSt));
    svg.appendChild(pStu);
    return svg;
  }
  function heardCard(a, t, st, self) {
    var hw = a.heard_words || [], v = a.verdict === 'same' ? ['ok', 'Clear — we heard your sentence', '잘 들렸어요'] : hw.length ? ['close', 'Some parts sounded different', '다르게 들린 곳이 있어요'] : ['wait', 'What we heard', '들린 말'];
    var ps = typeof a.pron_score === 'number' ? a.pron_score : null;   // T146zk R56 발음 점수 1~5 + 다르게 들린 낱말 한 줄
    if (ps !== null) v[0] = ps >= 4 ? 'ok' : 'close';
    var hasInton = typeof a.intonation_score === 'number';
    var intonTip = U.lang() === 'ko' ? (a.intonation_tip_ko || a.intonation_tip_en) : (a.intonation_tip_en || a.intonation_tip_ko);
    var card = el('div', { class: 'res ' + v[0], 'data-act': 'heard-card', 'data-v': a.verdict || '' },
      el('div', { class: 'row wrapr', style: { fontWeight: 600, justifyContent: 'space-between' } },
        el('span', {}, U.tx(v[1], v[2])),
        el('span', { class: 'row', style: { gap: '6px' } },
          a.pron_native ? el('span', { class: 'pron-native-badge', 'data-act': 'pron-native' }, U.tx('Native-like', '원어민 발음')) : null,
          ps !== null ? el('span', { 'data-act': 'pron-score' }, U.tx('Pronunciation ', '발음 ') + ps + ' / 5') : null)),
      a.transcript ? el('div', { class: 'small', 'data-act': 'heard' }, U.tx('We heard: ', '들린 말: '), marked(a.transcript, hw.map(function (x) { return x.heard; }))) : null,
      (a.diff_syl || []).length && a.target ? el('div', { class: 'small', 'data-act': 'syl-line' }, U.tx('Sounds to practise: ', '다시 연습할 소리: '), sylMarked(a.target, a.diff_syl)) : null,
      hasInton ? el('div', { class: 'inton-row small', 'data-act': 'intonation-row' },
        el('span', { class: 'inton-pill', 'data-act': 'intonation-score' }, U.tx('Intonation ', '억양 유사도 ') + Math.round(a.intonation_score) + '%'),
        pitchSvgNode(a.pitch_stu_st, a.pitch_ref_st),
        intonTip ? el('div', { class: 'tiny', style: { flexBasis: '100%' }, 'data-act': 'intonation-tip' }, intonTip) : null) : null,
      ps !== null ? (hw.length ? el('div', { class: 'small', 'data-act': 'heard-line' }, U.tx('Sounded different: ', '다르게 들린 낱말: '), hw.slice(0, 3).map(function (x, i) {
        return el('span', { lang: 'ko' }, (i ? ', ' : ''), '“' + (x.want || x.heard) + '”', x.want && x.heard ? ' → “' + x.heard + '”' : x.want ? U.tx(' (not heard)', ' (안 들림)') : U.tx(' (extra)', ' (더 들림)'));
      })) : null) : hw.slice(0, 3).map(function (x) {
        if (!x.want) return el('div', { class: 'small', 'data-act': 'heard-word' }, U.tx('Extra: ', '더 들린 말: '), el('b', { lang: 'ko' }, x.heard));
        return el('div', { class: 'small', 'data-act': 'heard-word' }, el('span', { lang: 'ko' }, '“' + x.want + '”'), x.heard ? U.tx(' sounded like ', ' → ') : U.tx(' — not heard', ' — 안 들렸어요'), x.heard ? el('b', { lang: 'ko' }, '“' + x.heard + '”') : null);
      }),
      (a.edited || (!hw.length && a.comment_en && a.verdict !== 'same')) ? cmtNode(a, 'small') : null);
    if (a.verdict !== 'same') modelRedo(self, t, st, a, card);   // T146zj 잘 들린 녹음엔 단추 없음
    return card;
  }
  function isWaiting(s) { return !!s && !s._local && (s.grade_status === 'pending' || s.grade_status === 'ai_held' || s.grade_status === 'needs_teacher_review'); }
  /* T125 서버 채점(몇 분 뒤) 전에 기기에서 바로 보이는 한 줄. 타자 답만. 정해진 답 = 맞음 또는 '다른 곳', 열린 답 = 'Your answer works', 판정 못 하면 null(선생님 확인 안내).
     주어 저는/제가는 있어도 없어도 같은 답(선생님 11/10). 최종 판정은 서버 verdict 가 오면 바뀜 */
  var SUBJ = { '저는': 1, '제가': 1, '나는': 1, '내가': 1, '저': 1 };
  function koToks(x) { return String(x || '').replace(/[.,!?…~"'“”‘’]/g, ' ').trim().split(/\s+/).filter(function (w) { return w && !SUBJ[w]; }); }
  function spotDiff(mine, want) {
    var ma = koToks(mine), wa = koToks(want), a = ma.join(''), b = wa.join(''), p = 0, n = 0;
    while (p < a.length && p < b.length && a[p] === b[p]) p++;
    while (n < ma.length && n < wa.length && ma[ma.length - 1 - n] === wa[wa.length - 1 - n]) n++;
    var cut = ma.slice(ma.length - n).join('').length;
    var x = a.slice(p, Math.max(p, a.length - cut)), y = b.slice(p, Math.max(p, b.length - cut));
    return x.length <= 10 && y.length <= 10 && (x || y) ? { x: x, y: y } : null;
  }
  function freeWorks(mine, model) {
    var m = koToks(mine), w = koToks(model), d = 0;
    if (!m.length || m.length !== w.length || m[m.length - 1] !== w[w.length - 1]) return false;
    m.forEach(function (x, i) { if (x !== w[i]) d++; });
    return d <= 1;
  }
  function localCheck(t, st, s) {
    var typed = s._typed || (s.answer || {}).typed, H_ = window.Hangul;
    if (!typed || st.kind !== 'hand' || !H_ || (s.auto && s.auto.verdict)) return null;
    var mk = unmk(t) || {}, note = U.tx('Your mark comes a few minutes after it is saved.', '저장되면 몇 분 뒤에 채점 결과가 나와요.');
    function card(cls, head, line) { return el('div', { class: 'res ' + cls, 'data-act': 'local-check', 'data-v': cls }, el('div', { style: { fontWeight: 600 } }, head), line, el('div', { class: 'tiny' }, note)); }
    if (t.type === 'sp_qa' || t.type === 'write') {
      var mod = t.model_a || t.model || mk.m;
      return mod && !t.frame_ko && freeWorks(typed, mod) ? card('ok', U.tx('Your answer works ✓', '좋은 답이에요 ✓'), null) : null;
    }
    if (t.type !== 'sp_en_ko' && t.type !== 'grammar' && t.type !== 'ctx') return null;
    var al = (t.ko_answers || []).concat(mk.a || [], [t.model, t.full, mk.m]).filter(function (x, i, l) { return x && l.indexOf(x) === i; });
    if (!al.length) return null;
    var me = koToks(typed).join(' '), ck = H_.check(me, al.map(function (x) { return koToks(x).join(' '); }));
    if (ck.status === 'correct') return card('ok', U.tx('Correct ✓', '맞아요 ✓'), null);
    var best = al.filter(function (x) { return koToks(x).join(' ') === ck.target; })[0] || al[0], sp = spotDiff(typed, best);
    return sp ? card('close', U.tx('Different from the model answer', '모범 답과 다른 곳'), el('div', { class: 'small', 'data-act': 'local-diff' }, el('b', { lang: 'ko' }, sp.x || '—'), ' → ', el('b', { lang: 'ko' }, sp.y || '—'))) : null;
  }
  App.prototype.stepResult = function (t, st) {   // 12/25 읽기의 물음은 물음과 모범 답을 함께
    var rs = this.stepResult0(t, st);
    return t.nt === 'read_q' && st.q !== undefined && st.sub ? readRes(t, st, rs) : rs;
  };
  App.prototype.stepResult0 = function (t, st) {
    var s = st.sub, box = el('div', { class: 'step-res' }), self = this;
    if (s.local_error && s.local_error !== 'already submitted' && st._retry) return el('div', { class: 'res bad', 'data-act': 'send-failed' }, el('div', { class: 'small' }, U.tx('This answer was not sent.', '이 답을 보내지 못했어요.')),   // T146u M4b 보내기 실패 → 다시 보내기
      btn(U.tx('Send again', '다시 보내기'), 'sm', function () { var r = st._retry; st._retry = null; r(); }, { 'data-act': 'resend' }));
    if (s.grade_status === 'pending' && s._choice !== undefined && st.kind === 'choice' && optsOf(t, st)) {   // T146zb 인터넷 없어 기기에 줄 선 고르기도 바로 결과
      var qm = { k: rightOf(t, st) }, qc = optsOf(t, st)[s._choice];
      if (qc != null && qm.k && qm.k.length) return choiceRes(t, qc, qm.k.indexOf(qc) >= 0, qm.k.join(' / '), 'local-result');
    }
    // T125b 선생님 11/10: 기기 바로 판정(localCheck) 끔 — AI 없이 글자 비교는 의미 없음, 모범 답만. 고르기·단어 시험의 코드 정답 대조는 그대로
    if (isWaiting(s)) return null;
    function said() {   // 선생님 글 (모르겠어요로 비운 단계에 다신 글도)
      (s.feedback || []).forEach(function (f, i) {
        if (f.source !== 'teacher') return;
        box.appendChild(el('div', { class: 'fb', 'data-fb': t.task_id + '|' + st.step_id + '|' + i }, el('div', { class: 'row' }, el('b', {}, U.tx('Dongjae', '선생님')), f.score5 ? U.stars(f.score5) : null), f.comment ? el('div', { lang: 'ko', class: 'fb-cmt' }, f.comment) : null));   // T117d 글만 있는 피드백에 빈 별 0개 표시 안 함
      });
    }
    if (isIdk(s)) { said(); return box.childNodes.length ? box : null; }   // 12/24 모르겠어요로 비운 단계
    if (s._local) return st.kind === 'hand' || st.kind === 'ko_answer' ? el('div', { class: 'tiny', 'data-act': 'sending-note', 'data-hand': '1' }, U.tx('Dongjae will check this after it is sent.', '보내고 나면 선생님이 확인해요.')) : null;   // T125 옛 '이 폰에 저장 · 인터넷이 되면' 줄(단계마다 반복, 위 띠와 말이 다름) 없앰 — 보내는 상태는 위 띠 하나
    if (s.grade_status === 'sending') {   // T146q A9 · T146u M4b 고르기는 서버 답 전에 맞고 틀림을 바로 (정답 = mkPack_ k)
      var mk = { k: rightOf(t, st) }, ch = st.kind === 'choice' && s._choice !== undefined && optsOf(t, st) ? optsOf(t, st)[s._choice] : null;
      if (ch !== null && mk.k && mk.k.length) return choiceRes(t, ch, mk.k.indexOf(ch) >= 0, mk.k.join(' / '), 'local-result');
      if (ch !== null) return el('div', { class: 'res wait', 'data-act': 'sending-note' }, U.tx('Your choice: ', '고른 것: '), el('b', { lang: optLang(t, ch) }, ch));
      return el('div', { class: 'tiny', 'data-act': 'sending-note', 'data-hand': (st.kind === 'hand' || st.kind === 'ko_answer') ? '1' : null }, (st.kind === 'hand' || st.kind === 'ko_answer') && !U.PREVIEW ? U.tx('Sending… Your mark comes a few minutes after it is saved.', '보내는 중… 저장되면 몇 분 뒤에 채점 결과가 나와요.') : U.tx('Sending…', '보내는 중…'));   // T146zx 선생님 11/04: 저장 전엔 '보내는 중'(옛 T146zb '저장했어요 ✓'는 보내기 전에도 떠서 틀림) — 위 색 띠가 Done ✓ 로 바뀜
    }
    if (s.grade_status === 'preview') {   // T146zb 미리 보기도 고르기는 고른 것·정답 (모범 답 묶음이 있을 때)
      var pm = { k: rightOf(t, st) }, pc = st.kind === 'choice' && s._choice !== undefined && optsOf(t, st) ? optsOf(t, st)[s._choice] : null;
      var pn = el('div', { class: 'tiny', 'data-act': 'preview-note' }, U.tx('Preview — not saved', '미리 보기 — 저장하지 않았어요'));
      if (pc !== null && pm.k && pm.k.length) { box.appendChild(choiceRes(t, pc, pm.k.indexOf(pc) >= 0, pm.k.join(' / '), 'local-result')); box.appendChild(pn); return box; }
      return pn;
    }   // T119 미리 보기에서도 다음 단계로
    var a = s.auto || {};
    if (st.kind === 'choice') {
      var an = s.answer || {}, op = optsOf(t, st), chS = an.choice !== undefined && op ? op[an.choice] : s._choice !== undefined && op ? op[s._choice] : null;
      box.appendChild(choiceRes(t, chS, a.status === 'correct', a.correct, 'choice-result'));
    } else if (st.kind === 'dictation') {
      var c3 = a.status === 'correct' ? 'ok' : a.status === 'close' ? 'close' : 'bad';
      box.appendChild(el('div', { class: 'res ' + c3, 'data-act': 'dictation-result' }, el('div', { class: 'tiny' }, a.status === 'correct' ? U.tx('Correct!', '맞아요!') : U.tx('Compare with the sentence', '들은 문장과 비교')), U.diffNode(a.typed || '', a.target || a.correct || '')));
    } else if (st.kind === 'read') {
      box.appendChild(el('div', { class: 'tiny' }, (a.looked_up || []).length ? U.tx('Words you looked up come back in review: ', '찾아본 낱말은 복습에 다시 나와요: ') + a.looked_up.join(', ') : U.tx('Read ✓', '읽음 ✓')));
    } else if ((st.kind === 'hand' || st.kind === 'ko_answer') && a.verdict && VERDICT[a.verdict]) {   // T146zg (edited 포함: 선생님 확정 후에도 카드 유지)
      box.appendChild(verdictCard(t, st, a));
    } else if (st.kind === 'record' && a.by_meaning && VERDICT[a.verdict]) {   // 12/25 말로 한 답을 뜻으로 채점한 것
      box.appendChild(verdictCard(t, st, a));
    } else if (st.kind === 'record' && a.release && (s.grade_status === 'auto_checked' || s.grade_status === 'teacher_reviewed')) {   // T146zg 문장 말하기 (선생님 확인 뒤에도 유지)
      box.appendChild(heardCard(a, t, st, this));
    } else if ((st.kind === 'hand' || st.kind === 'ko_answer') && (a.ocr_text || (s.answer || {}).typed || a.comment_en)) {
      var cls = a.status === 'correct' ? 'ok' : a.status === 'close' ? 'close' : 'bad';
      var shownText = a.ocr_text || (s.answer || {}).typed || '';
      box.appendChild(el('div', { class: 'res ' + cls },
        shownText ? el('div', { class: 'tiny' }, ((a.typed || !(a.ocr_text)) ? U.tx('You typed', '쓴 답') : U.tx('What we read from your writing', '손글씨에서 읽은 글자'))) : null,
        shownText ? U.diffNode(shownText, a.corrected || a.target || shownText) : null,
        cmtNode(a, 'small')));
    } else if (st.kind === 'type_en' && s.grade_status !== 'teacher_reviewed') {
      var c2 = a.status === 'correct' ? 'ok' : a.status === 'close' ? 'close' : 'bad';
      box.appendChild(el('div', { class: 'res ' + c2 }, a.ocr_text && !(s.answer || {}).text ? el('div', { class: 'small', 'data-act': 'heard' }, (s.answer || {}).mode === 'audio' ? U.tx('What we heard: ', '들린 말: ') : U.tx('What we read: ', '읽은 글자: '), el('span', { lang: 'en' }, a.ocr_text)) : null, cmtNode(a, '') || U.tx('Checked', '확인함'), sentsNode(a), a.corrected && a.status !== 'correct' ? el('div', { class: 'small' }, U.tx('Better: ', '더 좋은 답: '), el('span', { lang: 'en' }, a.corrected)) : null));
    }
    said();
    if (st.kind === 'record' && recAgain(s))   // T117e '다시 녹음' 안내가 붙은 녹음 단계만: 이 단계만 다시(앞 기록은 서버에 superseded), 새 녹음은 확인 대기 줄로
      box.appendChild(el('div', { class: 'actions', 'data-act': 'record-again-row' }, btn(U.tx('Record again', '다시 녹음하기'), 'sm', function () { self._fbT = null; self.redoStep(t, st); }, { 'data-act': 'record-again' })));
    return box.childNodes.length ? box : null;
  };
  /** T146w C3 녹음 단계 위 '내 답' (모든 쓰기→녹음: sp_en_ko·grammar·write). slot 없으면 화면에서 찾음 */
  App.prototype.fillMine = function (t, st, slot) {
    slot = slot || document.querySelector('[data-act="my-writing-slot"][data-task="' + t.task_id + '"]');
    if (!slot) return;
    st = st || t.steps.filter(function (x) { return x.kind === 'record' && !x.sub && t.steps.some(function (h) { return h.kind === 'hand' && t.steps.indexOf(h) < t.steps.indexOf(x); }); })[0] || t.steps.filter(function (x) { return x.kind === 'record' && !x.sub; })[0];   // T146y sp_qa = 쓰기 뒤 녹음(s3)
    if (!st) return;
    var prev = null; t.steps.forEach(function (x) { if (x !== st && x.sub && t.steps.indexOf(x) < t.steps.indexOf(st)) { var an = x.sub.answer || {}, au = x.sub.auto || {}; if (an.typed || au.ocr_text) prev = an.typed || au.ocr_text; } });
    var wrote = t.steps.some(function (x) { return x.kind === 'hand' && t.steps.indexOf(x) < t.steps.indexOf(st); });
    var myTx = t._lastTyped || (!t._lastImg ? prev : null), chosen = null;
    if (t.type === 'grammar') { var s0 = t.steps[0].sub; chosen = s0 && s0.answer && s0.answer.choice !== undefined && t.options ? t.options[s0.answer.choice] : null; }
    slot.innerHTML = '';
    if (t.type !== 'reading' && t.type !== 'mission' && wrote && (t._lastImg || myTx)) slot.appendChild(el('div', { class: 'mine', 'data-act': 'my-writing' }, el('p', { class: 'steplbl' }, U.tx('Your answer — read it aloud', '내 답 — 소리 내어 읽어요')),
      t._lastImg ? el('img', { class: 'thumb', src: t._lastImg, alt: U.tx('Your answer', '내 답') }) : el('div', { class: 'prompt-big', lang: 'ko', style: { fontSize: '19px' } }, myTx)));
    else if (t.type === 'grammar' && !chosen) slot.appendChild(el('div', { class: 'tiny' }, U.tx('Read the sentence you wrote.', '내가 쓴 문장을 읽어요.')));
    else if (t.type === 'sp_en_ko' && t.nt !== 'say') slot.appendChild(el('div', { class: 'tiny' }, U.tx('Read your own Korean sentence aloud.', '내가 쓴 한국어 문장을 소리 내어 읽어요.')));
  };
  /** T146zx 말하기 단서: 서버 cues(생성기, 차례별) > 글에서 나눔(옛 과제). 나열 아니면 null */
  App.prototype.cuesOf = function (t, turn) {
    var stu = (this.data || {}).student || {}, lv = stu.level || stu.band, ts = t.turns || [], c = t.cues && t.cues[turn || 0];
    if (c && c.items && c.items.length >= 2) return Object.assign({}, c, { items: c.items.map(function (x) { return Object.assign({}, x, { start: U.cueStart(x.ko, x.en, c.reg, lv) }); }) });   // 생성기 단서 + 이 학생 레벨 시작 표현
    return U.speakCues(ts[turn || 0], ts.length === 1 ? t.scene_en : null, lv);
  };
  App.prototype.stepInput = function (t, st) {
    if (U.activeKind) U.activeKind(st && st.kind ? st.kind : '');
    var self = this, b = el('div', { class: 'step-b' }), getAns = null, getMedia = null, getMedia2 = null;
    var doneBtn = btn(U.tx('Done ✓', '완료 ✓'), 'primary sm', function () { self.submitStep(t, st, getAns ? getAns() : {}, getMedia, doneBtn, getMedia2); }, { 'data-act': 'done', disabled: true });
    // T119 꺼진 완료 버튼 옆에는 왜 꺼졌는지 한 줄 (켜지면 사라지거나 '녹음은 선택' 안내)
    var why = el('div', { class: 'tiny why', 'data-act': 'why', role: 'status', 'aria-live': 'polite' });
    var CL = U.CLEAN, cardB = !!t._cardB;   // T146zd B안 카드: 버튼·이름표와 같은 말은 안 씀
    function setReady(v, note) { doneBtn.disabled = !v; if (CL) { why.hidden = true; if (st.kind === 'record') { var had = !!(note === '' || mustRec); doneBtn.textContent = had ? U.tx('Next', '다음') : U.tx('Skip', '건너뛰기'); doneBtn.setAttribute('data-label', doneBtn.textContent); doneBtn.className = had ? 'btn pri' : 'btn'; } return; } why.textContent = note || (!v && WHY[st.kind] && !(cardB && st.kind === 'choice') ? U.tx(WHY[st.kind][0], WHY[st.kind][1]) : ''); why.hidden = !why.textContent; }
    var recNote = U.tx('Recording is optional.', '녹음은 선택이에요.');
    var mustRec = st.kind === 'record' && (!!st.must_record || !!(t.nt && CL && t.steps.length === 1)), recNeed = U.tx('Please record once to finish', '한 번 녹음하면 끝나요');   // T117f '다시 녹음' 안내가 붙었던 단계만 녹음 필수
    // T094 (선생님 11/07) 정답이 정해진 한국어 칸(번역·문형·빈칸 문장 손글씨, 받아쓰기) = 글자 수 모양 + [힌트]. 5어절 넘으면 단서 줄('문장 하나')만
    var shT = koTarget(t, st), shSt = { used: !!(t._hint && t._hint[st.step_id]), mask: koMask(t), onHint: function () { (t._hint = t._hint || {})[st.step_id] = 1; } };
    var shNode = shT && U.koShape(shT, shSt) && !U.koShape(shT, shSt).sentence ? U.shapeRow(shT, shSt) : null;
    if (shNode) b.appendChild(shNode);
    if (shNode && t.type === 'sp_en_ko' && cueOneWord(t)) {   // T130c 영→한 낱말 칸 = 헷갈리는 묶음이면 구분 뉘앙스 한 줄(한글 0)
      var nuP = el('p', { class: 'hint1 nu-hint', 'data-act': 'nu-hint', lang: 'en', hidden: true }); b.appendChild(nuP);
      U.nuance(String(shT).split(' / ')[0].replace(/[.?!]$/, ''), t.en).then(function (nu) { if (nu && nu.n) { nuP.textContent = nu.n; nuP.hidden = false; } });
    }
    if (st.kind === 'record') {
      var say = null;
      if (t.type === 'reading') say = this.markable(docParts(t) ? docParts(t).sents.join('\n') : t.read_aloud, { cls: 'passage', task_id: t.task_id, where: 'read-aloud', gloss: t.gloss });   // T146zq 설명 읽기 = 예문만 소리 내어
      if (t.type === 'sp_qa' && st.step_id === 's3' && !t.steps.some(function (x) { return x.kind === 'hand' && t.steps.indexOf(x) < t.steps.indexOf(st); }) && !CL) b.appendChild(el('div', { class: 'tiny' }, U.tx('Answer about yourself — in Korean.', '내 이야기로 한국어로 대답하세요.')));   // 옛 순서(녹음 → 쓰기) 세트만
      if (t.type === 'grammar') {
        var chosen = t.steps[0].sub && t.steps[0].sub.answer && t.steps[0].sub.answer.choice !== undefined && t.options ? t.options[t.steps[0].sub.answer.choice] : null;
        if (chosen) b.appendChild(el('div', { class: 'prompt-big', lang: 'ko', style: { fontSize: '19px' } }, chosen));
      }
      // T146u M3 (선생님 10/31 학생) 녹음 단추 위에 내가 쓴 답 — 이 기기 손글씨·사진·타자, 없으면 서버에 간 앞 단계(타자·손글씨에서 읽은 글자)
      // T146w C3: 실제 학생(미리 보기 아님)은 앞 단계 보내기를 기다리지 않고 녹음 화면을 먼저 그림 → 그때는 아직 _lastTyped/_lastImg 없음.
      //   그래서 자리(slot)를 두고, 앞 단계 내보내기가 끝나면 fillMine 이 채움.
      var slot = el('div', { 'data-act': 'my-writing-slot', 'data-task': t.task_id });
      this.fillMine(t, st, slot);
      b.appendChild(slot);
      if (t.type === 'mission') {
        var q = (t.turns || [])[st.turn] || '', qd = U.dirTx(q, t.scene_en), cq = this.cuesOf(t, st.turn);
        if (cq) b.appendChild(U.cueNode(cq));   // T146zx 나열형 = 번호 단서(녹음 중에도 보임)
        else b.appendChild(el('div', { class: 'bubble', lang: qd === q ? 'ko' : 'en', 'data-act': 'mission-q' }, el('span', { class: 'tiny' }, 'Q' + (st.turn + 1) + ' '), qd, qd === q ? speakBtn(q) : null));
      }
      if (t.type === 'mission') b.appendChild(U.notesNode(t.task_id));   // T146zx 메모 칸 (이 기기만, 제출물 아님)
      if (say) b.appendChild(say);
      // T119 녹음은 선택: 녹음 없이 완료하면 소리 없이 기록 (마이크 거부·고장이어도 갇히지 않음)
      // T126c 소리 없이 들어온 녹음(0초·무음)은 보내지 않고 다시 녹음 · 수업 시각이면 안내 1줄 · 녹음 없이 끝내기는 [Finish without recording] 한 번 더 (T117f 필수 단계는 그대로 막음)
      var noSnd = U.tx('Record again, or finish without recording', '다시 녹음하거나 녹음 없이 끝내세요');   // 빨간 줄(위젯) = 무엇이 잘못됐나, 이 줄 = 할 일
      var w = U.recWidget({ label: CL ? U.recLabel(t, st) : U.tx('Record', '녹음'), max: t.type === 'reading' ? 180 : t.type === 'mission' ? 60 : 45, required: mustRec, idk: !!(t.nt && CL && t.steps.length === 1), inClass: U.inClassNow(((self.data || {}).student || {}).class_win),
        onReady: function (r, why) { if (mustRec && !r) setReady(false, recNeed); else if (!r && why && why.silent) setReady(!!CL, noSnd); else setReady(true, r ? '' : recNote); },
        onSkip: function () { setReady(true, recNote); },
        onNoMic: function () { if (mustRec) setReady(false, recNeed); else setReady(true); } });
      b.appendChild(w.node);
      if (w.result()) setReady(true, ''); else if (mustRec) setReady(false, recNeed); else setReady(true, recNote);
      getAns = function () { var r = w.result(), a = { sec: r ? r.sec : 0 }; if (!r) { a.rec_why = w.why() || 'skip'; if (U.inClassNow(((self.data || {}).student || {}).class_win)) a.class_now = 1; } return a; };   // T126c 0초 까닭 기록 (서버 answer 에 그대로)
      getMedia = function () { var r = w.result(); if (r && r.blob) { try { t._lastRec = { url: URL.createObjectURL(r.blob), sec: r.sec || 0 }; } catch (e) { /* 없음 */ } } return r ? U.blobToB64(r.blob).then(function (b64) { return { b64: b64, mime: r.mime }; }) : Promise.resolve(null); };
    } else if (st.kind === 'type_en' && !CL && (!U.enMode() || t._enPick)) {   // T146a 처음 한 번(또는 '답 방식 바꾸기'): 어떻게 답할까요?
      b.appendChild(this.enModePick(t));
      return b;
    } else if (st.kind === 'type_en' && (U.enMode() || 'type') !== 'type') {
      var em = U.enMode(), got = null;
      if (t.nt === 'read_q') b.appendChild(qBox(t, st, (t.questions || [])[st.q] || {}));
      if (!CL) b.appendChild(el('div', { class: 'tiny', 'data-act': 'en-mode-note' }, em === 'speak' ? U.tx('Say your answer in English.', '답을 영어로 말하세요.') : U.tx('Write your answer in English on paper, then take a photo.', '답을 영어로 종이에 쓰고 사진을 찍으세요.')));
      if (em === 'speak') {
        var wE = U.recWidget({ label: CL ? U.tx('Say it in English', '영어로 말하기') : U.tx('Record', '녹음'), max: 45, onReady: function (r) { got = r ? { blob: r.blob, mime: r.mime, sec: r.sec } : null; setReady(!!got); } });
        b.appendChild(wE.node);
      } else {
        var shot = el('div', { class: 'en-photo', 'data-act': 'en-photo' });
        var useE = function (f) { if (!f) return; U.shrinkImage(f, 1600).then(function (x) { return x; }, function () { return f; }).then(function (bl) { got = { blob: bl, mime: bl.type || 'image/jpeg' }; shot.innerHTML = ''; var u = URL.createObjectURL(bl); t._lastImg = u; shot.appendChild(el('img', { class: 'thumb', src: u, alt: U.tx('Your answer', '내 답') })); setReady(true); }); };
        var fileE = el('input', { type: 'file', accept: 'image/*', class: 'hidden', 'data-act': 'en-photo-file', onchange: function () { useE(fileE.files && fileE.files[0]); } });
        b.appendChild(el('div', { class: 'actions' },
          btn(CL ? [U.icon('camera'), U.tx('Take photo', '사진 찍기')] : U.tx('Take photo', '사진 찍기'), 'sm', function () { U.camera().then(useE); }, { 'data-act': 'en-photo-take' }),
          btn(CL ? [U.icon('image'), U.tx('Choose photo', '사진 고르기')] : U.tx('Choose photo', '사진 고르기'), 'sm', function () { fileE.value = ''; fileE.click(); }, { 'data-act': 'en-photo-pick' })));
        b.appendChild(shot); b.appendChild(fileE);
      }
      getAns = function () { return { text: '', mode: em === 'speak' ? 'audio' : 'photo', sec: (got && got.sec) || 0 }; };
      getMedia = function () { return got ? U.blobToB64(got.blob).then(function (b64) { return { b64: b64, mime: got.mime }; }) : Promise.resolve(null); };
      b.appendChild(this.enModeLink(t));
      setReady(false);
    } else if (st.kind === 'type_en') {
      if (t.nt === 'read_q') b.appendChild(qBox(t, st, (t.questions || [])[st.q] || {}));
      var inp = U.textInput({ multi: CL, value: CL && !t.nt ? t._enDraft || '' : '', label: U.tx('Your answer in English', '영어로 답 쓰기'), placeholder: CL ? 'English' : t.type === 'sp_qa' ? U.tx('The question means…', '질문 뜻 (영어로)…') : U.tx('In English…', '영어로…'), lang: 'en', onChange: function (v) { if (CL) t._enDraft = v; setReady(v.trim().length > 1); }, onEnter: function () { if (!doneBtn.disabled) doneBtn.click(); } });
      b.appendChild(inp); getAns = function () { return { text: inp.value.trim() }; };
      b.appendChild(this.enModeLink(t));
      setTimeout(function () { inp.focus({ preventScroll: true }); }, 30);
    } else if (st.kind === 'hand') {
      if (t.type === 'sp_qa' && !CL) b.appendChild(el('div', { class: 'tiny' }, U.tx('Answer about yourself — in Korean. You will read it aloud next.', '내 이야기로 한국어로 대답을 쓰세요. 다음에 소리 내어 읽어요.')));   // T146y 3 쓰기 → 녹음
      var pad = U.handPad({ allowType: self.data.student.allow_type, hint: t.type === 'write' ? U.tx('Write here — or take a photo of your paper', '여기에 쓰거나 종이 사진을 찍으세요') : U.tx('Write the Korean here', '여기에 한국어로 쓰세요'), onChange: function (v) { setReady(v); } });
      b.appendChild(pad.node);
      var hintBtn = shNode && shNode.querySelector && shNode.querySelector('[data-act="hint"]');
      var moreBox = pad.node.querySelector('[data-act="pad-more"]');
      if (hintBtn && moreBox) moreBox.insertBefore(hintBtn, moreBox.firstChild);
      getAns = function () { return {}; };
      getMedia = function () { return pad.export().then(function (m) { if (m.typed !== undefined) { t._lastTyped = m.typed; t._lastImg = null; } else { t._lastImg = 'data:' + m.mime + ';base64,' + m.b64; t._lastTyped = null; } setTimeout(function () { self.fillMine(t); }, 0); return m; }); };   // T146w C3 녹음 화면이 먼저 그려졌으면 채움
    } else if (st.kind === 'choice') {
      // T146zb (선생님 11/01 학생) 누르면 고른 표시만 → [Check] 를 눌러야 채점 (다시 고를 수 있음). 결과에 고른 것 + 정답
      if (t.nt === 'read_q') b.appendChild(qBox(t, st, (t.questions || [])[st.q] || {}));
      var opts = el('div', { class: 'opts', role: 'radiogroup' }), pickK = null;
      optsOf(t, st).forEach(function (o, k) { opts.appendChild(el('button', { class: 'opt', type: 'button', lang: optLang(t, o), role: 'radio', 'aria-checked': 'false', 'data-opt': String(k), onclick: function (e) {
        if (opts._sent) return; pickK = k;
        [].forEach.call(opts.children, function (x) { var on = x === e.currentTarget; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); });
        setReady(true);
      } }, o)); });
      b.appendChild(opts);
      doneBtn.textContent = U.tx('Check', '확인'); doneBtn.setAttribute('data-label', U.tx('Check', '확인')); doneBtn.setAttribute('data-act', 'check');
      getAns = function () { opts._sent = true; return { choice: pickK }; };
      setReady(false);
    } else if (st.kind === 'dictation') {
      var dIn = U.textInput({ multi: CL, label: U.tx('Type what you heard in Korean', '들은 문장을 한국어로'), placeholder: CL ? '한국어' : U.tx('Type what you heard in Korean', '들은 문장을 한국어로'), lang: 'ko', onChange: function (v) { setReady(v.trim().length > 0); }, onEnter: function () { if (!doneBtn.disabled) doneBtn.click(); } });
      b.appendChild(dIn); getAns = function () { return { typed: dIn.value.trim() }; };
    } else if (st.kind === 'read') {
      var tapped = {}, marked = 0;
      var mo = { cls: 'passage', gloss: t.gloss, tapped: tapped, task_id: t.task_id, where: 'reading', onMark: function () { marked++; } }, dp = docParts(t);
      if (dp) { b.appendChild(docHow(dp)); b.appendChild(this.docSents(t, dp, mo)); }   // T146zq 설명과 읽을 문장 나눔
      else b.appendChild(this.markable(t.text, mo));
      if (!CL || !U.store.get('hw_tapped', 0)) b.appendChild(el('div', { class: 'tiny', style: { marginTop: '6px' }, 'data-act': 'read-help' }, CL ? U.tx('Tap a word to see its meaning.', '낱말을 누르면 뜻이 나와요.') : cardB ? U.tx('Tap a word for its meaning. Drag across what you don’t get.', '낱말을 누르면 뜻이 나와요. 모르는 곳은 끌어서 고르세요.')
        : U.tx('Tap a word for its meaning (tap again to close). Drag across words — or tap “I don’t get this” — to tell Dongjae what you don’t get.', '낱말을 누르면 뜻이 나와요(다시 누르면 닫혀요). 모르는 곳은 끌어서 고르거나 “모르겠어요”를 눌러 선생님께 알려요.')));
      setReady(true); doneBtn.textContent = U.tx('I’ve read it ✓', '다 읽었어요 ✓');
      getAns = function () { return { looked_up: Object.keys(tapped).filter(function (k) { var g = (t.gloss || {})[k]; return tapped[k] === 2 || (g && U.glossOk(k, g)); }), marked: marked }; };
    } else if (st.kind === 'ko_answer') {
      var q2 = (t.questions || [])[st.q] || {}, enInp = null, padReady = false, rec = null;
      b.appendChild(qBox(t, st, q2));   // T146zq 이름표(위) → 할 일(굵게) → 설명·예(보통)
      if (q2.type === 'content' && !CL) {
        enInp = U.textInput({ placeholder: U.tx('(optional) In English first — what is the answer?', '(선택) 먼저 영어로 — 답이 뭘까요?'), lang: 'en' });
        b.appendChild(el('div', { style: { margin: '6px 0' } }, enInp));
      }
      if (!cardB && !CL) b.appendChild(el('div', { class: 'tiny' }, U.tx('Now answer in Korean — write it by hand', '이제 한국어로 손으로 써서 대답하세요') + (self.data.student.allow_type ? U.tx(' (or type it)', ' (타자도 돼요)') : '')));
      var pad2 = U.handPad({ ways: CL ? { mic: function (on) { sayBox.hidden = !on; } } : null, allowType: self.data.student.allow_type, hint: U.tx('Write it in Korean', '한국어로 써 보세요'), onChange: function (v) { padReady = v; setReady(padReady || !!rec, padReady && !rec ? recNote : ''); } });
      b.appendChild(pad2.node);
      var sayBox = el('div', { class: 'say-box', 'data-act': 'say-box' });
      if (!CL) b.appendChild(el('div', { class: 'tiny', style: { marginTop: '6px' } }, U.tx('Then say your answer aloud (optional)', '그다음 대답을 소리 내어 말하세요 (선택)')));
      // T119 쓰기만 / 말하기만 / 둘 다 — 어느 쪽이든 완료 가능
      var w2 = U.recWidget({ label: U.tx('Say it', '말하기'), max: 60, onReady: function (r) { rec = r; setReady(padReady || !!rec, padReady && !rec ? recNote : ''); } });
      if (CL) { sayBox.hidden = true; sayBox.appendChild(w2.node); b.insertBefore(sayBox, pad2.node); } else b.appendChild(w2.node);
      setReady(false);
      getAns = function () { var o = { mode: padReady ? 'canvas' : 'audio', sec: rec ? rec.sec : 0 }, ta = t.nt && pad2.node.querySelector('textarea,input[type="text"]'); if (ta && ta.offsetParent && ta.value.trim()) (t._ntMine = t._ntMine || {})[st.step_id] = ta.value.trim(); if (enInp && enInp.value.trim()) o.en = enInp.value.trim(); return o; };
      getMedia = function () { return padReady ? pad2.export() : Promise.resolve(null); };
      getMedia2 = function () { return rec ? U.blobToB64(rec.blob).then(function (b64) { return { b64: b64, mime: rec.mime }; }) : Promise.resolve(null); };
    }
    if (st.kind === 'type_en' || st.kind === 'hand' || st.kind === 'dictation') setReady(!!(CL && st.kind === 'type_en' && inp && inp.value.trim().length > 1));
    if (shNode) { var g0 = getAns; getAns = function () { var o = g0 ? g0() : {}; if (shSt.used) o.hint = 1; return o; }; }   // T094 서버가 점수 상한·선생님 화면 '힌트 씀'
    if (t.nt) keepWriting(this, t, st, b);
    b.appendChild(why);
    b.appendChild(el('div', { class: 'actions' }, doneBtn));
    return b;
  };
  /** T146a 영어 답 방식 고르기 (처음 한 번 · 바꾸기). 고른 것은 이 기기에 기억 → 다음 문항·다음 날도 같음. 설정에서도 바꿈 */
  App.prototype.enModePick = function (t) {
    var self = this, cur = U.enMode();
    return el('div', { class: 'en-pick', role: 'group', 'aria-label': U.tx('How will you answer?', '어떻게 답할까요?'), 'data-act': 'en-mode-pick' },
      el('b', {}, U.tx('How will you answer?', '어떻게 답할까요?')),
      el('div', { class: 'tiny' }, U.tx('We remember your choice. You can change it any time.', '고른 방식을 기억해요. 언제든 바꿀 수 있어요.')),
      el('div', { class: 'opts' }, ['type', 'speak', 'photo'].map(function (m) {
        return el('button', { class: 'opt' + (m === cur ? ' on' : ''), type: 'button', 'data-mode': m, onclick: function () { U.setEnMode(m); t._enPick = false; self.rerenderList(); } },
          el('span', {}, U.tx(U.EN_MODES[m][0], U.EN_MODES[m][1])));
      })));
  };
  App.prototype.enModeLink = function (t) {
    var self = this;
    if (U.CLEAN) return U.waysRow(['type', 'speak', 'photo'], function () { return U.enMode() || 'type'; }, function (m) { U.setEnMode(m); self.rerenderList(); }).node;   // 12/24 방법 그림 단추
    return el('button', { class: 'linkbtn en-switch', type: 'button', 'data-act': 'en-mode-change', onclick: function () { t._enPick = true; self.rerenderList(); } }, U.tx('Change how to answer', '답 방식 바꾸기'));
  };
  var WHY = {
    type_en: ['Type your answer first.', '먼저 답을 쓰세요.'], hand: null,   // T146u M5 손글씨 판 안내와 겹침 → 뺌
   
    choice: ['Pick one, then tap Check.', '하나 고르고 확인을 누르세요.'],
    dictation: ['Type what you heard first.', '먼저 들은 문장을 쓰세요.'], ko_answer: ['Write or say your answer first.', '먼저 쓰거나 말해서 대답하세요.']
  };
  /** T146zy 같은 날 다른 카드(다른 단원 item)에 같은 낱말이 또 있으면 한 번 한 것으로 같이 냄 — 학생 11/04 '무슨 뜻이에요'×2·'잘 모르겠어요'×2 에서 멈춤.
   * 소리는 안 붙임(같은 답 두 번 녹음 0). 서버엔 dup_of 로 남음 */
  function koK(ko) { return String(ko || '').replace(/[\s.,!?~·]/g, ''); }
  App.prototype.dupCards = function (t, idx, ans) {
    var self = this, c = t.cards && t.cards[idx], k = c && koK(c.ko); if (!k || !this.day) return 0;
    var n = 0;
    this.day.tasks.forEach(function (t2) {
      if (t2.type !== 'cards' || !t2.cards || t2.status === 'skipped') return;
      t2.cards.forEach(function (c2, j) {
        var s2 = t2.steps[j]; if (!s2 || s2.sub || (t2 === t && j === idx) || koK(c2.ko) !== k) return;
        if (t2._q) t2._q = t2._q.filter(function (x) { return x !== j; });
        var a2 = { attempts: ans.attempts, dup_of: c.item_id }; if (ans.rating !== undefined) a2.rating = ans.rating; if (ans.typed !== undefined) a2.typed = ans.typed;
        self.submitStep(t2, s2, a2, null, null); n++;
      });
    });
    return n;
  };

  /* ---------- 단어 카드: 뜻 → (말하기 또는 타자) → 답 + [발음] + 소리 → 2버튼. 틀리면 이번에 3번까지 다시 ---------- */
  App.prototype.renderCards = function (t) {
    var self = this, wrap = el('div');
    if (t._q && !t._q.filter(function (i) { return !t.steps[i].sub; }).length && t.steps.some(function (s) { return !s.sub; })) t._q = null;   // T146zr 순서표가 비었는데 안 한 카드가 있으면 다시 셈
    if (!t._q) { t._q = []; t._att = {}; t._first = {}; t.steps.forEach(function (s, i) { if (!s.sub) t._q.push(i); }); }
    t._q = t._q.filter(function (i) { return !t.steps[i].sub; });
    var total = t.cards.length, doneN = t.steps.filter(function (s) { return s.sub; }).length;
    if (!t._q.length) {
      var again = t.steps.filter(function (s) { return s.sub && s.sub.auto && s.sub.auto.rating === 1; }).length;
      wrap.appendChild(el('div', { class: 'res ok', style: { marginTop: '10px' } }, total + ' cards done. ' + (again ? again + ' will come back soon.' : 'Great memory!')));
      return wrap;
    }
    var idx = t._q[0], c = t.cards[idx], step = t.steps[idx], phase = t._phase === idx ? 'back' : 'front', typedRes = t._typed && t._typed.idx === idx ? t._typed : null;
    var flash = el('div', { class: 'flash', 'data-card': c.item_id, 'data-phase': phase });
    flash.appendChild(el('div', { class: 'tiny' }, t.mode === 'new' ? 'New word — guess first, then check' : 'Say it in Korean', c.leech ? ' · ' : '', c.leech ? el('span', { class: 'chip bad' }, 'tricky word') : null,
      c.mine ? ' · ' : '', c.mine ? el('span', { class: 'chip k' }, 'from your question') : null, (t._att[idx] || 0) ? el('span', { class: 'tiny' }, ' · again') : null));
    flash.appendChild(el('div', { class: 'front' }, c.en));
    var frontEl = flash.lastChild;
    if (c.hint) flash.appendChild(el('div', { class: 'tiny', 'data-act': 'word-hint', lang: 'en' }, c.hint));   // T140 disambig 꼬리표
    if (phase === 'front') U.nuLine(c, frontEl);   // T130c 헷갈리는 묶음 = 구분 뉘앙스 한 줄
    t._hint = t._hint || {};   // T094 글자 수 모양 + [힌트] (student-v2.js 와 같음)
    t._tip = t._tip || {}; t._tipUsed = t._tipUsed || {};   // E 혀끝(선생님 11/19): 'open' = 앞면 힌트 보는 중 · 2/1 = 고른 값(뒷면 [Next]) · _tipUsed = 이 카드에서 한 번이라도 (ans.tip)
    var tip = t._tip[idx], ansSrc = cardForms(c)[0] || c.display || c.ko;
    var shr = phase === 'front' && tip !== 'open' ? U.shapeRow(ansSrc, { used: !!t._hint[idx], pos: c.pos, onHint: function () { t._hint[idx] = 1; } }) : null;
    if (shr) flash.appendChild(shr);
    if (phase === 'front' && tip === 'open') flash.appendChild(el('div', { class: 'tip-hint', lang: 'ko', 'data-act': 'tip-hint' }, U.tipHint(ansSrc, { pos: c.pos })));
    if (c.chunk && phase === 'front') flash.appendChild(el('div', { class: 'tiny' }, '(a phrase — include the particle)'));
    var rec = t._rec && t._rec.idx === idx ? t._rec.r : null;
    if (phase === 'back') {
      flash.appendChild(el('div', { class: 'back', lang: 'ko' }, formsNode(c), U.romanNode(c.ko)));
      var pb = el('div', { 'data-act': 'pron-box' }); flash.appendChild(pb);
      U.cardSound(c).catch(function () { return undefined; }).then(function (n) { if (n === undefined) return; setSounds(flash, c, n); var pl = pronLine(c.ko, n, c); if (pl) pb.appendChild(pl); });
      if (typedRes) flash.appendChild(el('div', { class: 'res ' + (typedRes.status === 'correct' ? 'ok' : typedRes.status === 'close' ? 'close' : 'bad'), style: { textAlign: 'left' } }, 'You typed: ', U.diffNode(typedRes.text, typedRes.target)));
      if (typedRes && typedRes.pd) flash.appendChild(U.posLine(typedRes.pd));   // T090b
      if (typedRes && typedRes.cf) flash.appendChild(U.cfLine(typedRes.cf, c._nu, cardForms(c)[0] || c.ko));   // T130c
      if (c.note || c.explain) flash.appendChild(el('details', { class: 'small', 'data-act': 'more', style: { textAlign: 'left' } }, el('summary', {}, U.tx('Teacher’s note', '선생님 설명', 2)),   // T146k (R17) 처음엔 닫힘
        c.note ? U.structNode(c.note) : null, c.explain ? U.structNode(c.explain) : null));   // T146zv
      if (c.example) flash.appendChild(this.markable(c.example, { cls: 'ex', task_id: t.task_id, where: 'card-example' }));
      if (rec) flash.appendChild(U.player(URL.createObjectURL(rec.blob), { sec: rec.sec, act: 'my-rec' }));
    }
    wrap.appendChild(flash);
    var gone = false;
    function finish(rating) {
      if (gone) return; gone = true;   // T140 답 기다리는 동안 두 번 누름 → 같은 카드 두 번·다음 카드 건너뜀 막기
      var first = t._first[idx] !== undefined ? t._first[idx] : rating;
      var att = (t._att[idx] || 0) + 1;
      delete t._tip[idx];   // E 다음에 다시 나오면 처음 모습(혀끝 단추부터)
      if (rating === 1 && att < 3) {   // 이번에 다시 (최대 3번)
        t._first[idx] = first; t._att[idx] = att; t._q.push(t._q.shift()); t._phase = null; t._typed = null; self.rerenderList(); return;
      }
      var r = rec, typed = typedRes;
      t._phase = null; t._typed = null; t._rec = null; t._q.shift();
      var ans = { rating: first, attempts: att };
      if (typed) { ans.typed = typed.text; delete ans.rating; if (typed.cf) ans.cf = typed.cf[0]; }   // T130c
      if (t._hint && t._hint[idx]) { ans.hint = 1; if (ans.rating > 2) ans.rating = 2; }   // T094
      if (t._tipUsed[idx]) { ans.tip = 1; ans.hint = 1; if (ans.rating > 2) ans.rating = 2; U.tipLog({ d: self.day && self.day.dayset_id, t: t.task_id, s: step.step_id, tip: first === 2 ? 2 : 1, sent: { rating: ans.rating, hint: 1 } }); }   // E 혀끝 = 서버엔 힌트(아는 값), 폰엔 혀끝 기록
      if (r) ans.said = 1;
      self.submitStep(t, step, ans, r ? function () { return U.blobToB64(r.blob).then(function (b64) { return { b64: b64, mime: r.mime }; }); } : null, null);
      self.dupCards(t, idx, ans);   // T146zy
      self.rerenderList();
    }
    if (phase === 'front' && tip === 'open') {   // E 힌트 뒤: [그래도 몰라요]=1 · [이제 알아요]=2 → 답을 보여 주고 [Next]
      var pickTip = function (r) { return function () { t._tip[idx] = r; t._phase = idx; self.rerenderList(); }; };
      wrap.appendChild(el('div', { class: 'rate two', 'data-act': 'tip-pick' },
        el('button', { class: 'btn', type: 'button', 'data-rate': '1', 'data-act': 'tip-no', onclick: pickTip(1) }, 'Still no', el('small', {}, 'comes back')),
        el('button', { class: 'btn', type: 'button', 'data-rate': '2', 'data-act': 'tip-yes', onclick: pickTip(2) }, 'Got it now', el('small', {}, 'almost'))));
    } else if (phase === 'front') {
      var row = el('div', { class: 'card-tools' });
      var w = U.recWidget({ label: 'Say it', max: 8, onReady: function (r) { if (r) { t._rec = { idx: idx, r: r }; t._phase = idx; self.rerenderList(); } } });
      row.appendChild(w.node);
      var typeBox = el('div', { class: 'hidden', style: { marginTop: '8px' } });
      var inp = U.textInput({ placeholder: '한국어로 (Korean)', lang: 'ko', onEnter: function () { check(); } });
      function check() {
        var v = inp.value.trim(); if (!v) return;
        var ck = U.cardCheck(v, c);   // T090b 품사만 다름 = 거의 맞음
        t._typed = { idx: idx, text: v, status: ck.status, target: ck.target, pd: ck.pd || null, cf: ck.cf || null }; t._phase = idx; self.rerenderList();
      }
      typeBox.appendChild(el('div', { class: 'row' }, inp, btn('Check', 'sm', check, { 'data-act': 'type-check' })));
      row.appendChild(btn('Type', 'ghost sm', function () { typeBox.classList.toggle('hidden'); if (!typeBox.classList.contains('hidden')) inp.focus(); }, { 'data-act': 'type' }));
      row.appendChild(el('span', { class: 'grow' }));
      row.appendChild(el('button', { class: 'btn ghost sm tipb', type: 'button', 'data-act': 'tip', onclick: function () { t._hint[idx] = 1; t._tip[idx] = 'open'; t._tipUsed[idx] = 1; self.rerenderList(); } }, 'On the tip of my tongue', el('small', {}, ' · show a hint')));
      row.appendChild(btn('Show answer', 'primary sm', function () { if (inp.value.trim()) return check(); t._phase = idx; self.rerenderList(); }, { 'data-act': 'show' }));   // T146g 쓴 답이 있으면 채점해 같이 보냄
      wrap.appendChild(row); wrap.appendChild(typeBox);
    } else if (typedRes) {
      var rt = typedRes.status === 'correct' ? 3 : typedRes.status === 'close' ? 2 : 1;
      wrap.appendChild(el('div', { class: 'rate two' }, el('span', { class: 'small', style: { alignSelf: 'center' } }, rt === 3 ? '✓ Correct' : rt === 2 ? 'Almost' : 'Not yet'),
        el('button', { class: 'btn', type: 'button', 'data-rate': String(rt), onclick: function () { finish(rt); } }, 'Next', el('small', {}, rt === 1 ? 'comes back' : 'auto-graded'))));
    } else if (tip === 1 || tip === 2) {   // E 혀끝에서 고른 값 그대로
      wrap.appendChild(el('div', { class: 'rate two' }, el('span', { class: 'small', style: { alignSelf: 'center' } }, tip === 2 ? 'Almost (hint)' : 'Not yet'),
        el('button', { class: 'btn', type: 'button', 'data-rate': String(tip), 'data-act': 'tip-next', onclick: function () { finish(tip); } }, 'Next', el('small', {}, tip === 1 ? 'comes back' : 'a bit sooner'))));
    } else {
      var rate = el('div', { class: 'rate two' });
      rate.appendChild(el('button', { class: 'btn', type: 'button', 'data-rate': '1', onclick: function () { finish(1); } }, 'Missed', el('small', {}, 'show again')));
      rate.appendChild(el('button', { class: 'btn', type: 'button', 'data-rate': '3', onclick: function () { finish(3); } }, 'Got it', el('small', {}, 'next card')));
      wrap.appendChild(rate);
    }
    wrap.appendChild(el('div', { class: 'counter' }, (doneN + 1) + ' / ' + total));
    return wrap;
  };

  /* ---------- T154b 레벨 진단 'Quick check': 한 화면에 한 문항 · 보기 4개 + '모르겠어요'(같은 크기) · 맞고 틀림은 안 보임 · 누르면 바로 다음 ---------- */
  function diagStem(q) {
    var box = el('div', { class: 'dq-stem', lang: 'ko', 'data-act': 'dq-stem' }), parts = String(q.stem_ko || '').split('___');
    parts.forEach(function (p, i) { if (i) box.appendChild(el('span', { class: 'dq-blank', 'aria-label': U.tx('blank', '빈칸') }, '\u00a0')); box.appendChild(document.createTextNode(p)); });
    return box;
  }
  App.prototype.diagNode = function (t, after) {
    var self = this, wrap = el('div', { class: 'dq', 'data-act': 'diag' });
    var left = t.steps.filter(function (s) { return !s.sub; }), total = t.steps.length, doneN = total - left.length;
    if (!left.length) { wrap.appendChild(el('div', { class: 'res ok', 'data-act': 'diag-done' }, U.tx('Thank you! ' + total + ' questions done.', '고마워요! ' + total + '문항 끝.'))); return wrap; }
    var st = left[0], q = st.q || {};
    wrap.setAttribute('data-step', st.step_id); wrap.setAttribute('data-qtype', q.qtype || '');
    if (!doneN) wrap.appendChild(el('p', { class: 'dq-note', 'data-act': 'diag-note' }, U.tx('Skip anything you don’t know — that helps us more than guessing.', '모르는 것은 ‘모르겠어요’를 누르세요. 찍는 것보다 그게 더 도움이 돼요.')));
    if (t.preview_only) wrap.appendChild(el('p', { class: 'tiny', 'data-act': 'diag-unapproved' }, U.tx('Teacher preview — not sent to the student yet', '선생님 미리 보기 — 아직 학생에게 안 감')));
    wrap.appendChild(el('p', { class: 'dq-q', lang: 'en', 'data-act': 'dq-prompt' }, q.prompt_en || ''));
    wrap.appendChild(diagStem(q));
    wrap.appendChild(el('p', { class: 'dq-note', 'data-act': 'diag-advance' }, U.tx('Tap an answer to continue.', '답을 누르면 다음으로 넘어가요.', 1)));
    var wh = q.word_help || {}, wk = Object.keys(wh);
    if (wk.length) wrap.appendChild(el('div', { class: 'dq-help', 'data-act': 'dq-help' }, wk.map(function (k) { return el('span', { class: 'dq-w' }, el('span', { lang: 'ko' }, k), ' = ', el('span', { lang: 'en' }, wh[k])); })));
    var dcue = cueNode(t, st); if (dcue) wrap.appendChild(dcue);   // T093 §4
    var opts = el('div', { class: 'opts dq-opts', role: 'radiogroup', 'aria-label': q.prompt_en || '' }), sent = false;
    function pick(k, b) {
      if (sent) return; sent = true; b.classList.add('on');
      self.submitStep(t, st, { choice: k }, null, null);
      if (after) after();
    }
    (q.choices || []).forEach(function (c, k) {
      opts.appendChild(el('button', { class: 'opt', type: 'button', role: 'radio', lang: q.qtype === 'form' ? 'ko' : 'en', 'data-opt': String(k), onclick: function (e) { pick(k, e.currentTarget); } }, c));
    });
    opts.appendChild(el('button', { class: 'opt dq-unk', type: 'button', role: 'radio', 'data-opt': '-1', 'data-act': 'dq-unknown', onclick: function (e) { pick(-1, e.currentTarget); } }, U.tx('I don’t know', '모르겠어요', 1)));
    wrap.appendChild(opts);
    wrap.appendChild(el('div', { class: 'counter', 'data-act': 'dq-count' }, (doneN + 1) + ' / ' + total));
    return wrap;
  };


    if (C.H) Object.assign(C.H, { isWaiting: isWaiting, scene: scene, missionReport: missionReport, docParts: docParts, docHow: docHow, qBox: qBox, cueOf: cueOf, cueNode: cueNode, koTarget: koTarget, litNode: litNode, fbNode: fbNode, formsNode: formsNode, setSounds: setSounds, stepSaid: stepSaid, teacherSaid: teacherSaid, shownForms: shownForms, speakBtn: speakBtn, ttsFind: ttsFind, pronLine: pronLine, cardForms: cardForms });
  }
  window.__kwdTaskInstall = install;
  if (window.__kwdInstallTask) window.__kwdInstallTask(install);
})();
