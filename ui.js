/* ui.js — 학생·선생님 화면이 같이 쓰는 것: DOM 도우미, 서버 호출(+오프라인 대기열), 녹음기, 손글씨 판, 국기 */
(function () {
  'use strict';
  var U = {};
  U.el = function (tag, attrs) {
    var e = document.createElement(tag), kids = Array.prototype.slice.call(arguments, 2);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    (function add(list) { list.forEach(function (k) { if (k === null || k === undefined || k === false) return; if (Array.isArray(k)) add(k); else e.appendChild(typeof k === 'object' ? k : document.createTextNode(String(k))); }); })(kids);
    return e;
  };
  U.choiceIns = function (t) { var s = String((t && t.instruction) || ''); return t && t.mode === 'choice' ? s.replace(/,?\s*(and|then)\s+write\s+(the\s+whole|the|both|it)\s*(sentences?)?(\s+again)?/i, '') : s; };   // T107b #99 고르기 문항 지시에 'write the whole sentence' 0 (T093 R77)
  U.btn = function (label, cls, onclick, attrs) { return U.el('button', Object.assign({ class: 'btn ' + (cls || ''), type: 'button', onclick: onclick }, attrs || {}), label); };
  /** T086 불러오는 중 (돌아가는 원 + 한 줄) */
  U.loading = function (msg) { return U.el('div', { class: 'loading', role: 'status' }, U.el('span', { class: 'spin', 'aria-hidden': 'true' }), U.el('div', {}, msg || '불러오는 중…')); };
  /** T086 선 아이콘(이모지 대신). 글자색을 따르고 화면 읽기는 건너뜀 */
  var ICONS = {
    bookmark: 'M6 3h12v18l-6-4-6 4z', cards: 'M8 4h12v14H8zM4 8v12h12', mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
    pen: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', chat: 'M4 5h16v11H9l-5 4z', lines: 'M4 7h16M4 12h10M4 17h13',
    book: 'M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z',
    repeat: 'M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4', bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
    bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
    clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7v5l3 2', calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
    inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5', chart: 'M4 20h16M7 17v-5M12 17V7M17 17v-8',
    flame: 'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 2 2.5 2 4 1-1.5 1-5 1-8z', snow: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9',
    speaker: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11', camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z',
    image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 8.5h.01', help: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01'
  };
  U.icon = function (name) {
    return U.el('span', { class: 'ico', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + (ICONS[name] || '') + '"/></svg>' });
  };
  /** 짧은 알림. action = { label, fn } 이면 '되돌리기' 같은 버튼 하나 (조금 더 오래 보임) */
  U.toast = function (msg, ms, action) {
    document.querySelectorAll('.toast').forEach(function (x) { x.remove(); });
    var t = U.el('div', { class: 'toast', role: 'status' }, msg,
      action ? U.el('button', { class: 'linkbtn', type: 'button', 'data-act': 'toast-action', onclick: function () { t.remove(); action.fn(); } }, action.label) : null);
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, ms || (action ? 6000 : 2600));
  };
  /** T146zv 소리 재생 = 진짜 실패만 알림. play() 거절 중 AbortError(앞 소리를 멈추거나 새 소리로 바꿈)·이미 다른 소리로 바뀜·실제로는 재생 중 = 알림 0.
      fail() 은 0.6초 뒤에도 소리가 안 나갈 때(멈춤 + 0초)만 한 번 */
  /** T090 재생 속도(학생이 듣는 소리 전부): 0.75× / 1× / 1.25× [기본안] · 이 기기에 마지막 선택 기억(hw_rate) · 음 높이 유지(preservesPitch).
      모양 = 소리 단추 바로 오른쪽 작은 알약 '1×' 하나, 누르면 1× → 0.75× → 1.25× → 1× (앱 T090 과 같은 꼴). 화면의 알약은 모두 같은 값 */
  /* T090b: 0.5× ~ 2.0× 0.1 간격 [기본안], 알약을 누르면 아래에서 고르기 띠(가로로 밀어 고름, 가운데 = 고른 값)가 올라옴. 옛 값 0.75·1.25 는 가까운 0.1 값으로 */
  U.RATES = []; (function () { for (var i = 5; i <= 20; i++) U.RATES.push(i / 10); })();
  U.normRate = function (v) { v = Number(v); if (!isFinite(v) || v <= 0) return 1; v = Math.round(v * 10) / 10; return Math.min(2, Math.max(0.5, v)); };
  U.rate = function () { return U.normRate(U.store.get('hw_rate', 1)); };
  U.applyRate = function (au) {
    if (!au) return au;
    var r = U.rate();
    try { au.preservesPitch = true; au.mozPreservesPitch = true; au.webkitPreservesPitch = true; au.defaultPlaybackRate = r; au.playbackRate = r; } catch (e) { /* 옛 브라우저 */ }
    return au;
  };
  function rateTxt(r) { return String(r) + '×'; }
  U.setRate = function (r) {
    r = U.normRate(r);
    U.store.set('hw_rate', r);
    document.querySelectorAll('[data-act=rate]').forEach(function (b) { b.textContent = rateTxt(r); b.setAttribute('aria-label', U.tx('Playback speed ', '재생 속도 ') + rateTxt(r)); b.setAttribute('data-rate', String(r)); });
    document.querySelectorAll('audio').forEach(U.applyRate);
    if (PLAYING) U.applyRate(PLAYING);
    if (U._rateHook) U._rateHook();
  };
  U.speedPill = function (cls) {
    var r = U.rate();
    return U.el('button', { class: 'rate-pill' + (cls ? ' ' + cls : ''), type: 'button', 'data-act': 'rate', 'data-rate': String(r), 'aria-label': U.tx('Playback speed ', '재생 속도 ') + rateTxt(r),
      'aria-haspopup': 'dialog',
      onclick: function (e) { e.stopPropagation(); e.preventDefault(); U.ratePicker(); } }, rateTxt(r));
  };
  /** T090b 속도 고르기 띠: 화면 아래 시트 하나(넘침 0), 가로 스크롤 + scroll-snap, 멈춘 곳 가운데 값 = 바로 적용(재생 중에도).
      값을 눌러도 고름 · ←/→ 키 · 바깥/Done = 닫기. 한 번에 하나만 */
  U.ratePicker = function () {
    var old = document.querySelector('.rate-sheet'); if (old) { old.remove(); }
    var shade = U.el('div', { class: 'rate-shade', 'data-act': 'rate-close' });
    var cur = U.el('div', { class: 'rate-cur', 'aria-live': 'polite' }, rateTxt(U.rate()));
    var strip = U.el('div', { class: 'rate-strip', role: 'listbox', tabindex: '0', 'aria-label': U.tx('Playback speed', '재생 속도') });
    var items = U.RATES.map(function (v) {
      var it = U.el('button', { class: 'rate-opt', type: 'button', role: 'option', 'data-v': String(v), 'data-act': 'rate-opt',
        onclick: function (e) { e.stopPropagation(); go(v, true); } }, rateTxt(v));
      strip.appendChild(it); return it;
    });
    var done = U.el('button', { class: 'btn rate-done', type: 'button', 'data-act': 'rate-done', onclick: close }, U.tx('Done', '확인'));
    var sheet = U.el('div', { class: 'rate-panel', role: 'dialog', 'aria-label': U.tx('Playback speed', '재생 속도') },
      U.el('div', { class: 'rate-head' }, U.el('span', { class: 'rate-title' }, U.tx('Speed', '속도')), cur),
      U.el('div', { class: 'rate-wheel' }, strip), done);
    function mark(v) {
      items.forEach(function (it) { var on = Number(it.getAttribute('data-v')) === v; it.classList.toggle('on', on); it.setAttribute('aria-selected', on ? 'true' : 'false'); });
      cur.textContent = rateTxt(v);
    }
    function centerOf(it) { return it.offsetLeft + it.offsetWidth / 2 - strip.clientWidth / 2; }
    function go(v, smooth) {
      v = U.normRate(v); var it = items[U.RATES.indexOf(v)]; if (!it) return;
      lock = true; try { strip.scrollTo({ left: centerOf(it), behavior: smooth ? 'smooth' : 'auto' }); } catch (e) { strip.scrollLeft = centerOf(it); }
      setTimeout(function () { lock = false; }, smooth ? 400 : 50);
      mark(v); if (v !== U.rate()) U.setRate(v);
    }
    var lock = false, tmr = null;
    strip.addEventListener('scroll', function () {
      if (lock) return;
      clearTimeout(tmr);
      tmr = setTimeout(function () {
        var mid = strip.scrollLeft + strip.clientWidth / 2, best = null, bd = 1e9;
        items.forEach(function (it) { var d = Math.abs(it.offsetLeft + it.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = it; } });
        if (best) { var v = Number(best.getAttribute('data-v')); mark(v); if (v !== U.rate()) U.setRate(v); }
      }, 90);
    }, { passive: true });
    strip.addEventListener('keydown', function (e) {
      var i = U.RATES.indexOf(U.rate());
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(U.RATES[Math.max(0, i - 1)], true); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(U.RATES[Math.min(U.RATES.length - 1, i + 1)], true); }
      else if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); close(); }
    });
    function close(e) { if (e) e.stopPropagation(); wrap.remove(); }
    shade.addEventListener('click', close);
    var wrap = U.el('div', { class: 'rate-sheet' }, shade, sheet);
    document.body.appendChild(wrap);
    go(U.rate(), false);
    try { strip.focus({ preventScroll: true }); } catch (e) { /* 옛 브라우저 */ }
    return wrap;
  };
  U.playSafe = function (au, fail, alive) {
    var said = false;
    U.applyRate(au);   // T090
    au.addEventListener('play', function () { U.applyRate(au); });   // 소리를 새로 열면(load) 브라우저가 속도를 1로 되돌림
    function bad(e) {
      if (said || (e && e.name === 'AbortError') || (alive && !alive())) return;
      setTimeout(function () { if (said || (alive && !alive())) return; if (!au.paused && au.currentTime > 0) return; if (au.ended) return; said = true; if (fail) fail(e); }, 600);
    }
    au.addEventListener('error', function () { bad(au.error); });
    try { var p = au.play(); if (p && p.catch) p.catch(bad); } catch (e) { bad(e); }
    return au;
  };
  /** T146zv 소리 플레이어 하나(학생 녹음·선생님 목소리 다시 듣기): [재생/멈춤] [진행 막대] [0:03 / 0:07]. 브라우저 기본 컨트롤 0.
      src = 주소 · opts.sec = 길이(녹음 Blob 은 브라우저가 길이를 모를 때가 있음) · opts.auto = 바로 재생 */
  var PLAYING = null;
  U.player = function (src, opts) {
    opts = opts || {};
    var au = new Audio(); au.preload = 'metadata'; au.src = src;
    function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
    function dur() { return isFinite(au.duration) && au.duration > 0 ? au.duration : +opts.sec || 0; }
    var ico = U.el('span', { class: 'pl-ico', 'aria-hidden': 'true' }), bar = U.el('span', { class: 'pl-fill' }),
      track = U.el('span', { class: 'pl-track', role: 'slider', 'aria-label': U.tx('Position', '위치'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0', tabindex: '-1' }, bar),
      time = U.el('span', { class: 'pl-time', 'data-act': 'player-time' }, '0:00');
    var b = U.el('button', { class: 'pl-btn', type: 'button', 'aria-label': U.tx('Play', '재생'), 'data-act': 'player-play' }, ico);
    var box = U.el('div', { class: 'player', 'data-act': opts.act || 'player', 'data-state': 'paused' }, b, track, time, U.speedPill('in-player'));   // T090 속도
    box._audio = au;
    function paint() {
      var d = dur(), c = au.currentTime || 0, pct = d ? Math.min(100, c / d * 100) : 0;
      bar.style.width = pct + '%'; track.setAttribute('aria-valuenow', String(Math.round(pct)));
      time.textContent = (c > 0 || !au.paused ? fmt(c) + ' / ' : '') + fmt(d);
    }
    function state(s) { box.setAttribute('data-state', s); b.setAttribute('aria-label', s === 'playing' ? U.tx('Pause', '멈춤') : U.tx('Play', '재생')); }
    au.addEventListener('loadedmetadata', paint); au.addEventListener('durationchange', paint); au.addEventListener('timeupdate', paint);
    au.addEventListener('playing', function () { state('playing'); paint(); });
    au.addEventListener('pause', function () { state('paused'); paint(); });
    au.addEventListener('ended', function () { state('paused'); try { au.currentTime = 0; } catch (e) { /* 무시 */ } paint(); });
    function play() {
      if (PLAYING && PLAYING !== au) PLAYING.pause();
      PLAYING = au;
      U.playSafe(au, function () { state('paused'); U.toast(U.tx("Can't play the sound", '소리를 틀 수 없어요'), 1500); }, function () { return PLAYING === au; });
    }
    b.onclick = function () { if (au.paused) play(); else au.pause(); };
    track.addEventListener('click', function (e) { var d = dur(), r = track.getBoundingClientRect(); if (!d || !r.width) return; try { au.currentTime = Math.max(0, Math.min(d, (e.clientX - r.left) / r.width * d)); } catch (x) { /* 아직 안 열림 */ } paint(); });
    paint();
    if (opts.auto) play();
    return box;
  };
  /*SP T146zv 줄글 → 구조: 문장마다 한 줄 · 'A: x, y, z' 나 '→' 둘 이상 나열 = 머리말 + 항목 목록. 화면과 검사기(results\T146zv\prose_check.js)가 같은 함수 */
  function spTop(s) {
    var out = [], cur = '', d = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '(' || ch === '‘' || ch === '“' || ch === '[') d++; else if ((ch === ')' || ch === '’' || ch === '”' || ch === ']') && d) d--;
      if (!d && (ch === ',' || ch === ';') && s.charAt(i + 1) === ' ') { out.push(cur); cur = ''; i++; continue; }
      cur += ch;
    }
    out.push(cur);
    return out.map(function (x) { return x.replace(/^\s*(and|or)\s+/, '').trim(); }).filter(Boolean);
  }
  function structParts(s) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); if (!s) return [];
    var sents = [], cur = '', d = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i); cur += ch;
      if (ch === '(' || ch === '‘' || ch === '“') d++; else if ((ch === ')' || ch === '’' || ch === '”') && d) d--;
      if (/[.!?]/.test(ch) && !d && cur.trim().length > 5 && !/(?:^|\s)(?:e\.g|i\.e|etc|vs|cf)\.$/.test(cur)) {
        var q = /['"’”]/.test(s.charAt(i + 1)) ? 1 : 0, nx = s.charAt(i + 2 + q);   // 따옴표 안에서 끝난 문장('…왔어요.' means)은 뒤가 대문자·한글일 때만 나눔
        if (s.charAt(i + 1 + q) === ' ' && (q ? /[A-Z]/.test(nx) : !/[a-z.]/.test(nx) && s.charAt(i - 1) !== '.')) { cur += q ? s.charAt(i + 1) : ''; i += q; sents.push(cur.trim()); cur = ''; }
      }
    }
    if (cur.trim()) sents.push(cur.trim());
    return sents.map(function (x) {
      var c = x.indexOf(': '), body = x.replace(/[.]$/, '');
      if (c > 0 && c < 140) { var it = spTop(body.slice(c + 2)); if (it.length >= 3 && it.every(function (y) { return y.length <= 70; })) return { lead: x.slice(0, c + 1), items: it }; }
      if ((x.match(/→/g) || []).length >= 2) { var it2 = spTop(body); if (it2.length >= 2) return { lead: '', items: it2 }; }
      var ch3 = /^(.*?)(\S+(?: → \S+){2,})(.*)$/.exec(body);   // 순서 사슬 '어제 → 오늘 → 내일 → 모레' = 항목 줄(가로)
      if (ch3) return { lead: (ch3[1] + ch3[3]).trim().replace(/\s+(?:is|are|는|은)?\s*$/, ''), items: ch3[2].split(' → '), chain: true, raw: x };
      return { lead: x, items: [] };
    });
  }
  /*SP-END*/
  U.structParts = structParts;
  /** 설명 글 → 노드: 한 문장 = <p> 하나 그대로, 여러 문장 = 줄마다 <p>, 나열 = 머리말 + <ul> */
  U.structNode = function (text, lang, cls) {
    var parts = structParts(text);
    if (parts.length <= 1 && !(parts[0] && parts[0].items.length)) return U.el('p', { class: 'st-p' + (cls ? ' ' + cls : ''), lang: lang || null }, String(text || ''));
    return U.el('div', { class: 'st-text' + (cls ? ' ' + cls : ''), lang: lang || null, 'data-act': 'struct' }, parts.map(function (p) {
      if (p.chain) return U.el('p', { class: 'st-p' }, p.raw.replace(/(\S+(?: → \S+){2,})/, ''), U.el('span', { class: 'st-chain' }, p.items.map(function (y, i) { return [i ? U.el('span', { class: 'st-arr', 'aria-hidden': 'true' }, '→') : null, U.el('b', {}, y)]; })));
      return [p.lead ? U.el('p', { class: 'st-p' }, p.lead) : null, p.items.length ? U.el('ul', { class: 'st-list' }, p.items.map(function (y) { return U.el('li', {}, y); })) : null];
    }));
  };
  /* T146zx 말하기 문제 단서(R61): 나열형 문제(':' 뒤 · → 쉼표, 괄호 안 ·, 띄어 쓴 ' · ' 3개 이상) → 단서 목록. 짝 = tools/speak_cues.py (고치면 둘 다) */
  var SC_START = [[/인사|greet/i, 0, '안녕하세요.', '안녕하십니까.'], [/^이름|^name/i, 0, '저는 ___이에요/예요.', '저는 ___입니다.'], [/나라|출신|country/i, 1, '___에서 왔어요.', '___에서 왔습니다.'],
    [/하는 일|직업|^job|^work/i, 1, '저는 ___에서 일해요.', '저는 ___에서 일합니다.'], [/이유|^why/i, 2, '___ 때문에 한국어를 배워요.', '___ 때문에 한국어를 배웁니다.'], [/다짐|마무리|promise|closing/i, 2, '앞으로 열심히 할게요.', '앞으로 열심히 하겠습니다.']];   // [기본안] 레벨 안 시작 표현
  function scSplit(x, en) {
    var s = String(x || '').replace(/\s+/g, ' ').trim(); if (!s) return null;
    s = s.replace(/[.。]\s*$/, '');
    var lim = en ? 40 : 24, lead = '', body = s, m = /^([^:：]{2,60})[:：]\s*(.+)$/.exec(s), items = null, pm = /\(([^()]*·[^()]*)\)/.exec(s);
    if (m) { lead = m[1].trim(); body = m[2].trim(); }
    if (pm && !m) { var pp = pm[1].split(/\s*·\s*/).filter(function (y) { return y.trim(); }); if (pp.length >= 2) return [(s.slice(0, pm.index) + s.slice(pm.index + pm[0].length)).trim(), pp.map(function (y) { return y.trim(); }), '']; }
    var seps = m ? [/\s*·\s*/, /\s*→\s*/] : [/\s+·\s+/, /\s*→\s*/];
    for (var i = 0; i < seps.length && !items; i++) { var p = body.split(seps[i]).filter(function (y) { return y.trim(); }); if (p.length >= (m ? 2 : 3)) items = p; }
    if (!items && (lead || en)) { var pc = body.split(/\s*,\s*/).filter(function (y) { return y.trim(); }); if (pc.length >= 3) items = pc; }
    if (!items) return null;
    items = items.map(function (y) { return y.trim().replace(/^(?:and|or|then)\s+/i, '').trim().replace(/^[ .]+|[ .]+$/g, ''); });
    var tail = '', mm = /^(.+?)[.。!?]\s+(.+)$/.exec(items[items.length - 1]);
    if (mm) { items[items.length - 1] = mm[1].trim(); tail = mm[2].trim(); }
    if (items.length > 9 || items.some(function (y) { return !y || y.length > lim; })) return null;
    return [lead, items, tail];
  }
  /** 시작 표현 하나 (학생 레벨 안, 문제 높임 따라) [기본안] */
  U.cueStart = function (ko, en, reg, lv) {
    var out = ''; lv = typeof lv === 'number' ? lv : (/\d/.exec(String(lv || '')) ? Number(/\d/.exec(String(lv))[0]) : 0);
    SC_START.some(function (r) { if (lv >= r[1] && (r[0].test(ko || '') || r[0].test(en || ''))) { out = reg === 'formal' ? r[3] : r[2]; return true; } return false; });
    return out;
  };
  U.speakCues = function (ko, en, level) {
    var k = scSplit(ko), e = en ? scSplit(en, true) : null; if (!k && !e) return null;
    var reg = /면접|격식|합니다|습니다|십시오|interview|formal/i.test((ko || '') + ' ' + (en || '')) ? 'formal' : 'polite';
    var lv = /\d/.exec(String(level || '')); lv = lv ? Number(lv[0]) : 0;
    var ki = k ? k[1] : [], ei = e ? e[1] : [];
    if (k && e && ei.length !== ki.length) ei = [];
    var base = ki.length ? ki : ei;
    return { lead_ko: k ? k[0] : String(ko || '').replace(/\s+/g, ' ').trim(), lead_en: e ? e[0] : (en || ''), tail_ko: k ? k[2] : '', tail_en: e ? e[2] : '', reg: reg,
      items: base.map(function (x, i) {
        var ko_i = ki.length ? x : '', en_i = ei.length && ki.length ? ei[i] : (ki.length ? '' : x);
        return { ko: ko_i, en: en_i, start: U.cueStart(ko_i, en_i, reg, lv) };
      }) };
  };
  /** 단서 상자: 머리말(설정 언어) + 번호 목록(한국어 단서 + 작은 영어 + 시작 표현) — 서버 cues 가 있으면 그것, 없으면 글에서 나눔 */
  U.cueNode = function (c) {
    if (!c || !c.items || c.items.length < 2) return null;
    var en = U.lang() !== 'ko', lead = en ? (c.lead_en || c.lead_ko) : (c.lead_ko || c.lead_en), tail = en ? (c.tail_en || c.tail_ko) : (c.tail_ko || c.tail_en);
    return U.el('div', { class: 'cues2', 'data-act': 'cues' },
      lead ? U.el('p', { class: 'cue-lead', lang: lead === c.lead_ko ? 'ko' : 'en' }, lead) : null,
      U.el('ol', { class: 'cue-list' }, c.items.map(function (x) {
        return U.el('li', {}, x.ko ? U.el('span', { class: 'cue-ko', lang: 'ko' }, x.ko) : null, x.en ? U.el('span', { class: x.ko ? 'cue-en' : 'cue-ko', lang: 'en' }, x.en) : null,
          x.start ? U.el('span', { class: 'cue-start', lang: 'ko', 'data-act': 'cue-start' }, x.start) : null);
      })),
      tail ? U.el('p', { class: 'cue-tail', lang: tail === c.tail_ko ? 'ko' : 'en' }, tail) : null);
  };
  /** T146zx 메모 칸(접힘 'Notes'): 녹음 전 낱말 적기. 이 기기에만 저장(제출물 아님) [기본안] */
  U.notesNode = function (id) {
    var k = 'hw_note_' + id, v = U.store.get(k, '') || '';
    var ta = U.el('textarea', { class: 'notes-ta', rows: '4', lang: 'ko', 'data-act': 'notes-text', placeholder: U.tx('Key words before you speak…', '말하기 전에 낱말을 적어요…'), 'aria-label': U.tx('Notes', '메모') });
    ta.value = v;
    var tmr = null; ta.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(function () { U.store.set(k, ta.value); }, 300); });
    ta.addEventListener('blur', function () { U.store.set(k, ta.value); });
    var d = U.el('details', { class: 'notes2', 'data-act': 'notes' }, U.el('summary', {}, U.tx('Notes', '메모'), U.el('span', { class: 'notes-sub' }, U.tx(' · only on this phone', ' · 이 폰에만 저장'))), ta);
    if (v) d.open = true;
    return d;
  };
  U.store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  /** T146zp 저장 공간 비우기: 서버에서 다시 받을 수 있는 화면 저장본만 지움 (답 줄 hw2_outbox_* 은 건드리지 않음)
   * 12/07 진척 저장본(hw_prog_, 가장 크고 다시 받기 쉬움)을 먼저 지움 → 그래도 칸이 모자라면(probe 가 실패) 과제 화면 저장본(hw_day_·hw_snapn_)까지.
   * probe(선택) = 다시 써 보는 함수 (true = 됨). 없으면 예전처럼 둘 다 지움 */
  U.freeStore = function (probe) {
    var drop = function (re) { try { for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && re.test(k)) localStorage.removeItem(k); } } catch (e) { /* 무시 */ } };
    drop(/^hw_prog_/);
    if (typeof probe === 'function') { var ok = false; try { ok = !!probe(); } catch (e) { ok = false; } if (ok) return true; }
    drop(/^hw_(day|snapn)_/);
    return typeof probe === 'function' ? (function () { try { return !!probe(); } catch (e) { return false; } })() : true;
  };
  /* 12/07 진척 저장본 (student-v2.js 진척 화면에서 옮김 — 허브 me.html 도 같이 씀). 저장 이름·꼴은 그대로(이미 저장된 것이 계속 읽힘):
   * hw_prog_<키 해시> = {v:1, h, p 진척(student.progress, lessons 뺌), pat, ls 단원(student.lessons), lat}. 키 값 자체는 이름에 안 씀(되돌릴 수 없는 해시). 미리 보기(#preview)는 읽지도 쓰지도 않음 */
  var PROG_MAX_AGE = 30 * 864e5, PROG_MAX_LEN = 400000;
  function keyHash(s) {   // cyrb53 (동기, 짧음) → 36진 글자. 저장 이름에서 학생을 가르는 데만 씀
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57, i, ch;
    for (i = 0; i < s.length; i++) { ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  var progCache = U.progCache = {
    MAX_AGE: PROG_MAX_AGE,
    id: function (k) { return keyHash('kwd-prog:' + String(k || '')); },
    name: function (k) { return 'hw_prog_' + progCache.id(k); },
    raw: function (k) {
      if (!k || U.PREVIEW) return null;
      var c = U.store.get(progCache.name(k), null);
      return c && c.v === 1 && c.h === progCache.id(k) ? c : null;
    },
    /** 그려도 되는 저장본 (진척 값이 있고 30일 안) 또는 null */
    get: function (k) {
      var c = progCache.raw(k);
      return c && c.p && typeof c.p === 'object' && Date.now() - (c.pat || 0) < PROG_MAX_AGE ? c : null;
    },
    /** p·ls 중 온 것만 (null = 그대로 둠) */
    put: function (k, p, ls) {
      if (!k || U.PREVIEW || (!p && !ls)) return;
      var c = progCache.raw(k) || { v: 1, h: progCache.id(k) }, now = Date.now();
      if (p) { var q = Object.assign({}, p); delete q.lessons; c.p = q; c.pat = now; }
      if (ls && (ls.units || ls.reviews)) { c.ls = ls; c.lat = now; }
      var s = JSON.stringify(c);
      if (s.length > PROG_MAX_LEN) { delete c.ls; delete c.lat; s = JSON.stringify(c); }   // 단원 값이 너무 크면 숫자만 저장
      try { localStorage.setItem(progCache.name(k), s); } catch (e) { /* 칸이 모자람: 저장 안 함(답 줄이 먼저) */ }
    },
    drop: function (k) { try { localStorage.removeItem(progCache.name(k)); } catch (e) { /* 무시 */ } }
  };
  /** T146zp 저장 실패를 서버 기록으로 (선생님·부서가 봄). 실패해도 화면엔 영향 없음 */
  U.clientLog = function (key, kind, data) {
    if (U.PREVIEW || !key || !window.HW_CONFIG || !window.HW_CONFIG.API_URL) return;
    // 12/04 기기 정보: 기기마다 다른 실패를 찾게. 지금 서버(Code.gs saveErr_)는 data 의 action(20자)까지만 남김 → 짧은 요약을 action 에, 전체는 dev·ua
    var d = Object.assign({}, data || {}), dv = U.device();
    d.dev = dv.s; d.ua = dv.ua; d.mode = dv.mode; if (!d.action) d.action = dv.s;
    try { U.call0('student.client_log', { key: key, kind: kind, data: d }).catch(function () {}); } catch (e) { /* 무시 */ }
  };
  /** 12/04 기기 요약: OS·브라우저(앱 안 브라우저면 그 앱)·여는 방식(app = 홈 화면 앱, inapp = 카톡 등 앱 안, tab = 브라우저 탭). s = 20자 안 */
  U.device = function () {
    var ua = String((window.navigator && navigator.userAgent) || ''), m;
    var os = (m = /OS (\d+)[_.](\d+)/.exec(ua)) && /iPhone|iPad|iPod/.test(ua) ? 'iOS' + m[1] + '.' + m[2]
      : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1) ? 'iOS'
        : (m = /Android (\d+)/.exec(ua)) ? 'And' + m[1] : /Windows/.test(ua) ? 'Win' : /Mac OS X/.test(ua) ? 'Mac' : /CrOS/.test(ua) ? 'CrOS' : /Linux/.test(ua) ? 'Lin' : '?';
    var inapp = /KAKAOTALK/i.test(ua) ? 'kakao' : /Instagram/.test(ua) ? 'insta' : /FBAN|FBAV/.test(ua) ? 'fb' : /\bLine\//.test(ua) ? 'line' : /NAVER/.test(ua) ? 'naver' : /; wv\)/.test(ua) ? 'wv' : '';
    var br = inapp || (/Edg\//.test(ua) ? 'edg' : /SamsungBrowser/.test(ua) ? 'sam' : /CriOS|Chrome\//.test(ua) ? 'chr' : /FxiOS|Firefox\//.test(ua) ? 'ffx' : /Safari\//.test(ua) ? 'saf' : '?');
    var sa = false; try { sa = !!(navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)); } catch (e) { /* 없음 */ }
    var mode = sa ? 'app' : inapp ? 'inapp' : 'tab';
    return { s: (os + ' ' + br + ' ' + mode).slice(0, 20), os: os, br: br, mode: mode, ua: ua.slice(0, 200) };
  };
  /** # 뒤 값 (서버로 안 가는 칸: 선생님 키 t, 미리 볼 세트 d) */
  U.hs = function (name) { var m = new RegExp('[#&]' + name + '=([^&]*)').exec(location.hash || ''); return m ? decodeURIComponent(m[1]) : null; };
  U.qs = function (name) { var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search); return m ? decodeURIComponent(m[1]) : null; };
  U.cid = function () { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
  U.fmtTime = function (iso, tz) {
    if (!iso) return '—';
    try {
      var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz || undefined, month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(new Date(iso)).forEach(function (x) { p[x.type] = x.value; });
      return p.month + '/' + p.day + ' ' + p.hour + ':' + p.minute + U.tzAb(iso, tz);
    } catch (e) { return iso.slice(5, 16).replace('T', ' '); }
  };
  U.fmtHM = function (iso, tz) {
    if (!iso) return '—';
    try { return new Intl.DateTimeFormat('en-GB', { timeZone: tz || undefined, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso)) + U.tzAb(iso, tz); } catch (e) { return iso.slice(11, 16); }
  };
  /** T146w: 학생 시간대로 보일 때 짧은 이름(' EDT') — tz 없으면 빈 글자(보는 기기 시간) */
  U.tzAb = function (iso, tz) {
    if (!tz) return '';
    try { var x = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' }).formatToParts(new Date(iso)).filter(function (q) { return q.type === 'timeZoneName'; })[0]; return x ? ' ' + x.value : ''; } catch (e) { return ''; }
  };
  U.pct = function (x) { return x === null || x === undefined ? '—' : Math.round(x * 100) + '%'; };

  /* ---------- 국기: 이모지 국기가 안 나오는 PC(Windows)에서는 나라 코드만 ---------- */
  var flagOk = null;
  function flagSupported() {
    if (flagOk !== null) return flagOk;
    try {
      var c = document.createElement('canvas'); c.width = c.height = 20;
      var x = c.getContext('2d'); x.font = '16px sans-serif'; x.textBaseline = 'top'; x.fillText('🇩🇪', 0, 0);
      var d = x.getImageData(0, 0, 20, 20).data, colored = 0;
      for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && (Math.abs(d[i] - d[i + 1]) > 30 || Math.abs(d[i + 1] - d[i + 2]) > 30)) colored++;
      flagOk = colored > 10;
    } catch (e) { flagOk = false; }
    return flagOk;
  }
  U.flag = function (cc) {
    cc = String(cc || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) return U.el('span', { class: 'flag' }, '—');
    var em = String.fromCodePoint(0x1F1E6 + cc.charCodeAt(0) - 65, 0x1F1E6 + cc.charCodeAt(1) - 65);
    return U.el('span', { class: 'flag', title: cc }, flagSupported() ? U.el('span', { class: 'em', 'aria-hidden': 'true' }, em) : null, cc);
  };

  /* ---------- 서버 호출 ---------- */
  function NetError(msg) { this.message = msg; this.net = true; }
  NetError.prototype = Object.create(Error.prototype);
  /* T146q (선생님 L6 '모든 대기 시간에 로딩 표시') 서버 호출이 0.15초 넘게 걸리면 화면 맨 위 움직이는 줄 + 보내기(Outbox)면 아래 '보내는 중' 알약.
     모든 서버 호출이 U.call 하나로 지나감 → 여기서 한 번에 켜고 끔 (시험: data-act="net-busy") */
  var NET = { n: 0, send: 0, t: null, bar: null, pill: null };
  function netPaint() {
    var on = NET.n > 0;
    if (on && !NET.bar && document.body) {
      NET.bar = U.el('div', { class: 'netbar', role: 'progressbar', 'aria-label': U.tx('Loading', '불러오는 중'), 'data-act': 'net-busy' }, U.el('i'));
      document.body.appendChild(NET.bar);
    }
    if (NET.bar) NET.bar.hidden = !on;
    if (NET.send > 0 && !NET.pill && document.body) {
      NET.pill = U.el('div', { class: 'netpill', role: 'status', 'aria-live': 'polite', 'data-act': 'net-sending' }, U.el('span', { class: 'spin', 'aria-hidden': 'true' }), U.el('span', {}, U.tx('Sending…', '보내는 중…')));
      document.body.appendChild(NET.pill);
    }
    if (NET.pill) NET.pill.hidden = !(NET.send > 0);
  }
  U.netBusy = function (d, sending) {
    NET.n = Math.max(0, NET.n + d); if (sending) NET.send = Math.max(0, NET.send + d);
    clearTimeout(NET.t);
    if (d > 0) NET.t = setTimeout(netPaint, 150); else netPaint();
  };
  /* T146zb bg = 화면이 기다리지 않는 호출(기기 줄 보내기·뒤에서 새 값 받기) → 줄·알약 안 보임 (선생님 11/01 'Sending…이 자주 보임') */
  U.call = function (action, payload, bg) {
    if (bg) return U.call0(action, payload);
    U.netBusy(1, action === 'student.step');
    var done = function () { U.netBusy(-1, action === 'student.step'); };
    return U.call0(action, payload).then(function (x) { done(); return x; }, function (e) { done(); throw e; });
  };
  /* T117 (선생님 11/09 학생 무한 로딩) 호출 상한: 학생 화면 읽기 90초, 학생 보내기 180초(client_id 로 겹치지 않음), 선생님·도구 호출은 그대로 */
  U.callLimit = function (a) { return /^student\.(today|hub|history|progress|lessons|check|ver|words)$/.test(a) ? 90000 : /^student\./.test(a) ? 180000 : 0; };
  function send0Done(run, tm, ok, no) { run.then(function (x) { clearTimeout(tm); ok(x); }, function (e) { clearTimeout(tm); no(e); }); }
  /* T117 로딩 모양이 10초 넘게 남으면 그 아래에 안내 + [다시 시도]. 부르던 호출은 끊지 않음(처음 여는 날은 서버가 15~40초 걸림) */
  U.SLOW_MS = 1200;
  /* 11/27 선생님: '다시 시도' 단추 대신 얼마나 됐는지 퍼센트로. 1.2초 넘게 로딩이 남으면 막대 + 퍼센트(서버 평소 시간 기준 어림, 끝나면 사라짐).
     부르던 호출은 끊지 않음. 실패하면 각 화면의 오류 안내가 따로 뜸. retry 는 예전 호출 꼴을 지키려고 받기만 함. */
  U.SLOW_EXPECT_MS = 20000;
  U.slowPct = function (ms) { return Math.max(1, Math.min(99, Math.round(100 * (1 - Math.exp(-ms / (U.SLOW_EXPECT_MS / 2.3)))))); };   // 20초에 90%, 그 뒤 천천히 99%까지
  U.slowWatch = function (root, retry, sel) {
    var box = null, iv = null, t0 = Date.now(), tm = setTimeout(function () {
      var all = root.querySelectorAll(sel || '[data-act="loading"],.loading,.hub-skel'), host = all[all.length - 1];
      if (!host || root.querySelector('[data-act="load-slow"]')) return;
      var fill = U.el('div', { class: 'load-bar-fill' }), num = U.el('span', { class: 'load-pct', 'data-act': 'load-pct' }, '0%'), line = U.el('span', {}, U.tx('Loading your homework…', '과제를 불러오고 있어요…'));
      box = U.el('div', { class: 'load-slow', role: 'status', 'aria-live': 'polite', 'data-act': 'load-slow' },
        U.el('div', { class: 'load-row' }, line, num),
        U.el('div', { class: 'load-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, fill));
      var paint = function () {
        var ms = Date.now() - t0, p = U.slowPct(ms);
        num.textContent = p + '%'; fill.style.width = p + '%'; fill.parentNode.setAttribute('aria-valuenow', String(p));
        if (ms > 30000) line.textContent = U.tx('Almost there…', '거의 다 됐어요…');
      };
      paint(); iv = setInterval(paint, 250);
      if (host.getAttribute('data-act') === 'loading') host.appendChild(box); else root.appendChild(box);
    }, U.SLOW_MS);
    function stop() { clearTimeout(tm); clearInterval(iv); if (box && box.parentNode) box.parentNode.removeChild(box); box = null; }
    return stop;
  };
  /* 12/10 SP1 속도: student.html 머리의 작은 스크립트가 큰 화면 파일보다 먼저 보낸 호출(window.HW_EARLY)을 이어받음.
     몸(JSON)이 똑같고 1분 안일 때 한 번만. 아니면 버리고 평소처럼 보냄 (서버에는 같은 호출이 한 번 더 감: 읽기만) */
  function early(action, body) {
    var E = window.HW_EARLY && window.HW_EARLY[action]; if (!E) return null;
    try { delete window.HW_EARLY[action]; } catch (e) { /* 무시 */ }
    return E.body === JSON.stringify(body) && Date.now() - E.at < 60000 ? E.p : null;
  }
  U.call0 = function (action, payload) {
    var body = Object.assign({ action: action }, payload || {});
    if (U.PREVIEW && U.PREVIEW_WRITES.indexOf(action) >= 0) { var pe = new Error('미리 보기 — 저장 안 함'); pe.server = true; pe.preview = true; return Promise.reject(pe); }
    if (body.key && !body.tz_client && !U.PREVIEW) { try { body.tz_client = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* 없음 */ } }   // 시간대 모르는 학생 → 서버가 한 번 저장
    if (window.DemoApi && window.DemoApi.enabled()) return window.DemoApi.call(body);
    var pre = early(action, body);   // 12/10 SP1 속도: student.html 머리에서 먼저 보낸 같은 호출
    // T130 서버가 잠깐 바쁨(502·503·504·546) → 0.7·2초 뒤 두 번 더. 쓰기는 client_id 로 겹치지 않음
    var lim = U.callLimit(action), ctl = null;
    var send = function (n) {
      var fo = { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) };
      if (lim && window.AbortController) { ctl = new AbortController(); fo.signal = ctl.signal; }
      return fetch(window.HW_CONFIG.API_URL, fo)
        .then(function (r) {
          if (!r.ok && n < 2 && [502, 503, 504, 546].indexOf(r.status) >= 0) return new Promise(function (ok) { setTimeout(ok, n ? 2000 : 700); }).then(function () { return send(n + 1); });
          if (!r.ok) throw new NetError('HTTP ' + r.status); return r.json();
        }, function (e) { throw new NetError(e && e.message || 'network'); });
    };
    var run = pre ? pre.then(null, function () { return send(0); }) : send(0);   // 먼저 보낸 것이 망·HTTP 오류면 평소처럼 다시 보냄
    if (lim) run = new Promise(function (ok, no) {   // T117 답이 안 오는 호출을 끊음 → 화면은 오류 + 다시 시도, 보내기는 줄에 남아 다시 보냄
      var tm = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) { /* 무시 */ } no(new NetError('timeout')); }, lim);
      send0Done(run, tm, ok, no);
    });
    return run
      .then(function (j) { if (!j.ok) { var err = new Error(j.error || 'error'); err.server = true; throw err; } return j.data; });
  };
  /* T146q (선생님 A4) 활동 시간 = 화면이 보이고(visibilitychange) 마지막 손길(누름·입력·스크롤)이 2분 안인 동안만 5초씩 셈 [기본안].
     종이/손글씨 단계(hand · ko_answer)는 폰을 건드리지 않고 공책에 쓰는 시간을 반영해 8분(480s)까지 유지.
     세트마다 이 기기에 저장(hw_act_<dayset_id>) → 끝 화면이 보여 주고 student.day_end 로 보냄 */
  var ACT = { id: null, last: Date.now(), idle: 120000, handIdle: 480000, kind: '', tick: 5000 };
  /* T146s 활동 시계 하나: 보이는 동안 + 마지막 손길 2분(손글씨 단계 8분) 안만 흐름(ms, 1부터). 끝 화면 활동 시간·문항 time_ms·dwell_ms 가 모두 이 시계 */
  var CLK = { acc: 1, at: Date.now(), vis: !document.hidden, day: 1 };
  function clk() {
    var now = Date.now(), lim = (ACT.kind === 'hand' || ACT.kind === 'ko_answer') ? ACT.handIdle : ACT.idle;
    if (CLK.vis) { var end = Math.min(now, ACT.last + lim); if (end > CLK.at) CLK.acc += end - CLK.at; }
    CLK.at = now; return CLK.acc;
  }
  U.actMs = clk;
  ['pointerdown', 'keydown', 'touchstart', 'scroll', 'input'].forEach(function (ev) { window.addEventListener(ev, function () { clk(); ACT.last = Date.now(); }, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () { clk(); CLK.vis = !document.hidden; if (CLK.vis) ACT.last = Date.now(); });
  setInterval(function () {
    var a = clk(), d = a - CLK.day; CLK.day = a;
    if (!ACT.id || d <= 0) return;
    var k = 'hw_act_' + ACT.id; U.store.set(k, (U.store.get(k, 0) || 0) + d / 1000);
  }, ACT.tick);
  U.activeDay = function (id) { CLK.day = clk(); ACT.id = id || null; ACT.last = Date.now(); };
  U.activeKind = function (kind) { clk(); ACT.kind = kind || ''; ACT.last = Date.now(); };
  U.activeSec = function (id) { return Math.round(U.store.get('hw_act_' + id, 0) || 0); };
  U.syncSharedProgress = function (patch) {
    try {
      var cur = U.store.get('kwd_shared_progress_v1', {}) || {};
      for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) cur[k] = patch[k];
      cur.updated_at = Date.now();
      U.store.set('kwd_shared_progress_v1', cur);
    } catch (e) { /* 무시 */ }
  };
  U.readSharedProgress = function () { return U.store.get('kwd_shared_progress_v1', {}) || {}; };
  /** 오프라인 대기열: 제출을 먼저 저장, 연결되면 보냄. client_id 로 중복 방지 */
  /** 선생님 미리 보기 (student.html?k=…#preview): 보기만, 저장·열람 기록 안 함 */
  U.PREVIEW = /(^|[#&])preview\b/.test(location.hash || '');
  /* T117c 앱 푸시 켜기 (허브·과제 화면 같은 길). send(subscription) = 서버에 구독 저장 */
  U.pushIosHome = function () { return (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) && !navigator.standalone; };
  U.pushCan = function () { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!(window.HW_CONFIG || {}).VAPID_PUBLIC_KEY; };
  U.pushOn = function (send) {
    var pub = window.HW_CONFIG.VAPID_PUBLIC_KEY;
    return Notification.requestPermission().then(function (perm) {   // iOS: 누른 직후에 물어야 창이 뜸 → 맨 앞
      if (perm !== 'granted') throw new Error('not allowed');
      return navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; });
    }).then(function (reg) {
      var raw = atob(pub.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((pub.length + 3) % 4)), key = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) key[i] = raw.charCodeAt(i);
      return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    }).then(function (sub) { var j = sub.toJSON(); return send({ endpoint: j.endpoint, keys: j.keys }); });
  };
  U.PREVIEW_WRITES = ['student.open', 'student.notif', 'student.step', 'student.skip', 'student.skip_task', 'student.mark', 'student.consent', 'student.push_sub', 'student.device', 'student.check_save', 'student.next_set'];   // 11/23 next_set: 미리 보기에서 '다음 과제 받기'가 학생의 세트 날을 실제로 넘기던 것
  /** 이 기기에서 한국어를 어떻게 쓰나 (처음 열 때 학생이 고름): pad = 화면에 손글씨 · paper = 종이에 쓰고 사진 · type = 타자 */
  U.WRITE_MODES = { pad: 'On the screen', paper: 'On paper + photo', type: 'Typing' };
  /** T109e 화면 글자 언어: ?lang= 또는 기기에 저장한 hw_lang (기본 영어). 학습 내용(한국어 문장)은 언제나 한국어 */
  /* T146a 플래시카드 앱과 같은 4단계: en = 모두 영어 · mix1 = 버튼만 한국어 · mix2 = 버튼·제목 한국어, 도움말만 영어 · ko = 모두 한국어 */
  U.LEVELS = ['en', 'mix1', 'mix2', 'ko'];
  U.TIER = { en: 0, mix1: 1, mix2: 2, ko: 3 };
  /* T146k 학생 기본 설정(R15): 화면 언어 = 영어(정본에 언어 칸이 생기면 그 값) · 로마자 = web/prefs/ui.json(tools/ui_prefs.py). 이 기기에서 고른 값이 먼저.
     선생님 미리 보기(#preview)는 이 기기(선생님 폰)에 저장된 값 대신 학생 설정을 보여 줌 — 화면에서 바꾸면 이 창에서만 */
  U.PF = {}; U.PV = {};
  var PREFS = null;
  U.prefs = function (sid) {
    if (!PREFS) PREFS = fetch('prefs/ui.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
    return PREFS.then(function (m) { var before = U.level() + '|' + U.roman(); U.PF = (m && m[sid]) || {}; return before !== U.level() + '|' + U.roman(); });
  };
  U.level = function () {
    var q = U.qs('lang'); if (U.TIER[q] !== undefined) return q;
    if (U.BEGINNER) return 'en';   // T125 초급(L0~L1) 화면 단추·안내 = 영어 하나 (문제 속 한국어는 그대로)
    var v = U.PREVIEW ? U.PV.lang : U.store.get('hw_lang', 'en');   // T146t 첫 언어는 언제나 영어 (학생이 고른 값은 그대로)
    return U.TIER[v] !== undefined ? v : 'en';
  };
  U.setLevel = function (v) { if (U.PREVIEW) U.PV.lang = v; else U.store.set('hw_lang', v); };
  U.roman = function () { return U.PREVIEW ? (U.PV.roman !== undefined ? U.PV.roman : !!U.PF.roman) : !!U.store.get('hw_roman', !!U.PF.roman); };
  U.setRoman = function (v) { if (U.PREVIEW) U.PV.roman = !!v; else U.store.set('hw_roman', !!v); };
  /** 로마자 한 줄 (켰을 때만, pron.js Pron.roman = 국어의 로마자 표기법, 발음 기준·된소리 표기 안 함) */
  U.romanNode = function (ko, small) {
    if (!U.roman() || !window.Pron || !window.Pron.roman || !ko) return null;
    var r = window.Pron.roman(ko); return r ? U.el('span', { class: small ? 'roman sm' : 'roman', lang: 'ko-Latn', 'data-act': 'roman' }, r) : null;
  };
  /* T146k 지시문 = 학생 언어(R16): 한국어 지시문(…해 보세요)은 영어 짝이 있으면 언어 설정을 따름(한국어 4단계만 한국어). 내용 질문(…어요?)은 그대로 한국어 */
  U.KO_DIR = /(?:보세요|하세요|쓰세요|고르세요|읽으세요|말하세요|만드세요|답하세요|넣으세요|바꾸세요|고치세요|들으세요|연습하세요)\s*[.!]?\s*$/;
  U.dirTx = function (ko, en) { return ko && en && U.KO_DIR.test(String(ko)) && !/[?？]\s*$/.test(String(ko)) ? U.tx(en, ko, 3) : ko; };
  U.lang = function () { return U.level() === 'ko' ? 'ko' : 'en'; };
  U.tx = function (en, ko, tier) { return ko != null && U.TIER[U.level()] >= (tier || 3) ? ko : en; };
  // T126 번역 묶음 = 번역할 문장만. 지시형(Say that…·Record: …·대시 설명)은 문장 묶음으로 (Code.gs isDirective_ 와 같은 규칙 — 옛 서버·저장된 과제도)
  U.DIRECTIVE_EN = /^\s*(say|tell (?!me\b)|describe|explain|talk about|ask (?!me\b)|introduce|record|report|state|write about|mention|express|give (?:a|an|your)\b|share|translate|confirm|react|make a (?:soft|formal|polite|casual)|add a)\b|[.;:!?]\s+(say|write|ask|describe|confirm|answer|explain|tell)\b(?!\s+(?:me|him|her|them|us)\b)|^[^:.?!]{1,70}:\s|[^?!.\s]\s[—–]\s|\s-\s|\(in korean\b/i;
  U.DIRECTIVE_KO = /(?:라고|다고|자고|냐고)\s*(?:말해\s*보세요|써\s*보세요|말하세요|쓰세요)\s*[.!]?\s*$|[^?!.\s]\s[—–]\s/;
  U.isDirective = function (t) {
    if (t.tk === 'translate') return false;   // T146g (Code.gs isDirective_ 와 같음)
    if (t.type === 'sp_en_ko') return U.DIRECTIVE_EN.test(String(t.en || ''));
    if (t.type === 'sp_ko_en') return U.DIRECTIVE_KO.test(String(t.ko || ''));
    return false;
  };
  /** T146g 단어 카드 타자 답 정답 후보 = 사전형 + 표시('가다 / 가요') + 해요체(서버 card.yo). Code.gs cardTargets_ 와 같음 */
  U.cardTargets = function (c) { return [c.ko].concat(String(c.display || '').split(' / ')).concat(String(c.yo || '').split(' / ')).filter(function (x, i, a) { return x && a.indexOf(x) === i; }); };
  /** T090b 품사만 다른 답(교환 ↔ 교환하다 · 조용히 ↔ 조용하다) → { target, mine, theirs } (mine/theirs = 'noun'|'verb'|'adverb'), 아니면 null.
      [기본안] 뜻은 맞음 = '거의 맞음'(close) 점수 + 한 줄 설명. 하다 꼴은 해요·했어요·합니다·해 도 같은 하다로 봄 */
  var HA_END = ['하다', '해요', '했어요', '합니다', '해', '했다', '할게요', '하세요'];
  function koNorm(s) { return String(s || '').replace(/\s+/g, '').replace(/[.?!~]+$/, ''); }
  function haStem(s) { for (var i = 0; i < HA_END.length; i++) { var e = HA_END[i]; if (s.length > e.length && s.slice(-e.length) === e) return s.slice(0, -e.length); } return null; }
  U.posDiff = function (answer, targets) {
    var a = koNorm(answer); if (!/[가-힣]/.test(a)) return null;
    for (var i = 0; i < (targets || []).length; i++) {
      var tg = koNorm(String(targets[i]).replace(/\s*\(.*?\)\s*/g, '')); if (!tg || tg === a) continue;
      var ta = haStem(tg), aa = haStem(a), tAdv = tg.length > 1 && tg.slice(-1) === '히' ? tg.slice(0, -1) : null, aAdv = a.length > 1 && a.slice(-1) === '히' ? a.slice(0, -1) : null;
      if (ta && ta.length >= 1 && a === ta) return { target: targets[i], mine: 'noun', theirs: 'verb' };
      if (aa && aa.length >= 1 && aa === tg) return { target: targets[i], mine: 'verb', theirs: 'noun' };
      if (tAdv && aa === tAdv) return { target: targets[i], mine: 'verb', theirs: 'adverb' };
      if (aAdv && ta === aAdv) return { target: targets[i], mine: 'adverb', theirs: 'verb' };
    }
    return null;
  };
  /** 카드 쓴 답 채점 = Hangul.check + 품사만 다르면 'close' + pd */
  U.cardCheck = function (v, c) {
    var tg = U.cardTargets(c), ck = window.Hangul.check(v, tg);
    if (ck.status !== 'correct') { var pd = U.posDiff(v, tg); if (pd) { ck.status = 'close'; ck.target = pd.target; ck.pd = pd; ck.credit = Math.max(ck.credit || 0, 0.75); } }
    var cf = ck.status !== 'correct' && U.nuCf(c._nu, v);   // T130c 묶음의 다른 낱말 = 틀림 + 차이 (서버는 ans.cf 로 같은 판정)
    if (cf) { ck.status = 'wrong'; ck.credit = 0; ck.cf = cf; delete ck.pd; }
    return ck;
  };
  /* T130c (선생님 11/10 "글자 수만이 아니라 뉘앙스까지", 전원) 헷갈리는 묶음 낱말 = 구분 뜻·뉘앙스 한 줄 (tools/nuance_hint.py → web/nu/<nn>.json).
     표시 글 n 에는 한글 0(정답 노출 0). 고르는 규칙 = nuance_hint.pick 와 같음: 하나면 뜻이 맞을 때만(nuFits) · 뜻 같음 · 뜻 낱말 겹침 최대(>0) · 없으면 없음
     12/10 (점검 4_낱말_내용 고칠 길 1): 묶음이 하나뿐이어도 다른 뜻(사과=apple 카드에 '사죄' 뉘앙스)이면 안 보임.
     nuFits = 카드 뜻 낱말이 그 묶음의 뜻(e)이나 뉘앙스 앞부분(n 의 'also'·'same sound' 앞)의 낱말과 하나라도 닿음(어미 떼고 앞 4글자 이상 같음). 견줄 낱말이 없으면 보임 */
  var NU = {}, NU_STOP = ' the and for one someone something with very ', NU_SHORT = ' to be an of in on at or it is do as by ', NU_SUF = ['ness', 'ity', 'ment', 'tion', 'sion', 'ing', 'ed', 'ly', 'es', 's', 'dom'];
  function nuNorm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim(); }
  function nuWords(s) { return (String(s || '').toLowerCase().match(/[a-z]+/g) || []).filter(function (w, i, a) { return w.length > 2 && NU_STOP.indexOf(' ' + w + ' ') < 0 && a.indexOf(w) === i; }); }
  function nuShort(s) { return (String(s || '').toLowerCase().match(/[a-z]+/g) || []).filter(function (w) { return w.length === 2 && NU_SHORT.indexOf(' ' + w + ' ') < 0; }); }
  function nuStem(w) {
    for (var i = 0; i < NU_SUF.length; i++) { var s = NU_SUF[i]; if (w.slice(-s.length) === s && w.length - s.length >= 3) { w = w.slice(0, -s.length); break; } }
    return w.length > 3 && w.slice(-1) === 'e' ? w.slice(0, -1) : w;
  }
  function nuNear(a, b) { a = nuStem(a); b = nuStem(b); if (a === b) return true; var s = a.length <= b.length ? a : b, l = s === a ? b : a; return s.length >= 4 && l.indexOf(s) === 0; }
  U.nuFits = function (x, en) {
    if (!x) return false;
    if (nuNorm(x.e) === nuNorm(en)) return true;
    var ws = nuWords(en); if (!ws.length) ws = nuShort(en);
    if (!ws.length) return true;
    var nm = String(x.n || '').split(/\b(?:also|same sound)\b/i)[0], other = nuWords(x.e).concat(nuWords(nm), nuShort(x.e + ' ' + nm));
    return ws.some(function (a) { return other.some(function (b) { return nuNear(a, b); }); });
  };
  U.nuPick = function (list, en) {
    if (!list || !list.length) return null;
    if (list.length === 1) return U.nuFits(list[0], en) ? list[0] : null;
    var ne = nuNorm(en), hit = list.filter(function (x) { return nuNorm(x.e) === ne; })[0]; if (hit) return hit;
    var ws = nuWords(en), best = null, bn = 0;
    list.forEach(function (x) { var xw = nuWords(x.e), n = ws.filter(function (w) { return xw.indexOf(w) >= 0; }).length; if (n > bn) { bn = n; best = x; } });
    return best;
  };
  /** 낱말 ko·뜻 en → Promise({e, n, cf:[[ko,en,n]]} 또는 null) */
  U.nuance = function (ko, en) {
    ko = String(ko || '').replace(/\s*\(.*?\)\s*/g, '').trim(); if (!ko || !/[가-힣]/.test(ko)) return Promise.resolve(null);
    var k = U.cnKey(ko);
    if (!NU[k]) NU[k] = shardGet('nu/' + k + '.json').catch(function () { delete NU[k]; return {}; });   // 12/10 cn·xe·gl 과 같이(force-cache 면 새로 올린 nu 조각이 안 보임)
    return NU[k].then(function (d) { return U.nuPick(d[ko], en); });
  };
  /** 쓴 답이 묶음의 다른 낱말이면 [ko, en, n] (띄어쓰기·끝 문장부호 무시, 해요형 '요' 꼴도) */
  U.nuCf = function (nu, v) {
    if (!nu || !nu.cf || !v) return null;
    var a = koNorm(v);
    return nu.cf.filter(function (x) { var h = koNorm(x[0]); return h && (a === h || (/다$/.test(h) && h.length > 1 && /요$/.test(a) && a.indexOf(h.slice(0, -1)) === 0 && a.length - h.length <= 2)); })[0] || null;
  };
  /** 앞면 한 줄 (붙일 자리 node 뒤). c._nu 에 담아 cardCheck 가 씀 */
  U.nuLine = function (c, after) {
    var en = c.en_ask || c.en;
    return U.nuance(c.ko, en).then(function (nu) {
      c._nu = nu || null;
      if (!nu || !nu.n || !after || !after.isConnected || !after.parentNode) return null;
      var p = U.el('p', { class: 'hint1 nu-hint', 'data-act': 'nu-hint', lang: 'en' }, nu.n);
      after.parentNode.insertBefore(p, after.nextSibling); return p;
    });
  };
  /** 뒷면 '틀림 + 차이' 한 줄: 쓴 말 = 그 뜻·뉘앙스, 이 카드 = 뉘앙스 */
  U.cfLine = function (cf, nu, target) {
    if (!cf) return null;
    return U.el('p', { class: 'hint1 cf-note', 'data-act': 'cf-note', lang: 'en' },
      U.tx('Close, but a different word: ', '비슷하지만 다른 낱말이에요: '), U.el('b', { lang: 'ko' }, cf[0]), ' = ' + (cf[1] || '') + (cf[2] ? ' (' + cf[2] + ')' : '') + '. ',
      U.tx('This card wants ', '이 카드는 '), U.el('b', { lang: 'ko' }, String(target || '')), (nu && nu.n ? ' (' + nu.n + ')' : '') + '.');
  };
  var POS_NAME = { noun: ['a noun', '명사'], verb: ['a verb', '동사'], adverb: ['an adverb', '부사'] };
  U.posLine = function (pd) {
    if (!pd) return null;
    var m = POS_NAME[pd.mine], t = POS_NAME[pd.theirs];
    return U.el('p', { class: 'hint1 pos-note', 'data-act': 'pos-note' },
      U.tx('Right meaning, different part of speech: you wrote ' + m[0] + '; this card is ' + t[0] + ' (', '뜻은 맞아요, 품사가 달라요: 쓴 말은 ' + m[1] + ', 이 카드는 ' + t[1] + '예요 ('),
      U.el('b', { lang: 'ko' }, String(pd.target)), ').');
  };
  /** T090b 카드 앞면 품사·뜻 갈림 = 플래시카드 데이터(web/cn 의 pe·amb·ax, 앱 t90) 그대로. 과제 쪽에서 만들지 않음 */
  U.posTag = function (c, wordEl) {
    U.cardNote(c).then(function (n) {
      if (!n || !n.pe || !wordEl || !wordEl.isConnected || !wordEl.parentNode) return;
      var box = U.el('p', { class: 'pos-tag', 'data-act': 'pos-tag', lang: 'en' }, U.el('span', { class: 'pos-pe' }, n.pe));
      if (n.amb && n.ax) box.appendChild(U.el('span', { class: 'pos-ax', 'data-act': 'pos-ax' }, n.ax));
      wordEl.parentNode.insertBefore(box, wordEl.nextSibling);
    });
  };
  /** T146g 단어 카드 뒷면 = 플래시카드 앱과 같은 데이터(tools/card_notes.py → web/cn/<nn>.json). nn = 글자 코드 합 % 256 */
  /** T146zc (선생님 11/02 학생) 로마자 = 한국어가 보이는 모든 칸. 칸마다 romanNode 를 붙이지 않고 화면에 붙는 글을 한 번에 봄(MutationObserver).
   *  ① lang="ko" 칸(가장 바깥) = 아래 작은 줄(지문은 줄마다), 짧은 inline 칸은 뒤에 (…) ② 영어 글 속 한글(선생님 설명·꼴 안내) = 한글 덩어리 뒤 (…)
   *  뺌 = 입력칸·첫 글자 힌트·발음 [ ]·채점 diff·버튼·위아래 줄·설정 미리 보기·이미 로마자 짝이 있는 칸. 끄면 아무것도 안 함(다음 그리기 때 사라짐). */
  var RZ_SKIP = 'input,textarea,select,script,style,.roman,[data-act="ko-hint"],[data-act="pron"],[data-act="pron-box"],[data-act="pron-note"],.diff,.lprev,[data-act="lang-preview"],.bar-top,.foot,.pvbar,.sheet,[data-noroman],[data-act="hub-homework"]';
  var RZ_HG = /[가-힣]/, RZ_RUN = /[가-힣]+(?:\s+[가-힣]+)*/g;
  var rzDone = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  function rzSpan(r, cls) { return U.el('span', { class: 'roman ' + cls, lang: 'ko-Latn', 'data-act': 'roman' }, r); }
  function rzHasPair(u) {
    if (u.querySelector('.roman')) return true;
    var n = u.nextElementSibling, pn = u.parentElement && u.parentElement.nextElementSibling;
    return !!((n && n.classList.contains('roman')) || (u.parentElement && u.parentElement.classList.contains('mk') && pn && pn.classList.contains('roman')));
  }
  function rzUnit(u) {   // ① 한국어 칸
    if (rzDone.has(u)) return; rzDone.add(u);
    if (rzHasPair(u) || !RZ_HG.test(u.textContent)) return;
    var R = window.Pron.roman, inl = /^inline/.test(getComputedStyle(u).display) && u.textContent.length <= 24;
    if (inl) { var r0 = R(u.textContent.trim()); if (r0) u.appendChild(rzSpan(' (' + r0 + ')', 'in')); return; }
    // 줄마다: 줄바꿈 글 노드 앞에 그 줄 로마자(block)를 넣고 줄바꿈 하나를 뺌 (pre-wrap 지문에서 빈 줄이 늘지 않게)
    var line = '', kids = [].slice.call(u.childNodes), any = false;
    kids.forEach(function (n) {
      if (n.nodeType === 3 && /\n/.test(n.textContent) && !/\S/.test(n.textContent)) {
        if (RZ_HG.test(line)) { u.insertBefore(rzSpan(R(line.trim()), 'sm ln'), n); n.textContent = n.textContent.replace('\n', ''); any = true; }
        line = ''; return;
      }
      line += n.textContent;
    });
    if (RZ_HG.test(line)) u.appendChild(rzSpan(R(line.trim()), any ? 'sm ln' : 'sm'));
  }
  function rzMixed(tn) {   // ② 영어 글 속 한글
    rzDone.add(tn);
    var s = tn.textContent, out = [], last = 0, m; RZ_RUN.lastIndex = 0;
    while ((m = RZ_RUN.exec(s))) { out.push(document.createTextNode(s.slice(last, m.index + m[0].length))); out.push(rzSpan(' (' + window.Pron.roman(m[0]) + ')', 'in')); last = m.index + m[0].length; }
    if (!out.length) return;
    if (last < s.length) out.push(document.createTextNode(s.slice(last)));
    var p = tn.parentNode; out.forEach(function (x) { if (x.nodeType === 3) rzDone.add(x); p.insertBefore(x, tn); }); p.removeChild(tn);
  }
  U.romanize = function (root) {
    if (!rzDone || !U.roman() || !window.Pron || !window.Pron.roman || !root) return 0;
    var units = [], mixed = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), tn;
    while ((tn = tw.nextNode())) {
      if (rzDone.has(tn) || !RZ_HG.test(tn.textContent)) continue;
      var pe = tn.parentElement; if (!pe || pe.closest(RZ_SKIP)) continue;
      var ko = pe.closest('[lang="ko"]');
      if (ko) { var up; while ((up = ko.parentElement && ko.parentElement.closest('[lang="ko"]'))) ko = up; if (units.indexOf(ko) < 0) units.push(ko); continue; }
      var en = pe.closest('[lang="en"]');
      if (en || /[A-Za-z]/.test(tn.textContent)) mixed.push(tn); else rzDone.add(tn);   // 한국어 화면 글(버튼 밖 안내 등)은 그대로
    }
    units.forEach(function (u) { if (!u.closest(RZ_SKIP)) rzUnit(u); });
    mixed.forEach(rzMixed);
    return units.length + mixed.length;
  };
  /** 학생 화면 root 를 지켜봄: 그린 뒤·늦게 온 노트(cardNote)·예문 영어 모두 다음 프레임에 한 번 */
  U.romanWatch = function (root) {
    if (!root || typeof MutationObserver === 'undefined' || root._rzw) return;
    var queued = false; root._rzw = 1;
    var run = function () { queued = false; try { U.romanize(root); } catch (e) { /* 로마자가 화면을 막지 않게 */ } };
    new MutationObserver(function () { if (!queued && U.roman()) { queued = true; (window.requestAnimationFrame || setTimeout)(run); } }).observe(root, { childList: true, subtree: true, characterData: true });
    run();
  };
  U.cnKey = function (ko) { var h = 0; Array.from(String(ko || '')).forEach(function (ch) { h = (h + ch.codePointAt(0)) % 256; }); return (h < 16 ? '0' : '') + h.toString(16); };
  /** 12/07 자료 조각(cn·xe·gl): force-cache 는 한 번 받은 옛 조각을 계속 써서 새로 올린 조각이 안 보였음 →
   *  먼저 보통 fetch(서버 max-age 지나면 다시 확인), 안 되면(오프라인·네트워크 오류·ok 아님) 캐시에 있는 것, 그것도 없으면 {} */
  var shardGet = function (url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('shard ' + r.status); return r.json(); })
      .catch(function () { return fetch(url, { cache: 'force-cache' }).then(function (r) { return r.ok ? r.json() : {}; }); });
  };
  var CN = {};
  /** 카드에 맞는 앱 노트 1개 → Promise({x, xe, p, e} 또는 null).
   *  T094d R80 (학생 11/07 '-아/어도 돼요' 카드에 '되다 = become' 예문): ① 판정표 d._s['ko\ten'] (tools/cn_sense.py, '' = 맞는 노트 없음)
   *  ② card.note_id ③ 뜻 낱말(CN_STOP 뺌) 겹침 최대 — 하나도 안 겹치면 노트 없음(다른 뜻 노트를 보이지 않음). = cn_sense.default_pick */
  var CN_STOP = ' the and for one someone something with about that this not are was get have very out off its into from but all some who what when how you your ';
  U.cardNote = function (c) {
    var ko = String(c.ko || '').trim(), k = U.cnKey(ko);
    if (!CN[k]) CN[k] = shardGet('cn/' + k + '.json').catch(function () { delete CN[k]; return {}; });
    return CN[k].then(function (d) {
      var list = d[ko] || []; if (!list.length) return null;
      var en = String(c.en || '').trim(), s = d._s && d._s[ko + '\t' + en];
      if (typeof s === 'string') return s ? (list.filter(function (n) { return n.i === s; })[0] || null) : null;
      var hit = list.filter(function (n) { return c.note_id && n.i === c.note_id; })[0]; if (hit) return hit;
      var nm = function (x) { return String(x || '').toLowerCase().replace(/[^a-z ]/g, '').trim(); };
      hit = list.filter(function (n) { return nm(n.en) === nm(en); })[0]; if (hit) return hit;
      var ws = (en.toLowerCase().match(/[a-z]+/g) || []).filter(function (w) { return w.length > 2 && CN_STOP.indexOf(' ' + w + ' ') < 0; });
      var best = list.map(function (n) { var e = String(n.en || '').toLowerCase(); return [ws.filter(function (w) { return e.indexOf(w) >= 0; }).length, n]; })
        .sort(function (a, b) { return b[0] - a[0]; })[0];
      return best[0] > 0 ? best[1] : null;
    });
  };
  /** T146j 카드 예문 영어(tools/ex_en.py → web/xe/<nn>.json {예문: 영어}) → Promise(문자열 또는 '') */
  var XE = {};
  U.exEn = function (ko) {
    ko = String(ko || '').replace(/\s+/g, ' ').trim(); if (!ko) return Promise.resolve('');
    var k = U.cnKey(ko);
    if (!XE[k]) XE[k] = shardGet('xe/' + k + '.json').catch(function () { delete XE[k]; return {}; });
    return XE[k].then(function (d) { var v = d[ko] || ''; return v === U.XE_HIDE ? '' : v; });
  };
  /** T088 입문·초급 예문 중 '자연스러운 영어 + 한국어 구조 그대로'가 안 되는 것 = xe 값 '#hide' → 그 예문 줄을 숨김(tools/ex_en_beginner.py) */
  U.XE_HIDE = '#hide';
  U.exHide = function (ko, node) {
    ko = String(ko || '').replace(/\s+/g, ' ').trim(); if (!ko || !node) return;
    U.exEn(ko); XE[U.cnKey(ko)].then(function (d) { if (d[ko] !== U.XE_HIDE) return; node.hidden = true; node.style.display = "none"; if (node.parentNode) node.parentNode.removeChild(node); });
  };
  /** T146zh R48 읽기 낱말 뜻(tools/read_gloss.py → web/gl/<nn>.json {어절: {display, en}}) → Promise(뜻 또는 null). 과제 gloss 에 없는 어절용 */
  var GL = {}, GLR = {};
  U.readGloss = function (tok, text) {
    tok = String(tok || ''); if (!tok) return Promise.resolve(null);
    var k = U.cnKey(tok);
    if (!GL[k]) GL[k] = shardGet('gl/' + k + '.json').catch(function () { delete GL[k]; return {}; });
    return U.textGloss(text).then(function (o) {
      if (o[tok] && o[tok].en) return o[tok];
      return GL[k].then(function (d) { var g = d[tok]; return g && g.en ? g : null; });
    });
  };
  /** T146zj 지문 열쇠 = 공백 뺀 글자 FNV-1a 32bit (tools/gloss_review.py text_key 와 같음) */
  U.textKey = function (s) {
    s = String(s || '').replace(/\s+/g, ''); var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  };
  /** T146zj 읽기마다 그 지문의 뜻(web/glr/<xx>.json {열쇠: {어절: {display, en}}}) → Promise({어절: 뜻}). 과제 gloss·gl 보다 먼저 */
  U.textGloss = function (text) {
    if (!text) return Promise.resolve({});
    var tk = U.textKey(text), b = tk.slice(0, 2);
    if (!GLR[b]) GLR[b] = fetch('glr/' + b + '.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { delete GLR[b]; return {}; });
    return GLR[b].then(function (d) { return d[tk] || {}; });
  };
  /** T146j 형용사 뜻 = 동사형 (dark → to be dark). 이미 to·be 로 시작하거나 괄호 설명이면 그대로 */
  /* T146t(선생님 3) 단어 카드 앞면 힌트: 1~2글자 말 = 첫 글자의 첫 자음(매우 → ㅁ…), 3글자 이상 = 첫 글자(전화받다 → 전…).
     글자 수 = 한글 음절만(띄어쓰기 뺌). 첫 글자가 한글이 아니면 '' — tools/hw_rules.py ko_hint 와 같은 규칙(R34) */
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  /* T146t R35 읽기 탭: 한 글자 말이 어절 앞에 붙어 걸리면 남은 것이 조사·어미일 때만 (어제 → 어 ✗) — tools/hw_rules.gloss_ok 와 같음 */
  var G_N = ' 은 는 이 가 을 를 에 에서 에게 에는 에도 에서는 도 만 의 와 과 로 으로 랑 이랑 하고 쯤 예요 이에요 이야 야 아 처럼 보다 까지 부터 한테 께 들 들아 들이 들은 들을 마다 밖에 해요 했어요 하다 이면 이라서 이니까 이라고 이고 이지만 인데 ';
  var G_V = ' 요 고 서 면 세요 지만 는 니까 게 어요 아요 었어요 았어요 어서 아서 어 아 지 죠 네요 기 고요 려고 러 던 기로 었다 았다 였다 다 다고 는다 었고 았고 면서 는데 은 셨어요 시 기도 아도 어도 아야 어야 았던 었던 여 여요 였어요 으면 으니까 으세요 으러 으려고 으면서 은데 을 을까요 거나 ';
  U.glossOk = function (tok, g) {
    var ko = String((g && (g.display || g.ko)) || ''), last = ko.split(' ').pop();
    if (!last) return true;
    if (tok.indexOf(last) === 0 && (tok === last || G_N.indexOf(' ' + tok.slice(last.length) + ' ') >= 0)) return true;
    var verb = /다$/.test(last) && last.length > 1, stem = verb ? last.slice(0, -1) : last;
    if (stem.length >= 2 || tok.indexOf(stem) !== 0) return true;
    var rest = tok.slice(stem.length);
    if (verb && /^[으을은]/.test(rest) && (stem.charCodeAt(stem.length - 1) - 0xac00) % 28 === 0) return false;   // 가을 → 가다 ✗
    return rest === '' || (verb ? G_V : G_N).indexOf(' ' + rest + ' ') >= 0;
  };
  /* T090 lv = 그 카드 과제 난도(서버 과제 줄 lv, '쉬워요' + 카드 정답률 높음 → +1, '어려워요' + 카드 약함 → −1):
     +1 = 힌트 없음 · −1 = 첫 글자 + 남은 글자 수(전□□) · 0 = 위 R34 그대로. tools/day_tilt.py 와 같은 뜻 */
  U.koHint = function (c, lv) {
    var w = String((c && (c.display || c.ko)) || '').replace(/\s*\(.*?\)\s*/g, '').trim(), syl = w.match(/[가-힣]/g) || [];
    var f = w.charAt(0), code = f.charCodeAt(0) - 0xac00;
    if (!syl.length || code < 0 || code > 11171) return '';
    if (Number(lv) > 0) return '';
    if (Number(lv) < 0 && syl.length >= 2) return f + new Array(syl.length).join('□');
    return (syl.length <= 2 ? CHO.charAt(Math.floor(code / 588)) : f) + '…';
  };
  /* T094 (선생님 11/07, 전원) 한국어 답 칸 글자 수 모양 + [힌트]. tools/ko_shape.py 와 같은 규칙.
     모양 = 정답 한글 음절마다 □, 띄어쓰기는 그대로, 끝 음절이 '다'·'요'면 그 글자는 보임(2음절 이상일 때) — 먹다 → □다, 좋아요 → □□요.
     대표 정답 = '/' 앞 첫 꼴, 괄호 설명·문장부호 뺌. 5어절 넘으면 모양 대신 '한 문장' 안내(sentence).
     힌트 = 3음절 이상 첫 음절(도서관 → 도□□), 1~2음절 첫 자음(학교 → ㅎ□, 물 → ㅁ, 먹다 → ㅁ다). */
  /* T094c (대표 결정 11/07) 정답 여럿 = ' / ' 로 나눈 꼴 + 붙은 'A/B'(을/를·아/어)는 두 꼴로 펼침.
     꼴마다 모양이 다르면(음절 수·띄어쓰기·끝 글자) 모양 대신 {multi} = '답 여러 개 가능' 안내, 모양은 같고 힌트만 다르면 hint null(단추 숨김) */
  U.koAlts = function (s) {
    var out = [];
    String(s || '').split(/\s+\/\s*|\s*\/\s+/).forEach(function (p) {
      var vs = /[가-힣]\/[가-힣]/.test(p) ? [0, 1].map(function (k) { return p.replace(/([가-힣]+)\/([가-힣]+)/g, function (m, a, b) { return k ? b : a.length === 1 && b.length > 1 ? a + b.slice(1) : a; }); }) : [p];   // '-아/어야' = 아야·어야 (왼쪽 한 글자 + 오른쪽 꼬리)
      vs.forEach(function (v) { v = v.replace(/\([^)]*\)/g, ' ').replace(/[\/.?!,;:"“”‘’…·]+/g, ' ').replace(/\s+/g, ' ').trim(); if (/[가-힣]/.test(v) && out.indexOf(v) < 0) out.push(v); });
    });
    return out;
  };
  U.koShapeSrc = function (s) { return U.koAlts(s)[0] || ''; };
  /* T125b (선생님 11/10) 끝 '다' = 동사·형용사만(캐나다·바다 등 명사는 □) · 시험하는 꼴(조사·어미, o.mask)로 끝나는 어절은 칸 수 숨김 '…'. = tools/ko_shape.py */
  U.NOUN_DA = '가끔가다 게다 과다 날마다 냅다 네바다 노가다 눈물바다 들입다 딥다 레이다 르완다 먼바다 못다 물바다 바다 밤바다 베란다 불바다 사이다 소다 수다 아침마다 앞바다 오다가다 우간다 울음바다 웃음바다 저녁마다 저마다 주말마다 최다 캐나다 판다 플로리다 피바다 해마다'.split(' ');
  U.daOk = function (w, pos) { var t = w.split(' '), last = t[t.length - 1]; if (U.NOUN_DA.indexOf(last) >= 0 || (/마다$/.test(last) && last.length > 2)) return false; return !(pos && /noun|pron|adv|num|particle|명사|부사|수사|조사/i.test(String(pos))); };   // T125b 명사·부사 품사만 끝 다 숨김
  U.formMask = function (form) {
    var out = [];
    (String(form || '').match(/[-~]?(?:\(으\))?[가-힣]+(?:\s*\/\s*[-~]?(?:\(으\))?[가-힣]+)+/g) || []).forEach(function (m) {
      m.split(/\s*\/\s*/).forEach(function (x) { x = x.replace(/^[-~]|\(으\)/g, ''); if (x && out.indexOf(x) < 0) out.push(x); });
    });
    return out;
  };
  U.koShape = function (s, o) {
    var al = U.koAlts(s);
    if (!al.length) return null;
    var rs = al.map(function (w) { return U.koShape1(w, o); }), r0 = rs[0];
    if (rs.length < 2) return r0;
    if (!rs.every(function (r) { return r0.sentence ? r.sentence : !r.sentence && r.shape === r0.shape; })) return { multi: true, sentence: false, shape: null, hint: null, syl: r0.syl, n: rs.length };
    if (!r0.sentence && rs.some(function (r) { return r.hint !== r0.hint; })) return { shape: r0.shape, hint: null, syl: r0.syl, sentence: false };
    return r0;
  };
  U.koShape1 = function (w, o) {
    o = o || {};
    var syl = w.match(/[가-힣]/g) || [];
    if (!syl.length) return null;
    if (w.split(' ').length > 5) return { sentence: true, words: w.split(' ').length, syl: syl.length };
    var last = -1, first = -1;
    for (var i = 0; i < w.length; i++) if (/[가-힣]/.test(w.charAt(i))) { if (first < 0) first = i; last = i; }
    var keep = syl.length >= 2 && (w.charAt(last) === '요' || (w.charAt(last) === '다' && U.daOk(w, o.pos))) ? last : -1;
    var hide = {}, p0 = 0, masked = false;
    if (o.mask && o.mask.length) w.split(' ').forEach(function (tok) {
      if (o.mask.some(function (a) { return tok.slice(-a.length) === a || (a.length >= 2 && tok.indexOf(a) >= 0); })) { for (var q = p0; q < p0 + tok.length; q++) hide[q] = 1; masked = true; }
      p0 += tok.length + 1;
    });
    function draw(hintAt, hintCh) {
      var s_ = '';
      for (var j = 0; j < w.length; j++) { var ch = w.charAt(j); if (hide[j]) { if (!hide[j - 1]) s_ += '…'; continue; } s_ += j === hintAt ? hintCh : j === keep ? ch : /[가-힣]/.test(ch) ? '□' : ch; }
      return s_;
    }
    var f = w.charAt(first), hc = syl.length <= 2 ? CHO.charAt(Math.floor((f.charCodeAt(0) - 0xac00) / 588)) : f;
    if (first === keep) hc = CHO.charAt(Math.floor((f.charCodeAt(0) - 0xac00) / 588));
    return { shape: draw(-1), hint: hide[first] ? null : draw(first, hc), syl: syl.length, sentence: false, masked: masked };
  };
  /** T094 답 칸 위 한 줄: 모양(□□요) + [힌트] 단추. st = { used, onHint() } — 누르면 모양 자리에 힌트, 다시 그려도 씀 표시 유지 */
  U.shapeRow = function (ans, st) {
    st = st || {}; var sh = U.koShape(ans, { pos: st.pos, mask: st.mask });
    if (!sh) return null;
    if (sh.sentence) return U.el('p', { class: 'ko-shape sent', 'data-act': 'ko-shape', 'data-sentence': '1' }, U.tx('Answer: one sentence in Korean', '답: 한국어 문장 하나'));
    if (sh.multi) return U.el('p', { class: 'ko-shape multi tiny', 'data-act': 'ko-shape', 'data-multi': '1' }, U.tx('More than one answer works', '답 여러 개 가능'));   // T094c
    var box = U.el('b', { class: 'shape-tx', lang: 'ko', 'data-act': 'ko-shape-tx', 'aria-label': U.tx(sh.syl + ' Korean syllables', '한글 ' + sh.syl + '글자') }, st.used && sh.hint ? sh.hint : sh.shape);
    if (!sh.hint) return U.el('div', { class: 'ko-shape', 'data-act': 'ko-shape', 'data-nohint': '1' }, box);   // T094c 정답마다 첫 음절이 달라 힌트 단추 없음
    var hb = st.used ? U.el('span', { class: 'tiny', 'data-act': 'hint-used' }, U.tx('Hint used', '힌트 씀'))
      : U.btn(U.tx('Hint', '힌트'), 'ghost xs', function () {
        if (st.used) return; st.used = true; box.textContent = sh.hint;
        hb.replaceWith(U.el('span', { class: 'tiny', 'data-act': 'hint-used' }, U.tx('Hint used', '힌트 씀')));
        if (st.onHint) st.onHint();
      }, { 'data-act': 'hint' });
    return U.el('div', { class: 'ko-shape', 'data-act': 'ko-shape' }, box, hb);
  };
  /* E 단어 카드 '혀끝에서 맴돌아요'(선생님 11/19) 힌트 글 — 답은 안 보이고 실마리만.
     한국어 답 = 위 T094 힌트 그대로(3음절↑ 첫 음절 + □ · 1~2음절 첫 자음 + □ · 끝 다/요 보임). T094 힌트가 없는 답(정답 여럿·한 문장)은 첫 꼴의 첫 음절 + 나머지 음절 □.
     영어 답 = 낱말마다 첫 글자 + 남은 글자 수만큼 '_'(사이 띄움), to·be·a·an·the 는 그대로, 괄호 설명 뺌, 뜻 여럿(; /) = ' / ' 로. 예: 'wait; to wait' → 'w_ _ _ / to w_ _ _' */
  var TIP_KEEP = { to: 1, be: 1, a: 1, an: 1, the: 1 };
  U.tipHint = function (ans, o) {
    var s = String(ans || '');
    if (/[가-힣]/.test(s)) {
      var sh = U.koShape(s, o || {});
      if (sh && !sh.sentence && !sh.multi && sh.hint) return sh.hint;
      var w = U.koAlts(s)[0] || '', out = '', seen = false;
      for (var i = 0; i < w.length; i++) { var ch = w.charAt(i); if (/[가-힣]/.test(ch)) { out += seen ? '□' : ch; seen = true; } else out += ch; }
      return out;
    }
    return s.replace(/\([^)]*\)/g, ' ').split(/\s*[;\/]\s*/).map(function (p) {
      return p.trim().split(/\s+/).filter(Boolean).map(function (wd) {
        if (TIP_KEEP[wd.toLowerCase()]) return wd;
        return wd.replace(/[A-Za-z][A-Za-z'’]*/, function (m) { return m.charAt(0) + (m.length > 1 ? new Array(m.length).join('_ ').trim() : ''); });
      }).join(' ');
    }).filter(Boolean).join(' / ');
  };
  /* 12/07 (일감판 hw-13) 혀끝 단추 폰 기록: 서버(Code.gs)는 카드 값으로 rating 1~4·hint 만 알고 tip 은 읽지 않음(answer_json 에 그대로 남기만 함).
     그래서 서버에는 뜻이 가장 가까운 값(Got it now = rating 2 '거의' + hint 1 · Still no = rating 1 + hint 1)으로 보내고,
     이 폰에는 혀끝 단추였음을 따로 남김: hw_tip_log = [{at, d 세트, t 과제, s 단계, tip 1|2, sent {rating, hint}}] (최근 200개, 학생 키 없음) */
  U.tipLog = function (x) {
    if (U.PREVIEW || !x) return;
    var a = U.store.get('hw_tip_log', []) || [];
    a.push(Object.assign({ at: Date.now() }, x));
    U.store.set('hw_tip_log', a.slice(-200));
  };
  U.cardEn = function (c) {
    var en = String(c.en || ''); if (!/^adj/i.test(String(c.pos || '')) && c.pos !== '형용사') return en;
    return en.split(/\s*;\s*/).map(function (x) { return !x || /^(to |\(|~)/i.test(x) ? x : /^be /i.test(x) ? 'to ' + x : 'to be ' + x; }).join('; ');
  };
  /* T125 단어 시험 앞면 글: 뜻 칸에 한글(정답)이 든 조각은 시험 문제에서 뺌. 'person; (country +) 사람 = a person…' → 'person'. 뒷면은 U.cardEn 그대로 */
  U.cardAsk = function (c) {
    var en = U.cardEn(c); if (!/[가-힣]/.test(en)) return en;
    var noPar = en.replace(/\s*\([^)]*[가-힣][^)]*\)/g, '').replace(/\s+/g, ' ').trim();   // 한글 든 괄호 먼저 (괄호 안 ';'에서 잘리지 않게)
    var keep = noPar.split(/\s*;\s*/).filter(function (x) { return x && !/[가-힣]/.test(x); });
    if (keep.length) return keep.join('; ');
    var bare = noPar.replace(/[^;,]*[가-힣][^;,]*/g, ' ').replace(/\s+/g, ' ').replace(/^[\s;,=]+|[\s;,=]+$/g, '');
    return bare || en.replace(/[가-힣]+/g, '___');
  };
  /** T146j 문형 카드(-아야/어야 하다, -고): 단어가 아니라 '문형' 표시 */
  U.isPattern = function (c) { var k = String(c.ko || '').trim(); return /^[-~]/.test(k) || c.pos === '문형' || c.pos === 'pattern' || c.kind === 'pattern'; };
  U.grp = function (t) { var g = t.group || 'sentence'; return (g === 'ko_en' || g === 'en_ko') && U.isDirective(t) ? 'sentence' : g; };
  U.writeMode = function () { var m = U.store.get('hw_write_mode', null); if (!U.WRITE_MODES[m]) m = U.store.get('hw_type_mode', false) ? 'type' : null; return m; };
  U.setWriteMode = function (m) { U.store.set('hw_write_mode', m); U.store.set('hw_type_mode', m === 'type'); };
  /** T146a 영어로 옮기기(뜻 쓰기) 답 방식: type 타자 · speak 말하기(녹음) · photo 종이에 쓰고 사진. 처음 한 번 고르면 이 기기에 기억 */
  U.EN_MODES = { type: ['Type', '타자'], speak: ['Say it (record)', '말하기 (녹음)'], photo: ['Write on paper + photo', '종이에 써서 사진'] };
  U.enMode = function () { var m = U.store.get('hw_en_mode', null); return U.EN_MODES[m] ? m : null; };
  U.setEnMode = function (m) { U.store.set('hw_en_mode', U.EN_MODES[m] ? m : null); };
  /** T146a 오늘 화면 저장본 (학생 키마다 하나): {v 서버 버전, at 받은 때, d student.today 응답}. 서버에는 버전만 물어 같으면 안 받음 */
  U.dayCache = {
    name: function (k) { return 'hw_day_' + String(k || '').slice(0, 80); },
    get: function (k) { var c = U.store.get(this.name(k), null); return c && c.d && c.d.day && c.d.student ? c : null; },
    set: function (k, d) {
      try { var s = JSON.stringify({ v: d.ver || null, at: Date.now(), d: d }); if (s.length > 1500000) return false; localStorage.setItem(this.name(k), s); return true; }
      catch (e) { try { localStorage.removeItem(this.name(k)); } catch (e2) { /* 무시 */ } return false; }
    },
    drop: function (k) { try { localStorage.removeItem(this.name(k)); } catch (e) { /* 무시 */ } },
    /** 11/23 바로 그려도 되는 저장본인가. 매일 학생 = 그 학생 시간대의 오늘 것. 수시 갱신(on_demand) 학생 = 지금 세트(날짜와 무관, 14일까지):
     *  수시 학생의 세트 날짜는 달력 오늘이 아니라서 옛 검사로는 저장본을 한 번도 못 썼음(열 때마다 서버 15~30초). 그린 뒤 서버에 버전을 물어 다르면 뒤에서 새로 받음 */
    usable: function (c) {
      try {
        if (!c || !c.d || !c.d.day || !c.d.student) return false;
        if (c.d.schedule_mode === 'on_demand') return !!c.d.day.dayset_id && Date.now() - (c.at || 0) < 14 * 864e5;
        return c.d.day.local_date === U.todayIn(c.d.student.tz);
      } catch (e) { return false; }
    }
  };
  /** 그 시간대의 오늘 (YYYY-MM-DD) — 저장본이 오늘 것인지 */
  U.todayIn = function (tz) { try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } };
  /* 11/23b snapshot first: 학생마다 작은 암호 파일 하나(클라우드 cloud/hw/snap_fill.py 가 만듦, CDN 에서 1초 안).
   * 순서 = 기기 저장본 → 이 파일 → 서버(뒤에서 맞춤·쓰기). 파일 = HW_CONFIG.SNAP_URL + id + '.json',
   * id = SHA-256("kwd-snap-id:" + 키) 앞 32자, 열쇠 = SHA-256("kwd-snap-key:" + 키), AES-256-GCM, 안 = zlib(deflate) JSON
   * {made_at, ver, today, hub, next:[{date, data}]}. SNAP_URL 이 비었거나·브라우저가 못 하거나·파일이 없거나·깨졌거나·7일 넘으면 없는 것과 같음(오류 안 보임).
   * 미리 보기(#preview)는 쓰지도 받지도 않음. */
  /* 12/06 (S146: "tell me what to do first" · "a list of homework one by one, in order") 남은 과제 = 지난 날 중 손 안 댄 날·하다 만 날·건너뛴 문항이 있는 날.
   * 서버는 못 고침 → 화면이 이미 받는 값만 씀: student.lessons(받은 날 전부: 날짜·세트 id) + student.progress(지난 42일 날마다 상태:
   * skipped = 답 0 · partial · on_time/late = 다 함(건너뜀은 모름) · rest) + 이 기기에서 연 세트(문항 상태, 건너뜀 포함).
   * 저장: hw_todo_<키> = 바탕(날 목록·달력) · hw_dstat_<키> = 세트별 {d 날짜, n 문항, l 남음, s 건너뜀, t 손댐, r 쉼}. 서버 쓰기 없음 */
  U.todo = (function () {
    var T = {}, NB = 'hw_todo_', NS = 'hw_dstat_';
    var TODO_WINDOW_DAYS = 14;   // 12/06 선생님: 지금 세트 날짜 앞 14일 안의 날만 (목록·허브 큰 칸·날 수·'All done' 막기·확인 호출). 더 오래된 날은 진척 → 단원으로만
    T.WINDOW_DAYS = TODO_WINDOW_DAYS;
    function minus(ymd, n) { var d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); }
    function nm(p, k) { return p + String(k || '').slice(0, 80); }
    T.base = function (k) { return U.store.get(nm(NB, k), null); };
    /** lessons·progress 응답을 바탕으로 저장 (둘 중 하나만 와도 됨) */
    T.setBase = function (k, lessons, progress) {
      var b = T.base(k) || {};
      if (lessons && (lessons.units || lessons.reviews)) {
        var days = {};
        (lessons.units || []).concat(lessons.reviews || []).forEach(function (u) { (u.days || []).forEach(function (x) { if (x && x[1] && /^\d{4}-\d{2}-\d{2}$/.test(String(x[0]))) days[x[1]] = String(x[0]); }); });
        b.days = days; b.lat = Date.now();
      }
      if (progress && progress.calendar) { var c = {}; progress.calendar.forEach(function (x) { if (x && x.date) c[x.date] = x.status; }); b.cal = c; b.cat = Date.now(); }
      U.store.set(nm(NB, k), b);
      return b;
    };
    /** 바탕이 없거나 오래됨(기본 30분) */
    T.stale = function (k, ms) { var b = T.base(k); ms = ms || 30 * 60000; return !b || !b.days || !b.cal || Date.now() - Math.min(b.lat || 0, b.cat || 0) > ms; };
    T.stats = function (k) { return U.store.get(nm(NS, k), {}) || {}; };
    T.dayStat = function (day) {
      var ts = day.tasks || [], s = 0, l = 0, touched = false;
      ts.forEach(function (t) {
        if (t.status === 'skipped') s++; else if (t.status !== 'done' && t.status !== 'sent') l++;
        if (t.status !== 'todo' || (t.steps || []).some(function (x) { return x.sub; })) touched = true;
      });
      return { d: day.local_date, n: ts.length, l: l, s: s, t: touched ? 1 : 0, r: day.skipped_at ? 1 : 0 };
    };
    /** 이 기기에서 연 세트(오늘·지난 날)의 문항 상태를 기억 */
    T.note = function (k, day) {
      if (!k || !day || !day.dayset_id || !day.tasks || !day.local_date) return;
      var m = T.stats(k), x = T.dayStat(day), o = m[day.dayset_id];
      if (o && ['d', 'n', 'l', 's', 't', 'r'].every(function (f) { return o[f] === x[f]; })) return;
      x.at = Date.now(); m[day.dayset_id] = x;
      var ks = Object.keys(m);
      if (ks.length > 150) ks.sort(function (a, b) { return (m[a].at || 0) - (m[b].at || 0); }).slice(0, ks.length - 150).forEach(function (id) { delete m[id]; });
      U.store.set(nm(NS, k), m);
    };
    /** cur = {id, date} 지금(오늘) 세트. → { rows: [{id, date, st: 'new'|'part', l, s}] 오래된 날 먼저, scan: [{id, date}] 문항을 아직 모르는 날 } · 바탕 없으면 null
     *  손 안 댄 날은 그보다 앞에 손댄 날(또는 아직 모르는 날)이 있을 때만 (서버 backlog_ 와 같게: 처음 시작하기 전 날은 밀린 날이 아님) */
    T.list = function (k, cur) {
      var b = T.base(k); if (!b || !b.days || !cur || !cur.date) return null;
      var cal = b.cal || {}, m = T.stats(k), all = [];
      Object.keys(b.days).forEach(function (id) { var dt = b.days[id]; if (id !== cur.id && dt < cur.date) all.push({ id: id, date: dt }); });
      all.sort(function (a, b2) { return a.date < b2.date ? -1 : a.date > b2.date ? 1 : 0; });
      var rows = [], scan = [], seenTouch = false, seenUnk = false, from = minus(cur.date, TODO_WINDOW_DAYS);
      all.forEach(function (r) {
        var c = cal[r.date], x = m[r.id], st;
        if (x && x.d === r.date) {
          var l = x.l, s = x.s, fin = c === 'on_time' || c === 'late';
          if (fin) l = 0;   // 다른 기기에서 끝냄 (건너뜀은 이 기기 값)
          if (x.r && !x.t) st = 'rest';
          else st = !l && !s ? 'done' : (x.t || fin || c === 'partial') ? 'part' : 'new';
          r.l = l; r.s = s; r.known = 1;
        } else if (c === 'skipped') st = 'new';
        else if (c === 'partial') st = 'part';
        else if (c === 'on_time' || c === 'late') st = 'check';
        else if (c === 'rest') st = 'rest';
        else st = 'unk';
        r.st = st;
        var inWin = r.date >= from;   // 창 밖 날은 '처음 시작한 날' 판단에만 씀 (목록·확인 호출 없음)
        if (inWin && (st === 'check' || st === 'unk')) scan.push({ id: r.id, date: r.date });
        if (inWin && st === 'new' && (seenTouch || seenUnk)) rows.push(r);
        if (inWin && st === 'part') rows.push(r);
        if (st === 'part' || st === 'done' || st === 'check') seenTouch = true;
        if (st === 'unk') seenUnk = true;
      });
      return { rows: rows, scan: scan };
    };
    /** 12/07 (S159: "보냈는데 다음 날 안 보낸 것으로 나옴") 지금 세트 바로 앞 날(최근 3일 안)을 다 냈으면 {id, date} · 아니면 null.
     *  다 냄 = 달력 on_time/late (서버가 받음) 또는 이 기기 저장본에서 남음 0·건너뜀 0. 바탕 없으면 null */
    T.lastDone = function (k, cur) {
      var b = T.base(k); if (!b || !b.days || !cur || !cur.date) return null;
      var cal = b.cal || {}, m = T.stats(k), last = null;
      Object.keys(b.days).forEach(function (id) { var dt = b.days[id]; if (id !== cur.id && dt < cur.date && (!last || dt > last.date)) last = { id: id, date: dt }; });
      if (!last || last.date < minus(cur.date, 3)) return null;
      var c = cal[last.date], x = m[last.id];
      if (c === 'on_time' || c === 'late') return last;
      if (x && x.d === last.date && x.n && !x.l && !x.s) return last;
      return null;
    };
    /** 남은 줄 한 줄 글: 'Not started' · '3 left · 2 skipped' · 'Started' */
    T.meta = function (r) {
      if (r.st === 'new') return U.tx('Not started', '아직 안 함', 2);
      if (!r.known) return U.tx('Started', '하다 만 날', 2);
      var a = [];
      if (r.l) a.push(r.l + U.tx(' left', '개 남음', 2));
      if (r.s) a.push(r.s + U.tx(' skipped', '개 건너뜀', 2));
      return a.join(' · ');
    };
    /** 'YYYY-MM-DD' → 'Mon, Nov 23' (날짜만, 시간대 없음) */
    T.day = function (ymd) {
      try { var d = new Date(ymd + 'T12:00:00Z'); return U.tx(d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }), (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일', 2); }
      catch (e) { return ymd; }
    };
    return T;
  })();
  U.snap = (function () {
    var S = {}, mem = {}, MAX_AGE = 7 * 864e5, WAIT = 4000, EVERY = 20 * 60000;
    function url() { var c = window.HW_CONFIG || {}; return typeof c.SNAP_URL === 'string' ? c.SNAP_URL : ''; }
    S.on = function () {
      try { return !!url() && !U.PREVIEW && !!(window.crypto && crypto.subtle && crypto.subtle.decrypt) && typeof window.DecompressionStream === 'function' && typeof TextEncoder === 'function' && typeof window.Response === 'function' && typeof window.Blob === 'function' && !!Blob.prototype.stream; }
      catch (e) { return false; }
    };
    function sha(s) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); }
    function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
    function unb64(s) { var r = atob(String(s || '')), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
    S.id = function (k) { return sha('kwd-snap-id:' + k).then(function (h) { return hex(h).slice(0, 32); }); };
    S.nextName = function (k) { return 'hw_snapn_' + String(k || '').slice(0, 80); };
    S.stampName = function (k) { return 'hw_snapt_' + String(k || '').slice(0, 80); };
    function made(o) { var t = o && Date.parse(o.made_at); return isFinite(t) ? t : 0; }
    /** 파일 받아 풀기 → 안 JSON (못 하면 null, 절대 throw 안 함). 한 화면에서 한 번만 받음 */
    S.load = function (k) {
      if (!k || !S.on()) return Promise.resolve(null);
      if (mem[k]) return mem[k];
      var ctl = window.AbortController ? new AbortController() : null, tm = null;
      var work = S.id(k).then(function (id) {
        var fo = { cache: 'no-cache', credentials: 'omit' }; if (ctl) fo.signal = ctl.signal;
        return fetch(url() + id + '.json', fo);
      }).then(function (r) {
        if (!r || !r.ok || r.status !== 200) return null;
        return r.json().then(function (f) {
          if (!f || f.v !== 1 || f.z !== 1 || !f.iv || !f.ct) return null;
          return sha('kwd-snap-key:' + k).then(function (kb) { return crypto.subtle.importKey('raw', kb, { name: 'AES-GCM' }, false, ['decrypt']); })
            .then(function (ck) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(f.iv) }, ck, unb64(f.ct)); })
            .then(function (pt) { return new Response(new Blob([pt]).stream().pipeThrough(new DecompressionStream('deflate'))).text(); })
            .then(function (s) { var o = JSON.parse(s); return o && typeof o === 'object' && Date.now() - made(o) < MAX_AGE && made(o) - Date.now() < 864e5 ? o : null; });
        });
      }).then(function (o) { if (o) S.keepNext(k, o); return o; }, function () { return null; });
      var out = new Promise(function (ok) {
        tm = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) { /* 무시 */ } ok(null); }, WAIT);
        work.then(function (o) { clearTimeout(tm); ok(o); }, function () { clearTimeout(tm); ok(null); });
      });
      try { localStorage.setItem(S.stampName(k), String(Date.now())); } catch (e) { /* 무시 */ }
      return (mem[k] = out);
    };
    /** 오늘 화면 값 (기기 저장본과 같은 꼴 {v, at, d}). 바로 그려도 되는 것만 (U.dayCache.usable) */
    S.today = function (k) {
      return S.load(k).then(function (o) {
        if (!o || !o.today || !o.today.day || !o.today.student) return null;
        var c = { v: o.ver || o.today.ver || null, at: made(o), d: o.today, snap: 1 };
        return U.dayCache.usable(c) ? c : null;
      });
    };
    S.hub = function (k) { return S.load(k).then(function (o) { return o && o.hub && typeof o.hub === 'object' && o.hub.today ? o.hub : null; }); };
    /** 기기에 '다음 세트' 사본 목록만 남김 (다음 과제 받기를 바로 그리려고). 칸이 모자라면 안 남김 */
    S.keepNext = function (k, o) {
      if (U.PREVIEW) return;
      var nx = (o.next || []).filter(function (x) { return x && /^\d{4}-\d{2}-\d{2}$/.test(String(x.date)) && x.data && x.data.day && x.data.day.dayset_id && x.data.student; }).slice(0, 3);
      try {
        if (!nx.length) { localStorage.removeItem(S.nextName(k)); return; }
        var s = JSON.stringify({ made_at: o.made_at, next: nx });
        if (s.length > 1500000) return;
        localStorage.setItem(S.nextName(k), s);
      } catch (e) { try { localStorage.removeItem(S.nextName(k)); } catch (e2) { /* 무시 */ } }
    };
    /** date 날 세트의 사본 (지금 화면의 next_set 과 같은 날, 7일 안에 만든 것, 서버가 넘겨 줄 수 있는 날 = 그 학생 오늘 + 14일 안) */
    S.next = function (k, date, tz) {
      if (U.PREVIEW || !date) return null;
      var m = U.store.get(S.nextName(k), null);
      if (!m || !m.next || Date.now() - made(m) > MAX_AGE) return null;
      var lim = new Date(Date.parse(U.todayIn(tz) + 'T00:00:00Z') + 14 * 864e5).toISOString().slice(0, 10);
      if (date > lim) return null;
      return m.next.filter(function (x) { return x.date === date && x.data.schedule_mode === 'on_demand'; })[0] || null;
    };
    /** 뒤에서 새로 받기: 기기마다 20분에 한 번까지 */
    S.refresh = function (k) {
      if (!k || !S.on() || mem[k]) return;
      var at = 0; try { at = Number(localStorage.getItem(S.stampName(k))) || 0; } catch (e) { return; }
      if (Date.now() - at < EVERY) return;
      setTimeout(function () { S.load(k); }, 1500);
    };
    return S;
  })();
  /* 11/23b '다음 과제 받기'를 바로 그린 뒤 서버 넘기기는 뒤에서. 넘기기 전에 이 기기에 표시(어느 세트에서 어느 날로) →
   * 도중에 앱을 닫아도 다음 열기 때 서버의 지금 세트를 먼저 보고, 서버가 아직 그 세트에 있을 때만 한 번 넘김(두 번 넘기거나 건너뛰지 않음).
   * 넘기는 동안 새 세트에 낸 답은 기기 줄에 둠(넘기기와 새 세트 받기가 끝난 뒤 보냄): 서버는 새 세트를 처음 열 때(student.today) 답이 하나도 없어야
   * 기한 된 복습 카드를 붙이므로(Code.gs attachReview_), 먼저 보내면 그날 복습 카드가 빠짐. */
  U.adv = {
    name: function (k) { return 'hw_adv_' + String(k || '').slice(0, 80); },
    get: function (k) { var m = U.store.get(this.name(k), null); return m && m.from && m.to_id && m.at ? m : null; },
    set: function (k, m) { return U.store.set(this.name(k), m); },
    clear: function (k) { try { localStorage.removeItem(this.name(k)); } catch (e) { /* 무시 */ } },
    /** 이 답(기기 줄 항목)을 아직 보내면 안 되나 */
    holds: function (p) { if (!p || !p.key || !p.dayset_id || U.PREVIEW) return false; var m = this.get(p.key); return !!m && m.to_id === p.dayset_id; },
    /** 넘기기 한 번: ① 서버 지금 세트 확인(방금 서버로 확인한 화면이면 건너뜀) ② 아직 from 이면 student.next_set ③ student.today → 그 값.
     *  next_set 답이 사라져도 다시 넘기지 않음(서버 값 그대로). 이미 보낸 넘기기가 서버에서 아직 도는 중일 수 있으면(6분 안) 기다렸다 다시 봄 */
    run: function (key, mk) {
      var self = this;
      if (U.PREVIEW) return Promise.reject(new Error('preview'));
      var today = function () { return U.call('student.today', { key: key }, true); };
      var first = mk.sure && !mk.resume ? Promise.resolve(null)
        : mk.from_v && !mk.sent ? U.call('student.ver', { key: key }, true).then(function (r) { return r && r.v && r.v === mk.from_v ? null : today(); }, today)
          : today();
      var decide = function (d) {
        if (d && d.day && d.student && (d.day.dayset_id !== mk.from || !(d.schedule_mode === 'on_demand' && d.next_set))) return d;   // 이미 넘어감(다른 기기·자동 넘김·앞 요청) · 넘길 세트 없음 → 서버 값 그대로
        var cur = self.get(key) || mk;   // 다른 탭·앞 화면이 그사이 보냈을 수 있음 → 기기 표시를 다시 읽음
        if (cur.sent && Date.now() - cur.sent < 6 * 60000) return new Promise(function (ok) { setTimeout(ok, 20000); }).then(today).then(decide);   // 앞서 보낸 넘기기가 아직 서버에서 도는 중일 수 있음 (Apps Script 한 번 = 6분까지)
        mk.sent = Date.now(); self.set(key, mk);
        return U.call('student.next_set', { key: key }, true).then(today, function (e) {   // 넘기기는 이 한 번뿐: 답이 사라져도(오류) 다시 넘기지 않고 서버 값으로
          if (e && e.net && window.navigator && navigator.onLine === false) { delete mk.sent; self.set(key, mk); }   // 12/04 인터넷이 끊겨 서버에 닿지 않음 → '보냄' 표시를 지움 (다시 할 때 6분 기다리지 않게)
          return today();
        });
      };
      return first.then(decide).then(function (d) { self.clear(key); return d; });
    }
  };
  U.hasTouch = function () { try { return (navigator.maxTouchPoints || 0) > 0 || window.matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
  /* 12/04 서버가 다시 보내도 받을 수 없는 답 (그 세트·문항·단계가 서버에 없음: 승인 뒤 고치기가 문항을 뺀 때 등) → 한 번만 다시 보내고 '저장 못 한 답'으로 */
  U.PERM_REJ = /^(no task|no step|no day)$/;
  /* 12/04 넘기기를 서버가 아직 확인 안 해 폰에서 기다리는 답: 이만큼 지나면 '보내는 중…'이 아니라 '아직 안 보냄 — 연결되면 보내요' */
  U.HOLD_HONEST_MS = 180000;
  /** 12/04 답에서 학생이 쓴 글 (저장 못 한 답 보기·서버 기록) */
  U.answerText = function (p) {
    var a = (p && p.answer) || {};
    var s = a.typed || a.text || (Array.isArray(a.texts) && a.texts.filter(Boolean).join(' / ')) || (Array.isArray(a.answers) && a.answers.filter(function (x) { return typeof x === 'string' && x; }).join(' / ')) || '';
    if (!s && (p && (p.media || p.media2))) s = '(recording / photo)';
    return String(s);
  };
  /* 12/07 hw-17 3번 '저장 못 한 답' 간직·다시 보내기: 간직하는 수 한도(넘으면 가장 오래된 것부터 빼고 서버 기록 'unsaved_drop'),
   * 서버의 그 학생 자료 판(student.ver = student.today 의 ver)이 바뀐 것을 알 때 한 번에 보내는 수 */
  U.LOST_MAX = 300;
  U.REVIVE_MAX = 20;
  U.LOST_KV = 2;   // 간직 줄 형식 판 (옛 12/04 줄 = kv 없음 → 처음 열 때 대상에 넣음)
  U.Outbox = function (name) {
    this.key = 'hw2_outbox_' + name; this.mem = U.store.get(this.key, []); this.busy = false; this.wait = 2000; this.listeners = [];
    // 12/04 저장 못 한 답(서버가 영영 받지 않음): 지우지 않고 이 폰에 남김 (빨간 띠 없이, 학생이 볼 수 있게)
    this.lostKey = this.key + '_unsaved'; this.lost = (U.store.get(this.lostKey, []) || []).filter(function (it) { return it && it.payload; });
    // 12/07 옛 형식(kv 없음, 7일 지난 것 포함)을 다시 보내기 대상으로 옮김 · 같은 client_id 는 하나만 (서버도 client_id 로 한 번만 씀)
    this.metaKey = this.lostKey + '_meta'; this.meta = U.store.get(this.metaKey, {}) || {};
    var seenCid = {}, nLost0 = this.lost.length, mig = 0;
    this.lost = this.lost.filter(function (it) {
      var c = it.payload.client_id;
      if (c && seenCid[c]) return false;
      if (c) seenCid[c] = 1;
      if (it.kv !== U.LOST_KV) { it.kv = U.LOST_KV; it.try_v = null; mig++; }
      return true;
    });
    this.ver = null;   // 서버 자료 판 (화면이 알려 줌: revive)
    // T146zp 서버가 받지 않은 답(no day·no step 등)은 버리지 않고 여기 둠 → 화면 완료 유지 + '저장 안 됨 · 다시 보내기'.
    // 12/04 7일 지나면 지우지 않고 저장 못 한 답으로 옮김 (실패 시각 = 처음 거절된 때, 다시 보내기로 늘지 않음)
    this.failKey = this.key + '_failed';
    var f0 = (U.store.get(this.failKey, []) || []).filter(function (it) { return it && it.payload; }), self = this, old = [];
    this.failed = f0.filter(function (it) { if (Date.now() - (it.failed_at || 0) < 7 * 864e5) return true; old.push(it); return false; });
    if (old.length) { old.forEach(function (it) { self.giveUp(it, 'expired'); }); this.save(); }
    else if (mig || this.lost.length !== nLost0) this.save();
    if (mig && !this.meta.mig) { this.meta.mig = Date.now(); this.meta.mig_n = mig; U.store.set(this.metaKey, this.meta); }
    window.addEventListener('online', function () { self.flush(); self.kickAdv(true); });
    // T127 탭이 안 보이면 다시 보내기 멈춤 · 실패 뒤 기다리는 시간(2초→60초) 전에는 15초 타이머도 안 보냄
    var due = function () { if (!document.hidden && Date.now() >= self.next) self.flush(); };
    this.next = 0;
    setInterval(due, 15000);
    document.addEventListener('visibilitychange', due);
    // 12/04 폰으로 돌아오면(앱을 다시 봄) 넘기기를 바로 다시 확인 (기다리는 시간 무시)
    document.addEventListener('visibilitychange', function () { if (!document.hidden) self.kickAdv(true); });
    // 12/04 띠 상태가 시간만으로 바뀔 때(기다린 지 3분) 다시 그림
    setInterval(function () {
      var s = self.state().s; if (s === self._lastS) return;
      self._lastS = s; self.emit();
      if (s === 'held' && !self._heldLogged && self.mem[0]) { self._heldLogged = 1; var p = self.mem[0].payload || {}; U.clientLog(p.key, 'held', { n: self.mem.length, err: 'waiting for next_set', dayset_id: p.dayset_id }); }   // 서버 기록 한 번
    }, 5000);
    // 12/12 hw-23 (S058) 일부만 붙잡힌 줄(붙잡힌 답 + 보낼 수 있는 답)은 'held' 가 안 되어 기록이 한 줄도 없었음 → 붙잡힌 답이 3분 넘으면 한 번 기록
    setInterval(function () {
      if (self._heldLogged || !self.mem.length || U.PREVIEW) return;
      var x = self.state(); if (!x.held || x.hAge <= U.HOLD_HONEST_MS) return;
      self._heldLogged = 1; var h = self.mem.filter(function (it) { return U.adv && U.adv.holds(it.payload); })[0], p = (h && h.payload) || {};
      U.clientLog(p.key, 'held', { n: x.held, err: 'held ' + x.held + ' of ' + x.q + ' waiting for next_set', dayset_id: p.dayset_id, task_id: p.task_id, step_id: p.step_id });
    }, 15000);
    // T146zx 아직 못 보낸 답이 있으면 탭 닫기 전에 한 번 묻기(데스크톱 브라우저만 보임 — 답은 이 기기에 남아 다음에 열면 이어서 보냄)
    window.addEventListener('beforeunload', function (e) { if (self.mem.length && !U.PREVIEW) { e.preventDefault(); e.returnValue = ''; } });
  };
  /** T146zx 보내기 상태 하나: saving(보내는 중) · retry(다시 보내는 중, 1~2번 실패) · stuck(3번 넘게 실패 — 답은 이 폰에) · failed(서버가 안 받음) · saved(모두 저장) */
  U.Outbox.prototype.state = function () {
    var q = this.mem.length, nf = this.failed.length;
    // 12/04 held = 줄의 답이 모두 넘기기 확인을 기다리는 중이고 가장 오래된 것이 3분(U.HOLD_HONEST_MS) 넘음 → '보내는 중…'이라고 하지 않음
    var hd = q && U.adv ? this.mem.filter(function (it) { return U.adv.holds(it.payload); }) : [];
    // 12/12 hw-23 (S058) tries 는 보낼 수 있는 답(붙잡히지 않은 답)으로만 셈. hAge = 붙잡힌 답 가운데 가장 오래된 것 (전: 모두 붙잡혔을 때만 → 섞이면 0)
    var free = hd.length ? this.mem.filter(function (it) { return hd.indexOf(it) < 0; }) : this.mem;
    var tries = free.reduce(function (m, it) { return Math.max(m, it.tries || 0); }, 0);
    var hAge = hd.length ? Date.now() - Math.min.apply(null, hd.map(function (it) { return it.at || Date.now(); })) : 0;
    var nl = this.lost.filter(function (it) { return !it.seen; }).length;
    return { q: q, nf: nf, nl: nl, tries: tries, held: hd.length, hAge: hAge, media: this.mem.filter(function (it) { return it.payload && (it.payload.media || it.payload.media2); }).length,
      s: nf && !q ? 'failed' : !q ? 'saved' : !free.length && hAge > U.HOLD_HONEST_MS ? 'held' : tries >= 3 ? 'stuck' : tries ? 'retry' : 'saving' };
  };
  /** 12/12 hw-23 (S058) 줄에서 보낼 수 있는 첫 답의 자리 (넘기기 표시가 붙잡은 답은 건너뜀). 없으면 -1.
   *  전: 맨 앞 답 하나가 붙잡히면 뒤의 다른 세트 답까지 모두 멈추고, 띠는 '보내는 중…'(실패 0)으로 남았음 */
  U.Outbox.prototype.freeAt = function () {
    for (var i = 0; i < this.mem.length; i++) if (!(U.adv && U.adv.holds(this.mem[i].payload))) return i;
    return -1;
  };
  U.Outbox.prototype.drop = function (item) { var i = this.mem.indexOf(item); if (i >= 0) this.mem.splice(i, 1); };
  U.Outbox.prototype.emit = function () { var n = this.mem.length; this.listeners.forEach(function (f) { f(n); }); };
  U.Outbox.prototype.save = function () {
    // T146zp 폰 저장 공간이 차면 답 줄이 저장되지 않아 앱을 닫으면 사라졌음 → 다시 받을 수 있는 화면 저장본부터 비우고 다시
    // 12/07 진척 저장본(hw_prog_) 먼저 → 그래도 모자라면 과제 화면 저장본(hw_day_*). 답 줄은 마지막까지 지킴
    var self = this, ok = U.store.set(this.key, this.mem);
    if (!ok) ok = U.freeStore(function () { return U.store.set(self.key, self.mem); });
    if (!ok) ok = U.store.set(this.key, this.mem.filter(function (m) { return !m.payload.media; }));
    U.store.set(this.failKey, this.failed);
    this.saveLost();
    if (!ok && !this._storeWarned && this.mem[0]) { this._storeWarned = 1; U.clientLog(this.mem[0].payload.key, 'store_fail', { n: this.mem.length }); }
    this.emit();
  };
  /** 12/07 간직 줄 쓰기: 한도(U.LOST_MAX)를 넘거나 공간이 없으면 ① 소리·사진을 빼고 글만(12/04) ② 그래도 안 되면 가장 오래된 것부터 뺌.
   *  뺀 것은 조용히 버리지 않음: 수를 폰(meta.dropped)과 서버 기록('unsaved_drop', 쓴 글 앞부분)에 남김 */
  U.Outbox.prototype.saveLost = function () {
    var gone = [];
    if (this.lost.length > U.LOST_MAX) gone = this.lost.splice(0, this.lost.length - U.LOST_MAX);
    var self = this, ok = U.store.set(this.lostKey, this.lost);
    if (!ok) ok = U.freeStore(function () { return U.store.set(self.lostKey, self.lost); });   // 12/07 저장본부터 비움 (답은 마지막까지)
    if (!ok) {
      this.lost = this.lost.map(function (it) { if (!it.payload.media && !it.payload.media2) return it; var q = Object.assign({}, it.payload); delete q.media; delete q.media2; return Object.assign({}, it, { payload: q, media_dropped: 1 }); });   // 12/04 공간이 없으면 글만
      ok = U.store.set(this.lostKey, this.lost);
    }
    while (!ok && this.lost.length) { gone.push(this.lost.shift()); ok = U.store.set(this.lostKey, this.lost); }
    if (!gone.length) return;
    this.meta.dropped = (this.meta.dropped || 0) + gone.length; U.store.set(this.metaKey, this.meta);
    var p = gone[0].payload || {};
    U.clientLog(p.key, 'unsaved_drop', { n: gone.length, err: 'dropped ' + gone.length + ' (total ' + this.meta.dropped + ') kept ' + this.lost.length + ' · ' + U.answerText(p).slice(0, 40), dayset_id: p.dayset_id, task_id: p.task_id, step_id: p.step_id });
  };
  /** T146zp 서버가 받지 않은 답 → 실패 줄(기기에 남김) + 서버 기록. 'already submitted' = 서버에 이미 있음 → 남기지 않음.
   *  12/04 실패 시각은 처음 거절된 때 그대로(다시 보내기로 7일이 늘지 않음). 다시 받을 수 없는 거절(no task·no step·no day)은 한 번 다시 보낸 뒤 '저장 못 한 답'으로 */
  U.Outbox.prototype.rejected = function (item, msg) {
    if (/already submitted|미리 보기/.test(String(msg || ''))) return;
    item.err = String(msg || 'error').slice(0, 80); item.failed_at = item.failed_at || Date.now(); item.tries = 0;
    item.rej = (item.rej || 0) + 1;
    if (U.PERM_REJ.test(item.err) && item.rej >= 2) return this.giveUp(item, 'rejected');
    this.failed.push(item);
  };
  /** 12/04 저장 못 한 답: 폰에 남김(글 그대로) + 서버 기록(student.client_log 'unsaved') — 빨간 띠는 없앰. 부르는 쪽이 save() */
  U.Outbox.prototype.giveUp = function (item, why) {
    var p = item.payload || {}, txt = U.answerText(p);
    // 12/07 try_v = 이 판에서 이미 거절됨(같은 판에서는 다시 안 보냄). 7일 지나 옮긴 것은 판을 모름 → 다음 판 확인 때 대상. 한도 정리는 saveLost
    if (p.client_id && this.lost.some(function (x) { return x.payload && x.payload.client_id === p.client_id; })) return;
    this.lost.push({ action: item.action, payload: p, err: item.err || '', why: why, at: item.at || null, failed_at: item.failed_at || null, lost_at: Date.now(), rej: item.rej || 0,
      kv: U.LOST_KV, try_v: why === 'rejected' ? this.ver : null });
    U.clientLog(p.key, 'unsaved', { err: (why === 'expired' ? 'expired 7d: ' : '') + (item.err || '') + ' x' + (item.rej || 0) + (txt ? ' · ' + txt.slice(0, 40) : ''), dayset_id: p.dayset_id, task_id: p.task_id, step_id: p.step_id });
  };
  /** 12/07 간직한 '저장 못 한 답' 다시 보내기. 화면이 서버의 이 학생 자료 판(v)을 알게 될 때마다 부름(App.afterServer).
   *  - 판마다 한 번: 답마다 try_v(거절된 판)를 적고, 같은 판에서는 되풀이하지 않음. 거절되면 다음 판 바뀜까지 기다림
   *  - days = 화면이 가진 세트 값: 그 세트에 과제·단계가 아직 없으면 보내지 않고 이 판은 넘김(서버 거절 기록을 쌓지 않게)
   *  - 보낼 줄(mem)이 비고 보내는 중이 아닐 때만 (아니면 줄이 빈 뒤 flush 가 다시 부름). 한 번에 U.REVIVE_MAX 개
   *  - 같은 client_id 로 보냄 → 서버가 이미 받았으면 dup(한 번만 저장) · 'already submitted' = 그 단계는 서버에 답이 있음 → 줄에서 뺌
   *  - 인터넷·서버 바쁨 = 판을 적지 않음(다음 확인 때 다시) · 저장된 것이 있으면 짧은 알림 한 번 + 서버 기록 'revived'
   *  - 12/07b ook = 가장 최근 student.today·student.ver 응답의 orphan_ok (1 = 세트에서 빠진 과제·단계의 답도 서버가 따로 받음, 옛 서버 = 칸 없음).
   *    켜져 있으면 '세트에 없으면 안 보냄' 거름을 건너뜀 · 처음 알게 된 때 한 번은 이 판에서 넘긴 답(try_v = 지금 판)도 대상(배포 직후 같은 판에서도 나감).
   *    서버가 orphan:1 로 받으면 저장된 것(알림 수에 넣음, 서버 기록에 orphan 수 따로). 세트에 있던 적 없는 과제는 서버가 전처럼 거절 → 다음 판까지 기다림.
   *    ook 를 안 주면(undefined) 앞에서 안 값 그대로 */
  U.Outbox.prototype.revive = function (v, days, ook) {
    var self = this;
    if (v) this.ver = v;
    if (ook !== undefined) {
      this.orphanOk = !!ook;
      if (!ook && this.meta.ook) { delete this.meta.ook; U.store.set(this.metaKey, this.meta); }   // 옛 서버로 돌아감 → 다음에 다시 켜지면 또 한 번 처음
    }
    if (!v || U.PREVIEW || !this.lost.length) return Promise.resolve(null);
    if (this._reviving || this.busy || this.mem.length) { this._revArgs = [v, days, ook]; return Promise.resolve(null); }
    this._revArgs = null;
    var ok2 = !!this.orphanOk;
    if (ok2 && !this.meta.ook) {   // 처음 알게 됨: 이 판에서 넘긴·거절된 답을 다시 대상으로 (끊겨도 다음 부름 때 다시 대상)
      this.lost.forEach(function (it) { if (it.try_v === v) it.try_v = null; });
      this.meta.ook = Date.now(); U.store.set(this.metaKey, this.meta);
    }
    var known = {}; (days || []).forEach(function (d) { if (d && d.dayset_id && d.tasks) known[d.dayset_id] = d; });
    var inQ = {}; this.mem.concat(this.failed).forEach(function (it) { var c = it.payload && it.payload.client_id; if (c) inQ[c] = 1; });
    var pick = [], skip = 0;
    this.lost.forEach(function (it) {
      var p = it.payload || {};
      if (pick.length >= U.REVIVE_MAX || it.try_v === v || (p.client_id && inQ[p.client_id]) || (U.adv && U.adv.holds(p))) return;
      var d = ok2 ? null : known[p.dayset_id];   // 12/07b 받는 서버면 거르지 않음
      if (d) {
        var t = d.tasks.filter(function (x) { return x.task_id === p.task_id; })[0];
        if (!t || (it.action === 'student.step' && !(t.steps || []).some(function (s) { return s.step_id === p.step_id; }))) { it.try_v = v; skip++; return; }
      }
      pick.push(it);
    });
    if (!pick.length) { if (skip) this.save(); return Promise.resolve({ saved: 0, dup: 0, kept: this.lost.length, skip: skip }); }
    this._reviving = true;
    var res = { saved: 0, dup: 0, kept: 0, skip: skip, orphan: 0 }, done = [], stop = false;
    var settle = function (it, r) {
      if (r.ok) { done.push(it); res.saved++; if (r.data && r.data.orphan) res.orphan++; return; }
      var m = String(r.error || '');
      if (/already submitted/.test(m)) { done.push(it); res.dup++; return; }
      it.try_v = v; it.err = m.slice(0, 80); it.rv = (it.rv || 0) + 1; it.rv_at = Date.now(); res.kept++;
    };
    var transient = function (e) { return !e || !e.server || /^server: |lock|timed out|시간|unknown action/i.test(String(e.message || '')); };
    var many = pick.filter(function (it) { var p = it.payload; return it.action === 'student.step' && !p.media && !p.media2 && p.key === pick[0].payload.key; });
    var one = pick.filter(function (it) { return many.indexOf(it) < 0; });
    if (many.length < 2) { one = many.concat(one); many = []; }
    var chain = many.length ? U.call('student.steps', { key: many[0].payload.key, items: many.map(function (it) { var q = Object.assign({}, it.payload); delete q.key; return q; }) }, true).then(function (r) {
      var rs = (r && r.results) || []; many.forEach(function (it, i) { settle(it, rs[i] || { ok: false, error: 'no result' }); });
    }, function (e) { if (transient(e)) stop = true; else many.forEach(function (it) { settle(it, { ok: false, error: e.message }); }); }) : Promise.resolve();
    one.forEach(function (it) {
      chain = chain.then(function () {
        if (stop) return;
        return U.call(it.action, it.payload, true).then(function (x) { settle(it, { ok: true, data: x }); }, function (e) { if (transient(e)) stop = true; else settle(it, { ok: false, error: e.message }); });
      });
    });
    return chain.catch(function () { stop = true; }).then(function () {
      self._reviving = false;
      if (done.length) self.lost = self.lost.filter(function (x) { return done.indexOf(x) < 0; });
      self.save();
      res.left = self.lost.length;
      if (done.length) {
        var p = done[0].payload || {};
        U.clientLog(p.key, 'revived', { n: done.length, err: 'saved=' + res.saved + ' orphan=' + res.orphan + ' dup=' + res.dup + ' kept=' + res.kept + ' left=' + res.left, dayset_id: p.dayset_id, task_id: p.task_id, step_id: p.step_id });
        if (res.saved && document.body) U.toast(U.tx(res.saved + (res.saved > 1 ? ' earlier answers' : ' earlier answer') + ' saved.', '전에 저장 못 한 답 ' + res.saved + '개를 저장했어요.'));
      }
      if (self.onRevived) self.onRevived(res);
      if (self._revArgs) { var a = self._revArgs; self._revArgs = null; self.revive(a[0], a[1], a[2]); }
      return res;
    });
  };
  /** 12/04 '저장 못 한 답' 안내를 본 것으로 (기록은 폰에 남음) */
  U.Outbox.prototype.seenLost = function () { this.lost.forEach(function (it) { it.seen = 1; }); this.save(); };
  /** T146zp '다시 보내기': 실패 줄을 보낼 줄 뒤로 */
  U.Outbox.prototype.retryFailed = function () {
    if (!this.failed.length) return;
    this.mem = this.mem.concat(this.failed.map(function (it) { delete it.err; it.tries = 0; return it; })); this.failed = [];
    this.save(); this.flush();
  };
  /** 12/04 넘기기 확인을 기다리는 답이 줄 맨 앞에 있으면 넘기기를 다시 해 봄 (화면 App.retryAdv). 다시 하는 간격 15초 → 30초 → … 5분.
   *  force = 인터넷이 돌아옴·앱으로 돌아옴·'지금 보내기' → 간격 무시. 답 자체는 넘기기가 끝날 때까지 보내지 않음(먼저 보내면 새 세트 복습 카드가 빠짐) */
  U.Outbox.prototype.kickAdv = function (force) {
    if (!this.onHeld || !this.mem.length || !U.adv || !this.mem.some(function (it) { return U.adv.holds(it.payload); })) { this.advTry = 0; this.advNext = 0; return; }   // 12/12 맨 앞이 아니어도
    var now = Date.now();
    if (force) { this.advTry = 0; this.advNext = 0; }
    if (now < (this.advNext || 0)) return;
    var r = this.onHeld();
    if (!r) return;   // 이미 넘기는 중
    this.advNext = now + Math.min(15000 * Math.pow(2, this.advTry || 0), 300000); this.advTry = (this.advTry || 0) + 1;
  };
  U.Outbox.prototype.onChange = function (f) { this.listeners.push(f); };
  /** T146zy 서버에 닿은 뒤 한 번: 이 기기에 10분 넘게 못 보낸 답·실패 줄이 있으면 '못 보낸 답 N개'를 서버 기록으로 (hw_save_errors 에 pending) */
  /*   12/10 (S058 끝난 세트 답 11개) 이 보고는 보내기 전에 감 → 같은 줄을 열 때마다 똑같이 보고했고, 그 열기에서 줄이 비었는지는 몰랐음.
   *   PENDING_REPEAT_MS = 같은 꼴(못 보낸 수·실패 수·가장 오래된 답 시각이 모두 같음)의 보고는 이 시간 안에 다시 보내지 않음 (0 = 끔: 열 때마다)
   *   PENDING_CLEAR_LOG = 오래된 답이 있던 열기에서 보낼 줄이 비면 'pending_clear' 한 번 (보고를 건너뛴 열기도). 없으면 = 그 열기에서 못 비움 (false = 끔) */
  U.PENDING_REPEAT_MS = 864e5;
  U.PENDING_CLEAR_LOG = true;
  U.Outbox.prototype.report = function (key) {
    if (this._reported || U.PREVIEW) return; this._reported = true;
    var now = Date.now(), old = this.mem.filter(function (it) { return now - (it.at || 0) > 600000; }), f = this.failed.length;
    if (!old.length && !f) return;
    var p = (old[0] || this.failed[0] || {}).payload || {};
    var t0 = Math.min.apply(null, old.concat(this.failed).map(function (it) { return it.at || it.failed_at || now; }));
    if (old.length) this._repWatch = { key: key, n: old.length, p: p };
    var rk = this.key + '_rep', sig = old.length + '|' + f + '|' + t0, last = U.store.get(rk, null);
    if (U.PENDING_REPEAT_MS && last && last.sig === sig && now - (last.at || 0) < U.PENDING_REPEAT_MS) return;
    U.store.set(rk, { sig: sig, at: now });
    U.clientLog(key, 'pending', { n: old.length + f, err: 'queued=' + old.length + ' failed=' + f + ' oldest=' + Math.round((now - t0) / 60000) + 'm', dayset_id: p.dayset_id, task_id: p.task_id, step_id: p.step_id });
  };
  U.Outbox.prototype.send = function (action, payload) {
    var self = this;
    if (U.PREVIEW) { var pe = new Error('미리 보기 — 저장 안 함'); pe.server = true; pe.preview = true; return Promise.reject(pe); }
    payload.client_id = payload.client_id || U.cid();
    var item = { action: action, payload: payload, tries: 0, at: Date.now() };
    this.mem.push(item); this.save();
    return new Promise(function (resolve, reject) { item.resolve = resolve; item.reject = reject; self.flush(); });
  };
  /* T146zb 소리·사진 없는 제출이 줄에 여럿이면 한 번에 (student.steps, 최대 20개) — 서버 한 번 여는 데 2~5초라 카드 10장이 50초 → 한 번 */
  U.Outbox.prototype.batch = function () {
    var i0 = this.freeAt();
    if (this.noBatch || U.PREVIEW || i0 < 0 || this.mem[i0].tries) return null;   // T125 한 번 실패한 답은 혼자 보냄 (묶음째 계속 막히지 않게)
    var out = [];
    for (var i = i0; i < this.mem.length && out.length < 20; i++) {
      var it = this.mem[i], p = it.payload || {};
      if (U.adv && U.adv.holds(p)) continue;   // 12/12 붙잡힌 답은 건너뛰고 그 뒤 답을 묶음
      if (it.action !== 'student.step' || p.media || p.media2 || (out.length && p.key !== out[0].payload.key) || it.tries) break;
      out.push(it);
    }
    return out.length > 1 ? out : null;
  };
  U.Outbox.prototype.flush = function () {
    var self = this;
    if (!this.busy && !this.mem.length && this._repWatch) {   // 12/10 보고(report)한 오래된 답이 이 열기에서 다 나감 → 한 번 알림
      var w = this._repWatch; this._repWatch = null;
      if (U.PENDING_CLEAR_LOG) U.clientLog(w.key, 'pending_clear', { n: w.n, err: 'cleared=' + w.n + ' failed=' + this.failed.length, dayset_id: w.p.dayset_id, task_id: w.p.task_id, step_id: w.p.step_id });
    }
    if (!this.busy && !this.mem.length && this._revArgs && !this._reviving) { var ra = this._revArgs; this.revive(ra[0], ra[1], ra[2]); }   // 12/07 줄이 빈 뒤 미뤄 둔 다시 보내기
    if (this.busy || !this.mem.length) return;
    var i0 = this.freeAt();   // 12/12 hw-23 붙잡힌 답은 건너뛰고 보낼 수 있는 답을 보냄 (붙잡힌 답이 있으면 넘기기도 다시 해 봄)
    if (i0 !== 0) this.kickAdv(false);
    if (i0 < 0) return;   // 11/23b 넘기는 중인 새 세트의 답: 넘기기·새 세트 받기가 끝나면 보냄 (그 화면이 flush 를 부름 · 15초 타이머) · 12/04 넘기기가 실패했으면 다시
    this.busy = true;
    var many = this.batch();
    if (many) {
      U.call('student.steps', { key: many[0].payload.key, items: many.map(function (it) { var q = Object.assign({}, it.payload); delete q.key; return q; }) }, true).then(function (res) {
        var rs = (res && res.results) || [];
        many.forEach(function (it) { self.drop(it); }); self.busy = false; self.wait = 2000; self.next = 0;
        many.forEach(function (it, i) {
          var r = rs[i] || { ok: false, error: 'no result' };
          if (r.ok) { if (it.resolve) it.resolve(r.data); }
          else { self.rejected(it, r.error); if (it.reject) { var e = new Error(r.error); e.server = true; it.reject(e); } }
        });
        self.save();
        self.flush();
      }, function (err) {
        self.busy = false;
        if (err.server && /unknown action/i.test(String(err.message || ''))) { self.noBatch = true; return self.flush(); }   // 옛 서버
        self.fail(many[0], err);
      });
      return;
    }
    var item = this.mem[i0];
    U.call(item.action, item.payload, true).then(function (res) {
      self.drop(item); self.busy = false; self.wait = 2000; self.next = 0; self.save();
      if (item.resolve) item.resolve(res);
      self.flush();
    }, function (err) { self.busy = false; self.fail(item, err); });
  };
  U.Outbox.prototype.fail = function (item, err) {
    var self = this;
    (function () {
      var transient = err.server && /^server: |lock|timed out|시간/i.test(String(err.message || ''));   // 서버가 바쁨(잠금 대기) → 다시 보냄. 잘못된 요청만 버림
      if (err.server && !transient) { self.drop(item); self.rejected(item, err.message); self.save(); if (item.reject) item.reject(err); self.flush(); return; }
      item.tries++;
      if (item.tries >= 3 && self.mem.length > 1 && self.mem.indexOf(item) >= 0) { self.drop(item); self.mem.push(item); }   // T125 계속 실패하는 답 하나가 뒤의 답을 막지 않게 맨 뒤로
      self.save();
      // 화면은 '보낼 예정'으로 — T119: 앞 줄이 막혀 있어도 뒤에 쌓인 제출까지 모두 바로 '저장함'으로 (화면이 '보내는 중…'에 멈추지 않게)
      self.mem.forEach(function (it) { if (it.resolve) { it.resolve({ queued: true }); it.resolve = null; it.reject = null; } });
      self.wait = Math.min(self.wait * 2, 60000); self.next = Date.now() + self.wait;
      setTimeout(function () { if (!document.hidden) self.flush(); }, self.wait);
    })();
  };
  U.blobToB64 = function (blob) {
    return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(String(fr.result).split(',')[1]); }; fr.onerror = rej; fr.readAsDataURL(blob); });
  };
  U.b64Url = function (m) { return 'data:' + m.mime + ';base64,' + m.b64; };
  U.shrinkImage = function (file, maxPx) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, maxPx / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('image')); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { rej(new Error('image')); };
      img.src = url;
    });
  };

  /* ---------- 녹음기 (MediaRecorder). 마이크가 없으면 파일 올리기 ---------- */
  U.Recorder = function (maxSec, onTick) { this.max = maxSec || 60; this.onTick = onTick; };
  U.Recorder.prototype.start = function () {
    var self = this;
    if (!navigator.mediaDevices || !window.MediaRecorder) return Promise.reject(new Error('no recorder'));
    return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'], mime = '';
      for (var i = 0; i < types.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(types[i])) { mime = types[i]; break; }
      self.stream = stream; self.chunks = []; self.t0 = Date.now();
      self.rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      self.rec.ondataavailable = function (e) { if (e.data && e.data.size) self.chunks.push(e.data); };
      self.rec.start(250);
      self.peak = null;   // T126c 소리 크기(가장 큰 값 0~1). 재지 못하면 null = 무음 판정 안 함
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          var ac = self.ac = new AC(), an = ac.createAnalyser(), buf = new Float32Array(an.fftSize);
          ac.createMediaStreamSource(stream).connect(an);
          if (ac.resume) ac.resume();
          self.meter = setInterval(function () {
            if (ac.state !== 'running') return;
            an.getFloatTimeDomainData(buf);
            var m = 0; for (var i = 0; i < buf.length; i++) { var v = Math.abs(buf[i]); if (v > m) m = v; }
            self.peak = Math.max(self.peak || 0, m);
          }, 100);
        }
      } catch (e) { self.peak = null; }
      self.timer = setInterval(function () { var s = (Date.now() - self.t0) / 1000; if (self.onTick) self.onTick(s); if (s >= self.max) self.stop(); }, 200);
    });
  };
  U.Recorder.prototype.stop = function () {
    var self = this;
    if (this.stopping) return this.stopping;
    clearInterval(this.timer); clearInterval(this.meter);
    try { if (this.ac) this.ac.close(); } catch (e) { /* 이미 닫힘 */ }
    this.stopping = new Promise(function (res) {
      self.rec.onstop = function () {
        self.stream.getTracks().forEach(function (t) { t.stop(); });
        var type = (self.rec.mimeType || 'audio/webm').split(';')[0];
        res({ blob: new Blob(self.chunks, { type: type }), mime: type, sec: Math.round((Date.now() - self.t0) / 100) / 10, peak: self.peak });
      };
      try { self.rec.stop(); } catch (e) { res(null); }
    });
    return this.stopping;
  };
  /** T126c 녹음이 비었나: 0초(0.5초 미만)·빈 파일·소리 크기를 쟀는데 거의 0(화상 수업이 마이크를 쓰면 이렇게 들어옴). 크기를 못 쟀으면(peak null) 길이·파일만 봄 */
  U.SILENT_PEAK = 0.004;
  U.recEmpty = function (r) { return !r || !r.blob || r.blob.size < 200 || !(r.sec >= 0.5) || (r.peak != null && r.peak < U.SILENT_PEAK); };
  /** T126c 지금 수업 시각인가 (서버 student.class_win = [[시작, 끝] UTC], 앞뒤 10분) */
  U.inClassNow = function (win, ms) {
    var t = ms || Date.now();
    return [].concat(win || []).some(function (w) { var a = new Date(w[0]).getTime(), b = new Date(w[1]).getTime(); return isFinite(a) && isFinite(b) && t >= a - 600e3 && t <= b + 600e3; });
  };
  U.CLASS_MIC = function () { return U.tx('Your video class may be using the mic. You can record after class.', '화상 수업이 마이크를 쓰고 있을 수 있어요. 수업 뒤에 녹음해도 돼요.'); };
  /** 녹음 위젯: [● 녹음] → [■ 멈춤 0:03] → 재생 + [다시] ; onReady(result|null, {silent}) · opts.inClass = 수업 중 안내 1줄 · opts.onSkip = 소리 없을 때 '녹음 없이 끝내기' */
  U.recWidget = function (opts) {
    var box = U.el('div', { class: 'recbox' }), result = null, rec = null, why = null;   // T126c why = 녹음 없이 끝날 때 까닭(silent·busy·nomic)
    function fmt(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
    function idle() {
      box.innerHTML = '';
      box.appendChild(U.btn([U.el('span', { 'aria-hidden': 'true' }, '●'), ' ', opts.label || U.tx('Record', '녹음')], 'rec', start, { 'data-act': 'rec' }));
      if (opts.hint) box.appendChild(U.el('span', { class: 'tiny' }, opts.hint));
      if (opts.inClass) box.appendChild(U.el('div', { class: 'tiny', 'data-act': 'rec-class' }, U.CLASS_MIC()));   // T126c
    }
    function silent() {   // T126c 소리 없이 들어온 녹음 = 보내지 않음, 다시 녹음
      result = null; idle(); why = 'silent';
      var m = U.el('div', { class: 'small rec-silent', role: 'alert', 'data-act': 'rec-silent' }, U.tx('No sound recorded — try again.', '소리가 녹음되지 않았어요. 다시 해 보세요.'));
      box.insertBefore(m, box.firstChild);
      if (opts.inClass && !box.querySelector('[data-act="rec-class"]')) box.appendChild(U.el('div', { class: 'tiny', 'data-act': 'rec-class' }, U.CLASS_MIC()));
      if (opts.onSkip && !opts.required) box.appendChild(U.btn(U.tx('Finish without recording', '녹음 없이 끝내기'), 'ghost sm', function () { var k = box.querySelector('[data-act="rec-skip"]'); if (k) k.remove(); opts.onSkip(); }, { 'data-act': 'rec-skip' }));
      opts.onReady(null, { silent: true });
    }
    var off = false;
    function start() {
      rec = new U.Recorder(opts.max || 60, function (s) { var t = box.querySelector('.timer'); if (t) t.textContent = fmt(s); });
      rec.start().then(function () {
        box.innerHTML = '';
        box.appendChild(U.btn([U.el('span', { class: 'pulse' }), ' ' + U.tx('Stop', '멈춤')], 'rec', stop, { 'data-act': 'stop' }));
        box.appendChild(U.el('span', { class: 'timer' }, '0:00'));
      }, function (e) {   // T126c 마이크를 다른 앱(화상 수업)이 쓰는 중 = 꺼짐이 아니라 '바쁨' → 다시 해 보기
        var n = e && e.name;
        if (n === 'NotReadableError' || n === 'AbortError' || n === 'TrackStartError') busy(); else noMic();
      });
    }
    function busy() {
      idle(); why = 'busy';
      box.insertBefore(U.el('div', { class: 'small rec-silent', role: 'alert', 'data-act': 'rec-busy' }, U.tx('The microphone is busy — another app (like a video class) may be using it. Try again.', '다른 앱(화상 수업 등)이 마이크를 쓰고 있어요. 다시 해 보세요.')), box.firstChild);
      if (opts.onSkip && !opts.required) box.appendChild(U.btn(U.tx('Finish without recording', '녹음 없이 끝내기'), 'ghost sm', function () { var k = box.querySelector('[data-act="rec-skip"]'); if (k) k.remove(); opts.onSkip(); }, { 'data-act': 'rec-skip' }));
      opts.onReady(null, { silent: true });
    }
    function stop() { rec.stop().then(function (r) { if (U.recEmpty(r)) silent(); else { result = r; done(); } }); }
    function done() {
      box.innerHTML = '';
      box.appendChild(U.player(URL.createObjectURL(result.blob), { sec: result.sec, act: 'my-rec' }));   // T146zv 앱과 같은 작은 플레이어
      box.appendChild(U.btn(U.tx('Re-record', '다시 녹음'), 'ghost sm', function () { result = null; idle(); opts.onReady(null); }, { 'data-act': 'rerec' }));
      opts.onReady(result);
    }
    function noMic() {   // T119 마이크 거부·지원 안 됨: 녹음 칸 대신 한 줄 (녹음 없이 완료 가능) + 녹음 파일 올리기는 그대로
      if (off) return; off = true; why = 'nomic';
      box.innerHTML = ''; box.setAttribute('data-act', 'no-mic');
      box.appendChild(U.el('div', { class: 'small', role: 'status' }, opts.required ? U.tx('The microphone is off on this device. Upload a voice memo, or skip this question.', '이 기기에서는 마이크를 쓸 수 없어요. 녹음 파일을 올리거나 이 문제를 건너뛰세요.') : U.tx('The microphone is off on this device. You can finish without recording.', '이 기기에서는 마이크를 쓸 수 없어요. 녹음 없이 완료해도 돼요.')));   // T117f required = 녹음 필수 단계
      if (opts.onNoMic) opts.onNoMic();
      box.appendChild(U.el('span', { class: 'tiny' }, U.tx('Or upload a voice memo: ', '녹음 파일을 올려도 돼요: ')));
      var f = U.el('input', { type: 'file', accept: 'audio/*', onchange: function () {
        var file = f.files && f.files[0]; if (!file) return;
        result = { blob: file, mime: file.type || 'audio/mp4', sec: 0 }; done();
      } });
      box.appendChild(f);
    }
    idle();
    // T119 처음부터 녹음을 못 하는 기기·이미 거부한 권한이면 바로 한 줄 안내
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) noMic();
    else if (navigator.permissions && navigator.permissions.query) { try { navigator.permissions.query({ name: 'microphone' }).then(function (q) { if (q.state === 'denied' && !result) noMic(); }, function () {}); } catch (e) { /* 지원 안 함 */ } }
    return { node: box, result: function () { return result; }, off: function () { return off; }, why: function () { return why; } };
  };

  /* ---------- 사진 촬영: 화면 안에서 카메라로 바로 (폰·노트북 모두). 카메라를 못 쓰면 기기의 촬영 화면으로 ---------- */
  U.camera = function () {
    return new Promise(function (resolve) {
      function fallback() {   // getUserMedia 안 됨 → <input capture> (폰: 카메라 앱, PC: 파일 고르기)
        var inp = U.el('input', { type: 'file', accept: 'image/*', capture: 'environment', class: 'hidden', onchange: function () { resolve(inp.files && inp.files[0] || null); inp.remove(); } });
        document.body.appendChild(inp); inp.click();
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { fallback(); return; }
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false }).then(function (stream) {
        var video = U.el('video', { autoplay: true, playsinline: true, muted: true, class: 'cam-video' });
        video.srcObject = stream;
        function close(v) { stream.getTracks().forEach(function (t) { t.stop(); }); sheet.remove(); resolve(v); }
        var shoot = U.btn(U.tx('Take photo', '사진 찍기'), 'primary', function () {
          var c = document.createElement('canvas'); c.width = video.videoWidth || 1280; c.height = video.videoHeight || 720;
          c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
          c.toBlob(function (b) { close(b); }, 'image/jpeg', 0.9);
        }, { 'data-act': 'cam-shoot' });
        var sheet = U.el('div', { class: 'sheet cam', role: 'dialog', 'aria-label': U.tx('Camera', '카메라'), 'data-act': 'cam-sheet' },
          U.el('div', { class: 'wrap' }, video, U.el('div', { class: 'tiny' }, U.camHint || U.tx('Hold your paper flat and fill the frame.', '종이를 평평하게 두고 화면 가득 맞추세요.')),
            U.el('div', { class: 'actions' }, shoot, U.btn(U.tx('Cancel', '취소'), 'ghost', function () { close(null); }, { 'data-act': 'cam-cancel' }))));
        document.body.appendChild(sheet);
      }, fallback);
    });
  };

  /* T094 획 모양 = perfect-freehand(MIT, web/vendor) — 손글씨 칸을 처음 만들 때 불러옴, 오기 전·실패면 옛 선 그리기 */
  var UI_BASE = ((document.currentScript && document.currentScript.src) || '').replace(/[^\/]*$/, '');
  U.loadPF = function () {
    if (window.PerfectFreehand || U._pfL) return; U._pfL = 1;
    var sc = document.createElement('script'); sc.src = UI_BASE + 'vendor/perfect-freehand.js'; sc.async = true;
    sc.onerror = function () { U._pfL = 0; }; document.head.appendChild(sc);
  };
  /* T094 펜 획: 펜 = 압력 따라 굵기(thinning), 손가락·마우스 = 고른 굵기(OCR) · streamline 0.3 = 떨림 덜고 끝이 늦지 않게 [기본안] */
  U.PF_OPTS = { pen: { size: 5, thinning: 0.55, smoothing: 0.5, streamline: 0.3, simulatePressure: false }, other: { size: 4.2, thinning: 0.12, smoothing: 0.5, streamline: 0.3, simulatePressure: false } };
  U.strokePath = function (s, done, extra) {
    var PF = window.PerfectFreehand; if (!PF || !window.Path2D || !s || s.length < 2) return null;
    var pts = s.map(function (p) { return [p.x, p.y, p.p || 0.5]; }); if (extra) pts = pts.concat(extra);
    var o = Object.assign({ last: !!done }, U.PF_OPTS[s.t === 'pen' ? 'pen' : 'other']);
    var q = PF.getStroke(pts, o); if (q.length < 3) return null;
    var path = new Path2D(); path.moveTo(q[0][0], q[0][1]);
    for (var i = 1; i < q.length; i++) { var a = q[i], b = q[(i + 1) % q.length]; path.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    path.closePath(); return path;
  };
  U._penSeen = false;   // T094 클래스룸 kwd-board ink.ts hasPenHistory 와 같은 뜻: 이 화면에서 펜을 한 번 쓰면 손가락은 안 그림(모든 손글씨 칸)

  /* ---------- 손글씨 판: 손가락·펜으로 쓰기(펜 압력 반영) 또는 종이 사진 ---------- */
  U.handPad = function (opts) {
    U.loadPF();
    var wrap = U.el('div'), pad = U.el('div', { class: 'pad' }), canvas = U.el('canvas', { 'aria-label': U.tx('Handwriting area', '손글씨 칸') }), strokes = [], cur = null, photo = null;
    var lineOn = U.store.get('hw_pad_line', 1) !== 0;   // T093 세 줄 → 아래 기준선 한 줄 (끄기 가능, 이 기기 기억)
    pad.classList.toggle('noline', !lineOn);
    pad.appendChild(U.el('div', { class: 'guide' })); pad.appendChild(canvas); pad.appendChild(U.el('div', { class: 'hint' }, opts.hint || U.tx('Write here with your finger or pen', '손가락이나 펜으로 여기에 쓰세요')));
    var ctx = canvas.getContext('2d'), dpr = Math.max(1, window.devicePixelRatio || 1);
    var INK = '#1b1a17', RED = '#d0021b', pen = INK;   // T146t 빨간 펜 = 사전·노트를 보고 쓴 말 (채점 감점 없음, 복습 단어로)
    function size() {
      var w = canvas.clientWidth || 320, h = canvas.clientHeight || 240;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        if (base && strokes.length && (base.w !== w || base.h !== h)) {   // T093 크게 쓰기 ↔ 보통: 획을 같은 비율로 (둘 중 작은 쪽)
          var f = Math.min(w / base.w, h / base.h);
          strokes.forEach(function (s) { s._path = null; s.forEach(function (p) { p.x *= f; p.y *= f; }); });
        }
        base = { w: w, h: h }; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); redraw();
      }
    }
    function redraw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      strokes.forEach(function (s) {
        var path = s === cur ? U.strokePath(s, false, pred) : (s._path || (s._path = U.strokePath(s, true)));   // T094 다 쓴 획은 한 번만 계산 · 쓰는 획 끝에 예측 점(화면만)
        if (path) { ctx.fillStyle = s.c || INK; ctx.fill(path); return; }
        ctx.strokeStyle = s.c || INK; for (var i = 1; i < s.length; i++) { ctx.lineWidth = s[i].w; ctx.beginPath(); ctx.moveTo(s[i - 1].x, s[i - 1].y); ctx.lineTo(s[i].x, s[i].y); ctx.stroke(); }
      });
    }
    var raf = 0, pred = null;
    function soon() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; redraw(); }); }
    /* T090b (학생 #19 태블릿: 펜을 대면 글자 전체가 선택되고 획이 끊김) — 판 안에서는 선택·길게 누르기 메뉴·스크롤·확대 0,
       펜이 한 번 닿으면 그 판에서는 손가락·손바닥 무시(펜 압력 그대로), 획 하나 = 포인터 하나(pointerId), 사이 점은 getCoalescedEvents 로 촘촘히.
       pointerleave 로 끊지 않음(포인터 캡처 중엔 판 밖으로 나가도 이어 그림), 끝 = pointerup·pointercancel·lostpointercapture */
    var curId = null, rect = null, base = null, touches = {};
    /* T093 (학생 공통: 손바닥이 닿아 선이 그어짐) 손바닥 = 접촉 폭·높이가 PALM_PX 넘는 touch [기본안] · 손가락은 처음 닿은 하나만(다른 touch 가 닿아 있으면 새 획 0)
       · 손가락 획 중에 펜이 오면 그 획(손바닥일 가능성) 지우고 펜으로 · 쓰는 중 접촉이 커지면(손바닥) 그 획 지움 */
    var PALM_PX = 40;
    function palm(e) { return e.pointerType === 'touch' && ((e.width || 0) > PALM_PX || (e.height || 0) > PALM_PX); }
    function dropCur() { var i = strokes.indexOf(cur); if (i >= 0) strokes.splice(i, 1); cur = null; curId = null; redraw(); }
    function untouch(e) { if (e.pointerType === 'touch') delete touches[e.pointerId]; }
    window.addEventListener('pointerup', untouch, true); window.addEventListener('pointercancel', untouch, true);
    function pt(e, r) { var p = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5; return { x: e.clientX - r.left, y: e.clientY - r.top, w: 1.6 + p * 3.2, p: p }; }
    function noDef(e) { if (e.cancelable) e.preventDefault(); }
    ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'contextmenu', 'selectstart', 'dragstart'].forEach(function (ev) { canvas.addEventListener(ev, noDef, { passive: false }); pad.addEventListener(ev, noDef, { passive: false }); });
    function selGuard(e) { if (cur && e.cancelable) e.preventDefault(); }   // 쓰는 중엔 화면 다른 곳 글자 선택도 막음
    document.addEventListener('selectstart', selGuard, { passive: false });
    canvas.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'pen') { U._penSeen = true; if (cur && cur.t === 'touch') dropCur(); }   // 손바닥으로 시작된 획 버림
      else if (U._penSeen && e.pointerType === 'touch') { noDef(e); return; }   // 펜을 쓴 화면에서 손바닥·손가락 = 무시
      if (e.pointerType === 'touch') {
        var others = Object.keys(touches).length; touches[e.pointerId] = 1;
        if (others && cur && cur.t === 'touch') { dropCur(); noDef(e); return; }   // T094 ink.ts 와 같음: 두 번째 손가락 = 손바닥·확대 → 지금 획도 버림
        if (others || palm(e)) { noDef(e); return; }   // T093 두 번째 손가락·손바닥 = 무시
      }
      if (cur && curId !== null && curId !== e.pointerId) { noDef(e); return; }   // 두 번째 포인터 = 무시
      if (e.button > 0 && e.pointerType === 'mouse') return;
      size(); rect = canvas.getBoundingClientRect();
      try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* 옛 브라우저 */ }
      curId = e.pointerId; cur = [pt(e, rect)]; cur.c = pen; cur.t = e.pointerType; ctx.strokeStyle = pen; strokes.push(cur);
      var hn = pad.querySelector('.hint'); if (hn) hn.style.display = 'none';
      try { var sl = window.getSelection && window.getSelection(); if (sl && sl.removeAllRanges) sl.removeAllRanges(); } catch (x) { /* 없음 */ }
      noDef(e);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!cur || e.pointerId !== curId) return;
      if (palm(e)) { dropCur(); noDef(e); return; }   // T093 쓰는 중 접촉이 커짐 = 손바닥
      var list = (e.getCoalescedEvents && e.getCoalescedEvents()) || []; if (!list.length) list = [e];
      ctx.strokeStyle = cur.c || INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      var pf = !!window.PerfectFreehand;
      list.forEach(function (ce) { var p = pt(ce, rect), q = cur[cur.length - 1]; if (Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < 0.3) return; cur.push(p); if (!pf) { ctx.lineWidth = p.w; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke(); } });
      // T094 펜 예측 점(getPredictedEvents, 2개까지) = 화면에만, 다음 움직임에서 버림 — 클래스룸 ink.ts 와 같음
      pred = null;
      if (pf && e.pointerType === 'pen' && e.getPredictedEvents) { var lp = cur[cur.length - 1].p; pred = e.getPredictedEvents().slice(0, 2).map(function (pe) { return [pe.clientX - rect.left, pe.clientY - rect.top, lp]; }); U._predN = (U._predN || 0) + pred.length; }
      if (pf) soon();
      noDef(e);
    });
    function end(e) { if (!cur || (e && e.pointerId !== undefined && e.pointerId !== curId)) return; if (cur.length === 1) { var q = cur[0]; cur.push({ x: q.x + 0.01, y: q.y + 0.01, w: q.w, p: q.p }); } cur = null; curId = null; pred = null; redraw(); changed(); }   // T094 끝나면 예측 점 지우고 다 쓴 획 모양으로   // 점 하나(받침 점·마침표)도 남김
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('lostpointercapture', end);
    function changed() { opts.onChange(ready()); }
    // 타자 모드 (펜·태블릿이 없을 때). 기기마다 마지막 선택을 기억
    var typing = false, typeBox = null, typeInp = null;
    function ready() { return typing ? !!(typeInp && typeInp.value.trim()) : !!photo || strokes.some(function (s) { return s.length > 1; }); }
    function usePhoto(f) { if (!f) return; U.shrinkImage(f, 1600).then(function (b) { photo = b; showPhoto(); }, function () { photo = f; showPhoto(); }); }
    // 파일 고르기 (사진첩·파일) — 카메라는 아래 '촬영' 버튼
    var file = U.el('input', { type: 'file', accept: 'image/*', class: 'hidden', 'data-act': 'photo-file', onchange: function () { usePhoto(file.files && file.files[0]); } });
    var photoBox = U.el('div', { class: 'hidden' });
    function showPhoto() {
      photoBox.innerHTML = ''; layout();
      photoBox.appendChild(U.el('img', { class: 'pad-img', src: URL.createObjectURL(photo), alt: U.tx('Photo of your handwriting', '내 손글씨 사진') }));
      changed();
    }
    // 종이 모드 (노트북처럼 펜이 없는 기기): 종이에 쓰고 사진 — 화면 판 대신 큰 사진 버튼
    var mode0 = U.writeMode(), paper = mode0 === 'paper';
    var paperBox = U.el('div', { class: 'paperbox hidden', 'data-act': 'paper-box' },
      U.el('div', { class: 'small' }, U.tx('Write it on paper, then take a photo. Words you looked up: write them in red.', '종이에 쓰고 사진을 찍으세요. 찾아보고 쓴 말은 빨간 펜으로 써 주세요.')),
      U.el('div', { class: 'actions' },
        U.btn([U.icon('camera'), U.tx('Take photo', '사진 찍기')], 'primary sm', function () { U.camera().then(usePhoto); }, { 'data-act': 'paper-photo' }),
        U.btn([U.icon('image'), U.tx('Choose file', '사진 고르기')], 'sm', function () { file.value = ''; file.click(); }, { 'data-act': 'paper-pick' })),
      U.el('button', { class: 'linkbtn', type: 'button', 'data-act': 'paper-off', onclick: function () { setPaper(false); U.setWriteMode('pad'); } }, U.tx('Write on the screen instead', '화면에 쓰기로 바꾸기')));
    function layout() {
      pad.classList.toggle('hidden', typing || paper || !!photo); photoBox.classList.toggle('hidden', typing || !photo);
      paperBox.classList.toggle('hidden', typing || !paper || !!photo);
      tools.classList.toggle('hidden', typing || (paper && !photo));
      penRow.classList.toggle('hidden', typing || paper || !!photo);
      if (typeBox) typeBox.classList.toggle('hidden', !typing);
    }
    function setPaper(on) { paper = on; layout(); if (!on) setTimeout(size, 0); }
    function setTyping(on) {
      typing = on; U.setWriteMode(on ? 'type' : (paper ? 'paper' : 'pad'));
      layout();
      switchBtn.textContent = on ? U.tx('Write by hand instead', '손글씨로 바꾸기') : U.tx('Type instead', '타자로 쓰기');
      if (on) setTimeout(function () { typeInp.focus({ preventScroll: true }); }, 30);
      changed();
    }
    var switchBtn = null;
    if (opts.allowType) {
      typeInp = U.el('textarea', { class: 'text', lang: 'ko', rows: 2, 'data-act': 'type-ko', placeholder: U.tx('Type in Korean (Korean keyboard)', '한국어 자판으로 쓰세요'), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: changed });
      typeBox = U.el('div', { class: 'hidden typebox' }, typeInp);   // T146u M5 지시 되풀이('No pen?…') 뺌
      U.attachKoAssist(typeInp);   // T146zh R49
      switchBtn = U.btn(U.tx('Type instead', '타자로 쓰기'), 'ghost xs', function () { setTyping(!typing); }, { 'data-act': 'type-toggle' });
    }
    function penBtn(c, en, ko, act) {
      var b = U.btn([U.el('span', { class: 'pen-dot', style: { background: c } }), U.tx(en, ko)], 'ghost xs' + (c === pen ? ' on' : ''), function () {
        pen = c; [penK, penR].forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); }, { 'data-act': act, 'aria-pressed': c === pen ? 'true' : 'false' });
      return b;
    }
    var penK = penBtn(INK, 'Black', '검정', 'pen-black'), penR = penBtn(RED, 'Red', '빨강', 'pen-red');
    var penRow = U.el('div', { class: 'actions pen-row' }, penK, penR, U.el('span', { class: 'tiny grow', 'data-act': 'pen-note' }, U.tx('Red = words you looked up. No points off.', '빨강 = 찾아보고 쓴 말. 감점 없어요.')));
    function undo() { strokes.pop(); redraw(); changed(); }
    function clear() { strokes = []; photo = null; layout(); redraw(); changed(); }
    /* T093 크게 쓰기 = 화면 가득(폭 전체·높이 화면 70% 넘게) + 되돌리기·지우기·다 썼어요. 판(pad)을 통째로 옮겨 획·포인터 처리 그대로 */
    var bigSheet = null, holder = null;
    function bigOpen() {
      if (bigSheet) return;
      holder = U.el('div', { class: 'pad-holder' }); pad.parentNode.insertBefore(holder, pad);
      bigSheet = U.el('div', { class: 'pad-sheet', role: 'dialog', 'aria-label': U.tx('Write big', '크게 쓰기'), 'data-act': 'pad-sheet' },
        U.el('div', { class: 'pad-sheet-top' }, U.el('b', null, U.tx('Write big', '크게 쓰기')), U.el('span', { class: 'grow' }),
          U.btn(U.tx('Done', '다 썼어요'), 'primary sm', bigClose, { 'data-act': 'pad-big-done' })),
        pad,
        U.el('div', { class: 'actions pad-sheet-tools' },
          U.btn(U.tx('Undo', '되돌리기'), 'ghost sm', undo, { 'data-act': 'pad-big-undo' }),
          U.btn(U.tx('Clear', '지우기'), 'ghost sm', clear, { 'data-act': 'pad-big-clear' }),
          U.el('span', { class: 'grow' }),
          U.btn(U.tx('Done', '다 썼어요'), 'primary', bigClose, { 'data-act': 'pad-big-done2' })));
      document.body.appendChild(bigSheet); document.body.classList.add('pad-big-on');
      setTimeout(size, 0);
    }
    function bigClose() {
      if (!bigSheet) return;
      holder.parentNode.insertBefore(pad, holder); holder.remove(); bigSheet.remove(); bigSheet = null; holder = null;
      document.body.classList.remove('pad-big-on'); setTimeout(size, 0); changed();
    }
    var lineBtn = U.btn(U.tx('Line', '기준선'), 'ghost xs' + (lineOn ? ' on' : ''), function () {
      lineOn = !lineOn; U.store.set('hw_pad_line', lineOn ? 1 : 0); pad.classList.toggle('noline', !lineOn);
      lineBtn.classList.toggle('on', lineOn); lineBtn.setAttribute('aria-pressed', lineOn ? 'true' : 'false');
    }, { 'data-act': 'pad-line', 'aria-pressed': lineOn ? 'true' : 'false', 'aria-label': U.tx('Show or hide the guide line', '기준선 보이기·숨기기') });
    var tools = U.el('div', { class: 'actions pad-tools' },
      U.btn(U.tx('Write big', '크게 쓰기'), 'ghost xs', bigOpen, { 'data-act': 'pad-big' }),
      U.btn(U.tx('Undo', '되돌리기'), 'ghost xs', undo, { 'data-act': 'undo' }),
      U.btn(U.tx('Clear', '지우기'), 'ghost xs', clear, { 'data-act': 'clear' }),
      lineBtn,
      U.el('span', { class: 'grow' }),
      U.btn([U.icon('camera'), U.tx('Photo', '사진')], 'ghost xs', function () { U.camera().then(usePhoto); }, { 'data-act': 'photo', 'aria-label': U.tx('Take a photo of your paper', '종이 사진 찍기') }),   // T146zq 보조 단추 = 작은 한 줄
      U.btn([U.icon('image'), U.tx('File', '파일')], 'ghost xs', function () { file.value = ''; file.click(); }, { 'data-act': 'photo-pick', 'aria-label': U.tx('Choose a photo file', '사진 파일 고르기') }));
    wrap.appendChild(penRow); wrap.appendChild(pad); wrap.appendChild(paperBox); wrap.appendChild(photoBox); wrap.appendChild(tools); wrap.appendChild(file);
    if (opts.allowType) { wrap.appendChild(typeBox); wrap.appendChild(U.el('div', { class: 'row' }, U.el('span', { class: 'grow' }), switchBtn)); if (mode0 === 'type') setTimeout(function () { setTyping(true); }, 0); }
    layout();
    setTimeout(size, 0); window.addEventListener('resize', size);
    return {
      node: wrap, ready: ready, big: bigOpen, close: bigClose, _strokes: function () { return strokes; },   // _strokes = 시험용
      /** PNG(흰 바탕, 글씨 둘레만 잘라서) 또는 사진 → {b64, mime, mode} */
      export: function () {
        if (typing) return Promise.resolve({ typed: typeInp.value.trim(), mode: 'typed' });
        if (photo) return U.blobToB64(photo).then(function (b64) { return { b64: b64, mime: photo.type || 'image/jpeg', mode: 'photo' }; });
        var minX = 1e9, minY = 1e9, maxX = 0, maxY = 0;
        strokes.forEach(function (s) { s.forEach(function (p) { minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); }); });
        var pad2 = 16, w = Math.max(40, maxX - minX + pad2 * 2), h = Math.max(40, maxY - minY + pad2 * 2);
        var k = Math.min(2, 1400 / Math.max(w, h));   // T093 크게 써도 OCR 되게: 둘레만 자르고 긴 쪽 ≤ 1400px
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
        x.setTransform(k, 0, 0, k, (-minX + pad2) * k, (-minY + pad2) * k); x.lineCap = 'round'; x.lineJoin = 'round';
        strokes.forEach(function (s) { var path = s._path || (s._path = U.strokePath(s, true)); if (path) { x.fillStyle = s.c === RED ? RED : '#111'; x.fill(path); return; } x.strokeStyle = s.c === RED ? RED : '#111'; for (var i = 1; i < s.length; i++) { x.lineWidth = Math.max(s[i].w, 2 / k); x.beginPath(); x.moveTo(s[i - 1].x, s[i - 1].y); x.lineTo(s[i].x, s[i].y); x.stroke(); } });
        var url = c.toDataURL('image/png');
        return Promise.resolve({ b64: url.split(',')[1], mime: 'image/png', mode: 'canvas' });
      }
    };
  };

  /** T131b (학생 11/10 아이패드 '시골' 0점·'ㅇ유치원') 한글 칸 값 읽기 = 조합이 끝난 뒤 값 + 홀자모 정리.
   *  조합 중이면 칸을 놓게 해(blur) compositionend 를 기다림, 400ms 안에 안 오면 그때 값 */
  U.readKo = function (inp, cb) {
    function go() { var v = String(inp.value || ''); cb(window.Hangul && window.Hangul.cleanJamo ? window.Hangul.cleanJamo(v).trim() : v.trim()); }
    if (!inp || !inp._composing) return go();
    var done = false, fin = function () { if (done) return; done = true; go(); };
    inp._afterComp = fin; try { inp.blur(); } catch (e) { /* 그대로 */ }
    setTimeout(fin, 400);
  };
  /** 한글 입력 칸: 조합 중 Enter 무시 */
  U.textInput = function (opts) {
    var tag = opts.multi ? 'textarea' : 'input';
    var inp = U.el(tag, { class: 'text', type: opts.multi ? null : 'text', placeholder: opts.placeholder || '', lang: opts.lang || 'en', autocomplete: 'off', autocapitalize: 'sentences', spellcheck: opts.lang === 'en' ? 'true' : 'false', 'aria-label': opts.label || opts.placeholder });
    var composing = false;
    inp.addEventListener('compositionstart', function () { composing = true; inp._composing = true; });
    inp.addEventListener('compositionend', function () { composing = false; inp._composing = false; var w = inp._afterComp; inp._afterComp = null; opts.onChange && opts.onChange(inp.value); if (w) w(); });
    inp.addEventListener('input', function () { opts.onChange && opts.onChange(inp.value); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !opts.multi && !(composing || e.isComposing)) { e.preventDefault(); opts.onEnter && opts.onEnter(); } });
    if (opts.value) inp.value = opts.value;
    if (opts.lang === 'ko' && !opts.noAssist) U.attachKoAssist(inp);   // T146zh R49 노트북 한국어 타자
    return inp;
  };
  /* ---------- T146zh R49 노트북 한국어 타자 (11/03 선생님 학생: 폰엔 한글 자판이 있는데 노트북은 어려움) [기본안] ----------
     한국어 칸 아래 작은 줄(노트북·마우스 기기만): [한글 자판] [영어 글자로 쓰기 annyeong → 안녕] [이 컴퓨터에 한국어 자판 켜기].
     자판 = 두벌식(누른 자모를 바로 글자로 묶음, 켜 두면 실제 키보드 dkssud → 안녕 도 됨). 로마자 = 소리 나는 대로(했어요 = haesseoyo, 끊기 '-').
     처음 한 번 'Typing Korean on a computer?' 안내. 자판이 없으면 종이 사진·말하기로 답해도 된다는 줄. */
  var CJ = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', VJ = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', TJ = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  var VV = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
  var TT = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
  function isC(j) { return !!j && CJ.indexOf(j) >= 0; }
  function isV(j) { return !!j && VJ.indexOf(j) >= 0; }
  /** 자모 줄 → 한글 (두벌식 묶기: 받침 뒤에 모음이 오면 받침이 다음 글자로) */
  U.composeJamo = function (s) {
    var a = Array.from(s || ''), out = '', i = 0;
    while (i < a.length) {
      var c = a[i];
      if (isC(c) && isV(a[i + 1])) {
        var v = a[i + 1], n = i + 2, t = '';
        if (VV[v + (a[n] || '')]) { v = VV[v + a[n]]; n++; }
        if (isC(a[n]) && TJ.indexOf(a[n]) > 0 && !isV(a[n + 1])) {
          t = a[n]; n++;
          if (isC(a[n]) && TT[t + a[n]] && !isV(a[n + 1])) { t = TT[t + a[n]]; n++; }
        }
        out += String.fromCharCode(0xAC00 + (CJ.indexOf(c) * 21 + VJ.indexOf(v)) * 28 + (t ? TJ.indexOf(t) : 0));
        i = n;
      } else if (isV(c) && VV[c + (a[i + 1] || '')]) { out += VV[c + a[i + 1]]; i += 2; }
      else { out += c; i++; }
    }
    return out;
  };
  /** 로마자(소리 나는 대로) → 한글. annyeong → 안녕, haesseoyo → 했어요, yeongeo → 영어, '-' = 글자 끊기(han-geul → 한글) */
  var RV = [['yae', 'ㅒ'], ['wae', 'ㅙ'], ['yeo', 'ㅕ'], ['ae', 'ㅐ'], ['ya', 'ㅑ'], ['eo', 'ㅓ'], ['ye', 'ㅖ'], ['wa', 'ㅘ'], ['oe', 'ㅚ'], ['yo', 'ㅛ'], ['wo', 'ㅝ'], ['we', 'ㅞ'], ['wi', 'ㅟ'], ['yu', 'ㅠ'], ['eu', 'ㅡ'], ['ui', 'ㅢ'], ['a', 'ㅏ'], ['e', 'ㅔ'], ['o', 'ㅗ'], ['u', 'ㅜ'], ['i', 'ㅣ']];
  var RC = [['kk', 'ㄲ', 'ㄲ'], ['tt', 'ㄸ', 'ㄸ'], ['pp', 'ㅃ', 'ㅃ'], ['ss', 'ㅆ', 'ㅆ'], ['jj', 'ㅉ', 'ㅉ'], ['ch', 'ㅊ', 'ㅊ'], ['ng', 'ㅇ', 'ㅇ'], ['g', 'ㄱ', 'ㄱ'], ['k', 'ㅋ', 'ㄱ'], ['n', 'ㄴ', 'ㄴ'], ['d', 'ㄷ', 'ㄷ'], ['t', 'ㅌ', 'ㅅ'],
    ['r', 'ㄹ', 'ㄹ'], ['l', 'ㄹ', 'ㄹ'], ['m', 'ㅁ', 'ㅁ'], ['b', 'ㅂ', 'ㅂ'], ['p', 'ㅍ', 'ㅂ'], ['s', 'ㅅ', 'ㅅ'], ['j', 'ㅈ', 'ㅈ'], ['h', 'ㅎ', 'ㅎ']];
  function romanWord(w) {
    var tk = [], i = 0;
    while (i < w.length) {
      if (w[i] === '-' || w[i] === "'") { tk.push({ br: 1 }); i++; continue; }
      var hit = null;
      RV.some(function (x) { if (w.substr(i, x[0].length) === x[0]) { hit = { v: x[1], n: x[0].length }; return true; } return false; });
      if (!hit) RC.some(function (x) { if (w.substr(i, x[0].length) === x[0]) { hit = { c: x[1], t: x[2], r: x[0], n: x[0].length }; return true; } return false; });
      if (!hit) { tk.push({ raw: w[i] }); i++; continue; }
      tk.push(hit); i += hit.n;
    }
    var j = [], onset = false;
    tk.forEach(function (x, k) {
      var prev = tk[k - 1] || {}, next = tk[k + 1] || {};
      if (x.br || x.raw) { if (x.raw) j.push(x.raw); onset = false; return; }
      if (x.v) { if (!onset) j.push('ㅇ'); j.push(x.v); onset = false; return; }
      var coda = !!prev.v && (!next.v || x.r === 'ng' || x.r === 'ss');   // 모음 뒤 + (뒤가 모음 아님 · ng·ss 는 받침으로: 영어·했어요)
      j.push(coda ? x.t : x.c); onset = !coda;
    });
    return U.composeJamo(j.join(''));
  }
  U.romanToHangul = function (s) { return String(s || '').replace(/[a-zA-Z'\-]+/g, function (w) { return romanWord(w.toLowerCase()); }); };
  U.isLaptop = function () { return /[?&#]kb=1/.test(location.search + location.hash) || (!!window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth > 480); };   // T125 폰 폭이면 노트북 도움 줄 없음(R49)
  var KB = [['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'], ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'], ['ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ']];
  var KB_SH = { 'ㅂ': 'ㅃ', 'ㅈ': 'ㅉ', 'ㄷ': 'ㄸ', 'ㄱ': 'ㄲ', 'ㅅ': 'ㅆ', 'ㅐ': 'ㅒ', 'ㅔ': 'ㅖ' };
  var QW = 'qwertyuiopasdfghjklzxcvbnm', QJ = 'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅁㄴㅇㄹㅎㅗㅓㅏㅣㅋㅌㅊㅍㅠㅜㅡ';
  /** 한국어 칸 아래 도움 줄. inp = input/textarea → node (휴대폰·터치 기기면 null) */
  U.koAssist = function (inp) {
    if (!inp || !U.isLaptop()) return null;
    var wrap = U.el('div', { class: 'koa', 'data-act': 'ko-assist' }), panel = U.el('div', { class: 'koa-panel hidden' });
    var buf = [], base = null, shift = false, kbOn = false, cur = '';
    function fire() { inp.dispatchEvent(new Event('input', { bubbles: true })); }
    function put() { inp.value = base + U.composeJamo(buf.join('')); fire(); }
    function key(j) { if (base === null) { base = inp.value; buf = []; } buf.push(j); put(); }
    function back() { if (base !== null && buf.length) { buf.pop(); put(); } else { inp.value = inp.value.slice(0, -1); fire(); } }
    function commit() { base = null; buf = []; }
    function keep(e) { e.preventDefault(); }   // 자판 단추를 눌러도 칸 초점이 그대로
    inp.addEventListener('mousedown', commit);
    inp.addEventListener('input', function (e) { if (e.isTrusted) commit(); });   // 직접 지우거나 붙여 넣으면 묶던 글자 끝
    inp.addEventListener('keydown', function (e) {   // 자판을 켜면 실제 키보드도 두벌식 (dkssud → 안녕)
      if (!kbOn || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      var k = String(e.key || ''), ix = k.length === 1 ? QW.indexOf(k.toLowerCase()) : -1;
      if (ix >= 0) { e.preventDefault(); var j = QJ[ix]; if (e.shiftKey && KB_SH[j]) j = KB_SH[j]; key(j); }
      else if (k === 'Backspace' && base !== null && buf.length && inp.selectionStart === inp.selectionEnd) { e.preventDefault(); back(); }
      else if (k.length === 1 || k === 'Enter' || k.indexOf('Arrow') === 0) commit();
    });
    function kb() {
      var box = U.el('div', { class: 'koa-kb', role: 'group', 'aria-label': U.tx('Korean keyboard', '한글 자판') });
      function redraw() { panel.innerHTML = ''; panel.appendChild(kb()); }
      KB.forEach(function (row, r) {
        var rw = U.el('div', { class: 'koa-row' });
        if (r === 2) rw.appendChild(U.el('button', { type: 'button', class: 'koa-k wide' + (shift ? ' on' : ''), 'data-act': 'kb-shift', 'aria-pressed': String(shift), 'aria-label': 'Shift (ㄲ ㄸ ㅃ ㅆ ㅉ ㅒ ㅖ)', onmousedown: keep, onclick: function () { shift = !shift; redraw(); } }, '⇧'));
        row.forEach(function (j0) {
          var jj = shift && KB_SH[j0] ? KB_SH[j0] : j0;
          rw.appendChild(U.el('button', { type: 'button', class: 'koa-k', lang: 'ko', 'data-k': jj, onmousedown: keep, onclick: function () { key(jj); if (shift) { shift = false; redraw(); } } }, jj));
        });
        if (r === 2) rw.appendChild(U.el('button', { type: 'button', class: 'koa-k wide', 'data-act': 'kb-back', 'aria-label': U.tx('Delete', '지우기'), onmousedown: keep, onclick: back }, '⌫'));
        box.appendChild(rw);
      });
      box.appendChild(U.el('div', { class: 'koa-row' }, U.el('button', { type: 'button', class: 'koa-k space', 'data-act': 'kb-space', onmousedown: keep, onclick: function () { commit(); inp.value += ' '; fire(); } }, U.tx('space', '띄어쓰기'))));
      box.appendChild(U.el('div', { class: 'tiny' }, U.tx('While this is open, your computer keys type Korean too (dkssud → 안녕).', '이 자판을 켜 두면 컴퓨터 키보드로도 한글이 나와요 (dkssud → 안녕).')));
      return box;
    }
    function roman() {
      var rIn = U.el('input', { class: 'text', type: 'text', lang: 'en', 'data-act': 'roman-in', placeholder: 'annyeonghaseyo', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': U.tx('Type Korean with English letters', '영어 글자로 한국어 쓰기') });
      var out = U.el('div', { class: 'koa-out grow', lang: 'ko', 'data-act': 'roman-out', 'aria-live': 'polite' });
      var add = U.btn(U.tx('Add', '넣기'), 'primary xs', function () {
        if (!out.textContent) return;
        commit(); inp.value = (inp.value && !/\s$/.test(inp.value) ? inp.value + ' ' : inp.value) + out.textContent; fire();
        rIn.value = ''; out.textContent = ''; rIn.focus();
      }, { 'data-act': 'roman-add' });
      rIn.addEventListener('input', function () { out.textContent = U.romanToHangul(rIn.value); });
      rIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); add.click(); } });
      return U.el('div', { class: 'koa-roman' }, rIn, U.el('div', { class: 'row', style: { gap: '8px', marginTop: '6px' } }, out, add),
        U.el('div', { class: 'tiny' }, U.tx('Spelled by sound, so check it before you send. Use - to split: chin-gu → 친구.', '소리 나는 대로 바꿔요. 보내기 전에 맞춤법을 봐 주세요. 끊을 곳은 - (chin-gu → 친구).')));
    }
    function setup() {
      return U.el('div', { class: 'koa-setup small', 'data-act': 'kb-setup', lang: 'en' },
        U.el('p', {}, U.el('b', {}, 'Windows: '), 'Settings → Time & language → Language & region → Add a language → Korean. Switch with the 한/영 key or Windows + Space.'),
        U.el('p', {}, U.el('b', {}, 'Mac: '), 'System Settings → Keyboard → Text Input → Edit → + → Korean → 2-Set Korean. Switch with Control + Space.'),
        U.el('p', {}, U.el('b', {}, 'Chromebook: '), 'Settings → Device → Keyboard and inputs → Input → Add input methods → Korean.'),
        U.el('p', { class: 'tiny' }, U.tx('No Korean keyboard? Write on paper and send a photo, or say your answer. Both count.', '한글 자판이 없으면 종이에 써서 사진을 보내거나 말로 답해도 돼요.')));
    }
    var bar = U.el('div', { class: 'koa-bar' });
    function open(which) {
      cur = cur === which ? '' : which; kbOn = cur === 'kb'; commit();
      panel.innerHTML = ''; panel.classList.toggle('hidden', !cur);
      if (cur === 'kb') { panel.appendChild(kb()); inp.focus({ preventScroll: true }); }
      else if (cur === 'roman') { panel.appendChild(roman()); setTimeout(function () { var r = panel.querySelector('[data-act="roman-in"]'); if (r) r.focus({ preventScroll: true }); }, 0); }
      else if (cur === 'setup') panel.appendChild(setup());
      [].forEach.call(bar.querySelectorAll('[data-w]'), function (b) { var on = b.getAttribute('data-w') === cur; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    }
    [['kb', 'kb-open', 'Korean keyboard', '한글 자판'], ['roman', 'roman-open', 'Type with English letters', '영어 글자로 쓰기'], ['setup', 'kb-help', 'Korean keyboard on this computer?', '이 컴퓨터에 한국어 자판 켜기']].forEach(function (x) {
      if (x[0] === 'setup' && (U.hasTouch() || window.innerWidth <= 480)) return;   // T125 폰에선 이 안내 없음
      bar.appendChild(U.el('button', { type: 'button', class: 'linkbtn', 'data-w': x[0], 'data-act': x[1], 'aria-pressed': 'false', onclick: function () { open(x[0]); } }, U.tx(x[2], x[3])));
    });
    if (!U.store.get('hw_kb_seen', false)) {   // 처음 한 번 안내
      U.store.set('hw_kb_seen', true);
      wrap.appendChild(U.el('div', { class: 'koa-first small', 'data-act': 'kb-first' }, U.tx('Typing Korean on a computer? Use the Korean keyboard, type with English letters (annyeong → 안녕), or turn on Korean on this computer.', '컴퓨터에서 한국어를 쓰나요? 한글 자판, 영어 글자로 쓰기(annyeong → 안녕), 또는 이 컴퓨터에 한국어 자판 켜기를 쓰세요.')));
    }
    wrap.appendChild(bar); wrap.appendChild(panel);
    return wrap;
  };
  /** 한국어 칸이 화면 틀에 붙으면 아래에 도움 줄을 붙임 (U.textInput lang ko · 손글씨 판 타자 칸)
      T146zn: 칸이 가로 줄([칸][마이크]·[칸][Check]) 안에 있으면 그 줄 '다음'에 넣는다(줄 가운데 끼우지 않음). */
  function rowLike(p) {
    if (!p || p.nodeType !== 1 || p === document.body) return false;
    if (/(^|\s)(row|ans-row|card-in|actions)(\s|$)/.test(p.className || '')) return true;
    if (!p.isConnected || !window.getComputedStyle) return false;
    var cs = getComputedStyle(p), d = cs.display;
    if (/flex/.test(d)) return !/column/.test(cs.flexDirection);
    if (/grid/.test(d)) return String(cs.gridTemplateColumns || '').trim().split(/\s+/).length > 1;
    return false;
  }
  U.attachKoAssist = function (inp, after) {
    var tries = 0;
    (function go() {
      var at = after || inp; if (inp._koa) return;
      if (!at.isConnected && tries++ < 20) { setTimeout(go, 50); return; }   // 화면 틀에 붙은 뒤에 줄 모양을 봄
      var par = at.parentNode; if (!par) return;
      while (rowLike(par) && par.parentNode) { at = par; par = par.parentNode; }
      var n = U.koAssist(inp); if (!n) return; inp._koa = n;
      par.insertBefore(n, at.nextSibling);
    })();
  };
  U.diffNode = function (answer, target) {
    var d = window.Hangul.diff(answer || '', target || '');
    return U.el('span', { class: 'diff', lang: 'ko' }, d.map(function (x) { return U.el('span', { class: x.op === 'same' ? '' : x.op }, x.ch); }));
  };
  U.stars = function (n) { return U.el('span', { class: 'stars', 'aria-label': n + ' / 5' }, '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n)); };
  // T131b ① iOS 홈 화면 바로가기 = Safari 저장소와 따로라 기억한 키가 안 보임 → 키 있는 주소가 바로가기 주소가 되게
  // (manifest 링크를 빼면 iOS는 지금 주소로 바로가기를 만듦 · 주소에 ?k= 다시 넣음). 미리 보기·다른 기기는 그대로.
  U.IOS = /iP(hone|ad|od)/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // 12/10 S027(12/02 '아이콘이 안 열리고 링크를 누르라고 나옴'): Mac 사파리 'Dock에 추가' 앱도 사파리와 저장소가 따로이고 manifest 시작 주소(?app=1)엔 열쇠가 없음 → iOS 처럼
  U.MACSAF = !U.IOS && /Macintosh/.test(navigator.userAgent || '') && /Safari\//.test(navigator.userAgent || '') && !/Chrome|Chromium|CriOS|Edg|Firefox|FxiOS|OPR/.test(navigator.userAgent || '');
  U.keepKey = function (k) {
    if (!k || U.PREVIEW || !(U.IOS || U.MACSAF)) return;
    var m = document.querySelector('link[rel="manifest"]'); if (m) m.parentNode.removeChild(m);
    if (!/[?&]k=/.test(location.search)) { try { var u = new URL(location.href); u.searchParams.set('k', k); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) { /* 옛 브라우저 */ } }
  };
  /** 12/10 붙여 넣은 글에서 학생 열쇠: 링크(…?k=…) 또는 열쇠만. 아니면 null */
  U.keyFromText = function (s) {
    s = String(s || '').trim(); if (!s) return null;
    var m = /[?&#]k=([^&#\s]+)/.exec(s);
    if (m) { try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }
    return /^k-[A-Za-z0-9_-]{6,}$/.test(s) ? s : null;
  };
  /** 12/10 'Link needed' 화면의 붙여 넣기 칸: 아이콘 앱(저장소가 따로)에서 링크를 한 번 붙여 넣으면 그 앱에 열쇠가 남아 다음부터 아이콘만으로 열림.
   *  page = 'student.html' | 'me.html', btnClass = 그 화면 단추 모양 */
  U.keyPasteBox = function (page, btnClass) {
    var f = document.createElement('form'); f.setAttribute('data-act', 'key-paste'); f.noValidate = true;
    f.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:100%;max-width:340px;margin-top:8px';
    f.innerHTML = '<p class="small" style="margin:0">Opened from a home screen or desktop icon? Paste the homework link here once. After that, the icon opens by itself.</p>' +
      '<input type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste your link" aria-label="Paste your homework link" style="font:inherit;padding:12px;border:1px solid var(--line,#ccc);border-radius:10px;width:100%;box-sizing:border-box">' +
      '<button type="submit" class="' + (btnClass || 'btn primary') + '">Open</button>' +
      '<p class="small" data-act="key-paste-bad" role="alert" hidden style="margin:0;color:var(--bad,#b3261e)">That does not look like your homework link. Please copy the whole link Dongjae sent you.</p>';
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var k = U.keyFromText(f.querySelector('input').value), bad = f.querySelector('[data-act="key-paste-bad"]');
      if (!k) { bad.hidden = false; return; }
      bad.hidden = true;
      location.replace(page + '?k=' + encodeURIComponent(k));   // 그 화면이 열쇠를 이 앱 저장소에 60일 기억(쓸 때마다 연장)
    });
    return f;
  };
  // T131b ② 옛 탭 = 오래 숨었다 돌아오면 새 판 확인, 새 판이 들어오면(돌아온 뒤 20초 안) 한 번 다시 읽음. 답은 Outbox(폰 저장)에 남음.
  (function () {
    if (!('serviceWorker' in navigator) || /teacher/.test(location.pathname)) return;
    var hid = 0, back = 0, fresh = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { fresh = true; if (back && Date.now() - back < 20000 && !U._reloaded) { U._reloaded = 1; location.reload(); } });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { hid = Date.now(); return; }
      if (!hid || Date.now() - hid < 30 * 60000) return;
      back = Date.now();
      if (fresh && !U._reloaded) { U._reloaded = 1; location.reload(); return; }
      navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update().catch(function () {}); }).catch(function () {});
    });
  })();
  /* T125b 두 번 클릭 막기(선생님 11/10: 마우스가 두 번 눌리면 바로 넘어감). 학생 화면(html.sx)의 넘기기·답 정하기 단추(.btn·.opt)는
     눌린 뒤 0.5초 다시 안 눌림 + 그 0.5초 사이 새로 그려진 단추도 그려진 뒤 0.5초 무시(앞 누름이 1.5초 안일 때만 — 저절로 다시 그린 화면은 안 막음).
     Enter → .click() 도 같은 길. 녹음·자판·소리·속도·힌트 단추는 빼고 막음 */
  U.TAP_GAP = 500;
  (function () {
    var last = 0, born = typeof WeakMap === 'function' ? new WeakMap() : null;
    var SKIP = /^(rec|stop|rerec|say|hint|kb-|roman|play|speed|rate|pause|sound|audio|mic)/;
    function guarded(b) {
      if (!b || !document.documentElement.classList.contains('sx')) return false;
      if (b.closest('.recbox, .koa-row, .koa-k, .rate-pill, .pl-track, .hand-pad, [data-noguard]') || b.querySelector('.pl-ico')) return false;
      var a = b.getAttribute('data-act') || '';
      return !SKIP.test(a);
    }
    function bornAt(n) { for (; n && born; n = n.parentNode) { var v = born.get(n); if (v) return v; } return 0; }
    if (born && typeof MutationObserver === 'function') new MutationObserver(function (ms) {
      var now = Date.now(); if (now - last > 1500) return;
      ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) born.set(n, now); }); });
    }).observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button.btn, button.opt, a.btn') : null;
      if (!guarded(b)) return;
      var now = Date.now(), bt = bornAt(b);
      if (now - last < U.TAP_GAP || (bt && now - bt < U.TAP_GAP)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      last = now;
    }, true);
  })();
  window.UI = U;
})();
