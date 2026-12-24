/* sw.js — 앱 푸시 받기 (PWA). 받으면 Apps Script 에 'delivered', 누르면 학생 화면 열기(→ 'opened' 는 학생 화면이 기록) */
var CFG = { key: null, api: null };
// 10/20 홈 화면 앱: 오프라인 껍데기 — 같은 사이트 화면 파일만. 서버(Apps Script) 요청·자료 조각(xe·cn·gl 등)·snapshot 은 손대지 않음
/* 12/07 (선생님 "속도를 최대한 빠르게") 화면 파일 = '저장본 먼저, 뒤에서 새로 받아 다음 열기에'. 느린 망에서도 다시 열기는 망을 기다리지 않음.
 * 판이 섞이지 않게 화면 파일 전부를 한 묶음(캐시 하나 = kwd-shell-v93.<시각>)으로 다룸:
 *  - 설치: 묶음 하나를 통째로 받아(파일마다 서버에 '바뀌었나' 물음 = no-cache) 다 받았을 때만 '지금 묶음'으로 정함.
 *    12/10 SP1 속도: 옛 'reload'(HTTP 캐시 건너뜀)는 화면이 방금 받은 파일 약 240KB(압축)를 처음 열기 때 한 번 더 받았음. no-cache 는 ETag 로 물어
 *    같으면 304(본문 없음)로 브라우저가 가진 것을, 다르면 새 파일을 받음 → 판이 섞이지 않는 것은 같음(뒤에서 새로 받기 refresh 와 같은 방식)
 *  - 화면 열기(navigate): 뒤에서 모든 화면 파일을 다시 받아 보고, 하나라도 다르면 새 묶음을 통째로 만들어 '다음 묶음'으로 둠.
 *    하나라도 못 받으면 아무것도 바꾸지 않음. 다음 화면 열기 맨 앞에서 '다음 묶음'을 '지금 묶음'으로 한 번에 바꿈(가리키는 이름 하나만 바꿈).
 *  - 한 화면(열기 한 번)이 부르는 파일은 그 열기 때의 묶음에서만 꺼냄(열다가 묶음이 바뀌어도 섞이지 않음).
 *  - 판 이름(VER)이 바뀌면 새 서비스 워커가 새 묶음을 받고 옛 판 캐시를 지움 → 다음 열기에 새 파일.
 * 되돌리기 = 이 파일을 12/07 앞 판(인터넷 먼저 · 8초 뒤 저장본)으로 되돌리고 판 이름을 한 칸 더 올림 */
var VER = 'kwd-shell-v111', META = 'kwd-meta', SHELL_FILES = ['student.html', 'me.html', 'unit-meta.js', 'prefs/ui.json', 'app.css', 'kwd-tokens.css', 'student-v2.css', 'config.js', 'hangul.js', 'pron.js', 'ui.js', 'ui-draw.js', 'student.js', 'student-task.js', 'clean.js', 'clean.css', 'font.css', 'student-v1.js', 'student-v2.js', 'student-v2-task.js', 'student-v2-more.js', 'small3.js', 'student-boot.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
var SCOPE = new URL('./', self.location).pathname, CHECK_GAP = 10000, lastCheck = 0, checking = null, pins = {};
function metaKey(n) { return 'meta/' + VER + '/' + n; }
function metaGet(n) { return caches.open(META).then(function (c) { return c.match(metaKey(n)); }).then(function (r) { return r ? r.text() : null; }); }
function metaPut(n, v) { return caches.open(META).then(function (c) { return c.put(metaKey(n), new Response(v)); }); }
function metaDel(n) { return caches.open(META).then(function (c) { return c.delete(metaKey(n)); }); }
function mine(b) { return !!b && b.indexOf(VER + '.') === 0; }
function curBundle() { return metaGet('cur').then(function (b) { return mine(b) ? b : null; }); }
/** 화면 파일 전부를 받음 (하나라도 200 이 아니거나 돌려보낸 답이면 실패) → [[이름, 답]]
 *  본문은 헤더가 오자마자 읽음. 크롬은 본문을 안 읽은 fetch 를 호스트마다 약 6개에서 멈추고, 나머지는 보내지 않음.
 *  HTTP/2 도 같다(연결이 하나여도 설치가 installing 에서 멈춤). 15개 넘게 본문 없이 기다리면 설치가 끝나지 않는다. */
function fetchAll(mode) {
  return Promise.all(SHELL_FILES.map(function (f) {
    return fetch(new Request(f, { cache: mode })).then(function (r) {
      var bad = !r || r.status !== 200 || r.redirected;
      var read = r && r.arrayBuffer ? r.arrayBuffer() : Promise.resolve(new ArrayBuffer(0));
      return read.then(function (buf) {
        if (bad) throw new Error('shell ' + f + ' ' + (r && r.status));
        var h = new Headers(r.headers); h.set('Cache-Control', 'no-cache');
        return [f, new Response(buf, { status: r.status, statusText: r.statusText, headers: h })];
      }, function () { throw new Error('shell ' + f + ' body'); });
    });
  }));
}
/** 저장할 답: Cache-Control 을 no-cache 로 (GitHub Pages 의 max-age=600 그대로면 브라우저 메모리 캐시가 서비스 워커를 거치지 않고 옛 판을 다시 씀 → 판이 섞임) */
function fresh(r) {
  var h = new Headers(r.headers); h.set('Cache-Control', 'no-cache');
  return r.blob().then(function (b) { return new Response(b, { status: r.status, statusText: r.statusText, headers: h }); });
}
/** 새 묶음을 통째로 저장 → 이름 (다 넣은 뒤에야 쓰임) */
function saveBundle(list) {
  var b = VER + '.' + Date.now();
  return caches.open(b).then(function (c) { return Promise.all(list.map(function (x) { return fresh(x[1]).then(function (r) { return c.put(x[0], r); }); })); })
    .then(function () { return b; }, function (e) { return caches.delete(b).then(function () { throw e; }); });
}
function same(a, b) {
  if (!a || !b) return Promise.resolve(false);
  return Promise.all([a.arrayBuffer(), b.arrayBuffer()]).then(function (x) {
    var p = new Uint8Array(x[0]), q = new Uint8Array(x[1]);
    if (p.length !== q.length) return false;
    for (var i = 0; i < p.length; i++) if (p[i] !== q[i]) return false;
    return true;
  });
}
/** 뒤에서 새로 받아 보기: 다르면 '다음 묶음'으로 (다음 열기에 씀). 같으면 '다음 묶음'을 지움 */
function refresh() {
  if (checking || Date.now() - lastCheck < CHECK_GAP) return checking || Promise.resolve();
  lastCheck = Date.now();
  checking = Promise.all([fetchAll('no-cache'), curBundle()]).then(function (x) {
    var list = x[0], b = x[1];
    return (b ? caches.open(b) : Promise.resolve(null)).then(function (c) {
      return Promise.all(list.map(function (y) { return c ? c.match(y[0]).then(function (m) { return same(m, y[1].clone()); }) : false; }));
    }).then(function (eq) {
      if (b && eq.every(Boolean)) return metaDel('next');
      return saveBundle(list).then(function (nb) { return metaPut('next', nb); });
    });
  }).then(tidy).catch(function () { /* 망 끊김·서버 오류: 그대로 두고 다음 열기에 다시 */ })
    .then(function () { checking = null; lastCheck = Date.now(); });
  return checking;
}
/** '다음 묶음'이 있으면 '지금 묶음'으로 (가리키는 이름 하나만 바꿈 = 한 번에) */
function promote() {
  return metaGet('next').then(function (n) {
    if (!mine(n)) return null;
    return caches.has(n).then(function (h) { return h ? metaPut('cur', n) : null; }).then(function () { return metaDel('next'); });
  });
}
/** 지금·다음 묶음과 이 판 밖의 화면 캐시를 지움 (열려 있는 화면이 붙든 묶음은 남김) */
function tidy() {
  return Promise.all([metaGet('cur'), metaGet('next'), caches.keys()]).then(function (x) {
    var keep = [x[0], x[1]]; for (var id in pins) keep.push(pins[id]);
    return Promise.all(x[2].filter(function (k) { return k.indexOf('kwd-shell-') === 0 && keep.indexOf(k) < 0; }).map(function (k) { return caches.delete(k); }));
  });
}
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(fetchAll('no-cache').then(saveBundle).then(function (b) { return metaPut('cur', b); }).catch(function () { /* 다음 열기에 refresh 가 묶음을 만듦 */ }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('kwd-shell-') === 0 && !mine(k); }).map(function (k) { return caches.delete(k); })); })
    .then(function () { return caches.open(META); }).then(function (c) { return c.keys().then(function (rs) { return Promise.all(rs.filter(function (r) { return r.url.indexOf('/meta/' + VER + '/') < 0; }).map(function (r) { return c.delete(r); })); }); })
    .then(function () { return self.clients.claim(); }));
});
/* 11/23b 학생 snapshot 파일(이름 = 32자 16진수 .json, CDN 이든 같은 사이트든): 껍데기로 저장하지 않음 · 망만 · 4초.
 * 없음(404)·늦음·망 오류 → 빈 답(204) = 화면은 '파일 없음'으로 보고 서버를 기다림 (화면 콘솔에 404 줄도 안 남음) */
var SNAP_RE = /\/[0-9a-f]{32}\.json$/;
function snapFetch(req) {
  return new Promise(function (ok) {
    var none = function () { ok(new Response(null, { status: 204 })); }, tm = setTimeout(none, 4000);
    fetch(req, { cache: 'no-cache' }).then(function (r) { clearTimeout(tm); if (r && r.status === 200) ok(r); else none(); }, function () { clearTimeout(tm); none(); });
  });
}
/* 12/24 우리 글꼴(fonts/, 92조각 3.1MB): 껍데기 묶음과 따로 'kwd-font-1' 에 둠. 앱을 깔고 나서 뒤에서 나머지 조각까지 받아 둠(화면이 'fonts' 라고 부르면) → 인터넷이 없어도 같은 글꼴 */
var FONT = 'kwd-font-1', fontRun = null;
function fontGet(req) {
  return caches.open(FONT).then(function (c) { return c.match(req, { ignoreSearch: true }).then(function (m) { return m || fetch(req).then(function (r) { if (r && r.status === 200) c.put(req, r.clone()); return r; }); }); });
}
function fontAll() {
  if (fontRun) return fontRun;
  return (fontRun = caches.match('font.css').then(function (r) { return r || fetch('font.css'); }).then(function (r) { return r.text(); }).then(function (t) {
    var us = (t.match(/fonts\/[^)'"]+\.woff2/g) || []), i = 0;
    function one() { if (i >= us.length) return null; var u = us[i++]; return fontGet(new Request(u)).then(one, one); }
    return Promise.all([one(), one(), one()]);
  }).then(function () { fontRun = null; }, function () { fontRun = null; }));
}
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method === 'GET' && SNAP_RE.test(u.pathname)) { e.respondWith(snapFetch(e.request)); return; }   // 11/23b snapshot 파일: 저장 안 함
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;   // 서버(Apps Script)·다른 곳은 그대로
  var rel = u.pathname.indexOf(SCOPE) === 0 ? u.pathname.slice(SCOPE.length) : '';
  if (rel.indexOf('fonts/') === 0) { e.respondWith(fontGet(e.request)); return; }   // 12/24 우리 글꼴: 한 번 받으면 이 기기 것을 씀
  if (SHELL_FILES.indexOf(rel) < 0) return;   // 화면 파일만 (주소 뒤 ?k= 같은 것은 저장 이름에 안 넣음 — 학생 키가 캐시에 남지 않게)
  var nav = e.request.mode === 'navigate';
  var got = (nav ? promote().catch(function () {}) : Promise.resolve()).then(function () {
    var pin = !nav && pins[e.clientId];
    return pin ? pin : curBundle();
  }).then(function (b) {
    if (nav && b && e.resultingClientId) {   // 이 열기가 부르는 파일은 이 묶음에서만
      pins[e.resultingClientId] = b;
      var ids = Object.keys(pins); if (ids.length > 20) delete pins[ids[0]];
    }
    return (b ? caches.open(b).then(function (c) { return c.match(rel); }) : Promise.resolve(null)).then(function (m) { return { b: b, m: m }; });
  }).catch(function () { return { b: null, m: null }; });
  // 저장본이 없을 때만 망 (T117: 망이 멈춰도 저장본이 없으니 기다림. 저장본은 묶음 단위로만 쓰므로 여기서 하나씩 저장하지 않음)
  e.respondWith(got.then(function (x) { return x.m || fetch(e.request); }));
  if (nav) e.waitUntil(got.then(function () { return refresh(); }));
});
self.addEventListener('message', function (e) { if (e.data && e.data.type === 'fonts') { e.waitUntil(fontAll()); return; } if (e.data && e.data.type === 'key') { CFG.key = e.data.key; CFG.api = e.data.api; } });
/* 12/18 Background Sync: 앱을 닫아도 못 보낸 답을 보냄 (되는 브라우저만 = 안드로이드 크롬 등. 화면이 'kwd-outbox' 이름으로 맡김 — ui.js U.Outbox.bgReg).
 * 화면이 IndexedDB 'kwd-hw-sync' 의 'plan' 에 둔 사본을 읽어 화면과 똑같은 꼴(POST · text/plain · { action, …답 })로 보내고, 서버가 받은 답은 'done' 에 적음(화면이 줄에서 뺌).
 *  - 보이는 학생 화면이 있으면 보내지 않고 그 화면에 맡김(화면이 바로 보냄). 미리 보기 화면이 열려 있으면 아무것도 보내지 않음.
 *  - 화면과 같은 자물쇠(Web Locks)를 잡고 보냄: 숨은 화면이 보내는 중이면 끝날 때까지 기다린 뒤 사본을 다시 읽음 → 같은 답이 두 번 나가지 않음.
 *  - 혼자 보내는 것은 student.step 뿐(서버가 client_id 로 한 번만 저장). 다른 것(문항 넘기기·다시 하기)·아직 사본이 없는 녹음 앞에서는 멈춤 → 순서가 바뀌지 않음.
 *  - 서버가 거절한 답은 그대로 둠(화면이 열리면 예전처럼 처리). 망 오류·서버 바쁨 = 던져서 브라우저가 나중에 다시 부르게 함. */
var OB_TAG = 'kwd-outbox', OB_OK = { 'student.step': 1 }, OB_BUDGET = 240000;
function obOpen(name, stores) {
  return new Promise(function (res) {
    try {
      var rq = indexedDB.open(name, 1);
      rq.onupgradeneeded = function () { stores.forEach(function (n) { try { rq.result.createObjectStore(n); } catch (e) { /* 이미 있음 */ } }); };   // 화면(ui.js)이 만드는 것과 같은 칸
      rq.onsuccess = function () { var db = rq.result; db.onversionchange = function () { try { db.close(); } catch (e) { /* 무시 */ } }; res(db); };
      rq.onerror = function () { res(null); };
      rq.onblocked = function () { res(null); };
    } catch (e) { res(null); }
  });
}
function obTx(db, store, mode, fn) {
  return new Promise(function (res) {
    try {
      var t = db.transaction(store, mode), rq = fn(t.objectStore(store));
      t.oncomplete = function () { res({ v: rq && rq.result }); };
      t.onerror = function () { res(null); };
      t.onabort = function () { res(null); };
    } catch (e) { res(null); }
  });
}
function obWindows() { return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).catch(function () { return []; }); }
/** 열린 화면에 물어봄 → 보내면 안 되면 true (미리 보기 화면이 열려 있음 · 보이는 학생 화면이 있음 = 그 화면이 보냄).
 *  1.5초 안에 답이 없는 화면(답 줄이 없는 화면·멈춘 화면)은 mute 에 적고 다시 묻지 않음 */
function obBusy(mute) {
  return obWindows().then(function (cs) {
    return Promise.all(cs.filter(function (c) { return !mute[c.id]; }).map(function (c) {
      return new Promise(function (res) {
        var tm = setTimeout(function () { mute[c.id] = 1; res(null); }, 1500);
        try {
          var ch = new MessageChannel();
          ch.port1.onmessage = function (e) { clearTimeout(tm); res(e.data || null); };
          c.postMessage({ type: 'outbox-ask' }, [ch.port2]);
        } catch (e) { clearTimeout(tm); mute[c.id] = 1; res(null); }
      });
    }));
  }).then(function (rs) { return rs.some(function (r) { return r && (r.ro || r.vis); }); });
}
function obTell() { return obWindows().then(function (cs) { cs.forEach(function (c) { try { c.postMessage({ type: 'outbox-done' }); } catch (e) { /* 무시 */ } }); }); }
function obLock(name, fn) {
  var L = self.navigator && self.navigator.locks;
  return L && L.request ? L.request(name, fn) : Promise.resolve().then(fn);
}
/** 한 번 보냄 → { ok: true } | { ok: false, error } · 망·HTTP 오류는 던짐. 502·503·504·546 은 0.7·2초 뒤 두 번 더 (화면의 U.call0 과 같음) */
function obPost(api, body, ms) {
  var send = function (n) {
    var ctl = self.AbortController ? new AbortController() : null, tm = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) { /* 무시 */ } }, ms) : null;
    var fo = { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) };
    if (ctl) fo.signal = ctl.signal;
    return fetch(api, fo).then(function (r) {
      if (!r.ok && n < 2 && [502, 503, 504, 546].indexOf(r.status) >= 0) { clearTimeout(tm); return new Promise(function (ok) { setTimeout(ok, n ? 2000 : 700); }).then(function () { return send(n + 1); }); }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) { clearTimeout(tm); return j; }, function (e) { clearTimeout(tm); throw e; });
  };
  return send(0).then(function (j) { return j && j.ok ? { ok: true } : { ok: false, error: String((j && j.error) || 'error') }; });
}
/** 줄 하나(k): 자물쇠 안에서 사본·'done' 을 새로 읽고 차례대로 보냄 → 다시 불러야 하면 true */
function obPlan(db, k, t0, mute) {
  var plan = null, done = {}, keep = null, retry = false, sent = 0;
  var load = function () {
    return obTx(db, 'plan', 'readonly', function (st) { return st.get(k); }).then(function (r) {
      plan = r && r.v;
      return obTx(db, 'done', 'readonly', function (st) { return st.getAllKeys(IDBKeyRange.bound(k + '|', k + '|\uffff')); });
    }).then(function (r) { ((r && r.v) || []).forEach(function (x) { done[String(x).slice(k.length + 1)] = 1; }); });
  };
  var body = function (x) {   // 보낼 몸: 사본에 있거나(글 답) kwd-hw-keep 에 있음(녹음·손글씨·줄에 못 들어간 답)
    if (!x.ref) return Promise.resolve(x);
    return (keep ? Promise.resolve(keep) : obOpen('kwd-hw-keep', ['q']).then(function (d) { keep = d; return d; })).then(function (d) {
      if (!d) return { wait: 1 };
      return obTx(d, 'q', 'readonly', function (st) { return st.get(k + '|' + x.cid); }).then(function (r) { return r ? ((r.v && r.v.item) || null) : { wait: 1 }; });
    });
  };
  var step = function (i) {
    if (!plan || !plan.api || !plan.items || i >= plan.items.length) return Promise.resolve();
    var x = plan.items[i];
    if (!x || x.wait || !x.cid) return Promise.resolve();   // 여기서 멈춤 (화면이 열리면 보냄)
    if (done[x.cid]) return step(i + 1);
    if (Date.now() - t0 > OB_BUDGET) { retry = true; return Promise.resolve(); }
    return obBusy(mute).then(function (busy) {
      if (busy) return;   // 학생이 앱을 다시 엶(또는 미리 보기가 열림) → 나머지는 화면이
      return body(x).then(function (it) {
        if (!it) return step(i + 1);   // 사본이 가리키는 답이 없음 = 화면이 이미 보내고 지움
        if (it.wait || !it.payload || !OB_OK[it.action]) return;
        var b = Object.assign({ action: it.action }, it.payload);
        if (b.key && !b.tz_client && plan.tz) b.tz_client = plan.tz;
        return obPost(plan.api, b, b.media || b.media2 ? 170000 : 60000).then(function (r) {
          if (r.ok) return obTx(db, 'done', 'readwrite', function (st) { return st.put({ k: k, cid: x.cid, at: Date.now() }, k + '|' + x.cid); }).then(function () { sent++; return step(i + 1); });
          if (/^server: |lock|timed out|시간/i.test(r.error)) { retry = true; return; }   // 서버가 바쁨 → 나중에 다시
          return step(i + 1);   // 서버가 거절 → 그대로 둠 (화면이 열리면 예전처럼 처리)
        }, function () { retry = true; });
      });
    });
  };
  return load().then(function () { return step(0); }).then(function () { if (keep) { try { keep.close(); } catch (e) { /* 무시 */ } } return { retry: retry, sent: sent }; });
}
function obRun() {
  var t0 = Date.now(), mute = {};
  return obBusy(mute).then(function (busy) {
    if (busy) return false;
    return obOpen('kwd-hw-sync', ['plan', 'done']).then(function (db) {
      if (!db) return false;
      return obTx(db, 'plan', 'readonly', function (st) { return st.getAllKeys(); }).then(function (r) {
        var ks = ((r && r.v) || []).map(String), again = false, sent = 0;
        return ks.reduce(function (p, k) {
          return p.then(function () { return obLock('kwd-outbox|' + k, function () { return obPlan(db, k, t0, mute); }); }).then(function (x) { if (x && x.retry) again = true; sent += (x && x.sent) || 0; });
        }, Promise.resolve()).then(function () { try { db.close(); } catch (e) { /* 무시 */ } return sent ? obTell() : null; }).then(function () { return again; });   // 보낸 것이 있을 때만 화면에 알림
      });
    });
  }).then(function (again) { if (again) throw new Error('kwd-outbox: retry later'); });
}
self.addEventListener('sync', function (e) { if (e.tag === OB_TAG) e.waitUntil(obRun()); });
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Korean with Dongjae', body: e.data && e.data.text() }; }
  var key = d.k || CFG.key, api = d.api || CFG.api;
  var report = key && api && d.n ? fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'student.notif', key: key, notif_id: d.n, event: 'delivered' }) }).catch(function () {}) : Promise.resolve();
  e.waitUntil(Promise.all([report, self.registration.showNotification(d.title || 'Korean with Dongjae', {
    body: d.body || 'Today’s Korean is ready.', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'kwd-today',
    actions: [{ action: 'busy', title: 'Too busy today' }],   // 한 번 누르면 오늘은 쉬는 날 (연속 기록 유지)
    data: { url: d.url || './student.html', k: key, n: d.n, api: api } })]));
});
/** '오늘 너무 바빠요' 버튼: 앱을 열지 않고 바로 쉬는 날로. 서버 주소를 모르면 화면을 열어서 처리(&busy=1) */
function skipToday(data) {
  var url = (data.url || './student.html') + ((data.url || '').indexOf('?') >= 0 ? '&' : '?') + 'busy=1';
  if (!data.k || !data.api) return self.clients.openWindow(url);
  return fetch(data.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'student.skip', key: data.k, n: data.n, reason: 'busy' }) })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      if (!j.ok) throw new Error(j.error);
      return self.registration.showNotification('Rest today', { body: 'No homework today — your streak is safe. See you tomorrow! 내일 만나요', icon: 'icon-192.png', tag: 'kwd-today', data: { url: data.url } });
    })
    .catch(function () { return self.clients.openWindow(url); });
}
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  if (e.action === 'busy') { e.waitUntil(skipToday(e.notification.data || {})); return; }
  var url = (e.notification.data && e.notification.data.url) || './student.html';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) if ('focus' in cs[i]) { cs[i].navigate(url); return cs[i].focus(); }
    return self.clients.openWindow(url);
  }));
});
