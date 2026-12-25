/* ui.js — 학생·선생님 화면이 같이 쓰는 것: DOM 도우미, 서버 호출(+오프라인 대기열), 국기.
   녹음·손글씨·카드 노트·로마자 붙이기는 ui-draw.js (문항을 열 때). */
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
  /** 12/24 화면 줄인 판 스위치 (config.js CLEAN). 꺼짐 = 옛 화면 그대로 */
  U.CLEAN = !!(window.HW_CONFIG && window.HW_CONFIG.CLEAN);
  var ICONS = {
    keyboard: 'M3 7h18v11H3zM7 11h.01M10.5 11h.01M14 11h.01M17 11h.01M8 14.5h8',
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
  /* 12/25 (선생님 11:04) 단어 카드에 해요체(타다 / 타요)와 발음 [익따]를 함께 보일지: 설정에서 하나씩 끄고 켬. 처음 값은 둘 다 켜짐(플래시카드 앱과 같은 이름·같은 처음 값).
     보이는 것만 바뀜 — 채점은 언제나 두 꼴이 모두 맞음(U.cardTargets) */
  U.showYo = function () { return U.PREVIEW ? U.PV.showYo !== false : U.store.get('hw_show_yo', true) !== false; };
  U.setShowYo = function (v) { if (U.PREVIEW) U.PV.showYo = !!v; else U.store.set('hw_show_yo', !!v); };
  U.showPron = function () { return U.PREVIEW ? U.PV.showPron !== false : U.store.get('hw_show_pron', true) !== false; };
  U.setShowPron = function (v) { if (U.PREVIEW) U.PV.showPron = !!v; else U.store.set('hw_show_pron', !!v); };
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
      var earlySnap = window.HW_EARLY_SNAP;
      if (earlySnap && earlySnap.key === k && Date.now() - (earlySnap.at || 0) < 60000) {
        try { window.HW_EARLY_SNAP = null; } catch (e0) { /* 무시 */ }
        var adopted = Promise.resolve(earlySnap.obj != null ? earlySnap.obj : earlySnap.p).then(function (o) {
          if (!o || typeof o !== 'object' || !(Date.now() - made(o) < MAX_AGE && made(o) - Date.now() < 864e5)) return null;
          S.keepNext(k, o); return o;
        }, function () { return null; });
        try { localStorage.setItem(S.stampName(k), String(Date.now())); } catch (e1) { /* 무시 */ }
        return (mem[k] = adopted);
      }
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
    /** 머리 스크립트가 이미 풀어 둔 오늘 값. 파일 나이·그 학생 시간대 오늘이 아니면 null (어제 과제를 오늘로 그리지 않음) */
    S.pack = function (k) {
      var earlySnap = window.HW_EARLY_SNAP;
      if (!earlySnap || earlySnap.key !== k || !earlySnap.obj) return null;
      var o = earlySnap.obj, t = made(o);
      if (!(Date.now() - t < MAX_AGE && t - Date.now() < 864e5)) return null;
      if (!o.today || !o.today.day || !o.today.student) return null;
      var c = { v: o.ver || o.today.ver || null, at: t, d: o.today, snap: 1 };
      return U.dayCache.usable(c) ? c : null;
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
  /* 12/18 녹음·손글씨가 든 답은 IndexedDB 에도 둠. 전: 답 줄(hw2_outbox_*)이 localStorage(약 5MB)에만 있어 녹음 하나가 0.8MB 씩 썼고,
   * 칸이 차면 녹음을 뺀 줄로 덮어써 앞서 저장된 녹음까지 지웠음(대기열이 모두 녹음이면 [] 을 씀).
   * DB 'kwd-hw-keep' · 칸 'q' · 이름 '<줄 이름>|<client_id>' → { k 줄 이름, cid, at, item: { action, payload(소리·사진 그대로), at } }
   * localStorage 의 이름·꼴은 그대로(더하기만): 옛 줄에 통째로 든 녹음은 열 때 여기로 옮기고, 옮긴 것이 확인된 답만 줄에서 뺌.
   * IndexedDB 를 못 쓰는 기기(열기 실패·사생활 보호 창)는 던지지 않고 false/null → 전처럼 localStorage 만 씀 */
  U.keep = (function () {
    var dbp = null;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise(function (res) {
        try {
          if (!window.indexedDB) return res(null);
          var rq = window.indexedDB.open('kwd-hw-keep', 1);
          rq.onupgradeneeded = function () { try { rq.result.createObjectStore('q'); } catch (e) { /* 이미 있음 */ } };
          rq.onsuccess = function () { var db = rq.result; db.onversionchange = function () { try { db.close(); } catch (e) { /* 무시 */ } dbp = null; }; db.onclose = function () { dbp = null; }; res(db); };
          rq.onerror = function () { res(null); };
          rq.onblocked = function () { res(null); };
          setTimeout(function () { res(null); }, 4000);   // 열기가 끝나지 않는 기기(옛 iOS)에서 답 줄이 기다리지 않게
        } catch (e) { res(null); }
      }).then(function (db) { if (!db) dbp = null; return db; });
      return dbp;
    }
    function tx(mode, fn) {
      return open().then(function (db) {
        if (!db) return null;
        return new Promise(function (res) {
          try {
            var t = db.transaction('q', mode), rq = fn(t.objectStore('q'));
            t.oncomplete = function () { res({ v: rq && rq.result }); };   // 쓰기는 거래가 끝나야(디스크에 감) 된 것으로 봄
            t.onerror = function () { res(null); };
            t.onabort = function () { res(null); };
          } catch (e) { res(null); }
        });
      }).catch(function () { return null; });
    }
    return {
      put: function (k, cid, rec) { return tx('readwrite', function (st) { return st.put(rec, k + '|' + cid); }).then(function (r) { return !!r; }); },
      del: function (k, cid) { return tx('readwrite', function (st) { return st.delete(k + '|' + cid); }).then(function (r) { return !!r; }); },
      /** 이 줄의 것 모두. 못 읽으면 null (빈 것 [] 과 다름) */
      all: function (k) { return tx('readonly', function (st) { return st.getAll(window.IDBKeyRange.bound(k + '|', k + '|\uffff')); }).then(function (r) { return r ? (r.v || []) : null; }); }
    };
  })();
  /* 12/18 Background Sync (되는 브라우저만 = 안드로이드 크롬 등): 앱을 닫아도 못 보낸 답을 서비스 워커(sw.js)가 보냄.
   * 서비스 워커는 localStorage 를 못 읽음 → 보낼 답의 사본(계획)을 IndexedDB 'kwd-hw-sync' 에 둠. 원본은 그대로 localStorage 줄(이름·꼴 그대로).
   *  · 칸 'plan' 이름 '<줄 이름>' → { k, api, tz, at, items: [{ cid, action, payload } | { cid, ref: 1 } (몸은 kwd-hw-keep 에) | { cid, wait: 1 } (서비스 워커는 여기서 멈춤)] } — 쓰는 쪽은 화면뿐
   *  · 칸 'done' 이름 '<줄 이름>|<client_id>' → { k, cid, at } = 서비스 워커가 보내 서버가 받은 답 — 쓰는 쪽은 서비스 워커뿐, 화면이 줄에서 뺀 뒤 지움
   * 화면과 서비스 워커는 같은 자물쇠(Web Locks 'kwd-outbox|<줄 이름>')를 잡은 쪽만 보냄 → 같은 답이 두 번 나가지 않음 (그래도 겹치면 서버가 client_id 로 한 번만 저장)
   * 서비스 워커가 혼자 보내는 것은 student.step 뿐 (서버가 client_id 로 한 번만 저장하는 것). 다른 것(문항 넘기기·다시 하기)은 순서를 지켜 그 앞에서 멈추고 화면이 열리면 보냄.
   * 안 되는 브라우저(iOS 사파리·파이어폭스)·미리 보기: 아무것도 쓰지 않고 예전 길 그대로 (온라인·화면 복귀 때 바로 보냄) */
  U.BG_TAG = 'kwd-outbox';
  U.BG_LOCK_WAIT = 200000;   // 자물쇠를 이만큼 기다려도 안 오면 그냥 보냄 (학생 보내기 상한 180초보다 김)
  U.bgCan = function () {
    try {
      return !!(window.isSecureContext !== false && 'serviceWorker' in navigator && window.SyncManager && window.indexedDB && window.IDBKeyRange
        && navigator.locks && navigator.locks.request && !(window.DemoApi && window.DemoApi.enabled()));
    } catch (e) { return false; }
  };
  U.bgq = (function () {
    var dbp = null, offTill = 0;   // 열기가 안 되는 기기: 1분 동안 다시 열어 보지 않음 (보낼 때마다 기다리지 않게)
    function open() {
      if (dbp) return dbp;
      if (Date.now() < offTill) return Promise.resolve(null);
      dbp = new Promise(function (res) {
        try {
          var rq = window.indexedDB.open('kwd-hw-sync', 1);
          rq.onupgradeneeded = function () { ['plan', 'done'].forEach(function (n) { try { rq.result.createObjectStore(n); } catch (e) { /* 이미 있음 */ } }); };
          rq.onsuccess = function () { var db = rq.result; db.onversionchange = function () { try { db.close(); } catch (e) { /* 무시 */ } dbp = null; }; db.onclose = function () { dbp = null; }; res(db); };
          rq.onerror = function () { res(null); };
          rq.onblocked = function () { res(null); };
          setTimeout(function () { res(null); }, 4000);
        } catch (e) { res(null); }
      }).then(function (db) { if (!db) { dbp = null; offTill = Date.now() + 60000; } return db; });
      return dbp;
    }
    function tx(store, mode, fn) {
      return open().then(function (db) {
        if (!db) return null;
        return new Promise(function (res) {
          try {
            var t = db.transaction(store, mode), rq = fn(t.objectStore(store));
            t.oncomplete = function () { res({ v: rq && rq.result }); };
            t.onerror = function () { res(null); };
            t.onabort = function () { res(null); };
          } catch (e) { res(null); }
        });
      }).catch(function () { return null; });
    }
    return {
      /** 계획 쓰기 (rec 가 없으면 지움) */
      plan: function (k, rec) { return tx('plan', 'readwrite', function (st) { return rec ? st.put(rec, k) : st.delete(k); }).then(function (r) { return !!r; }); },
      /** 서비스 워커가 보낸 답의 client_id 들 (못 읽으면 []) */
      done: function (k) {
        return tx('done', 'readonly', function (st) { return st.getAllKeys(window.IDBKeyRange.bound(k + '|', k + '|\uffff')); })
          .then(function (r) { return ((r && r.v) || []).map(function (x) { return String(x).slice(k.length + 1); }); });
      },
      clear: function (k, cids) {
        if (!cids || !cids.length) return Promise.resolve(true);
        return tx('done', 'readwrite', function (st) { cids.forEach(function (c) { st.delete(k + '|' + c); }); return null; }).then(function (r) { return !!r; });
      }
    };
  })();
  U.hasMedia = function (it) { var p = it && it.payload; return !!(p && (p.media || p.media2)); };
  /* 12/17 선생님 미리 보기(#preview)를 학생 기기에서 열면 못 보낸 답이 지워졌음: 15초 타이머·온라인·화면 복귀가 미리 보기에서도 보내기를 불렀고,
   * '미리 보기 — 저장 안 함' 거절을 서버 거절로 보고 줄에서 뺀 뒤 실패 줄에도 안 남김.
   * → 미리 보기의 Outbox 는 이 기기의 답 줄(hw2_outbox_* 전부)을 읽지도 쓰지도 않고, 타이머·보내기도 없음(this.ro). 답 줄은 다음에 학생 화면으로 열 때 그대로 나감 */
  U.Outbox = function (name) {
    this.key = 'hw2_outbox_' + name; this.busy = false; this.wait = 2000; this.listeners = [];
    this.ro = !!U.PREVIEW;
    this.bg = !this.ro && U.bgCan(); this.lockName = 'kwd-outbox|' + this.key; this.mirrorP = null;   // 12/18 Background Sync 를 쓰는 브라우저인가
    this.lostKey = this.key + '_unsaved'; this.metaKey = this.lostKey + '_meta'; this.failKey = this.key + '_failed';
    this.ver = null; this.next = 0;
    this.kept = {}; this.keeping = {}; this.keepFail = {}; this.lsItems = [];   // 12/18 IndexedDB 에 든 답(client_id) · 넣는 중 · 못 넣음 · 지금 localStorage 줄에 든 답
    if (this.ro) { this.mem = []; this.lost = []; this.failed = []; this.meta = {}; this.swTalk(); return; }
    this.mem = U.store.get(this.key, []);
    this.lsItems = this.mem.slice();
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
    // 12/18 화면으로 돌아오면(앱을 다시 봄 · 뒤로 가기로 되살아남) 기다리는 시간(2~60초)을 무시하고 바로 한 번 보냄 (전: 기다리는 시간이 남았으면 15초 타이머까지 기다림).
    //  화면을 떠날 때 못 보낸 답이 있으면 Background Sync 에 맡김(되는 브라우저만) → 앱을 닫아도 서비스 워커가 보냄
    var back = function () { if (document.hidden) self.bgReg(); else self.flush(); };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('pageshow', function (e) { if (e.persisted) back(); });
    window.addEventListener('pagehide', function () { self.bgReg(); });
    this.swTalk();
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
    window.addEventListener('beforeunload', function (e) { if (self.mem.length && !self.ro) { e.preventDefault(); e.returnValue = ''; } });
    this.hydrate();   // 12/18 IndexedDB 에 간직한 녹음·손글씨 답을 줄에 붙임 (끝나면 보냄)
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
    if (this.ro) return this.emit();   // 12/17 미리 보기: 답 줄을 쓰지 않음
    // 12/18 IndexedDB 에 든 것이 확인된 답(kept: 녹음·손글씨 답, 그리고 줄에 못 들어간 글 답)은 localStorage 줄에 넣지 않음(칸을 안 씀). 아직 확인 전이면 전처럼 줄에도 넣어 봄.
    //  칸이 모자라면: ① 지금 IndexedDB 로 넣는 중인 새 녹음만 빼고 ② 화면 저장본을 비우고 전부 ③ 줄에 들어간 적 없는 새 녹음만 빼고.
    //  어느 것도 안 되면 줄을 덮어쓰지 않음 — 이미 줄에 있던 답은 어떤 경우에도 빼지 않음 (전: 녹음을 모두 뺀 줄로 덮어써 앞서 저장된 녹음까지 지움)
    var self = this, prev = this.lsItems || [];
    var cidOf = function (it) { return (it && it.payload && it.payload.client_id) || ''; };
    var was = function (it) { return prev.indexOf(it) >= 0; };
    var inIdb = function (it) { var c = cidOf(it); return !!(c && self.kept[c]); };
    var moving = function (it) { var c = cidOf(it); return U.hasMedia(it) && !was(it) && !!(c && self.keeping[c]); };
    var put = function (arr) { if (!U.store.set(self.key, arr)) return false; self.lsItems = arr.slice(); return true; };
    var ls = this.mem.filter(function (it) { return !inIdb(it); });
    var ok = put(ls);
    if (!ok && ls.some(moving)) ok = put(ls.filter(function (it) { return !moving(it); }));
    if (!ok) ok = U.freeStore(function () { return put(ls); });
    if (!ok) ok = put(ls.filter(function (it) { return !U.hasMedia(it) || was(it); }));
    U.store.set(this.failKey, this.failed);
    this.saveLost();
    // IndexedDB 에 든 답 가운데 보낼 줄·실패 줄 어디에도 없는 것(보냄·서버에 이미 있음·'저장 못 한 답'으로 옮김)은 지움
    var live = {};
    this.mem.concat(this.failed).forEach(function (it) { var c = cidOf(it); if (c) live[c] = 1; });
    Object.keys(this.kept).forEach(function (c) { if (!live[c]) { delete self.kept[c]; U.keep.del(self.key, c); } });
    // 이 기기 어디에도 못 둔 답(줄에도 IndexedDB 에도 없음, 넣는 중 아님) → 서버 기록 한 번
    var held = this.lsItems || [];
    var bare = this.mem.filter(function (it) { var c = cidOf(it); return held.indexOf(it) < 0 && !inIdb(it) && !(c && self.keeping[c]); });
    bare.forEach(function (it) { self.keepItem(it, true); });   // 줄에 못 들어간 글 답도 IndexedDB 에 (끝나면 save 가 다시 불림)
    bare = bare.filter(function (it) { var c = cidOf(it); return !(c && self.keeping[c]); });
    this.mirror();   // 12/18 서비스 워커가 읽을 사본
    if (bare.length && !this._storeWarned) { this._storeWarned = 1; U.clientLog(bare[0].payload.key, 'store_fail', { n: bare.length, err: 'not kept ' + bare.length + ' of ' + this.mem.length + (this.idbOff ? ' · no idb' : '') }); }
    this.emit();
  };
  /** 12/18 녹음·손글씨가 든 답을 IndexedDB 에 넣음(any = 글 답도: localStorage 줄에 못 들어갔을 때). 다 들어간 것이 확인되면(kept) 다음 save 가 localStorage 줄에서 뺌. 못 넣으면 줄에 그대로 둠 */
  U.Outbox.prototype.keepItem = function (item, any) {
    var self = this, p = (item && item.payload) || {}, c = p.client_id;
    if (this.ro || !c || (!any && !U.hasMedia(item)) || this.kept[c] || this.keeping[c] || this.keepFail[c]) return;
    this.keeping[c] = 1;
    U.keep.put(this.key, c, { k: this.key, cid: c, at: item.at || Date.now(), item: { action: item.action, payload: p, at: item.at || null } }).then(function (ok) {
      delete self.keeping[c];
      if (ok) self.kept[c] = 1; else self.keepFail[c] = 1;
      self.save();
    });
  };
  /** 12/18 열 때 한 번: IndexedDB 에 간직한 답을 보낼 줄에 붙이고(localStorage 줄에 못 들어간 녹음 포함), 옛 줄에 통째로 든 녹음을 IndexedDB 로 옮김.
   *  같은 client_id 가 줄·실패 줄에 이미 있으면 다시 넣지 않음. 보낸 뒤 지우기 전에 닫혀 남은 것은 다시 나가도 서버가 client_id 로 한 번만 받음 */
  U.Outbox.prototype.hydrate = function () {
    var self = this;
    if (this.ro) return Promise.resolve();
    var cidOf = function (it) { return (it && it.payload && it.payload.client_id) || ''; };
    return U.keep.all(this.key).then(function (recs) {
      if (!recs) self.idbOff = 1;
      var here = {}, gone = {}, add = [];
      self.mem.concat(self.failed).forEach(function (it) { var c = cidOf(it); if (c) here[c] = 1; });
      self.lost.forEach(function (it) { var c = cidOf(it); if (c) gone[c] = 1; });
      (recs || []).forEach(function (r) {
        var it = r && r.item, c = r && r.cid;
        if (!c || !it || !it.payload || !it.action) return;
        if (here[c]) { self.kept[c] = 1; return; }            // 줄에도 있음 → 다음 save 가 줄에서 뺌
        if (gone[c]) { U.keep.del(self.key, c); return; }     // 이미 '저장 못 한 답'으로 옮겨진 것
        here[c] = 1; self.kept[c] = 1;
        add.push({ action: it.action, payload: it.payload, tries: 0, at: it.at || r.at || Date.now() });
      });
      if (add.length) self.mem = self.mem.concat(add).sort(function (a, b) { return (a.at || 0) - (b.at || 0); });
      self.mem.forEach(function (it) { self.keepItem(it); });
      self.hydrated = 1;
      if (add.length || Object.keys(self.kept).length) self.save(); else self.mirror();
      if (!self.mem.length) self.sweep();   // 12/18 서비스 워커가 남긴 'done' 정리
      self.flush();
    });
  };
  /** 12/07 간직 줄 쓰기: 한도(U.LOST_MAX)를 넘거나 공간이 없으면 ① 소리·사진을 빼고 글만(12/04) ② 그래도 안 되면 가장 오래된 것부터 뺌.
   *  뺀 것은 조용히 버리지 않음: 수를 폰(meta.dropped)과 서버 기록('unsaved_drop', 쓴 글 앞부분)에 남김 */
  U.Outbox.prototype.saveLost = function () {
    if (this.ro) return;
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
    if (/already submitted/.test(String(msg || ''))) return;   // 12/17 '미리 보기' 거절은 여기까지 오지 않음(fail 이 줄에 그대로 둠)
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
    if (this.ro) return Promise.resolve(null);
    if (ook !== undefined) {
      this.orphanOk = !!ook;
      if (!ook && this.meta.ook) { delete this.meta.ook; U.store.set(this.metaKey, this.meta); }   // 옛 서버로 돌아감 → 다음에 다시 켜지면 또 한 번 처음
    }
    if (!v || !this.lost.length) return Promise.resolve(null);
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
    if (this.ro || !this.failed.length) return;
    this.mem = this.mem.concat(this.failed.map(function (it) { delete it.err; it.tries = 0; return it; })); this.failed = [];
    this.save(); this.flush();
  };
  /** 12/04 넘기기 확인을 기다리는 답이 줄 맨 앞에 있으면 넘기기를 다시 해 봄 (화면 App.retryAdv). 다시 하는 간격 15초 → 30초 → … 5분.
   *  force = 인터넷이 돌아옴·앱으로 돌아옴·'지금 보내기' → 간격 무시. 답 자체는 넘기기가 끝날 때까지 보내지 않음(먼저 보내면 새 세트 복습 카드가 빠짐) */
  U.Outbox.prototype.kickAdv = function (force) {
    if (this.ro || !this.onHeld || !this.mem.length || !U.adv || !this.mem.some(function (it) { return U.adv.holds(it.payload); })) { this.advTry = 0; this.advNext = 0; return; }   // 12/12 맨 앞이 아니어도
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
    if (this._reported || this.ro) return; this._reported = true;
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
    if (this.ro) { var pe = new Error('미리 보기 — 저장 안 함'); pe.server = true; pe.preview = true; return Promise.reject(pe); }
    payload.client_id = payload.client_id || U.cid();
    var item = { action: action, payload: payload, tries: 0, at: Date.now() };
    this.mem.push(item); this.keepItem(item); this.save();   // 12/18 녹음·손글씨는 IndexedDB 에도
    return new Promise(function (resolve, reject) { item.resolve = resolve; item.reject = reject; self.flush(); });
  };
  /* T146zb 소리·사진 없는 제출이 줄에 여럿이면 한 번에 (student.steps, 최대 20개) — 서버 한 번 여는 데 2~5초라 카드 10장이 50초 → 한 번 */
  U.Outbox.prototype.batch = function () {
    var i0 = this.freeAt();
    if (this.noBatch || this.ro || i0 < 0 || this.mem[i0].tries) return null;   // T125 한 번 실패한 답은 혼자 보냄 (묶음째 계속 막히지 않게)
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
    if (this.ro) return;   // 12/17 미리 보기: 보내지 않음 (답 줄을 건드리지 않음)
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
    // 12/18 Background Sync 를 쓰는 브라우저: 자물쇠를 잡고(서비스 워커가 보내는 중이면 끝날 때까지 기다림) 서비스 워커가 이미 보낸 답을 줄에서 뺀 뒤 보냄.
    //  다른 브라우저·미리 보기는 예전처럼 바로 보냄(turn 이 곧바로 부름)
    this.turn(function (end) {
      var i0 = self.freeAt();
      if (i0 < 0) { self.busy = false; end(); if (!self.mem.length) self.flush(); return; }   // 기다리는 사이 서비스 워커가 다 보냄
      var many = self.batch();
      if (many) {
        U.call('student.steps', { key: many[0].payload.key, items: many.map(function (it) { var q = Object.assign({}, it.payload); delete q.key; return q; }) }, true).then(function (res) {
          var rs = (res && res.results) || [];
          many.forEach(function (it) { self.drop(it); }); self.busy = false; end(); self.wait = 2000; self.next = 0;
          many.forEach(function (it, i) {
            var r = rs[i] || { ok: false, error: 'no result' };
            if (r.ok) { if (it.resolve) it.resolve(r.data); }
            else { self.rejected(it, r.error); if (it.reject) { var e = new Error(r.error); e.server = true; it.reject(e); } }
          });
          self.save();
          self.flush();
        }, function (err) {
          self.busy = false; end();
          if (err.server && /unknown action/i.test(String(err.message || ''))) { self.noBatch = true; return self.flush(); }   // 옛 서버
          self.fail(many[0], err);
        });
        return;
      }
      var item = self.mem[i0];
      U.call(item.action, item.payload, true).then(function (res) {
        self.drop(item); self.busy = false; end(); self.wait = 2000; self.next = 0; self.save();
        if (item.resolve) item.resolve(res);
        self.flush();
      }, function (err) { self.busy = false; end(); self.fail(item, err); });
    });
  };
  /** 12/18 보낼 차례 하나. Background Sync 를 안 쓰면 바로 run. 쓰면: 자물쇠 → 서비스 워커가 보낸 답 빼기(pull) → run(end).
   *  end() = 차례 끝: 사본(계획)이 다 쓰인 뒤 'done' 을 지우고 자물쇠를 놓음 (그래야 서비스 워커가 옛 사본을 보고 다시 보내지 않음) */
  U.Outbox.prototype.turn = function (run) {
    var self = this;
    if (!this.bg) return run(function () {});
    var started = false, ended = false, free = null, tm = null;
    var lim = function (p, ms) { return Promise.race([p, new Promise(function (ok) { setTimeout(ok, ms); })]); };
    var end = function () {
      if (ended) return; ended = true;
      Promise.resolve().then(function () { return lim(Promise.resolve(self.mirrorP), 5000); }).then(function () {
        var seen = self._doneSeen || []; self._doneSeen = [];
        return lim(U.bgq.clear(self.key, seen), 5000);
      }).catch(function () { /* 무시 */ }).then(function () { if (free) free(); });
    };
    var start = function () {
      if (started) return; started = true; clearTimeout(tm);
      try { run(end); } catch (e) { self.busy = false; end(); throw e; }
    };
    tm = setTimeout(start, U.BG_LOCK_WAIT);   // 자물쇠가 끝내 안 오면 그냥 보냄: 답이 멈추는 것보다 낫고, 겹쳐도 서버가 client_id 로 한 번만 저장
    try {
      navigator.locks.request(this.lockName, function () {
        return new Promise(function (res) {
          free = res;
          if (started) { if (ended) res(); return; }   // 기다리다 이미 보냄
          lim(self.pull(), 3000).then(start, start);
        });
      }).catch(function () { start(); });
    } catch (e) { start(); }
  };
  /** 12/18 서비스 워커가 보낸 답('done')을 줄에서 뺌. 기다리던 화면에는 '저장함(보낼 예정)'과 같은 답 */
  U.Outbox.prototype.pull = function () {
    var self = this;
    return U.bgq.done(this.key).then(function (cids) {
      if (!cids.length) return;
      var hit = 0;
      self.mem.slice().forEach(function (it) {
        var c = it.payload && it.payload.client_id;
        if (!c || cids.indexOf(c) < 0) return;
        self.drop(it); hit++;
        if (it.resolve) { it.resolve({ queued: true }); it.resolve = null; it.reject = null; }
      });
      self._doneSeen = (self._doneSeen || []).concat(cids);
      if (hit) { self.wait = 2000; self.next = 0; self.save(); } else self.mirror();
    }).catch(function () { /* 못 읽으면 그대로 보냄 (서버가 client_id 로 한 번만 저장) */ });
  };
  /** 12/18 보낼 것이 없을 때도 서비스 워커가 남긴 'done' 을 한 번 정리 */
  U.Outbox.prototype.sweep = function () {
    var self = this;
    if (!this.bg || this.busy || this._sweeping) return;
    this._sweeping = 1;
    this.turn(function (end) { self._sweeping = 0; end(); });
  };
  /** 12/18 서비스 워커가 읽을 사본(계획)을 지금 줄대로 다시 씀. 붙잡힌 답(넘기기 확인 전)은 넣지 않음 */
  U.Outbox.prototype.mirror = function () {
    if (!this.bg) return null;
    var self = this, items = [], api = (window.HW_CONFIG || {}).API_URL || '', tz = '';
    this.mem.forEach(function (it) {
      var p = it.payload || {}, c = p.client_id;
      if (U.adv && U.adv.holds(p)) return;
      if (c && self.kept[c]) items.push({ cid: c, ref: 1 });
      else if (c && it.action === 'student.step' && !U.hasMedia(it)) { try { items.push({ cid: c, action: it.action, payload: JSON.parse(JSON.stringify(p)) }); } catch (e) { items.push({ cid: c, wait: 1 }); } }
      else items.push({ cid: c || '', wait: 1 });
    });
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* 없음 */ }
    var rec = items.length && api ? { k: this.key, api: api, tz: tz, at: Date.now(), items: items } : null;
    if (!rec && this._planned === 0) return this.mirrorP;   // 이미 비움
    this._planned = rec ? 1 : 0;
    this.mirrorP = U.bgq.plan(this.key, rec);
    return this.mirrorP;
  };
  /** 12/18 못 보낸 답이 있으면 Background Sync 에 맡김 (같은 이름으로 여러 번 맡겨도 하나). 권한이 꺼져 있거나 서비스 워커가 아직 없으면 조용히 넘어감 = 예전 길 */
  U.Outbox.prototype.bgReg = function () {
    if (!this.bg || !this.mem.length) return;
    try {
      this.mirror();
      var go = function (r) { return r && r.sync && r.active ? r.sync.register(U.BG_TAG) : null; };
      Promise.resolve(this.swReg ? go(this.swReg) : navigator.serviceWorker.getRegistration().then(go)).catch(function () { /* 무시 */ });
    } catch (e) { /* 무시 */ }
  };
  /** 12/18 서비스 워커와 말하기: 'outbox-ask' = 화면이 살아 있나(보이는 화면이면 화면이 보냄 · 미리 보기면 서비스 워커도 보내지 않음) · 'outbox-done' = 서비스 워커가 보냄 → 줄에서 뺌 */
  U.Outbox.prototype.swTalk = function () {
    var self = this;
    if (!U.bgCan()) return;
    try {
      navigator.serviceWorker.addEventListener('message', function (e) {
        var d = e.data || {};
        if (d.type === 'outbox-ask') {
          if (e.ports && e.ports[0]) e.ports[0].postMessage({ k: self.key, ro: self.ro ? 1 : 0, vis: document.hidden ? 0 : 1, n: self.mem.length });
          if (!self.ro && !document.hidden && Date.now() >= self.next) self.flush();   // 보이는 화면이 보냄 (실패 뒤 기다리는 시간은 지킴)
        } else if (d.type === 'outbox-done' && !self.ro) { if (self.mem.length) self.flush(); else self.sweep(); }
      });
      if (!this.ro) navigator.serviceWorker.ready.then(function (r) { self.swReg = r; }, function () { /* 무시 */ });
    } catch (e) { /* 무시 */ }
  };
  U.Outbox.prototype.fail = function (item, err) {
    var self = this;
    // 12/17 '미리 보기 — 저장 안 함'(U.call0 이 서버에 보내지 않고 돌려준 거절)은 서버 거절이 아님 → 답을 줄에서 빼지 않고 그대로 둠
    if (err && err.preview) { if (item.reject) { item.reject(err); item.resolve = null; item.reject = null; } return; }
    (function () {
      var transient = err.server && /^server: |lock|timed out|시간/i.test(String(err.message || ''));   // 서버가 바쁨(잠금 대기) → 다시 보냄. 잘못된 요청만 버림
      if (err.server && !transient) { self.drop(item); self.rejected(item, err.message); self.save(); if (item.reject) item.reject(err); self.flush(); return; }
      item.tries++;
      if (item.tries >= 3 && self.mem.length > 1 && self.mem.indexOf(item) >= 0) { self.drop(item); self.mem.push(item); }   // T125 계속 실패하는 답 하나가 뒤의 답을 막지 않게 맨 뒤로
      self.save();
      // 화면은 '보낼 예정'으로 — T119: 앞 줄이 막혀 있어도 뒤에 쌓인 제출까지 모두 바로 '저장함'으로 (화면이 '보내는 중…'에 멈추지 않게)
      self.mem.forEach(function (it) { if (it.resolve) { it.resolve({ queued: true }); it.resolve = null; it.reject = null; } });
      self.wait = Math.min(self.wait * 2, 60000); self.next = Date.now() + self.wait;
      // 12/18 화면이 안 보이는 동안 실패했거나 인터넷이 끊겨 있으면 Background Sync 에 맡김(되는 브라우저만). 그 밖에는 보이는 화면이 다시 보내고, 화면을 떠날 때 맡김 (서로 부르며 맴돌지 않게)
      if (document.hidden || navigator.onLine === false) self.bgReg();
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

  /* 녹음·카메라·손글씨·한국어 자판은 ui-draw.js (문항을 열 때, 선생님 화면은 바로 다음 줄). */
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
  U.bindKeyPaste = function (f, page) {
    if (!f || f._bound) return f;
    f._bound = 1;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var k = U.keyFromText(f.querySelector('input').value), bad = f.querySelector('[data-act="key-paste-bad"]');
      if (!k) { if (bad) bad.hidden = false; return; }
      if (bad) bad.hidden = true;
      location.replace(page + '?k=' + encodeURIComponent(k));
    });
    return f;
  };
  U.keyPasteBox = function (page, btnClass) {
    var f = document.createElement('form'); f.setAttribute('data-act', 'key-paste'); f.noValidate = true;
    f.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:100%;max-width:340px;margin-top:8px';
    f.innerHTML = '<p class="small" style="margin:0">Opened from a home screen or desktop icon? Paste the homework link here once. After that, the icon opens by itself.</p>' +
      '<input type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste your link" aria-label="Paste your homework link" style="font:inherit;padding:12px;border:1px solid var(--line,#ccc);border-radius:10px;width:100%;box-sizing:border-box">' +
      '<button type="submit" class="' + (btnClass || 'btn primary') + '">Open</button>' +
      '<p class="small" data-act="key-paste-bad" role="alert" hidden style="margin:0;color:var(--bad,#b3261e)">That does not look like your homework link. Please copy the whole link Dongjae sent you.</p>';
    return U.bindKeyPaste(f, page);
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
     눌린 뒤 0.5초 다시 안 눌림. Enter → .click() 도 같은 길. 녹음·자판·소리·속도·힌트 단추는 빼고 막음.
     12/18 막는 것은 '같은 단추'뿐 (전: 0.5초 동안 모든 단추 → 보기를 고르고 0.3초 뒤 [Check] 가 무시되어 답이 안 나감).
       같은 단추 = ① 같은 단추 그대로, 또는 ② 방금 누른 단추가 있던 자리(누른 때의 네모 안)를 누름
       — 두 번 누름의 둘째는 그사이 같은 자리에 새로 그려진 단추([Next] → 다음 카드의 단추)에 떨어지므로 자리로도 봄.
       그 자리에 새로 그려진 단추는 그려진 뒤 0.5초도 무시(앞 누름이 1.5초 안일 때만 — 느린 폰에서 한 번 더 누른 것. 저절로 다시 그린 화면은 안 막음).
     자리가 없는 누름(Enter 키 · .click())은 앞 누름도 그런 것이면 전처럼 0.5초 막음 */
  U.TAP_GAP = 500;
  (function () {
    var last = 0, lastBtn = null, lastBox = null, lastKey = false, born = typeof WeakMap === 'function' ? new WeakMap() : null;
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
      var now = Date.now(), bt = bornAt(b), key = !e.detail && !e.clientX && !e.clientY;   // 자리 없는 누름
      var place = key ? lastKey : !!lastBox && e.clientX >= lastBox.left && e.clientX <= lastBox.right && e.clientY >= lastBox.top && e.clientY <= lastBox.bottom;
      if ((now - last < U.TAP_GAP && (b === lastBtn || place)) || (place && b !== lastBtn && bt && now - bt < U.TAP_GAP)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      last = now; lastBtn = b; lastKey = key;
      try { lastBox = key ? null : b.getBoundingClientRect(); } catch (er) { lastBox = null; }
    }, true);
  })();
  U.asset = function (src) {
    var v = window.HW_ASSET || '';
    if (!v || /[?]/.test(src)) return src;
    return src + '?v=' + v;
  };
  U.needScript = function (src) {
    var m = U._scripts || (U._scripts = {}), url = U.asset(src);
    if (m[url]) return m[url];
    m[url] = new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = url; s.async = false;
      s.onload = function () { ok(); };
      s.onerror = function () { delete m[url]; no(new Error('script ' + src)); };
      document.head.appendChild(s);
    });
    return m[url];
  };
  U.taskFiles = function () { var f = ['hangul.js', 'pron.js', 'ui-draw.js', 'student-task.js']; if (U.CLEAN) f.unshift('clean.js'); if (window.HW_V2) f.push('student-v2-task.js'); return f; };
  /** 12/18 문항 화면 파일을 미리 '받기만' 함 (실행은 안 함 = 첫 화면을 그리는 일을 막지 않음). → 다 받았을 때 풀리는 약속.
   *  전: 창 load + 0.6초 뒤에야 받기 시작 → 목록이 보이자마자 누르면 그때부터 받느라 느린 망에서 약 1초를 기다림.
   *  부르는 때 = 이 파일(ui.js)이 실행될 때 = 첫 화면 큰 파일이 거의 다 온 때라 첫 화면 파일과 망을 다투지 않음. 주소는 needScript 와 같아 한 번만 받음 */
  U.preTask = function () {
    if (U._preP) return U._preP;
    if (U.taskReady || U._taskP) return (U._preP = Promise.resolve());
    var jobs = [];
    try {
      U.taskFiles().forEach(function (f) {
        var l = document.createElement('link');
        if (!l.relList || !l.relList.supports || !l.relList.supports('preload')) return;
        jobs.push(new Promise(function (ok) { l.onload = ok; l.onerror = ok; }));
        l.rel = 'preload'; l.as = 'script'; l.href = U.asset(f);
        document.head.appendChild(l);
      });
    } catch (e) { /* 미리 받기는 없어도 됨: 누를 때 needTask 가 받음 */ }
    return (U._preP = Promise.all(jobs).then(function () {}));
  };
  /** 12/18 목록을 한 번 그린 뒤(그 화면이 칠해진 다음) 문항 화면 파일을 실행해 둠 → 누르면 바로 열림. 한 번만 */
  U.warmTask = function () {
    if (U._warmT || U.taskReady) return;
    U._warmT = 1;
    var done = false, go = function () { if (done) return; done = true; U.needTask().catch(function () { /* 누를 때 다시 받음 */ }); };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(function () { setTimeout(go, 0); });
    setTimeout(go, 1500);   // 뒤에 있는 탭에는 rAF 가 오지 않음
  };
  U.needTask = function () {
    if (U.taskReady) return Promise.resolve();
    if (U._taskP) return U._taskP;
    U._taskP = Promise.all(U.taskFiles().map(function (f) { return U.needScript(f); })).then(function () {
      if (window.__kwdTaskInstall && window.__kwdInstallTask) window.__kwdInstallTask(window.__kwdTaskInstall);
      if (window.HW_V2 && window.__kwdV2TaskInstall && window.__kwdInstallV2Task) window.__kwdInstallV2Task(window.__kwdV2TaskInstall);
      U.taskReady = true;
      try { if (window.KWD_APP && U.romanWatch) U.romanWatch(window.KWD_APP.root); else if (window.KWD_APP && U.romanize) U.romanize(window.KWD_APP.root); } catch (e2) { /* 로마자는 화면을 막지 않음 */ }
    }, function (e3) { U._taskP = null; throw e3; });
    return U._taskP;
  };
  U.needMore = function () {
    if (!window.HW_V2) return Promise.resolve();
    if (U.moreReady) return Promise.resolve();
    if (U._moreP) return U._moreP;
    U._moreP = Promise.all(['unit-meta.js', 'student-v2-more.js'].map(function (f) { return U.needScript(f); })).then(function () {
      if (window.__kwdV2MoreInstall && window.__kwdInstallV2More) window.__kwdInstallV2More(window.__kwdV2MoreInstall);
      U.moreReady = true;
    }, function (e4) { U._moreP = null; throw e4; });
    return U._moreP;
  };
  // 12/18 학생 화면(열쇠 있음)이면 문항 화면 파일을 지금부터 받아 둠 (열쇠 없는 안내 화면에서는 받지 않음)
  try { if (window.HW_V2 && window.HW_ASSET && (U.qs('k') || (!window.HW_NO_SAVED_KEY && !U.PREVIEW && U.store.get('hw_student_key', null)))) U.preTask(); } catch (e9) { /* 없어도 됨 */ }
  window.UI = U;
})();
