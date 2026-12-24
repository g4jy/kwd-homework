/* student-boot.js — 학생 화면을 붙임. 큰 파일(ui·student·student-v2) 다음에 실행.
   열쇠가 없으면 머리에서 이미 그린 'Link needed' 를 다시 그리지 않음(첫 페인트가 이 파일을 기다리지 않게). */
(function () {
  'use strict';
  var previewPage = /\/student2\.html$/.test(location.pathname);
  var k = UI.qs('k');
  var KEEP = 60 * 864e5, saved = UI.store.get('hw_student_key', null);
  if (!previewPage) {
    if (saved && (typeof saved !== 'object' || !saved.k || Date.now() - (saved.at || 0) > KEEP)) { UI.store.set('hw_student_key', null); saved = null; }
    if (!k && !UI.PREVIEW && saved) k = saved.k;
    if (k && !UI.PREVIEW) UI.store.set('hw_student_key', { k: k, at: Date.now() });
    UI.keepKey && UI.keepKey(k);
  }
  if (!k) {
    var host = document.querySelector('[data-act="no-key"]');
    if (!host) {
      document.getElementById('app').innerHTML = '<div class="wrap"><div class="state" role="status" data-act="no-key"><div class="state-plane" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg></div><h2>Hi! Open your homework link</h2><p>Please open the link Dongjae sent you.</p><p lang="ko">동재 선생님이 보낸 내 링크로 열어 주세요</p></div></div>';
      host = document.querySelector('[data-act="no-key"]');
    }
    if (!previewPage) {
      var form = host.querySelector('[data-act="key-paste"]');
      if (form && UI.bindKeyPaste) UI.bindKeyPaste(form, 'student.html');
      else if (UI.keyPasteBox && !UI.PREVIEW) host.appendChild(UI.keyPasteBox('student.html', 'btn primary'));
    }
    return;
  }
  if (UI.PREVIEW) {
    var bar = document.createElement('div'); bar.className = 'preview-bar'; bar.setAttribute('data-act', 'preview-bar'); bar.setAttribute('role', 'status');
    bar.innerHTML = previewPage ? '선생님 미리 보기 — 학생이 보는 화면이에요. 눌러도 저장되지 않아요.' : '<b>선생님 미리보기 — 저장 안 됨</b><span>Teacher preview · nothing is saved</span>';
    document.body.insertBefore(bar, document.body.firstChild);
    if (!previewPage) document.documentElement.style.setProperty('--pvh', bar.offsetHeight + 'px');
  }
  function mountNow() { StudentApp.mount(document.getElementById('app'), { key: k }); }
  if (window.HW_V2) mountNow();
  else {
    var sv1 = document.createElement('script');
    sv1.src = 'student-v1.js?v=' + (window.HW_ASSET || '');
    sv1.onload = mountNow;
    sv1.onerror = mountNow;
    document.head.appendChild(sv1);
  }
  function regSw() { navigator.serviceWorker.register('sw.js').then(function (r) { (r.active || r.waiting || r.installing) && (r.active || r.installing).postMessage && navigator.serviceWorker.ready.then(function (x) { x.active.postMessage({ type: 'key', key: k, api: HW_CONFIG.API_URL }); }); }).catch(function () {}); }
  if (!previewPage && !UI.PREVIEW && 'serviceWorker' in navigator) {
    if (UI.CLEAN) window.addEventListener('load', function () { setTimeout(function () {   // 12/24 우리 글꼴 나머지를 한가할 때 받아 둠 (데이터 절약 모드면 안 함). 한 번만
      var c = navigator.connection; if ((c && c.saveData) || UI.store.get('hw_font_all', 0)) return;
      navigator.serviceWorker.ready.then(function (r) { if (r.active) { r.active.postMessage({ type: 'fonts' }); UI.store.set('hw_font_all', 1); } }).catch(function () {});
    }, 12000); });
    if (navigator.serviceWorker.controller) regSw();
    else {
      // 12/18 첫 방문(아직 서비스 워커 없음): 설치는 화면 파일 22개를 한 번 더 받음 → 문항 화면 파일이 다 온 뒤에 시작해 망을 다투지 않게 (늦어도 4초 뒤)
      var swDone = false, swOnce = function () { if (swDone) return; swDone = true; regSw(); };
      setTimeout(swOnce, 4000);
      (UI.preTask ? UI.preTask() : Promise.resolve()).then(swOnce, swOnce);
    }
  }
  window.addEventListener('load', function () {
    setTimeout(function () {
      var jobs = [];
      if (UI.needScript) jobs.push(UI.needScript('pron.js'));
      if (UI.needTask) jobs.push(UI.needTask().catch(function () {}));
      if (UI.needMore) UI.needMore().catch(function () {});
      Promise.all(jobs).then(function () { try { if (window.KWD_APP && UI.romanWatch) UI.romanWatch(window.KWD_APP.root); } catch (e) { /* 로마자는 화면을 막지 않음 */ } });
    }, 600);
  });
})();
