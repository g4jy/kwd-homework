/* student-v2.js — T108c 학생 화면 v2 (website 시안 T108b: 목록 · 문항 · 진척 + 빈·로딩·오류)
 * student.js 의 App 위에 화면만 다시 그린다. 서버 호출·단계 처리(stepInput·submitStep·reloadDay)는 그대로 씀.
 * 켜는 곳: student2.html(미리보기 주소) · demo.html?v=2. student.html(지금 학생 화면)은 이 파일을 읽지 않는다.
 * 글자는 설정 언어 하나(S 사전 = T108b build_proto.py). 학습 내용(한국어)은 언제나 한국어.
 */
(function () {
  'use strict';
  var SA = window.StudentApp;
  if (!SA || !SA.App) return;
  if (!(window.HW_V2 === true || /[?&]v=2(&|$)/.test(location.search))) return;
  var U = window.UI, el = U.el, App = SA.App, H = SA._h, finished = H.finished;
  /* 12/11 HW2 새 짜임 묶음 1 (점검_1210/REDESIGN_B1B4.md). 동작을 바꾸는 값은 여기 한 곳. 되돌리기 = 옛 값으로 */
  var CARD_SEE_MAX = 2;   // C2 틀린 낱말 카드를 이 기기에서 보는 가장 많은 번 수(첫 번 포함) = 1번 더, 그 뒤는 내일 복습. 옛 값 3. 서버로 가는 값(rating·attempts·tries)은 그대로

  var S = {
    en: { today: 'Today', go: 'Continue', next: 'Next', done: 'Done', show: 'Show answer', again: 'Don’t know', got: 'Know it', first: 'Guess first, then check',
      ctx: 'In a sentence', prog: 'Progress', streak: 'days in a row', known: 'words known', week: 'this week', weeks: '6 weeks', qs: 'Questions to Dongjae', ls: 'Lessons',
      empty: 'No new homework today', err: 'Could not load. Check your internet and try again.', badKey: 'Your link didn’t open', retry: 'Try again', back: 'Back', close: 'Close', say: 'Say it', stop: 'Stop',
      menu: 'Menu', busy: 'Too busy today?', rest: 'Rest day · your streak is safe', restPlanned: 'Rest day', unskip: 'Study anyway', restOk: 'Rest today', keep: 'Keep going',
      restQ: 'Take a rest day? Your streak stays.', wait: 'Your homework is on its way', waitShort: 'More homework is coming', finishOld: 'Finish an earlier set',
      writing: 'Writing Korean', typeCards: 'Type answers on word cards', on: 'On', off: 'Off', lang: 'Language', remind: 'Reminders',
      howWrite: 'How will you write Korean?', pad: 'On the screen', paper: 'On paper + photo', typing: 'Typing', explained: 'Dongjae explained', comments: 'comments from Dongjae', notDone: 'not finished',
      part: 'Part', sent: 'Sent · Dongjae will check', cardsDone: 'cards done', phrase: 'A phrase — include the particle', camHint: 'Hold your paper flat and fill the frame.', you: 'You typed', yours: 'Your answer', noMic: 'No microphone', allDone: 'Done for today', noneYet: 'Nothing yet',
      typeHere: 'Type the Korean word', typePhrase: 'Type the Korean phrase', hint: 'Hint', more: 'More', check: 'Check', model: 'Model answer', text: 'Text', cardsN: 'cards', newW: 'New words', revW: 'Review',
      skip: 'Skip', skipped: 'Skipped', skippedNote: 'You skipped this one. You can do it now.', previewNote: 'Preview — not saved',
      skipWord: 'Skip this word', skipAll: 'Skip the rest of the words', skipAllQ: 'Skip the rest of the words?', skipAllNote: '{n} words are left. You can come back any time from the list: “Skipped · Try again”.',
      skipAllOk: 'Skip all', redo: 'Try again', skippedRedo: 'Skipped · Try again', settings: 'Settings', ansEn: 'Answering in English', langQ: 'How much Korean on the screen?',
      langNote: 'Words and sentences you study are always in Korean.', ansNote: 'Used for “Translate to English” and question meanings. You can change it on each question too.',
      typeNote: 'Type the Korean word before you see the answer.', cnMore: 'Teacher’s note · more examples', tNote: 'Teacher’s note', tAlso: 'Surprising uses', tCommon: 'Common phrases', tCasual: 'Casual Korean', tEx: 'More examples', roman: 'Show romanization (ikda)', romanNote: 'Turn it off once Hangul feels easy.', recOk: 'Recorded — tap Show answer when ready',
      introT: 'Before you start', introOnce: 'You will see this only once.', start: 'Start', guardian: 'A parent or guardian has read this and agrees.',
      intro: ['Homework comes once a day, about {m} minutes. Do the items in any order.', 'You will speak (record your voice) and write Korean by hand, on screen or on paper with a photo.', 'Don’t understand something? Tap it and send it to Dongjae.', 'Only Dongjae sees your work. An AI drafts the checking and Dongjae approves it before you see it.', 'Recordings and handwriting photos are deleted after 90 days. Your scores stay.'],
      g: { preview: 'Before class', words: 'Words', ko_en: 'Translate to English', en_ko: 'Translate to Korean', qa: 'Speaking', sentence: 'Sentences', reading: 'Reading', listen: 'Listening', feedback: 'From last class', check: 'Quick check' } },
    ko: { today: '오늘', go: '이어서', next: '다음', done: '완료', show: '답 보기', again: '몰라요', got: '알아요', first: '먼저 떠올리고, 눌러서 확인',
      ctx: '문장 속 쓰임', prog: '진도', streak: '일 연속', known: '아는 단어', week: '이번 주', weeks: '6주', qs: '동재 선생님께 한 질문', ls: '단원',
      empty: '오늘 새 과제는 없어요', err: '불러오지 못했어요. 인터넷을 확인하고 다시 시도해 주세요.', badKey: '링크가 열리지 않았어요', retry: '다시 시도', back: '뒤로', close: '닫기', say: '말하기', stop: '멈춤',
      menu: '메뉴', busy: '오늘 너무 바빠요', rest: '쉬는 날 · 연속 기록은 그대로예요', restPlanned: '쉬는 날', unskip: '그래도 할래요', restOk: '오늘 쉬기', keep: '계속하기',
      restQ: '오늘 쉴까요? 연속 기록은 그대로예요.', wait: '과제가 곧 와요', waitShort: '숙제가 더 올 거예요', finishOld: '지난 숙제 마저 하기',
      writing: '한국어 쓰기', typeCards: '단어 카드에서 타자로 답하기', on: '켬', off: '끔', lang: '언어', remind: '알림',
      howWrite: '한국어를 어떻게 쓸까요?', pad: '화면에 쓰기', paper: '종이에 쓰고 사진', typing: '타자', explained: '선생님 설명', comments: '선생님 의견', notDone: '다 못 함',
      part: '부분', sent: '보냈어요 · 선생님이 확인해요', cardsDone: '장 끝', phrase: '조사까지 함께', camHint: '종이를 평평하게 두고 화면 가득 맞추세요.', you: '쓴 답', yours: '내 답', noMic: '마이크가 없어요', allDone: '오늘 끝', noneYet: '아직 없어요',
      typeHere: '한국어 단어 쓰기', typePhrase: '한국어로 짧게 쓰기', hint: '힌트', more: '더 보기', check: '확인', model: '모범 답', text: '글', cardsN: '장', newW: '새 단어', revW: '복습',
      skip: '건너뛰기', skipped: '건너뜀', skippedNote: '건너뛴 문항이에요. 지금 다시 할 수 있어요.', previewNote: '미리 보기 — 저장하지 않았어요',
      skipWord: '이 단어 건너뛰기', skipAll: '남은 단어 건너뛰기', skipAllQ: '남은 단어를 건너뛸까요?', skipAllNote: '남은 단어 {n}개를 건너뛰어요. 목록의 ‘건너뜀 · 다시 하기’로 언제든 돌아올 수 있어요.',
      skipAllOk: '전체 건너뛰기', redo: '다시 하기', skippedRedo: '건너뜀 · 다시 하기', settings: '설정', ansEn: '영어로 답하는 방식', langQ: '화면에 한국어를 얼마나 쓸까요?',
      langNote: '공부하는 단어와 문장은 언제나 한국어예요.', ansNote: '‘영어로 옮기기’와 질문 뜻 쓰기에 써요. 문항마다 바꿀 수도 있어요.',
      typeNote: '답을 보기 전에 한국어 단어를 타자로 써요.', cnMore: '선생님 설명 · 예문 더 보기', tNote: '선생님 설명', tAlso: '뜻밖의 쓰임', tCommon: '자주 쓰는 표현', tCasual: '편한 말 · 줄임말', tEx: '예문 더 보기', roman: '로마자 보기 (ikda)', romanNote: '한글이 익숙해지면 끄는 게 좋아요.', recOk: '녹음했어요 — 준비되면 답 보기를 누르세요',
      introT: '시작하기 전에', introOnce: '이 화면은 한 번만 나와요.', start: '시작하기', guardian: '보호자(부모님)가 읽고 동의했어요.',
      intro: ['숙제는 하루 한 번, 약 {m}분이에요. 순서는 자유예요.', '소리 내어 말하고(녹음), 한국어는 손으로 써요. 화면에 쓰거나 종이에 쓰고 사진을 찍어요.', '모르는 것이 있으면 눌러서 선생님께 보내요.', '숙제는 선생님만 봐요. AI가 먼저 채점하고, 선생님이 확인한 뒤에 보여요.', '녹음과 손글씨 사진은 90일 뒤에 지워져요. 점수는 남아요.'],
      g: { preview: '예습', words: '단어', ko_en: '영어로 옮기기', en_ko: '한국어로 옮기기', qa: '말하기', sentence: '문장', reading: '읽기', listen: '듣기', feedback: '지난 수업', check: '실력 확인' } }
  };
  /* T146a 4단계 언어 (플래시카드 앱과 같음): 1 = 버튼 · 2 = 제목 · 3 = 설명. 고른 단계 이상인 말만 한국어 */
  var T1 = 'go next done show again got retry back close say stop check start skip hint more keep restOk unskip redo skipWord skipAll skipAllOk on off'.split(' ');
  var T2 = 'cnMore tNote tAlso tCommon tCasual tEx today prog menu settings lang writing typeCards remind ansEn g newW revW cardsN skipped skippedRedo yours model text ls qs streak known week weeks allDone empty busy rest restPlanned pad paper typing explained comments notDone'.split(' ');
  function tierOf(k) { return T1.indexOf(k) >= 0 ? 1 : T2.indexOf(k) >= 0 ? 2 : 3; }
  function mkL() { var n = U.TIER[U.level()] || 0, o = {}; Object.keys(S.en).forEach(function (k) { o[k] = n >= tierOf(k) ? S.ko[k] : S.en[k]; }); return o; }
  var L = mkL();
  window.addEventListener('hw-prefs', function () { L = mkL(); });   // T146k 학생 기본 설정이 늦게 오면
  var LANGS = [['en', 'English', 'Just starting Korean · 한국어를 막 시작했어요', 'Everything in English: [Next] · Teacher’s note'],
    ['mix1', 'English + 쉬운 한국어', 'I can read Hangul and basic words · 한글을 읽어요', 'Buttons in Korean: [다음] [답 보기] · the rest in English'],
    ['mix2', '한국어 + English 설명', 'I understand simple Korean · 쉬운 한국어를 알아요', 'Buttons and titles in Korean: [다음] · 선생님 설명 · only help text in English'],
    ['ko', '한국어', 'I want Korean only · 한국어로만 공부할래요', '모두 한국어: [다음] · 선생님 설명 · 도움말']];
  var GI = { preview: 'bookmark', words: 'cards', ko_en: 'swap', en_ko: 'pen', qa: 'mic', sentence: 'lines', reading: 'book', listen: 'speaker', feedback: 'repeat', check: 'check' };
  var GORDER = ['preview', 'words', 'ko_en', 'en_ko', 'qa', 'sentence', 'reading', 'listen', 'feedback', 'check'];   // T154b 실력 확인은 맨 끝
  var P = {
    home: 'M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5',
    flame: 'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.5 1 2 2 2-.5-3 0-6 1-8z', chat: 'M4 5h16v11H9l-5 4z',
    cards: 'M7 7h13v13H7zM4 16V6a2 2 0 0 1 2-2h10', swap: 'M4 8h13m-3-3 3 3-3 3M20 16H7m3-3-3 3 3 3', pen: 'M4 20l1-4L16 5l3 3L8 19z',
    mic: 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3', lines: 'M5 7h14M5 12h14M5 17h9',
    book: 'M3 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H3zM21 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z', bookmark: 'M6 3h12v18l-6-4-6 4z',
    repeat: 'M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4', check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18',
    back: 'M15 5l-7 7 7 7', chev: 'M9 5l7 7-7 7', inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5a4 4 0 0 0 8 0h5',
    wifi: 'M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01M3 3l18 18', stop: 'M7 7h10v10H7z',
    clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7v5l3 2', moon: 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z',
    speaker: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
    dots: 'M4.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M10.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M16.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0',
    menu: 'M4 7h16M4 12h16M4 17h16', gear: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1', bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', chart: 'M4 20h16M7 17v-5M12 17V7M17 17v-8'
  };
  function ic(n) { return el('span', { class: 'ico v', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + (P[n] || '') + '"/></svg>' }); }
  function B(label, cls, fn, attrs) { return U.btn(label, cls, fn, attrs); }
  function iconBtn(name, label, fn, attrs) { return el('button', Object.assign({ class: 'icon', type: 'button', 'aria-label': label, onclick: fn }, attrs || {}), ic(name)); }
  function prog(r) { return el('div', { class: 'prog', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(r * 100)) }, el('i', { style: { width: Math.round(Math.max(0, Math.min(1, r)) * 100) + '%' } })); }
  function state(icon, text, act) { return el('section', { class: 'state2', role: act === 'load-error' ? 'alert' : 'status', 'data-act': act }, el('div', { class: 'big' }, ic(icon)), el('p', {}, text)); }
  function once(key) { var s = U.store.get('hw_v2_once', {}); if (s[key]) return false; return true; }
  function seen(key) { var s = U.store.get('hw_v2_once', {}); s[key] = 1; U.store.set('hw_v2_once', s); }
  function grpOf(t) { return U.grp(t); }   // T126 지시형은 문장 묶음
  function long(s) { return String(s || '').length > 14; }

  /* ---------- 판: 위 줄 + 가운데 + 아래 고정줄 ---------- */
  /* T146zb (선생님 11/01 학생) 모든 화면 위 줄 오른쪽 = 허브(me.html)로 한 번에. 하던 곳(세트·문항·펼친 묶음)은 이 기기에 저장 → 돌아오면 그 문항 */
  App.prototype.homeUrl = function () { return 'me.html?k=' + encodeURIComponent(this.key) + (U.PREVIEW ? '#preview' : ''); };
  App.prototype.savePos = function () {
    if (!this.day || this.dayOverride) return;
    U.store.set('hw_pos_' + String(this.key).slice(0, 80), { d: this.day.dayset_id, v: this.view === 'task' ? 'task' : 'list', t: this.view === 'task' ? this.cur : null, g: this._openG || this.g || null, at: Date.now() });
  };
  App.prototype.restorePos = function () {
    if (this._posDone || !this.day || this.dayOverride) return false;
    this._posDone = true;
    var p = U.store.get('hw_pos_' + String(this.key).slice(0, 80), null);
    if (!p || p.d !== this.day.dayset_id || Date.now() - (p.at || 0) > 12 * 3600e3) return false;
    if (p.g) this._openG = p.g;
    var t = p.v === 'task' && p.t ? this.task(p.t) : null;
    if (t && !finished(t)) { this.goTask(t.task_id); return true; }
    return false;
  };
  App.prototype.shell = function (top, mid, foot) {
    var self = this;
    if (top && this.key && this.view !== 'intro' && !top.querySelector('[data-act="hub"]')) {
      var hb = el('a', { class: 'icon hub-home', href: this.homeUrl(), 'aria-label': U.tx('Home', '처음 화면', 1), 'data-act': 'hub', onclick: function () { self.savePos(); } }, ic('home'));
      top.appendChild(hb);
    }
    this.savePos();
    this.root.innerHTML = '';
    var app = el('main', { class: 'app', 'data-view': this.view });
    app.appendChild(top); app.appendChild(mid);
    if (foot && foot.childNodes.length) app.appendChild(foot);
    this.root.appendChild(app);
    return app;
  };
  App.prototype.topToday = function (title) {
    var self = this, d = this.data || {}, hasNote = this.hasNotice();
    if (this.dayOverride) return el('header', { class: 'bar-top back' }, iconBtn('back', L.back, function () { self.dayOverride = null; self.view = 'list'; self.load(true); }, { 'data-act': 'back-today' }), el('h1', {}, title));
    return el('header', { class: 'bar-top' }, el('h1', {}, title || L.today),
      d.streak ? el('button', { class: 'streak', type: 'button', 'aria-label': L.prog + ' · ' + d.streak + ' ' + L.streak, 'data-act': 'streak', onclick: function () { self.renderProgress(); } }, ic('flame'), String(d.streak)) : null,
      d.student ? el('button', { class: 'icon', type: 'button', 'aria-label': L.menu, 'data-act': 'menu', onclick: function () { self.openMenu(); } }, ic(hasNote ? 'bell' : 'menu'), hasNote ? el('i', { class: 'dot' }) : null) : null);
  };
  App.prototype.hasNotice = function () {
    var d = this.data || {};
    if (this.dayOverride) return false;
    var sn = fbSeen();   // T125b 이미 본 선생님 코멘트는 다시 열어도 알림 점 안 띄움(선생님 11/10)
    return !!((d.unread_notifs || []).length || (d.marks || []).some(function (m) { return m.status === 'approved' && !sn[mKey(m)]; }) || (d.previous || []).some(function (p) { return fbN(p) && !sn[pKey(p)]; }));
  };
  /* T125b 선생님 코멘트: 본 것 기억(hw_fb_seen) + 학생이 고정한 것(hw_fb_pin, 홈 위 작은 줄). 이 기기만, 서버 0 */
  function pKey(p) { return 'p:' + p.dayset_id + ':' + p.feedback + (p.feedback_ai ? ':a' + p.feedback_ai : ''); }   // 04-16 AI 몫이 없으면 옛 열쇠 그대로
  function fbN(p) { return (p.feedback || 0) + (p.feedback_ai || 0); }   // 04-16 선생님 글 + 공개된 AI 피드백(서버 TODAY_AI_FB 켜짐일 때만 옴)
  function mKey(m) { return 'm:' + (m.mark_id || m.id || m.text); }
  function fbSeen() { return U.store.get('hw_fb_seen', {}); }
  function fbSeeAll(d) { var sn = fbSeen(); (d.previous || []).forEach(function (p) { if (fbN(p)) sn[pKey(p)] = 1; }); (d.marks || []).forEach(function (m) { if (m.status === 'approved') sn[mKey(m)] = 1; }); U.store.set('hw_fb_seen', sn); }
  function fbPins() { return U.store.get('hw_fb_pin', []); }
  function fbPin(p, on) { var l = fbPins().filter(function (x) { return x.d !== p.dayset_id; }); if (on) l.unshift({ d: p.dayset_id, ld: p.local_date, n: p.feedback || p.feedback_ai || 0 }); U.store.set('hw_fb_pin', l.slice(0, 3)); }

  /* ---------- 불러오기: 로딩 = 빈 칸 4개, 오류 = 한 줄 + 다시 시도 ---------- */
  var oldLoad = App.prototype.load;
  App.prototype.load = function (silent) {
    var self = this;
    if (!this._qsDone) {   // 12/06 허브에서 바로: ?day=<세트 id> = 그 날 · ?todo=1 = 남은 과제 목록. 주소에서는 지움(새로 고침하면 오늘로)
      this._qsDone = true;
      var qd = U.qs('day'), qt = U.qs('todo') === '1';
      if (qd && /^[A-Za-z0-9_-]{3,60}$/.test(qd) && !(U.PREVIEW && U.hs('t'))) { this.dayOverride = qd; this._fromTodo = qd; }
      if (qt) this._wantTodo = true;
      if (qd || qt) { try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])(day|todo)=[^&#]*/g, '$1').replace(/[?&]+$/, '').replace(/&&+/g, '&').replace(/\?&/, '?') + location.hash); } catch (e) { /* 그대로 */ } }
    }
    if (!silent) { this.view = 'list'; if (!this.cached()) this.skeleton(); }   // T146a 저장본이 있으면 빈 칸 없이 바로 그림
    var p = oldLoad.call(this, true);
    return p && p.then ? p.then(function (r) { if (self.root.querySelector('[data-act="load-error"]')) self.renderError(self._lastErr); return r; }) : p;
  };
  App.prototype.skeleton = function () {
    this.shell(el('header', { class: 'bar-top' }, el('h1', {}, L.today)),
      el('section', { class: 'screen', 'aria-busy': 'true', 'data-act': 'loading' }, el('div', { class: 'skel', style: { minHeight: '96px' } }), el('div', { class: 'skel' }), el('div', { class: 'skel' }), el('div', { class: 'skel' })));
  };
  App.prototype.renderError = function () {
    var self = this, msg = (this.root.querySelector('[data-act="load-error"] p') || {}).textContent || '';
    var bad = /not valid/.test(msg);
    var st = state(bad ? 'chat' : 'wifi', bad ? L.badKey : L.err, 'load-error');
    if (bad && U.keyPasteBox && !U.PREVIEW) {   // 12/11 HW2 A1 막다른 화면 없앰: 'Link needed' 와 같은 붙여 넣기 칸 + 새 링크 받기 한 줄 (선생님 연락 주소가 설정에 없어 단추가 아니라 글)
      var kp = U.keyPasteBox(/student2\.html$/.test(location.pathname) ? 'student2.html' : 'student.html', 'btn pri'), kp0 = kp.querySelector('p'), ki = kp.querySelector('input');
      if (kp0) kp0.remove(); if (ki) { ki.placeholder = U.tx('Paste your homework link', '과제 링크 붙여 넣기'); ki.setAttribute('aria-label', ki.placeholder); }
      st.appendChild(kp); st.appendChild(el('p', { class: 'hint1', 'data-act': 'ask-new-link' }, U.tx('Ask Dongjae for a new link', '선생님께 새 링크 받기')));
    }
    this.shell(el('header', { class: 'bar-top' }, el('h1', {}, L.today)), st,
      bad ? null : el('footer', { class: 'foot' }, this.dayOverride ? B(L.back, 'ghost', function () { self.dayOverride = null; self.load(); }, { 'data-act': 'back-today' }) : null, B(L.retry, 'pri', function () { self.load(); }, { 'data-act': 'retry' })));
  };

  /* ---------- 화면 고르기 ---------- */
  App.prototype.render = function () {
    U.camHint = L.camHint;   // T108e 카메라 안내도 설정 언어 하나
    if (!this.data.student.consent_at) { this.root.innerHTML = ''; return this.renderIntro(); }
    if (this.day && U.todo) U.todo.note(this.key, this.day);   // 12/06 이 세트의 남은·건너뛴 문항 수 (남은 과제 목록)
    if (this._wantTodo) { this._wantTodo = false; this.view = 'todo'; }
    if (this.view === 'todo') return this.renderTodo();
    if (this.view === 'nextwait' && this._nextBusy) return this.root.querySelector('[data-act="next-loading"]') ? null : this.waitNext();   // 11/23 다음 과제 받는 중에는 다른 다시 그리기가 화면을 덮지 않음
    if (this.view === 'task' && this.task(this.cur)) return this.renderTask();
    if (this.view === 'progress' && this._prog) return this.drawProgress(this._prog);
    if (this.view === 'settings') return this.renderSettings();
    if (this.view === 'langs') return this.renderLangs();
    this.view = 'list'; this.open = null;
    if (this.restorePos()) return;   // T146zb 허브에서 돌아오면 하던 문항
    var out = this.renderList(); this.hello(); return out;
  };
  /* T146t 처음 열 때·업데이트 뒤 한 번: 짧은 인사 + 화면 언어 안내 (기본 = 영어). 알겠어요 = 그대로 · 설정할게요 = 언어 칸으로 */
  var HELLO_V = '2026-10-31';
  App.prototype.hello = function () {
    if (this._hello || document.querySelector('[data-act="hello-sheet"]')) return;
    if (U.PREVIEW ? !/hello/.test(location.hash) : U.store.get('hw_hello', '') === HELLO_V) return;   // 선생님 미리 보기는 #preview&hello 일 때만
    var self = this; this._hello = 1;
    var done = function () { if (!U.PREVIEW) U.store.set('hw_hello', HELLO_V); };
    var sh = el('div', { class: 'sheet bottom', role: 'dialog', 'aria-label': 'Hello', 'data-act': 'hello-sheet' }, el('div', { class: 'wrap' },
      el('h2', {}, U.tx('Hi! Welcome to your homework.', '안녕하세요! 과제에 오신 걸 환영해요.')),
      el('p', { class: 'small', 'data-act': 'hello-note' }, U.tx('The screen is in English. You can use more Korean in Settings → Language.', '화면은 영어로 시작해요. 설정 → 언어에서 한국어를 더 쓸 수 있어요.')),
      el('div', { class: 'actions' },
        B(U.tx('Got it', '알겠어요'), 'pri', function () { done(); sh.remove(); }, { 'data-act': 'hello-ok' }),
        B(U.tx('Set language', '설정할게요'), '', function () { done(); sh.remove(); self._back = 'list'; self.view = 'langs'; self.render(); window.scrollTo(0, 0); }, { 'data-act': 'hello-lang' }))));
    document.body.appendChild(sh);
  };
  App.prototype.rerenderList = function () { this.render(); };
  App.prototype.toggle = function (tid) { this.goTask(tid); };
  App.prototype.openNotif = function (n) {
    this.data.unread_notifs = (this.data.unread_notifs || []).filter(function (x) { return x.notif_id !== n.notif_id; });
    U.call('student.notif', { key: this.key, notif_id: n.notif_id, event: 'opened' }).catch(function () {});
  };

  /* ---------- 처음 한 번: 동의 (T108d, 설정 언어 하나) ---------- */
  App.prototype.renderIntro = function () {
    var self = this, s = this.data.student, minor = s.minor;
    var go = B(L.start, 'pri', function () {
      go.disabled = true;
      U.call('student.consent', { key: self.key, guardian: !!minor }).then(function () { self.data.student.consent_at = new Date().toISOString(); self.render(); },
        function (e) { go.disabled = false; U.toast(e.message); });
    }, { 'data-act': 'consent', disabled: minor ? true : null });
    var scr = el('section', { class: 'screen intro2', 'data-act': 'intro' }, el('p', { class: 'cap' }, L.introOnce),
      el('ul', { class: 'intro-list' }, L.intro.map(function (x) { return el('li', {}, x.replace('{m}', String(s.daily_min || 30))); })),
      minor ? el('label', { class: 'row-card static check2' }, el('input', { type: 'checkbox', 'data-act': 'guardian', onchange: function (e) { go.disabled = !e.target.checked; } }), el('span', { class: 't wrap2' }, L.guardian)) : null);
    this.view = 'intro';
    return this.shell(el('header', { class: 'bar-top' }, el('h1', {}, L.introT)), scr, el('footer', { class: 'foot' }, go));
  };

  /* ---------- ① 목록: 제목 + 핵심 숫자(끝낸 묶음/전체) + 묶음 행 + 「이어서」 하나 ---------- */
  App.prototype.groups = function () {
    var tasks = this.day.tasks;
    return GORDER.map(function (g) {
      var ts = tasks.filter(function (t) { return grpOf(t) === g; });
      return { g: g, ts: ts, n: ts.filter(finished).length, r: ts.filter(realDone).length };   // 12/06 n = 넘어가기용(건너뜀 포함) · r = 정말 한 것(건너뜀 뺌)
    }).filter(function (x) { return x.ts.length; });
  };
  function realDone(t) { return t.status === 'sent' || t.status === 'done'; }
  /** 12/11 HW2 B1 남은 분: 안 끝난 문항의 est(분)를 남은 단계 비율만큼 더함. est 가 없으면 0 (그때는 남은 문항 수를 보임) */
  function minutesLeft(day) {
    return Math.round((day.tasks || []).reduce(function (a, t) {
      if (finished(t)) return a;
      var n = (t.steps || []).length, d = (t.steps || []).filter(function (x) { return x.sub; }).length;
      return a + (Number(t.est) || 0) * (n ? (n - d) / n : 1);
    }, 0));
  }   // 12/06 건너뜀은 '끝'으로 세지 않음 (숫자·'다 했어요'에만. 다음 문항 고르기는 finished 그대로)
  /* 11/26 (선생님) "과거에 한두 개라도 했다면 오늘은 새로운 과제. 하다 만 과제는 먼저 할지, 오늘 것 끝낸 다음에 할지 고르게."
   * 날짜 넘기기는 클라우드(cloud/hw/od_advance.py, 한 시간마다)가 함. 여기는 묻기만:
   *  - 하다 만 세트 목록 = 수시 갱신 학생은 학생 사본 파일의 left(cloud/hw/snap_fill.py), 매일 학생은 서버 backlog 중 손댄 날(LEFT_DAILY 켰을 때).
   *  - 오늘 세트에 아직 손대지 않았을 때 목록 맨 위에 한 번 묻고(이 기기에 기억), '오늘 것부터'면 오늘 것을 끝낸 화면에서 다시 권함.
   *  - 그 세트를 끝내면 이 기기에 표시(사본 파일이 한 시간 늦어도 다시 안 물음). 서버 쓰기 없음. */
  var LEFT_DAILY = true;   // 11/26 2단계: 매일 방식 학생도(서버 backlog 중 손댄 날)
  function leftDone() { return U.store.get('hw_left_done', {}); }
  function leftMark(id) { var m = leftDone(); m[id] = Date.now(); var ks = Object.keys(m); if (ks.length > 40) ks.sort(function (a, b) { return m[a] - m[b]; }).slice(0, ks.length - 40).forEach(function (k) { delete m[k]; }); U.store.set('hw_left_done', m); }
  function leftWhen(x, tz) {   // 그 과제를 한 날(없으면 계획 날) → ['Nov 19', '11월 19일']
    var dt = x.last ? new Date(x.last) : null, ymd = null;
    if (dt && !isNaN(dt)) { try { ymd = new Intl.DateTimeFormat('en-CA', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).format(dt); } catch (e) { ymd = null; } }
    ymd = ymd || String(x.date || x.local_date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
    var m = +ymd.slice(5, 7), dd = +ymd.slice(8, 10);
    return [['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] + ' ' + dd, m + '월 ' + dd + '일'];
  }
  App.prototype.leftName = function () { return 'hw_left_ask_' + String(this.key).slice(0, 80); };
  /** 하다 만 세트 하나(가장 최근) 또는 null */
  App.prototype.leftOne = function () {
    var self = this, d = this.data || {}, cur = d.day && d.day.dayset_id, done = leftDone();
    var list = d.schedule_mode === 'on_demand' ? (this._left || []) : LEFT_DAILY ? (d.backlog || []).filter(function (x) { return x.ratio > 0; }).map(function (x) { return { dayset_id: x.dayset_id, date: x.local_date, ratio: x.ratio }; }) : [];
    return list.filter(function (x) { return x && x.dayset_id && x.dayset_id !== cur && !done[x.dayset_id] && !(self._blDone || {})[x.dayset_id] && x.ratio < 0.999; })[0] || null;
  };
  App.prototype.leftLoad = function () {
    var self = this;
    if (this._leftAsked || U.PREVIEW || !U.snap) return;
    this._leftAsked = true;
    U.snap.load(this.key).then(function (o) {
      self._left = o && Array.isArray(o.left) ? o.left.slice(0, 3) : [];
      if (self._left.length && self.view === 'list' && !self.open && !self.dayOverride && self.day && self.root.querySelector('#taskList')) self.render();
    });
  };
  /** 목록 맨 위 물음(오늘 세트에 아직 손대지 않았고, 이 세트에서 아직 안 골랐을 때만) */
  App.prototype.leftAsk = function () {
    var self = this, d = this.data || {}, day = this.day;
    if (this.dayOverride || U.PREVIEW || !day) return null;
    var x = this.leftOne(); if (!x) return null;
    var a = U.store.get(this.leftName(), null);
    if (a && a.day === day.dayset_id) return null;   // 오늘 세트마다 한 번만 물음(하다 만 세트가 여럿이어도)
    if (day.tasks.some(function (t) { return t.status !== 'todo' || t.steps.some(function (st) { return st.sub; }); }) || (this.box.mem || []).length) return null;
    var w = leftWhen(x, d.student && d.student.tz); if (!w) return null;
    var pick = function (c) { U.store.set(self.leftName(), { id: x.dayset_id, day: day.dayset_id, c: c, at: Date.now() }); if (c === 'first') { self._fromLeft = x.dayset_id; self.goDay(x.dayset_id); } else self.render(); };
    return el('section', { class: 'left-ask', 'data-act': 'left-ask', role: 'group', 'aria-label': U.tx('Unfinished homework', '하다 만 과제', 2) },
      el('p', { class: 'left-t' }, U.tx('You have unfinished homework from ' + w[0] + '.', w[1] + '에 하다 만 과제가 있어요.', 2)),
      el('p', { class: 'left-q' }, U.tx('Which one first?', '어느 것부터 할까요?', 2)),
      el('div', { class: 'left-row' },
        B(U.tx(w[0] + ' first', w[1] + ' 것부터', 1), 'ghost', function () { pick('first'); }, { 'data-act': 'left-first' }),
        B(U.tx('Today’s first', '오늘 것부터', 1), 'pri', function () { pick('later'); }, { 'data-act': 'left-later' })));
  };
  /* 11/26 (선생님: S136·S012 '아직 안 했는데 벌써 한 걸로 나와요') 며칠 전에 시작하고 멈춘 세트를 다시 열면, 체크가 그날 한 것임을 한 줄로.
   * 가장 이른 제출(없으면 연 시각)이 학생 현지 날짜로 오늘보다 앞이고, 아직 다 끝나지 않았을 때만. */
  function startedNote(day, tz) {
    var first = null;
    (day.tasks || []).forEach(function (t) { (t.steps || []).forEach(function (x) { var a = x.sub && x.sub.submitted_at; if (a && (!first || a < first)) first = a; }); });
    first = first || day.opened_at;
    if (!first) return null;
    var all = (day.tasks || []).every(function (t) { return t.status === 'done' || t.status === 'sent' || t.status === 'skipped'; });
    if (all) return null;
    var dt = new Date(first); if (isNaN(dt)) return null;
    var loc = function (o) { try { return new Intl.DateTimeFormat(o.l, Object.assign({ timeZone: tz || undefined }, o.f)).format(dt); } catch (e) { return new Intl.DateTimeFormat(o.l, o.f).format(dt); } };
    var ymd = loc({ l: 'en-CA', f: { year: 'numeric', month: '2-digit', day: '2-digit' } });
    if (!(ymd < U.todayIn(tz))) return null;
    var m = +ymd.slice(5, 7), dd = +ymd.slice(8, 10), en = loc({ l: 'en-US', f: { month: 'short', day: 'numeric' } });
    return el('p', { class: 'hint1', style: { textAlign: 'left' }, 'data-act': 'started-note' },
      U.tx('You started this homework on ' + en + '. The ticks are what you did then. Just do the rest.',
        m + '월 ' + dd + '일에 시작한 과제예요. 체크된 것은 그때 한 거예요. 나머지만 하면 돼요.', 2));
  }
  App.prototype.renderList = function () {
    var self = this, d = this.data, day = this.day;
    var title = this.dayOverride ? H.dayName(day.local_date, d.day.local_date) : L.today;
    var top = this.topToday(title), foot = el('footer', { class: 'foot' });
    if (day.skipped_at && !this.dayOverride) {
      var planned = day.skip_reason === 'rest';
      foot.appendChild(B(L.unskip, 'pri', function () { self.skip(true); }, { 'data-act': 'unskip' }));
      return this.shell(top, state('moon', planned ? L.restPlanned : L.rest, 'rest-day'), foot);
    }
    if (!day.tasks.length) {
      var fb = day.waiting_review && !this.dayOverride ? day.fallback : null;
      if (fb) foot.appendChild(B(L.finishOld, 'pri', function () { self.dayOverride = fb.dayset_id; self.load(true); }, { 'data-act': 'fallback' }));
      return this.shell(top, day.waiting_review ? state('clock', L.wait, 'waiting-review') : state('inbox', L.empty, 'empty-day'), foot);
    }
    var gs = this.groups(), doneG = gs.filter(function (x) { return x.r === x.ts.length; }).length;
    var skipTs = [], earlier = this.todoRows();
    gs.forEach(function (x) { x.ts.forEach(function (t) { if (t.status === 'skipped') skipTs.push(t); }); });
    var scr = el('section', { class: 'screen' });
    this.leftLoad();
    var ask = this.leftAsk(); if (ask) scr.appendChild(ask);
    if (this.dayOverride && gs.length && gs.every(function (x) { return x.n === x.ts.length; })) leftMark(this.dayOverride);   // (건너뜀 포함 '끝' = 예전 그대로)   // 하다 만 세트를 끝냄 → 다시 안 물음
    var nAll = day.tasks.length, nDone = day.tasks.filter(realDone).length, minLeft = minutesLeft(day), allFin = day.tasks.every(finished);   // 12/11 HW2 B1 묶음 수 대신 문항 수와 남은 분
    var heroBig = allFin ? [String(nDone), el('small', {}, U.tx(' of ' + nAll + ' done', '/' + nAll + ' 끝', 2))]
      : minLeft > 0 ? [String(minLeft), el('small', {}, U.tx(' min left', '분 남음', 2))] : [String(nAll - nDone), el('small', {}, U.tx(' items left', '문항 남음', 2))];
    var heroSub = allFin ? null : nDone ? U.tx(nDone + ' of ' + nAll + ' done', nAll + '문항 중 ' + nDone + '개 끝', 2) : U.tx(nAll + (nAll === 1 ? ' item' : ' items'), nAll + '문항', 2);
    scr.appendChild(el('div', { class: 'hero2', 'data-act': 'hero', 'data-min': String(minLeft), 'data-items': String(nAll), 'data-done': String(nDone) },
      el('div', { class: 'hero-n', 'data-act': 'hero-n' }, heroBig), heroSub ? el('p', { class: 'hero-sub', 'data-act': 'hero-sub' }, heroSub) : null, prog(nAll ? nDone / nAll : 0),
      day.waiting_review ? el('p', { class: 'hint1', style: { textAlign: 'left' }, 'data-act': 'waiting-review' }, L.waitShort) : null,
      startedNote(day, d.student && d.student.tz),
      skipTs.length ? el('button', { class: 'linkbtn', type: 'button', 'data-act': 'skip-redo-all', 'data-n': String(skipTs.length), onclick: function () { var t = skipTs[0]; self.unskipTask(t); self.goTask(t.task_id); } },
        U.tx('Skipped ' + skipTs.length + ' · Do them now', '건너뜀 ' + skipTs.length + '개 · 지금 하기', 2)) : null,
      earlier.length ? el('button', { class: 'linkbtn', type: 'button', 'data-act': 'todo-link', 'data-n': String(earlier.length), onclick: function () { self.openTodo(); } },
        U.tx('Earlier homework: ' + earlier.length + (earlier.length === 1 ? ' day' : ' days') + ' · What to do first', '지난 과제 ' + earlier.length + '일 · 무엇부터 할까요', 2)) : null));
    if (!this.dayOverride) {
      var snFb = fbSeen(), unreadPrev = (d.previous || []).filter(function (p) { return fbN(p) && !snFb[pKey(p)]; }), tchN = unreadPrev.filter(function (p) { return p.feedback; }).length;
      if (unreadPrev.length) {
        var topPrev = unreadPrev.filter(function (p) { return p.feedback; })[0] || unreadPrev[0], fbAns = unreadPrev.reduce(function (a, p) { return a + (p.feedback || 0); }, 0);
        scr.appendChild(el('button', { class: 'fb-banner', type: 'button', 'data-act': 'fb-unread-banner', 'data-kind': tchN ? 'teacher' : 'ai', onclick: function () { self.dayOverride = topPrev.dayset_id; self.view = 'list'; self.load(true); } },
          el('span', { class: 'fb-b-ic', 'aria-hidden': 'true' }, ic('check')),
          el('span', { class: 'fb-b-t' }, tchN ? U.tx('Dongjae checked ' + fbAns + (fbAns === 1 ? ' answer' : ' answers'), '선생님이 답 ' + fbAns + '개를 봤어요', 2)
            : U.tx('Your answers were checked (' + unreadPrev.length + ')', '답 확인이 끝났어요 (' + unreadPrev.length + '건)', 2),
            el('span', { class: 'fb-b-d', 'data-act': 'fb-banner-day' }, H.dayName(topPrev.local_date, d.day.local_date))),   // 12/11 HW2 어느 날 것인지 둘째 줄
          el('span', { class: 'fb-b-go', 'aria-hidden': 'true' }, '›')));
      }
      fbPins().filter(function (x) { return (d.previous || []).some(function (p) { return p.dayset_id === x.d; }); }).forEach(function (x) {   // T125b 고정한 코멘트만 작게
        scr.appendChild(el('button', { class: 'pin-line', type: 'button', 'data-act': 'fb-pinned', onclick: function () { self.dayOverride = x.d; self.view = 'list'; self.load(true); } },
          ic('bookmark'), H.dayName(x.ld, d.day.local_date) + ' · ' + x.n + ' ' + L.comments));
      });
    }
    // T108d: 묶음 행을 누르면 그 아래 문항 목록이 펼쳐짐(새 화면 아님, 한 번에 하나, 300ms ease-out, 줄이기 설정이면 바로). 문항 행 → 문항 화면
    var list = el('div', { class: 'list', id: 'taskList' });
    if (this._openG && !gs.some(function (x) { return x.g === self._openG; })) this._openG = null;
    gs.forEach(function (x) {   // 12/11 HW2 B3 순서 고정: 끝난 묶음도 제자리 (옛: 끝나면 맨 아래로)
      var all = x.r === x.ts.length, open = self._openG === x.g, pid = 'sub-' + x.g;
      var sub = el('div', { class: 'sub' + (open ? ' open' : ''), id: pid, 'data-act': 'group-body', 'data-group': x.g },
        el('div', { class: 'sub-in' }, x.ts.map(function (t) { return self.subRow(t); })));
      var row = el('button', { class: 'row-card' + (all ? ' done' : ''), type: 'button', 'data-group': x.g, 'data-act': 'group', 'aria-expanded': String(open), 'aria-controls': pid,
        onclick: function () { self.toggleGroup(x.g); } },
        el('span', { class: 'ic' }, ic(GI[x.g] || 'lines')), el('span', { class: 't' }, L.g[x.g] || x.g),
        self.sendBadge(x.ts.map(function (t) { return t.task_id; })),
        all ? el('span', { class: 'chk', 'aria-label': L.done }, ic('check')) : el('span', { class: 'n' }, x.r + '/' + x.ts.length),
        el('span', { class: 'chev' }, ic('chev')));
      list.appendChild(el('div', { class: 'grp' + (open ? ' open' : '') }, row, sub));
    });
    scr.appendChild(list);
    if (gs.some(function (x) { return x.n < x.ts.length; }) && (doneG || day.tasks.some(function (t) { return t.steps.some(function (x) { return x.sub; }); }) || (this.box.mem || []).length || this.box.state().nl)) scr.appendChild(this.saveNode());   // T146zf 학생 'I hope it went through' → 저장 상태를 늘 한 줄로
    var nextG = gs.filter(function (x) { return x.n < x.ts.length; })[0];
    var begun = day.tasks.some(function (t) { return t.status !== 'todo' || (t.steps || []).some(function (x) { return x.sub; }); }) || (this.box.mem || []).length;
    if (nextG) foot.appendChild(B(begun ? L.go : L.start, 'pri', function () { self.goGroup(nextG.g); }, { 'data-act': 'continue' }));   // 12/11 HW2 처음은 Start, 하다 만 날은 Continue
    else {   // 12/06 건너뛴 문항·지난 날 남은 과제가 있으면 'All done' 이라고 하지 않음
      var endT = skipTs.length ? U.tx('Finished for now', '일단 끝', 2) : earlier.length ? U.tx('This day is done', '이날 과제 끝', 2) : L.allDone;
      scr.insertBefore(this.saveNode(), scr.firstChild); scr.appendChild(el('p', { class: 'hint1 vh', 'data-act': 'all-done', 'data-left': skipTs.length || earlier.length ? '1' : '0' }, endT)); scr.appendChild(this.endCard(skipTs.length, earlier.length)); this.moreButtons(foot);   // 12/11 HW2 all-done 줄은 같은 말이 끝 카드 제목에 있어 눈에는 한 번만(vh)
    }   // T146zx 끝 화면 맨 위 = 보내는 중 / Done ✓
    U.activeDay(day.dayset_id);   // T146q A4 이 세트를 보고 있는 시간
    if (U.activeKind) U.activeKind('');
    return this.shell(top, scr, foot);
  };
  /* T146q (선생님 A4) 끝 화면: 회색 글 한 줄 대신 — 화면을 보고 있던 시간 + 분량·난도 3단계(이모지 + 낱말, 설정 언어). 답은 서버(daysets.end_json) */
  function END_Q() { return [['amount', U.tx('How much was it?', '양은 어땠어요?', 1), [['less', '', U.tx('Too little', '적어요', 1)], ['ok', '', U.tx('Just right', '적당해요', 1)], ['more', '', U.tx('Too much', '많아요', 1)]]],   // 12/11 HW2 J2 이모지 뺌 (보내는 값 less·ok·more 그대로)
    ['difficulty', U.tx('How hard was it?', '난이도는 어땠어요?', 1), [['easy', '', U.tx('Easy', '쉬워요', 1)], ['ok', '', U.tx('Just right', '적당해요', 1)], ['hard', '', U.tx('Hard', '어려워요', 1)]]]]; }
  /* T146zf 저장 상태 한 줄: 기기 줄(Outbox)이 비면 '모두 저장됨 ✓', 보내는 중이면 '저장하는 중', 실패 뒤 다시 보내기 기다리면 '이 폰에 있음'. 줄이 바뀔 때마다 바로 다시 씀 */
  App.prototype.saveNode = function () {
    var self = this, n = el('div', { class: 'save-state', role: 'status', 'aria-live': 'polite', 'data-act': 'save-state' });
    paintSave(n, this.box);
    if (!this._saveHook) { this._saveHook = 1; this.box.onChange(function () {
      [].forEach.call(document.querySelectorAll('[data-act="save-state"]'), function (x) { paintSave(x, self.box); });
      if (self.box.state().s === 'saved') [].forEach.call(document.querySelectorAll('div[data-act="sending-note"].tiny'), function (x) { x.textContent = x.getAttribute('data-hand') ? U.tx('Saved ✓ Your mark comes in a few minutes.', '저장했어요 ✓ 채점 결과는 몇 분 뒤에 나와요.') : U.tx('Saved ✓', '저장했어요 ✓'); });
      var p = self.pendingIds();   // T146zx 다 보낸 행의 '보내는 중' 표 지우기
      [].forEach.call(document.querySelectorAll('[data-act="row-sending"]'), function (x) { if (!(x.getAttribute('data-ids') || '').split(' ').some(function (k) { return p[k]; })) x.remove(); });
    }); }
    return n;
  };
  function paintSave(n, box) {   // 12/04 저장 못 한 답이 있으면 띠 아래에 중립 한 줄 (빨간 띠 아님)
    paintSave0(n, box);
    var x = box.state();
    if (!U.PREVIEW && x.nl && x.s !== 'failed') n.appendChild(unsavedNote(box));
  }
  /** 12/04 '저장 못 한 답' 안내: 과제가 바뀌어 서버가 받을 수 없는 답 — 쓴 글은 이 폰에 남음 · 보기 · 확인(안내만 닫음, 기록은 남음) */
  function unsavedNote(box) {
    var ls = box.lost.filter(function (it) { return !it.seen; }), k = ls.length;
    var w = el('div', { class: 'unsaved-note', 'data-act': 'unsaved-note' },
      el('span', { class: 'sbar-s' }, U.tx(k + (k > 1 ? ' answers' : ' answer') + ' could not be saved because this homework was changed. What you wrote is kept on this phone.',
        '과제가 바뀌어서 답 ' + k + '개는 저장하지 못했어요. 쓴 답은 이 폰에 남아 있어요.')));
    var list = el('ul', { class: 'unsaved-list', hidden: 'hidden' });
    ls.forEach(function (it) { list.appendChild(el('li', { lang: 'ko' }, U.answerText(it.payload) || U.tx('(no text)', '(글 없음)'))); });
    w.appendChild(B(U.tx('See', '보기', 1), 'sm', function () { if (list.hasAttribute('hidden')) list.removeAttribute('hidden'); else list.setAttribute('hidden', 'hidden'); }, { 'data-act': 'unsaved-see' }));
    w.appendChild(B(U.tx('OK', '확인', 1), 'sm', function () { box.seenLost(); }, { 'data-act': 'unsaved-ok' }));
    w.appendChild(list);
    return w;
  }
  function paintSave0(n, box) {   // T146zx 색 띠: 노랑 = 보내는 중 · 초록 = Done ✓ · 빨강 = 다시 보내기 (답은 이 폰에, 뒤에서 자동으로 다시)
    if (U.PREVIEW) { n.setAttribute('data-state', 'preview'); n.textContent = U.tx('Preview — nothing is saved', '미리 보기 — 저장하지 않아요'); return; }
    var x = box.state(), q = x.q, nf = x.nf;
    n.textContent = ''; n.setAttribute('data-n', String(q || nf)); n.setAttribute('data-state', x.s);
    n.className = 'save-state sbar ' + (x.s === 'saved' ? 'ok' : x.s === 'failed' || x.s === 'stuck' ? 'bad' : x.s === 'held' ? 'idle' : 'wait');
    var head = function (t) { n.appendChild(el('b', { class: 'sbar-t' }, t)); }, sub = function (t) { n.appendChild(el('span', { class: 'sbar-s' }, t)); };
    if (x.s === 'held') {   // 12/04 새 세트 넘기기를 서버가 아직 확인 안 함(3분 넘음): '보내는 중…'이 아님 — 정직하게
      head(U.tx('Not sent yet — will send when connected', '아직 안 보냄 — 연결되면 보내요', 1));
      sub(U.tx('Your answers are kept on this phone. They go to Dongjae by themselves when the connection works — you can close the app.', '답은 이 폰에 있어요. 연결되면 저절로 선생님께 가요. 앱을 닫아도 돼요.'));
      n.appendChild(B(U.tx('Try now', '지금 해 보기', 1), 'sm', function () { box.kickAdv(true); }, { 'data-act': 'resend-held' }));
      return;
    }
    if (x.s === 'failed') {   // T146zp 서버가 받지 않은 답: 버리지 않음 (화면 완료 유지)
      head(U.tx('Not saved', '저장 안 됨', 1));
      sub(U.tx(nf + (nf > 1 ? ' answers were' : ' answer was') + ' not saved. Your work is kept on this phone.', '답 ' + nf + '개가 저장되지 않았어요. 이 폰에 남아 있어요.'));
      n.appendChild(B(U.tx('Send again', '다시 보내기', 1), 'sm', function () { box.retryFailed(); }, { 'data-act': 'resend-failed' }));
      return;
    }
    if (x.s === 'saved') { head(U.tx('Saved', '저장됨', 1)); if (x.nl) sub(U.tx('Your other answers are saved.', '다른 답은 저장됐어요.')); return; }   // 12/11 HW2 B4 'Done' 은 하루가 끝났을 때만
    if (x.s === 'stuck') {
      head(U.tx('Not sent yet', '아직 못 보냄', 1));
      sub(U.tx(q + (q > 1 ? ' answers are' : ' answer is') + ' kept on this phone. It keeps trying by itself.', '답 ' + q + '개가 이 폰에 있어요. 저절로 다시 보내요.'));
      n.appendChild(B(U.tx('Send again', '다시 보내기', 1), 'sm', function () { box.next = 0; box.wait = 2000; box.flush(); }, { 'data-act': 'resend-now' }));
      return;
    }
    if (x.s === 'retry' && q) { head(U.tx(q + (q > 1 ? ' answers are' : ' answer is') + ' waiting to send', '보낼 답 ' + q + '개가 기다려요', 1)); sub(U.tx('They’re safe on this phone.', '이 폰에 안전하게 있어요.')); }   // 12/11 HW2 라절 문구
    else { head(x.s === 'retry' ? U.tx('Sending… trying again', '보내는 중… 다시 보내요', 1) : U.tx('Sending…', '보내는 중…', 1));
      sub(U.tx('Your answers are on the way. You can go on — keep this app open.', '답을 보내고 있어요. 다른 걸 해도 돼요 — 앱만 닫지 마세요.')); }   // T125 숫자는 뺌: 답 하나에 ~20초라 새 답을 내면 1→2로 늘어 '안 끝난다'로 보임 (data-n 은 그대로)
    if (x.s === 'retry') n.appendChild(B(U.tx('Send now', '지금 보내기', 1), 'sm', function () { box.next = 0; box.wait = 2000; box.flush(); }, { 'data-act': 'resend-now' }));   // T146zy
  }
  function END_SEND(mine, pl) {   // T131b 두 칸(양·난도)을 한 번에 — 기다리는 사이 누른 것도 같이
    Object.keys(mine).forEach(function (q) { if (q === 'amount' || q === 'difficulty') pl[q] = mine[q]; });
    U.call('student.day_end', pl).then(function () { U.toast(U.tx('Thanks! Dongjae will see this.', '고마워요! 선생님이 볼게요.', 1), 1500); }, function (e) { U.toast(e.message); });
  }
  App.prototype.endCard = function (nSkip, nEarlier) {
    var self = this, day = this.day, id = day.dayset_id, mine = U.store.get('hw_end_' + id, null) || (!this.dayOverride && (this.data || {}).day_end) || {};
    var sec = U.activeSec(id), min = Math.max(1, Math.round(sec / 60));
    var box = el('section', { class: 'endcard', 'data-act': 'end-card' },
      el('div', { class: 'big-ok' }, ic('check')),
      el('p', { class: 'end-t', 'data-act': 'end-title' }, nSkip ? U.tx('Good work today', '오늘 수고했어요', 1) : nEarlier ? U.tx('This day is done', '이날 과제 끝', 1) : L.allDone),
      sec >= 30 ? el('p', { class: 'end-min', 'data-act': 'active-min', 'data-sec': String(sec) }, U.tx('You studied ' + min + ' min on this screen', '이 화면에서 ' + min + '분 공부했어요', 1)) : null);
    END_Q().forEach(function (q) {
      var row = el('div', { class: 'end-row', role: 'group', 'aria-label': q[1], 'data-q': q[0] });
      q[2].forEach(function (o) {
        var b = el('button', { class: 'end-opt' + (mine[q[0]] === o[0] ? ' on' : ''), type: 'button', 'aria-pressed': String(mine[q[0]] === o[0]), 'data-act': 'end-' + q[0], 'data-v': o[0], onclick: function () {
          mine[q[0]] = o[0]; U.store.set('hw_end_' + id, mine);
          [].forEach.call(row.querySelectorAll('.end-opt'), function (x) { var on = x.getAttribute('data-v') === o[0]; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
          var pl = { key: self.key, dayset_id: id, active_sec: U.activeSec(id) }; pl[q[0]] = o[0];
          if (U.PREVIEW) return;
          // T131b 끝 화면 답은 남은 답(녹음 ~20초)이 서버에 다 간 뒤에 보냄 → 서버 기록 순서 = 단계 → 끝 화면 (최대 3분 기다림)
          var t0 = Date.now(), seq = (self._endSeq = (self._endSeq || 0) + 1);
          (function go() {
            if (seq !== self._endSeq) return;   // 그 사이 다른 답을 누름 → 마지막 것만
            var left = self.box && self.box.mem ? self.box.mem.length : 0;
            if (left && Date.now() - t0 < 180000) { setTimeout(go, 2000); return; }
            pl.active_sec = U.activeSec(id); END_SEND(mine, pl);
          })();
        } }, el('span', {}, o[2]));
        row.appendChild(b);
      });
      box.appendChild(el('p', { class: 'end-q' }, q[1])); box.appendChild(row);
    });
    // T146zx 저장 띠는 끝 화면 맨 위 하나만(renderList) — 여기 두 번째 띠는 뺌
    return box;
  };
  /** T146q 다른 날 열기 = 바로 빈 칸 로딩 화면(누르고 아무 일 없는 것처럼 보이지 않게) → 그 날 */
  App.prototype.goDay = function (id) { this.dayOverride = id; this.view = 'list'; this.open = null; this.skeleton(); this.load(true); window.scrollTo(0, 0); };
  /** T146j 다 끝낸 뒤: 밀린 날은 학생이 누를 때만 하나씩('Want more?') · 수시 갱신 학생은 '다음 과제 받기' */
  App.prototype.moreButtons = function (foot) {
    var self = this, d = this.data || {};
    this._blDone = this._blDone || {};
    if (this.dayOverride) this._blDone[this.dayOverride] = 1;
    // 12/06 남은 과제(오래된 날 먼저)가 있으면 큰 단추 = 그다음 날. 다른 길(오늘 과제·다음 과제 받기)은 작은 단추로
    var tl = this.todoRows();
    if (tl.length) {
      foot.appendChild(B(U.tx('Next: ' + U.todo.day(tl[0].date), '다음: ' + U.todo.day(tl[0].date), 1), 'pri', function () { self._fromTodo = tl[0].id; self.goDay(tl[0].id); }, { 'data-act': 'todo-next', 'data-date': tl[0].date }));
      if (this.dayOverride) foot.appendChild(B(U.tx('Go to today’s homework', '오늘 과제 하러 가기', 1), 'ghost', function () { self._fromLeft = null; self._fromTodo = null; self.dayOverride = null; self.view = 'list'; self.skeleton(); self.load(true); window.scrollTo(0, 0); }, { 'data-act': 'todo-today' }));
      else if (d.schedule_mode === 'on_demand' && d.next_set) { var nb3 = B(U.tx('Next homework', '다음 과제', 1), 'ghost', function () { nb3.disabled = true; self.nextSet(); }, { 'data-act': 'next-set' }); foot.appendChild(nb3); }
      return;
    }
    if (this.dayOverride && this._fromLeft === this.dayOverride) {   // 11/26 하다 만 세트를 먼저 끝냄 → 오늘 과제로
      foot.appendChild(B(U.tx('Go to today’s homework', '오늘 과제 하러 가기', 1), 'pri', function () { self._fromLeft = null; self.dayOverride = null; self.view = 'list'; self.skeleton(); self.load(true); window.scrollTo(0, 0); }, { 'data-act': 'left-back' }));
      return;
    }
    var lx = !this.dayOverride ? this.leftOne() : null, lw = lx ? leftWhen(lx, d.student && d.student.tz) : null;
    if (lx && lw && (d.schedule_mode === 'on_demand' || LEFT_DAILY)) {   // 11/26 오늘 것을 끝냄 → 하다 만 과제를 권함
      foot.appendChild(B(U.tx('Finish ' + lw[0] + ' homework', lw[1] + ' 과제 끝내기', 1), 'pri', function () { self._fromLeft = lx.dayset_id; self.goDay(lx.dayset_id); }, { 'data-act': 'left-finish' }));
      if (d.schedule_mode === 'on_demand' && d.next_set) { var nb2 = B(U.tx('Next homework', '다음 과제', 1), 'ghost', function () { nb2.disabled = true; self.nextSet(); }, { 'data-act': 'next-set' }); foot.appendChild(nb2); }
      return;
    }
    if (d.schedule_mode === 'on_demand' && !this.dayOverride) {
      if (!d.next_set) { foot.appendChild(el('p', { class: 'hint1', 'data-act': 'next-wait' }, U.tx('Your next homework is being prepared.', '다음 과제를 준비하고 있어요.'))); return; }
      var nb = B(U.tx('Next homework', '다음 과제', 1), 'pri', function () { nb.disabled = true; self.nextSet(); }, { 'data-act': 'next-set' });
      foot.appendChild(nb); return;
    }
    // T146q (선생님 L6·A3·A10) 밀린 날이 있으면 'Do an earlier day', 없으면 다음 날 미리 하기. 첫 과제 학생(밀린 날 없음)도 같은 규칙
    var nx = (d.backlog || []).filter(function (x) { return !self._blDone[x.dayset_id] && x.dayset_id !== self.dayOverride; })[0];
    if (nx) { foot.appendChild(B(U.tx('Want more? Do an earlier day', '더 할래요? 밀린 과제 하기', 1), 'pri', function () { self.goDay(nx.dayset_id); }, { 'data-act': 'more-backlog' })); return; }
    var ah = (d.ahead || []).filter(function (x) { return !self._blDone[x.dayset_id] && x.dayset_id !== self.dayOverride; })[0];
    if (ah) foot.appendChild(B(U.tx('Get ahead: try tomorrow’s', '내일 과제 미리 하기', 1), 'pri', function () { self.goDay(ah.dayset_id); }, { 'data-act': 'more-ahead', 'data-date': ah.local_date }));
  };

  /* 11/23 '다음 과제 받기'. 옛: 단추만 흐려진 채 서버 두 번(넘기기 + 새 세트, 합쳐 30~40초)을 기다림 → 멈춘 것처럼 보였음.
   * ① 누르면 바로 '가져오는 중' 화면(얼마나 걸리는지 한 줄). ② 화면이 저장본으로 그린 것이라 서버 확인이 아직이면(또는 30분 넘게 확인이 없었으면)
   *   먼저 지금 세트를 서버에 물음: 이미 다음 세트로 넘어가 있으면(다른 기기·자동 넘김) 그 세트를 그대로 보여 주고 넘기지 않음 = 한 세트를 건너뛰지 않음.
   * ③ 넘기기 전에 저장본을 지움(넘기는 중에 앱을 닫아도 옛 세트 + 단추로 다시 열리지 않게). ④ 넘긴 뒤 새 세트를 못 받으면 처음부터 다시 불러옴(옛 화면으로 안 돌아감).
   * 뒤에서 받던 옛 세트 값은 _gen 으로 버림. 서버 동작·기록은 그대로(student.next_set 한 번 → student.today 한 번) */
  App.prototype.waitNext = function () {
    var self = this; this.view = 'nextwait';
    var hint = el('p', { class: 'hint1', 'data-act': 'next-hint' }, U.tx('This usually takes about half a minute. Please keep this screen open.', '보통 30초쯤 걸려요. 화면을 그대로 두세요.'));
    var scr = el('section', { class: 'state2', role: 'status', 'aria-busy': 'true', 'data-act': 'next-loading' },
      el('div', { class: 'big' }, ic('clock')), el('p', {}, U.tx('Getting your next homework', '다음 과제를 가져오고 있어요')),
      el('div', { class: 'nx-bar', 'aria-hidden': 'true' }, el('i')), hint);
    clearTimeout(this._nxT);
    this._nxT = setTimeout(function () { if (hint.isConnected) hint.textContent = U.tx('Still working. The server is slow right now. Please keep this screen open.', '아직 가져오는 중이에요. 지금 서버가 느려요. 화면을 그대로 두세요.'); }, 50000);
    return this.shell(el('header', { class: 'bar-top' }, el('h1', {}, L.today)), scr);
  };
  App.prototype.nextSet = function () {
    var self = this, from = this.day && this.day.dayset_id, old = this.data;
    if (this._nextBusy) return this._nextBusy;
    if (U.PREVIEW) { U.toast(U.tx('Preview — nothing is saved', '미리 보기 — 저장하지 않아요')); this.render(); return Promise.resolve(); }
    if (this._advancing) {   // 11/23b 앞 넘기기가 아직 뒤에서 도는 중(새 세트를 벌써 다 함) → 그게 끝난 뒤 이어서
      this.waitNext();
      var chain = this._nextBusy = this._advancing.then(null, function () {}).then(function () { if (self._nextBusy === chain) self._nextBusy = null; return self.nextSet(); });
      return chain;
    }
    var d0 = this.data, nx = d0 && from && !this.dayOverride && d0.schedule_mode === 'on_demand' && d0.next_set && U.snap && U.adv ? U.snap.next(this.key, d0.next_set, d0.student && d0.student.tz) : null;
    if (nx && nx.data.day.dayset_id !== from) { var fast = this.nextFast(nx); if (fast) return fast; }
    this._gen = (this._gen || 0) + 1;
    var sure = this.fromServer && Date.now() - (this._srvAt || 0) < 30 * 60000, asked = false;
    var today = function () { return U.call('student.today', { key: self.key }, true); };
    var verify = function () {   // 받고 있는 값이 있으면 그것을, 없으면 버전만 물어(2초) 저장본과 같으면 확인 끝, 다르면 지금 세트를 받음
      if (self._pendToday) return self._pendToday;
      var c = U.dayCache.get(self.key);
      if (!c || !c.v || c.d.day.dayset_id !== from) return today();
      return U.call('student.ver', { key: self.key }, true).then(function (r) { return r && r.v && r.v === c.v ? null : today(); }, today);
    };
    var chk = sure ? Promise.resolve(null) : verify();
    var back = function (msg) { self.view = 'list'; self.render(); if (msg) U.toast(msg); };
    this.waitNext();
    var p = chk.then(function (d) {
      if (d && d.day && d.student && (d.day.dayset_id !== from || !(d.schedule_mode === 'on_demand' && d.next_set))) return d;   // 이미 다음 세트 · 또는 다음 세트가 아직 없음 → 서버 값 그대로
      U.dayCache.drop(self.key); asked = true;
      return U.call('student.next_set', { key: self.key }, true).then(function (r) {
        if (!r || !r.moved) { var e = new Error('not moved'); e.notMoved = true; throw e; }
        return today();
      });
    });
    this._nextBusy = p.then(function (d) {
      self._nextBusy = null; clearTimeout(self._nxT);
      self.data = d; self.day = d.day;
      U.dayCache.set(self.key, d);
      self.open = null; self.cur = null; self._openG = null; self.view = 'list';
      self.overlayOutbox(); self.render(); window.scrollTo(0, 0);
      self.afterServer(d);   // 연 시각 기록 · 서버 확인 표시
    }, function (e) {
      self._nextBusy = null; clearTimeout(self._nxT);
      if (e && e.notMoved) { if (old) U.dayCache.set(self.key, old); return back(U.tx('Your next homework is being prepared.', '다음 과제를 준비하고 있어요.')); }
      if (!asked) return back(U.tx('Could not check your homework. Check your internet and try again.', '과제를 확인하지 못했어요. 인터넷을 확인하고 다시 해 주세요.'));
      self.data = null; self.day = null; self.fromServer = false; self.view = 'list';   // 넘겼는지 모르거나, 넘겼는데 새 세트를 못 받음 → 서버 값으로 처음부터
      return self.load();
    });
    return this._nextBusy;
  };

  /* 11/23b '다음 과제 받기' 바로: 기기에 그 날 세트 사본(snapshot next)이 있으면 바로 그 세트를 그림(1초 안).
   * 서버 넘기기(student.next_set → student.today, 30~40초)는 뒤에서 U.adv.run 으로 한 번만. 넘기기 전에 기기에 표시를 남김(닫았다 열어도 한 번만).
   * 그사이 낸 답은 기기 줄에서 기다렸다가 넘기기가 끝난 뒤 보냄(U.adv.holds). 서버 값이 오면 맞춤: 문항을 하는 중이면 목록으로 돌아갈 때(dirty). */
  App.prototype.nextFast = function (nx) {
    var self = this, from = this.day.dayset_id, c0 = U.dayCache.get(this.key);
    this._gen = (this._gen || 0) + 1;
    var gen = this._gen, sure = !!(this.fromServer && Date.now() - (this._srvAt || 0) < 30 * 60000);
    var mk = { from: from, from_date: this.day.local_date, to: nx.date, to_id: nx.data.day.dayset_id, from_v: c0 && c0.d && c0.d.day && c0.d.day.dayset_id === from ? c0.v || null : null, sure: sure, at: Date.now() };
    if (!U.adv.set(this.key, mk)) return null;   // 표시를 못 남기면(저장 공간) 옛 길(가져오는 중 화면)
    var d = JSON.parse(JSON.stringify(nx.data)); d.ver = null;   // 버전 없음 = 다음 열기 때 늘 서버 값으로 맞춤
    U.dayCache.set(this.key, d);
    this.data = d; this.day = d.day; this.fromServer = false; this.fromSnap = true;
    this.open = null; this.cur = null; this._openG = null; this.view = 'list';
    this.overlayOutbox(); this.render(); window.scrollTo(0, 0);
    window.KWD_PERF = Object.assign(window.KWD_PERF || {}, { next_fast: true });
    var run = this._advancing = U.adv.run(this.key, mk);
    var end = function () { if (self._advancing === run) self._advancing = null; };
    run.then(function (srv) {
      end();
      if ((self._gen || 0) !== gen || self.dayOverride) { self.box.flush(); return; }
      if (srv && srv.day && srv.student) {
        U.dayCache.set(self.key, srv);
        if (self.midTask()) { self.dirty = true; self.fromServer = false; if (self.data && srv.day.dayset_id === self.day.dayset_id) self.data.next_set = srv.next_set; }   // 쓰는 중: 목록으로 갈 때 다시 받아 맞춤 (그때까지 '다음 과제'는 서버 확인부터)
        else { self.reloaded(srv, gen, null); self.afterServer(srv); }
      }
      self.box.flush();
    }, function () { end(); });   // 인터넷 없음 등: 표시는 남김 → 다음 열기 때 이어서(서버가 아직 옛 세트면 그때 한 번 넘김). 답은 기기에
    return Promise.resolve();
  };

  // 묶음 펼치기: 다시 그리지 않고 class 만 바꿔서 CSS 가 높이를 0fr → 1fr 로 움직이게
  App.prototype.toggleGroup = function (g) {
    this._openG = this._openG === g ? null : g;
    var cur = this._openG;
    [].forEach.call(this.root.querySelectorAll('#taskList .grp'), function (w) {
      var row = w.querySelector('[data-act="group"]'), on = row.getAttribute('data-group') === cur;
      w.classList.toggle('open', on); w.querySelector('.sub').classList.toggle('open', on); row.setAttribute('aria-expanded', String(on));
    });
  };
  function itemText(t) {
    if (t.type === 'cards') return { s: (t.mode === 'new' ? L.newW : L.revW) + ' · ' + (t.cards || []).length, lang: null };
    if (t.type === 'sp_en_ko') return { s: t.en, lang: 'en' };
    if (t.type === 'mission') return { s: (t.targets || []).join(', '), lang: 'ko' };
    if (t.type === 'listen') return { s: H.listenName(t), lang: null };   // T114 문장은 끝난 뒤에만 옴
    if (t.type === 'diag') return { s: L.g.check + ' · ' + (t.steps || []).length, lang: null };   // T154b
    if (t.type === 'grammar' && t.fb && t.fb.said) return { s: U.tx('You said: ', '내가 한 말: ') + t.fb.said, lang: null };   // T126
    var s = t.type === 'sp_ko_en' ? t.ko : t.type === 'sp_qa' ? t.q_ko : t.type === 'reading' ? H.mainTitle(t.title) : t.type === 'write' ? t.prompt : t.type === 'grammar' ? t.instruction : t.type === 'ctx' ? t.sentence : (t.title || '');
    return { s: s, lang: 'ko' };
  }
  /* T146zx 기기 줄에 아직 있는(보내는 중·실패) 문항 id */
  App.prototype.pendingIds = function () {
    var ds = this.day && this.day.dayset_id, o = {};
    (this.box.mem || []).concat(this.box.failed || []).forEach(function (it) { var p = it.payload || {}; if (p.task_id && (!ds || p.dayset_id === ds)) o[p.task_id] = it.failed_at ? 'bad' : 'wait'; });
    return o;
  };
  /** 홈(목록) 행의 작은 노란 '보내는 중' 표 — 줄이 바뀌면 saveNode 고리가 지움 */
  App.prototype.sendBadge = function (ids) {
    if (U.PREVIEW) return null;
    var p = this.pendingIds(), on = ids.filter(function (x) { return p[x]; });
    if (!on.length) return null;
    var bad = on.some(function (x) { return p[x] === 'bad'; });
    return el('span', { class: 'sbadge ' + (bad ? 'bad' : 'wait'), 'data-act': 'row-sending', 'data-ids': ids.join(' ') }, bad ? U.tx('Not saved', '저장 안 됨', 1) : U.tx('Sending', '보내는 중', 1));
  };
  App.prototype.subRow = function (t) {
    var self = this, it = itemText(t), fin = finished(t);
    var dn = (t.steps || []).filter(function (s) { return s.sub; }).length, n = (t.steps || []).length;
    return el('button', { class: 'sub-row' + (fin ? ' done' : ''), type: 'button', 'data-act': 'task', 'data-task': t.task_id, onclick: function () { self.goTask(t.task_id); } },
      el('span', { class: 't', lang: it.lang }, it.s || (L.g[grpOf(t)] || '')),
      self.sendBadge([t.task_id]),
      t.status === 'skipped' ? el('span', { class: 'n redo', 'data-act': 'skipped' }, L.skippedRedo) : fin ? el('span', { class: 'chk', 'aria-label': L.done }, ic('check')) : dn && n > 1 ? el('span', { class: 'n' }, dn + '/' + n) : null);
  };

  /* ---------- 이동 ---------- */
  App.prototype.goGroup = function (g) {
    var ts = this.day.tasks.filter(function (t) { return grpOf(t) === g; });
    var t = ts.filter(function (x) { return !finished(x); })[0] || ts[0];
    if (t) this.goTask(t.task_id);
  };
  App.prototype.goTask = function (tid) {
    var self = this, now = U.actMs();   // T146s 활동 시계
    if (this.open && this.open !== tid) { var a = this.tm(this.open); if (a.openAt) { a.dwell += now - a.openAt; a.openAt = null; } }
    var t = this.task(tid); if (!t) { this.view = 'list'; this.open = null; return this.render(); }
    if (this.open !== tid) { var b = this.tm(tid); b.openAt = now; b.stepStart = now; }
    this.open = tid; this.cur = tid; this.g = grpOf(t); this.view = 'task';
    if (t.has_teacher) { var sn = U.store.get('hw2_seen', {}); sn[this.day.dayset_id + tid] = 1; U.store.set('hw2_seen', sn); }
    var needWrite = t.steps.some(function (s) { return !s.sub && (s.kind === 'hand' || s.kind === 'ko_answer'); });
    if (needWrite && !U.writeMode() && !U.PREVIEW) return this.askWrite(function () { self.goTask(tid); });
    // T146zs 옛: dirty 면 return this.reloadDay() → 서버(11~51초)를 기다린 뒤에야 다음 문항이 열림 = 모범 답 화면 Next 멈춤. 이제 바로 그리고 새 값은 목록으로 갈 때 뒤에서
    this.render(); window.scrollTo(0, 0);
  };
  App.prototype.closeTask = function () {
    var now = U.actMs();
    if (this.open) { var a = this.tm(this.open); if (a.openAt) { a.dwell += now - a.openAt; a.openAt = null; } }
    this.open = null; this.view = 'list'; if (this.g) this._openG = this.g;   // 돌아오면 하던 묶음이 펼쳐진 채로
    this.render(); window.scrollTo(0, 0);   // T146zs 바로 목록 → 서버 새 값은 뒤에서 (옛: reloadDay 를 기다림)
    if (this.dirty) { this.dirty = false; this.reloadDay().catch(function () {}); }
  };
  App.prototype.nextTask = function () {
    var self = this, cur = this.cur;
    var ts = this.day.tasks.filter(function (t) { return grpOf(t) === self.g; });
    var nx = ts.filter(function (t) { return t.task_id !== cur && !finished(t); })[0];
    if (nx) return this.goTask(nx.task_id);
    this.closeTask();
  };

  /* T146zx 선생님 11/04: 그날 마지막 단계를 끝내면 바로 끝 화면(맨 위 노란 '보내는 중…' → 초록 'Done ✓'). 보내기는 뒤에서 이어짐 */
  function allDone(day) { return !!(day && day.tasks && day.tasks.length && day.tasks.every(finished)); }
  var submit0 = App.prototype.submitStep;
  App.prototype.submitStep = function () {
    var self = this, was = allDone(this.day), r = submit0.apply(this, arguments);
    if (!was && allDone(this.day) && this.view === 'task') setTimeout(function () { if (self.view === 'task' && allDone(self.day)) self.closeTask(); }, 0);
    return r;
  };
  App.prototype.afterTask = function () { this.nextTask(); };   // T119 넘어가기 뒤: 같은 묶음 다음 문항, 없으면 목록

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
    if (t.type === 'cards' && (pracOn || (!finished(t) && t.steps.some(function (s) { return !s.sub; })))) stage = this.cardStage(t, foot);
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
        if (H.ttsFind && H.cardForms) H.cardForms(x).forEach(function (f) { H.ttsFind(f); });   // 듣기 단추의 선생님 소리 목록(tts/<n>.json)
        if (i && !U.isPattern(x)) U.nuance(x.ko, x.en_ask || x.en);
      });
    } catch (e) { /* 미리 받기는 덤 */ }
  };
  /** T146g 카드 뒷면 앱 노트: 선생님 설명(t3 = 한국어, 아니면 영어 설명) · 이렇게도 써요 · 예문(앱 예문 중 카드 예문과 다른 것 2개) */
  App.prototype.fillNote = function (box, c, t, onAny) {
    var self = this;
    U.cardNote(c).then(function (n) {
      if (!n || !box.isConnected) return;
      var pb = box.closest && box.closest('[data-act="card"]'), po = pb && pb.querySelector('[data-act="pron-box"]');
      if (po && (n.pr || n.w)) { var pl = H.pronLine(c.ko, n); po.innerHTML = ''; if (pl) po.appendChild(pl); }   // T146k 앱 노트의 실제 발음·규칙
      var stg = box.closest && box.closest('[data-act="card"]');
      if (n.k === 'pattern' && stg && !stg.querySelector('[data-act="pattern-tag"]')) stg.firstChild.insertBefore(el('span', { class: 'ptag', 'data-act': 'pattern-tag' }, U.tx('Grammar pattern', '문형', 2)), stg.firstChild.firstChild);
      var ko3 = (U.TIER[U.level()] || 0) >= 3, x = ko3 ? (n.x || n.xe) : (n.xe || n.x);
      if (x) box.appendChild(el('div', { class: 'cn-card', 'data-act': 'cn-explain' }, el('b', {}, L.tNote), U.structNode(x, x === n.x ? 'ko' : 'en')));   // T146zv 줄글 → 줄마다·나열은 목록
      // T146q (선생님 S4) 표현 = 뜻밖의 쓰임(p[5] 's') · 편한 말·줄임말('c') · 그 밖(자주 쓰는 표현) 따로 — card_notes.py phrase_kinds [기본안]
      [['s', L.tAlso, 'cn-phrases'], ['', L.tCommon, 'cn-common'], ['c', L.tCasual, 'cn-casual']].forEach(function (g) {
        var ps = (n.p || []).filter(function (p) { return (p[5] || '') === g[0]; }); if (!ps.length) return;
        box.appendChild(el('div', { class: 'cn-card', 'data-act': g[2] }, el('b', {}, g[1]), ps.map(function (p) {
          var nu = ko3 ? (p[3] || p[4]) : (p[4] || p[3]);
          return el('div', { class: 'cn-ph' }, el('span', { lang: 'ko', class: 'cn-k' }, p[0]), p[1] ? el('span', { class: 'small', lang: 'en' }, p[1]) : null,
            p[2] ? self.markable(p[2], { cls: 'ex', task_id: t.task_id, where: 'card-example' }) : null, nu ? el('span', { class: 'small' }, nu) : null);
        })));
      });
      var ex = (n.e || []).filter(function (e) { return e[0] !== c.example; }).slice(0, 2);
      if (ex.length) box.appendChild(el('div', { class: 'cn-card', 'data-act': 'cn-examples' }, el('b', {}, L.tEx), ex.map(function (e) {
        return el('div', { class: 'cn-ex' }, self.markable(e[0], { cls: 'ex', task_id: t.task_id, where: 'card-example' }), U.romanNode(e[0], true), e[1] ? el('span', { class: 'small', lang: 'en' }, e[1]) : null);
      })));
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
      if (t._tip[idx + ':0']) { ans.tip = 1; ans.hint = 1; if (ans.rating > 2) ans.rating = 2; U.tipLog({ d: self.day && self.day.dayset_id, t: t.task_id, s: step.step_id, tip: t._tip[idx + ':0'] === 2 ? 2 : 1, sent: { rating: ans.rating, hint: 1 } }); }   // E 첫 시도에 '혀끝' = 서버엔 힌트 + 거의/모름(아는 값), 폰엔 혀끝 기록
      if (t._hintLog && t._hintLog[idx]) ans.hint_log = t._hintLog[idx].slice(0, 3);
      if (rr) ans.said = 1;
      self.submitStep(t, step, ans, rr ? function () { return U.blobToB64(rr.blob).then(function (b64) { return { b64: b64, mime: rr.mime }; }); } : null, null);
      self.dupCards(t, idx, ans);   // T146zy 같은 낱말 카드는 한 번만
      self.render();   // T140 다음 카드를 바로 (보내기는 줄에서 차례로)
    }
    if (phase === 'front' && tip === 'open') {   // E 힌트를 본 뒤: [그래도 몰라요]=1(다시 나옴) · [이제 알아요]=2(거의 = FSRS Hard). 누르면 답을 보여 주고 [Next]
      inn.appendChild(el('p', { class: 'hint1', 'data-act': 'tip-note' }, U.tx('Try to say it now, then tap one.', '이제 떠올려 보고 하나를 누르세요.', 1)));
      var pickTip = function (r) { return function () { t._tip[hkey] = r; t._phase = idx; t._draft = null; self.render(); }; };
      foot.appendChild(B(L.again, 'bad2', pickTip(1), { 'data-rate': '1', 'data-act': 'tip-no' }));   // 12/11 HW2 C4 이름은 앱과 같게(보내는 값 1·2 는 그대로)
      foot.appendChild(B(L.got, 'ok2', pickTip(2), { 'data-rate': '2', 'data-act': 'tip-yes' }));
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
        t._hint[hkey] = 1; t._tip[hkey] = 'open'; t._draft = null;
        (t._hintLog = t._hintLog || {})[idx] = (t._hintLog[idx] || []).concat([{ att: (t._att[idx] || 0) + 1, ms: Date.now() - shownAt, tip: 1 }]);
        self.render();
      }, { 'data-act': 'tip' }));
      showB = B(t._draft && t._draft.idx === idx && String(t._draft.v || '').trim() ? L.check : L.show, 'pri', reveal, { 'data-act': 'show' });
      foot.appendChild(showB);
      if (t._q.length > 1) this._skipWord = function () { self.skipWord(t, idx); };   // 12/11 HW2 C5 '이 단어 건너뛰기'는 머리줄 ⋯ 안
      else if (t._skipW && t._skipW[idx]) inn.appendChild(el('p', { class: 'hint1', 'data-act': 'skip-word-last' }, U.tx('This is the word you skipped. To stop here, tap ⋯ at the top and “Skip the rest of the words”.', '건너뛴 단어예요. 여기서 그만하려면 위의 ⋯ 에서 ‘남은 단어 건너뛰기’를 누르세요.')));
    } else {
      inn.appendChild(el('p', { class: 'mean' + (long(c.display) ? ' long' : ''), lang: 'ko', 'data-act': 'mean' }, H.formsNode(c)));   // T146q L4 두 꼴이면 꼴마다 소리 버튼
      var rn = U.romanNode(H.cardForms(c).join(' / ')); if (rn) inn.appendChild(rn);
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
      [el('div', { class: 'pron-box', 'data-act': 'pron-box' }, H.pronLine(c.ko)), c.example ? this.exNode(c, t) : null,
        rec ? U.player(URL.createObjectURL(rec.blob), { sec: rec.sec, act: 'my-rec' }) : null].filter(Boolean).forEach(function (x) { inn.appendChild(x); });
      var extra = [c.note ? U.structNode(c.note, null, 'small') : null, c.explain ? U.structNode(c.explain, null, 'small') : null, cnBox].filter(Boolean);
      // T146p 설명·예문이 하나도 없으면 버튼을 안 만듦(앱 노트가 늦게 오면 그때 보임) · 있으면 접힌 채
      var shut = t._more !== idx + 1, body = el('div', { class: 'more-body', hidden: shut ? true : null }, extra), has = !!(c.note || c.explain);
      var moreBtn = el('button', { class: 'more', type: 'button', hidden: has ? null : true, 'aria-expanded': String(!shut), 'data-act': 'more', onclick: function (e) { var o = body.hasAttribute('hidden'); if (o) body.removeAttribute('hidden'); else body.setAttribute('hidden', ''); t._more = o ? idx + 1 : null; e.currentTarget.setAttribute('aria-expanded', String(o)); } }, L.cnMore);
      inn.appendChild(moreBtn);
      inn.appendChild(body);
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
    var rn = U.romanNode(H.cardForms(c).join(' / ')); if (rn) inn.appendChild(rn);
    var cen = U.cardEn(c);
    inn.appendChild(el('div', { class: 'word after' + (long(cen) ? ' long' : ''), lang: 'en', 'data-act': 'show-en' }, cen));
    if (c.hint) inn.appendChild(el('p', { class: 'hint1 whint', 'data-act': 'word-hint', lang: 'en' }, c.hint));
    inn.appendChild(el('div', { class: 'pron-box', 'data-act': 'pron-box' }, H.pronLine(c.ko)));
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
    return el('div', { class: 'hints2', 'data-act': 'hints' }, el('span', { class: 'cap' }, U.tx('Helpful words', '도움 낱말', 1)),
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
    if (t.type === 'sp_ko_en') return this.markable(t.ko, { cls: 'prompt2 mat2', task_id: t.task_id, where: 'sentence' });   // T146u M5 재료 상자
    if (t.type === 'sp_en_ko') { var lit2 = H.litNode ? H.litNode(t) : null; return t.form || lit2 ? el('div', { class: 'pgroup' }, el('div', { class: 'prompt2 en mat2', lang: 'en' }, t.en), lit2, t.form ? el('p', { class: 'dir2 form2', lang: 'en', 'data-act': 'form-hint' }, t.form) : null) : el('div', { class: 'prompt2 en mat2', lang: 'en' }, t.en); }   // T146w C4 쓸 꼴 안내 · 05-C7 직역 줄
    if (t.type === 'sp_qa') return this.markable(t.q_ko, { cls: 'prompt2 mat2', task_id: t.task_id, where: 'question' });
    if (t.type === 'write' && t.frame_ko) return el('div', { class: 'pgroup', 'data-act': 'short-write' }, el('p', { class: 'dir2', lang: 'en' }, t.prompt), el('div', { class: 'prompt2 mat2', lang: 'ko', 'data-act': 'frame' }, t.frame_ko), t.frame_en ? el('p', { class: 'dir2 form2', lang: 'en' }, t.frame_en) : null);   // T093b L0~1 짧은 쓰기: 할 일 → 틀(재료 상자) → 영어 뜻
    if (t.type === 'write') return el('div', { class: 'prompt2 en', lang: 'en' }, t.prompt);
    if (t.type === 'grammar') {   // T146u M5 지시(보통 굵기) + 재료(가장 큼·한국어 글꼴·따로 상자) — 'Rewrite …: 영화를 보고 집에 갔어요.'
      var fbn = H.fbNode(t); if (fbn) return fbn;
      var ins = U.choiceIns(t);   // T093 R77 고르기 문항 = 누르기만('write the whole sentence' 지움)
      var cut = ins.search(/:\s*(?=[^:]*[가-힣])[^:]*$/);
      if (cut > 0 && /[A-Za-z]/.test(ins.slice(0, cut))) return el('div', { class: 'pgroup' }, el('p', { class: 'dir2', lang: 'en', 'data-act': 'directive' }, ins.slice(0, cut).trim()),
        fixMarked(this.markable(ins.slice(cut + 1).trim(), { cls: 'mat2', task_id: t.task_id, where: 'grammar' }), t.fix));
      return fixMarked(this.markable(ins, { cls: 'prompt2 en', task_id: t.task_id, where: 'grammar' }), t.fix);
    }
    if (t.type === 'ctx') {   // 12/11 HW2 D1 뜻 힌트: 서버 자료에 영어 뜻(hint_en·sentence_en·en)이 있을 때만 (스스로 공부 판과 같은 자리). 지금 서버는 안 보냄 = 안 보임
      var cm = fixMarked(this.markable(t.sentence, { cls: 'prompt2 mat2', task_id: t.task_id, where: 'context' }), t.fix), ce = t.hint_en || t.sentence_en || t.en;
      return ce ? el('div', { class: 'pgroup' }, cm, el('p', { class: 'dir2 ctx-en', lang: 'en', 'data-act': 'ctx-meaning' }, ce)) : cm;
    }
    if (t.type === 'reading') return el('div', { class: 'prompt2', lang: 'ko' }, H.mainTitle(t.title));
    if (t.type === 'listen') return t.q_en ? el('div', { class: 'pgroup' }, this.listenNode(t), el('p', { class: 'dir2', lang: 'en', 'data-act': 'dialogue-q' }, t.q_en)) : this.listenNode(t);   // T146z 대화 확인 질문
    if (t.type === 'mission') {   // T146zx 나열형이면 장면 글은 단서 상자 머리말로(여기선 쓸 낱말만), 끝난 문항은 단서 상자를 여기에
      var cq = this.cuesOf(t, 0), chips = el('div', { class: 'tags', style: { marginTop: '6px' } }, (t.targets || []).map(function (x) { return el('span', { class: 'chip target', lang: 'ko' }, x); }));
      if (cq && (t.turns || []).length === 1) return finished(t) ? el('div', {}, U.cueNode(cq), chips) : chips;
      return el('div', {}, el('div', { class: 'small' }, H.scene(t)), chips);
    }
    return null;
  };
  /* ---------- T146zd B안 (선생님 11/02 "B안 괜찮고"): 읽기·듣기·말하기 = 카드 한 장에 일 하나 (읽기 → 답하기 → 소리 내 읽기), 뒤로·다음 ----------
   * 기준 시안 agents/homework/results/T146zc/B3/안B_카드한장_한정보.html. 서버·데이터 그대로(steps 와 카드 1:1).
   * 끝낸 앞 카드는 같은 화면 안에 숨겨 두고 '뒤로'로 다시 봄(지금 카드의 손글씨·녹음은 지워지지 않음). 처음 안내 문단(HOW)·단계 'n/전체 · 이름' 줄 대신 카드 위 이름표 하나. */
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
    function chip(s) { return el('p', { class: 'chip2 steplbl', 'data-act': 'step-label', 'data-step': s.step_id, 'data-kind': s.kind }, bLabel(t, s)); }   // T125 진행 숫자는 맨 위 하나만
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
    } else if (st.kind === 'read') {
      var tt = H.mainTitle(t.title); if (tt) card.appendChild(el('p', { class: 'ttl2', lang: 'ko' }, tt, U.romanNode(tt, true)));
    }
    var box = this.stepInput(t, st);
    box.setAttribute('data-step', st.step_id);
    var cue = H.cueNode(t, st); if (cue) card.appendChild(cue);   // T093 §4 답 칸 바로 위 = 답 형식 + 예
    if (cue && cue.querySelector('.ask-fmt')) { var cl = cur.querySelector('[data-act="step-label"]'); if (cl) cl.remove(); }   // 12/07 hw-14: 'Type the meaning in English' + 'Type what the Korean means…' 처럼 같은 말 두 줄 → 형식 줄 하나
    var db = box.querySelector('[data-act="done"]') || box.querySelector('[data-act="check"]');
    var holder = null;
    if (db) {
      holder = db.parentNode; db.className = 'btn pri';
      if (db.getAttribute('data-act') !== 'check') { var lb = L.next; db.textContent = lb; db.setAttribute('data-label', lb); }   // 12/11 HW2 'Done' 은 단추 이름으로 쓰지 않음
    }
    card.appendChild(box);
    cur.appendChild(card);
    if (t.type === 'reading' && st.kind === 'read') { var gl = glossLine(t); if (gl) cur.appendChild(gl); }
    if (t.type === 'reading' && st.kind !== 'read' && st.kind !== 'record' && t.text)   // 답하는 동안 지문 다시 보기 (B안 보완)
      cur.appendChild(el('details', { class: 'passage-box', 'data-act': 'passage-again', open: t.steps.some(function (s) { return s.kind === 'read'; }) ? null : true }, el('summary', {}, U.tx('See the text', '지문 보기')), this.markable(H.docParts(t) ? H.docParts(t).sents.join('\n') : t.text, { cls: 'passage', gloss: t.gloss, task_id: t.task_id, where: 'reading' })));
    if (t.part && t.part.n && t.part.of > t.part.n && last) cur.appendChild(el('p', { class: 'steplbl', 'data-act': 'part-note' }, U.tx('Part ' + (t.part.n + 1) + ' comes tomorrow.', '다음 부분은 내일 해요.')));
    if (t.steps.some(function (s) { return H.isWaiting(s.sub); })) cur.appendChild(el('p', { class: 'steplbl', 'data-act': 'waiting' }, L.sent));
    views.push(cur); inn.appendChild(cur);
    var back = B(U.tx('Back', '뒤로'), 'back2', function () { show(at - 1); }, { 'data-act': 'card-back' });
    var nextB = B(U.tx('Next', '다음'), 'pri', function () { show(at + 1); }, { 'data-act': 'card-next' });
    foot.appendChild(back); foot.appendChild(nextB);
    if (db) { foot.appendChild(db); if (holder && holder !== box && !holder.childNodes.length) holder.remove(); }
    var at = k;
    function show(v) {
      at = Math.max(0, Math.min(k, v));
      views.forEach(function (x, j) { x.hidden = j !== at; });
      back.hidden = at === 0; nextB.hidden = at === k; if (db) db.hidden = at !== k;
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
    if (t.part && t.part.n && t.part.of > 1) inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'part-note' }, L.part + ' ' + t.part.n + ' / ' + t.part.of));   // 맞춤 과제는 part 가 글자('preview' 등)
    var hk = (t.type === 'write' && t.frame_ko) ? 'write_short' : t.type;   // T093b
    var aid0 = this.activeStep(t), st0 = t.steps.filter(function (s) { return s.step_id === aid0; })[0], ctxPick = t.type === 'ctx' && st0 && st0.kind === 'choice';
    if (ctxPick) inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'how' }, U.tx('Pick the word that fits.', '알맞은 단어를 고르세요.')));   // 12/11 HW2 라절: 지시 셋 → 한 줄
    else if (H.HOW[hk] && once('how_' + hk)) { inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'how' }, H.how(hk))); if (!U.PREVIEW) seen('how_' + hk); }
    if (t.type === 'reading' && t.text && (!t.steps[0] || t.steps[0].kind !== 'read' || t.steps[0].sub))
      inn.appendChild(el('details', { class: 'passage-box', 'data-act': 'passage-again' }, el('summary', { lang: H.mainTitle(t.title) ? 'ko' : null }, H.mainTitle(t.title) || L.text), this.markable(t.text, { cls: 'passage', gloss: t.gloss, task_id: t.task_id, where: 'reading' })));
    var doneSteps = t.steps.filter(function (s) { return s.sub; }), last = doneSteps[doneSteps.length - 1];
    if (last) { var rs = this.stepResult(t, last); if (rs) { [].slice.call(rs.querySelectorAll('[data-act="sending-note"]')).forEach(function (x) { x.remove(); }); if (rs.getAttribute('data-act') !== 'sending-note' && rs.textContent.trim()) inn.appendChild(rs); } }   // 12/07 hw-14: 앞 단계의 'Sending…/Saved ✓' 줄은 다음 단계 화면에 남기지 않음(옛: 뜻 쓰기 칸 위에 계속 남음) — 결과(맞음·거의 등)만
    if (t.steps.some(function (s) { return H.isWaiting(s.sub); })) inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'waiting' }, L.sent));
    var aid = this.activeStep(t), st = t.steps.filter(function (s) { return s.step_id === aid; })[0], k = t.steps.indexOf(st);
    if (!ctxPick) inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'step-label', 'data-step': st.step_id, 'data-kind': st.kind }, H.stepLabel(st)));
    if (t.steps.length > 1) stage.setAttribute('data-count', (k + 1) + '/' + t.steps.length);   // T125 진행 숫자는 맨 위 하나만 (이 문항의 단계)
    var box = this.stepInput(t, st);
    box.setAttribute('data-step', st.step_id);
    var cue = ctxPick ? null : H.cueNode(t, st); if (cue) inn.appendChild(cue);   // T093 §4 답 칸 바로 위 = 답 형식 + 예
    if (ctxPick) { var wy = box.querySelector('[data-act="why"]'); if (wy) wy.remove(); }
    if (cue && cue.querySelector('.ask-fmt')) { var sl = inn.querySelector('[data-act="step-label"][data-step="' + st.step_id + '"]'); if (sl) sl.remove(); }   // 12/07 hw-14 같은 말 두 줄 → 형식 줄 하나
    var db = box.querySelector('[data-act="done"]') || box.querySelector('[data-act="check"]');   // 12/11 HW2 고르기 'Check' 도 아래 고정 큰 단추 하나로 (cardStageB 와 같음)
    if (db) { var holder = db.parentNode; db.className = 'btn pri'; if (/Done|완료/.test(db.textContent)) { db.textContent = L.next; db.setAttribute('data-label', L.next); } foot.appendChild(db); if (holder && holder !== box && !holder.childNodes.length) holder.remove(); }
    inn.appendChild(box);
    return stage;
  };
  /* T154b 실력 확인: 가운데 문항 하나 (student.js diagNode) — 누르면 바로 다음 문항 */
  App.prototype.diagStage = function (t) {
    var self = this, inn = el('div', { class: 'in' }), stage = el('section', { class: 'center-stage flow', 'data-act': 'diag-stage' }, inn);
    inn.appendChild(this.diagNode(t, function () { if (self.view === 'task' && self.cur === t.task_id) self.render(); }));
    return stage;
  };
  /* 끝난 문항: 결과·모범 답·선생님 의견 + 「다음」 */
  App.prototype.doneStage = function (t, foot) {
    var self = this, inn = el('div', { class: 'in' }), stage = el('section', { class: 'center-stage' + (t.type === 'cards' ? '' : ' flow'), 'data-act': 'done-stage' }, inn);
    var sbarOn = !U.PREVIEW && this.box.state().s !== 'saved';
    if (sbarOn) inn.appendChild(this.saveNode());   // T146zx 이 화면에서도 보내는 중 → Done ✓
    if (t.status === 'skipped') {
      var pn0 = t.type === 'cards' ? null : this.promptNode(t); if (pn0) inn.appendChild(pn0);
      inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'skipped-note' }, L.skippedNote));
      foot.appendChild(B(L.redo, 'pri', function () { self.unskipTask(t); }, { 'data-act': 'redo' }));
      foot.appendChild(B(L.next, '', function () { self.nextTask(); }, { 'data-act': 'next' }));
      (t.card_feedback || []).forEach(function (f) { inn.appendChild(self.feedbackBox(f)); });
      return stage;
    } else if (t.type === 'cards') {
      inn.appendChild(el('div', { class: 'big-ok' }, ic('check')));
      inn.appendChild(el('p', { class: 'prompt2' }, t.cards.length + ' ' + L.cardsDone));
    } else if (t.type === 'diag') {   // T154b 맞고 틀림은 안 보임
      inn.appendChild(el('div', { class: 'big-ok' }, ic('check')));
      inn.appendChild(el('p', { class: 'prompt2', 'data-act': 'diag-done' }, U.tx('Thank you! ' + t.steps.length + ' questions done.', '고마워요! ' + t.steps.length + '문항 끝.')));
    } else {
      var pn = this.promptNode(t); if (pn) inn.appendChild(pn);
      var lastEn = t._lastEn || (this._mineEn || {})[t.task_id];   // 12/07 hw-14: 저장 뒤 서버 값으로 다시 그려도 방금 쓴 영어 답이 남음 (옛: 'Saved ✓' 와 함께 사라짐)
      if (t._lastImg || t._lastTyped || lastEn) inn.appendChild(el('div', { class: 'mine', 'data-act': 'my-answer' }, el('p', { class: 'steplbl' }, L.yours),   // T108e 이 기기에서 방금 쓴 손글씨·사진·타자 (T146u M4b 영어 타자 답도)
        t._lastImg ? el('img', { class: 'thumb', src: t._lastImg, alt: L.yours }) : t._lastTyped ? el('div', { class: 'prompt2', lang: 'ko' }, t._lastTyped) : el('div', { class: 'prompt2 en', lang: 'en' }, lastEn)));
      var pv = false;
      var pvIn = false;   // T146zb 미리 보기도 고르기는 고른 것·정답 (stepResult 안에 미리 보기 줄이 같이 있음)
      t.steps.forEach(function (s) { if (!s.sub) return; if (s.sub.grade_status === 'preview') { pv = true; if (s.kind === 'hand') { var rh = self.stepResult(t, s); if (rh && rh.getAttribute && rh.getAttribute('data-act') === 'local-check') inn.appendChild(rh); } if (s.kind === 'choice') { var rp = self.stepResult(t, s); if (rp && rp.querySelector && rp.querySelector('[data-act="local-result"]')) { inn.appendChild(rp); pvIn = true; } } return; } var rs = self.stepResult(t, s); if (!rs) return; if (rs.getAttribute && rs.getAttribute('data-act') === 'sending-note') { if (sbarOn || inn.querySelector('[data-act="sending-note"]')) return; }   /* 12/07 hw-14 위 띠가 이미 'Sending…' */ inn.appendChild(rs); });   // T146zq 'Saved ✓' 은 한 번만
      if (pv && !pvIn) inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'preview-note' }, L.previewNote));   // T119 미리 보기: 한 줄만
      if (t.steps.some(function (s) { return H.isWaiting(s.sub); })) inn.appendChild(el('p', { class: 'steplbl', 'data-act': 'waiting' }, L.sent));
      var mb = this.modelBox(t); if (mb && mb.childNodes.length) { var lab = mb.querySelector('.tiny'); inn.appendChild(mb); }   // T109e 이름표는 modelBox 가 설정 언어로 (모범 답 / 답 예시)
      if (t.type === 'mission') { var rep = null; t.steps.forEach(function (s) { if (s.sub && s.sub.auto && s.sub.auto.mission_report) rep = s.sub.auto.mission_report; }); if (rep) inn.appendChild(H.missionReport(rep)); }
    }
    (t.card_feedback || []).forEach(function (f) { inn.appendChild(self.feedbackBox(f)); });
    if (t.type !== 'diag') foot.appendChild(B(L.redo, 'ghost txt', function () { self.redoTask(t); }, { 'data-act': 'redo-done' }));   // 12/11 HW2 P2 큰 빨강은 Next 하나   // T146t 보낸 뒤에도 다시 풀기
    foot.appendChild(B(L.next, 'pri', function () { self.nextTask(); }, { 'data-act': 'next' }));
    return stage;
  };

  /* ---------- 12/06 남은 과제 목록 (What to do first): 오래된 날 먼저, 한 줄 = 한 날, 누르면 그 날 ----------
   * 날 목록·상태는 U.todo (ui.js). 지금 세트 앞 14일(U.todo.WINDOW_DAYS) 안의 날만. 달력이 '다 함'이라고만 한 날(건너뛴 문항은 모름)은
   * 이 화면을 열었을 때만 한 날씩 차례로 student.history(읽기)로 확인하고 이 기기에 기억 (다음부터는 다시 안 물음) */
  App.prototype.todoCur = function () { var dd = (this.data || {}).day; return dd && dd.dayset_id ? { id: dd.dayset_id, date: dd.local_date } : null; };
  App.prototype.todoRows = function () {
    if (!U.todo || U.PREVIEW && U.hs('t')) return [];
    var self = this, x = U.todo.list(this.key, this.todoCur());
    return x ? x.rows.filter(function (r) { return !self.day || r.id !== self.day.dayset_id; }) : [];
  };
  App.prototype.openTodo = function () { this._back = this.view; this.view = 'todo'; this.open = null; this.render(); window.scrollTo(0, 0); };
  App.prototype.todoFetch = function () {   // 바탕(lessons·progress)이 없거나 30분 넘음 → 다시 받음 (읽기 둘)
    var self = this;
    if (this._todoBase) return this._todoBase;
    var p = this._todoBase = Promise.all([U.call('student.progress', { key: this.key }, true), U.call('student.lessons', { key: this.key }, true)]).then(function (r) {
      U.todo.setBase(self.key, r[1], r[0]); progCache.put(self.key, r[0], r[1]); return true;
    }, function () { return false; });
    p.then(function () { setTimeout(function () { if (self._todoBase === p) self._todoBase = null; }, 60000); });
    return p;
  };
  App.prototype.todoScan = function () {   // 한 날씩 (서버에 동시에 여러 개 보내지 않음)
    var self = this, cur = this.todoCur();
    if (this._scanning || !cur) return;
    var x = U.todo.list(this.key, cur), q = x ? x.scan.slice(0, 20) : [];   // 창(14일) 안 날만
    if (!q.length) return;
    this._scanning = { n: 0, of: q.length };
    var step = function () {
      var it = q.shift();
      if (!it || self.view !== 'todo') { self._scanning = null; if (self.view === 'todo') self.renderTodo(); return; }
      U.call('student.history', { key: self.key, dayset_id: it.id }, true).then(function (h) { if (h && h.day) U.todo.note(self.key, h.day); }, function () { q = []; })
        .then(function () { if (self._scanning) self._scanning.n++; if (self.view === 'todo') self.renderTodo(); step(); });
    };
    step();
  };
  App.prototype.renderTodo = function () {
    var self = this, cur = this.todoCur();
    this.view = 'todo';
    var back = function () { self.view = self._back === 'progress' && self._prog ? 'progress' : 'list'; self._back = null; self.render(); window.scrollTo(0, 0); };
    var top = el('header', { class: 'bar-top back' }, iconBtn('back', L.back, back, { 'data-act': 'todo-back' }), el('h1', {}, U.tx('What to do first', '무엇부터 할까요', 2)));
    var scr = el('section', { class: 'screen', 'data-act': 'todo' });
    var x = cur ? U.todo.list(this.key, cur) : null;
    if (!x || U.todo.stale(this.key)) {
      this.todoFetch().then(function (ok) { if (self.view !== 'todo') return; if (ok && !U.todo.stale(self.key)) self.renderTodo(); else if (!U.todo.list(self.key, self.todoCur())) self.shell(top, state('wifi', L.err, 'load-error'), el('footer', { class: 'foot' }, B(L.retry, 'pri', function () { self._todoBase = null; self.renderTodo(); }, { 'data-act': 'retry' }))); });
      if (!x) return this.shell(top, el('section', { class: 'screen', 'aria-busy': 'true', 'data-act': 'loading' }, el('div', { class: 'skel' }), el('div', { class: 'skel' }), el('div', { class: 'skel' })), null);
    }
    var rows = x.rows.filter(function (r) { return r.id !== (cur && cur.id); });
    if (rows.length) {
      scr.appendChild(el('p', { class: 'hint1', style: { textAlign: 'left' }, 'data-act': 'todo-note' }, U.tx('Oldest first. Tap a day to open it.', '오래된 날부터예요. 날을 누르면 열려요.', 3)));
      var cap = this._todoAll ? rows.length : 7, more = rows.length - cap;   // 12/06 한 화면에 7줄까지, 나머지는 작은 링크
      scr.appendChild(el('div', { class: 'list', 'data-act': 'todo-list' }, rows.slice(0, cap).map(function (r) {
        return el('button', { class: 'row-card', type: 'button', 'data-act': 'todo-day', 'data-id': r.id, 'data-date': r.date, 'data-st': r.st, onclick: function () { self._fromTodo = r.id; self.goDay(r.id); } },
          el('span', { class: 't' }, U.todo.day(r.date)), el('span', { class: 'n' }, U.todo.meta(r)), el('span', { class: 'chev' }, ic('chev')));
      })));
      if (more > 0) scr.appendChild(el('button', { class: 'linkbtn', type: 'button', 'data-act': 'todo-more', 'data-n': String(more), onclick: function () { self._todoAll = true; self.renderTodo(); } }, U.tx('Show ' + more + ' more', more + '개 더 보기', 2)));
    }
    var sc = this._scanning, left = x.scan.length;
    if (sc || left) scr.appendChild(el('p', { class: 'hint1', 'data-act': 'todo-scan', role: 'status' }, U.tx('Checking earlier days for skipped questions… ', '지난 날에 건너뛴 문항이 있는지 보는 중… ', 3) + (sc ? sc.n + ' / ' + sc.of : '')));
    else if (!rows.length) scr.appendChild(state('check', U.tx('Nothing left from earlier days.', '지난 날에 남은 과제가 없어요.', 2), 'todo-empty'));
    var foot = el('footer', { class: 'foot' });
    if (rows.length) foot.appendChild(B(U.tx('Start with ' + U.todo.day(rows[0].date), U.todo.day(rows[0].date) + ' 것부터', 1), 'pri', function () { self._fromTodo = rows[0].id; self.goDay(rows[0].id); }, { 'data-act': 'todo-start' }));
    this.shell(top, scr, foot);
    if (left && !sc) this.todoScan();
  };

  /* ---------- ③ 진척: 숫자 3개 + 막대 1개 + 접힌 행 2개 ---------- */
  /* 12/07 (선생님 "속도를 최대한 빠르게", HW_TRACK 5번) 진척 화면도 '기기 저장본 먼저, 뒤에서 새로 받기'.
   * 저장: U.progCache (ui.js) = hw_prog_<키 해시> = {v, h, p 진척(student.progress), pat, ls 단원(student.lessons), lat}. 키 값 자체는 이름에 안 씀(되돌릴 수 없는 해시).
   * 저장본이 있으면 바로 그리고(언제 것인지 작게), student.progress·student.lessons 를 동시에 뒤에서 받아 바뀐 칸만 바꿔 끼움.
   * 저장본이 없으면 빈 칸(뼈대)을 바로 보이고 오는 것부터 채움. 서버가 끊기면 저장본 그대로 + '업데이트 못 함' 한 줄. 미리 보기(#preview)는 읽지도 쓰지도 않음 */
  var progCache = U.progCache;   // 12/07 ui.js 로 옮김 (허브 me.html 과 같이 씀). 저장 이름·꼴 그대로
  App.prototype.progCache = progCache;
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
      el('div', { class: 'bars', 'aria-hidden': 'true', 'data-act': 'p-bars' }, cnt.map(function (n, k) { return el('i', { class: k === cnt.length - 1 ? 'on' : '', style: { height: Math.max(4, Math.round(n / 7 * 100)) + '%' } }); })),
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

  /* ---------- 메뉴(알림 옆): 알림·선생님 설명·지난 세트 · 쉬기 · 쓰기 방식 · 카드 타자 · 언어 · 알림 받기 ---------- */
  App.prototype.sheet = function (title, rows, act) {
    var sh = el('div', { class: 'sheet bottom', role: 'dialog', 'aria-label': title, 'data-act': act }, el('div', { class: 'wrap' }, el('h2', {}, title), rows,
      B(L.close, '', function () { sh.remove(); }, { 'data-act': act + '-close' })));
    sh.addEventListener('click', function (e) { if (e.target === sh) sh.remove(); });
    document.body.appendChild(sh);
    return sh;
  };
  function mrow(icon, text, right, fn, act) {
    return el(fn ? 'button' : 'div', { class: 'row-card' + (fn ? '' : ' static'), type: fn ? 'button' : null, 'data-act': act, onclick: fn || null },
      icon ? el('span', { class: 'ic' }, ic(icon)) : null, el('span', { class: 't wrap2' }, text), right ? el('span', { class: 'n' }, right) : null);
  }
  App.prototype.openMenu = function () {
    var self = this, d = this.data, rows = [], sh = null;
    function go(fn) { return function () { if (sh) sh.remove(); fn(); }; }
    (d.unread_notifs || []).slice(0, 2).forEach(function (n) { rows.push(mrow('bell', n.message || L.today, null, go(function () { self.openNotif(n); self.render(); }), 'notif')); });
    var ans = (d.marks || []).filter(function (m) { return m.status === 'approved'; });
    if (ans.length) rows.push(mrow('chat', L.explained + ': ' + ans.slice(0, 2).map(function (m) { return m.text; }).join(', '), null, null, 'marks-answered'));
    var sn0 = fbSeen(), pins = fbPins();   // T125b 선생님 코멘트 목록 = 코멘트 있는 지난 세트 전부(최근 8), 새것만 '새' 표시, 고정 단추를 누르면 홈 위에 작게 고정
    (d.previous || []).filter(function (p) { return fbN(p); }).slice(0, 8).forEach(function (p) {
      var r = mrow('chat', H.dayName(p.local_date, d.day.local_date) + ' · ' + (p.feedback ? p.feedback + ' ' + L.comments : p.feedback_ai + ' ' + U.tx('answers checked', '답 확인됨')) + (sn0[pKey(p)] ? '' : ' · ' + U.tx('new', '새')), null, go(function () { self.dayOverride = p.dayset_id; self.view = 'list'; self.load(true); }), 'previous');
      var on = pins.some(function (x) { return x.d === p.dayset_id; });
      rows.push(el('div', { class: 'fb-row' }, r, el('button', { class: 'pin-btn' + (on ? ' on' : ''), type: 'button', 'data-act': 'fb-pin', 'aria-pressed': String(on), 'aria-label': U.tx('Pin to home', '홈에 고정'),
        onclick: function (e) { var b = e.currentTarget, v = b.getAttribute('aria-pressed') !== 'true'; fbPin(p, v); b.setAttribute('aria-pressed', String(v)); b.classList.toggle('on', v); } }, ic('bookmark'))));   // 12/11 HW2 J2·P6 이모지 대신 선 그림
    });
    (d.previous || []).filter(function (p) { return !fbN(p) && p.status === 'partial'; }).slice(0, 2).forEach(function (p) {
      rows.push(mrow('clock', H.dayName(p.local_date, d.day.local_date) + ' · ' + L.notDone, null, go(function () { self.dayOverride = p.dayset_id; self.view = 'list'; self.load(true); }), 'previous'));
    });
    fbSeeAll(d);
    rows.push(mrow('chart', L.prog, null, go(function () { self.renderProgress(); }), 'progress'));
    var day = this.day;
    if (!this.dayOverride && day && !day.skipped_at && day.tasks.length && day.tasks.some(function (t) { return !finished(t); }))
      rows.push(mrow('moon', L.busy, null, go(function () { self.askSkip(); }), 'busy'));
    rows.push(mrow('gear', L.settings, null, go(function () { self.openSettings(); }), 'settings'));   // T146a 설정은 한 줄 → 설정 화면
    sh = this.sheet(L.menu, rows, 'menu-sheet');
  };
  /* ---------- T146a 설정 화면: 언어(4단계) · 한국어 쓰기 · 단어 카드 타자(스위치) · 영어 답 방식 · 알림 ---------- */
  App.prototype.openSettings = function () { this._back = this.view === 'task' ? 'task' : 'list'; this.view = 'settings'; this.render(); window.scrollTo(0, 0); };
  function grow(label, sub, right, fn, act, attrs) {
    return el(fn ? 'button' : 'div', Object.assign({ class: 'grow-row', type: fn ? 'button' : null, 'data-act': act, onclick: fn || null }, attrs || {}),
      el('span', { class: 'fill' }, el('span', {}, label), sub ? el('span', { class: 'sub1' }, sub) : null), right);
  }
  App.prototype.renderSettings = function () {
    var self = this, back = this._back || 'list';
    var top = el('header', { class: 'bar-top back' }, iconBtn('back', L.back, function () { self.view = back; self.render(); }, { 'data-act': 'close-settings' }), el('h1', {}, L.settings));
    var scr = el('section', { class: 'screen', 'data-act': 'settings' });
    var lv = U.level(), lname = LANGS.filter(function (x) { return x[0] === lv; })[0][1];
    scr.appendChild(el('div', { class: 'glabel' }, L.lang));
    var rsw = el('input', { type: 'checkbox', class: 'switch', role: 'switch', 'aria-label': L.roman, 'data-act': 'set-roman', onchange: function () { U.setRoman(rsw.checked); } });
    rsw.checked = U.roman();
    scr.appendChild(el('div', { class: 'glist' }, U.BEGINNER ? null : grow(lname, null, el('span', { class: 'chev' }, ic('chev')), function () { self.view = 'langs'; self.render(); window.scrollTo(0, 0); }, 'set-lang'),   /* T125 초급 = 영어 고정, 언어 고르기 줄 없음 */
      el('label', { class: 'grow-row', 'data-act': 'set-roman-row' }, el('span', { class: 'fill' }, el('span', {}, L.roman), el('span', { class: 'sub1' }, L.romanNote)), rsw)));   // T146k 로마자 (단어 + 예문 작은 줄)
    scr.appendChild(el('div', { class: 'glabel' }, L.writing));
    var wm = { pad: L.pad, paper: L.paper, type: L.typing }[U.writeMode()] || U.tx('Not chosen yet', '아직 안 골랐어요');
    scr.appendChild(el('div', { class: 'glist' },
      grow(L.writing, null, el('span', { class: 'val' }, wm), function () { self.askWrite(function () { self.render(); }, true); }, 'set-write')));   // T146k 카드 입력칸은 늘 있음(R20) → '카드 타자' 스위치 뺌
    scr.appendChild(el('div', { class: 'glabel' }, L.ansEn));
    var em = U.enMode();
    scr.appendChild(el('div', { class: 'glist', role: 'radiogroup', 'aria-label': L.ansEn }, ['type', 'speak', 'photo'].map(function (m) {
      return grow(U.tx(U.EN_MODES[m][0], U.EN_MODES[m][1], 2), null, el('span', { class: 'ok' }, m === em ? ic('check') : null), function () { U.setEnMode(m); self.render(); }, 'set-en-' + m, { role: 'radio', 'aria-checked': String(m === em) });
    })));
    scr.appendChild(el('p', { class: 'gfoot' }, L.ansNote));
    if (!U.PREVIEW) {
      scr.appendChild(el('div', { class: 'glabel' }, L.remind));
      scr.appendChild(el('div', { class: 'glist' }, grow(L.remind, null, el('span', { class: 'chev' }, ic('chev')), function () { self.enablePush(); }, 'set-push')));
    }
    return this.shell(top, scr, null);
  };
  App.prototype.renderLangs = function () {
    var self = this, cur = U.level();
    var top = el('header', { class: 'bar-top back' }, iconBtn('back', L.back, function () { self.view = 'settings'; self.render(); }, { 'data-act': 'close-langs' }), el('h1', {}, L.lang));
    var scr = el('section', { class: 'screen', 'data-act': 'langs' });
    scr.appendChild(el('div', { class: 'glabel' }, L.langQ));
    scr.appendChild(el('div', { class: 'glist', role: 'radiogroup', 'aria-label': L.lang }, LANGS.map(function (x) {
      return grow(x[1], x[2] + ' — ' + x[3], el('span', { class: 'ok' }, x[0] === cur ? ic('check') : null), function () {
        U.setLevel(x[0]); L = mkL(); self.render();
      }, 'lang-' + x[0], { role: 'radio', 'aria-checked': String(x[0] === cur), lang: x[0] === 'ko' ? 'ko' : null });
    })));
    scr.appendChild(el('p', { class: 'gfoot' }, L.langNote));
    scr.appendChild(langPreview(cur));
    return this.shell(top, scr, null);
  };
  /* T146g 고른 단계로 보이는 화면 미리 보기 (플래시카드 앱 설정 langPreview 와 같은 방식: 한국어로 바뀌는 곳에 표시) */
  function langPreview(k) {
    var n = U.TIER[k] || 0;
    function pk(key, sub) { var ko = n >= tierOf(key), v = sub ? S[ko ? 'ko' : 'en'][key][sub] : S[ko ? 'ko' : 'en'][key]; return ko ? el('mark', { lang: 'ko' }, v) : el('span', { lang: 'en' }, v); }
    var help = n >= 3 ? el('mark', { lang: 'ko' }, '‘안경을 쓰다’처럼 ‘쓰다’와 같이 써요.') : el('span', { lang: 'en' }, 'We say 안경을 쓰다 (“wear glasses”) with 쓰다.');
    return el('div', { class: 'lprev', 'data-act': 'lang-preview', 'aria-label': n >= 2 ? '미리 보기' : 'Preview' },
      el('div', { class: 'lp-cap' }, n >= 2 ? '미리 보기' : 'Preview'),
      el('div', { class: 'lp-title' }, pk('g', 'words')),
      el('div', { class: 'lp-word', lang: 'en' }, 'glasses'), el('div', { class: 'lp-mean', lang: 'ko' }, '안경'),
      el('div', { class: 'lp-card' }, el('b', {}, pk('tNote')), help),
      el('div', { class: 'lp-btns' }, el('span', { class: 'lp-btn' }, pk('again')), el('span', { class: 'lp-btn pri' }, pk('got'))));
  }
  /** 12/11 HW2 C5 문항 ⋯ 시트: 건너뛰기 (단어 카드 = 이 단어 · 남은 단어, 실력 확인 = 전체, 그 밖 = 이 문항). 단추 이름표(data-act)는 옛것 그대로 */
  App.prototype.moreSheet = function (t) {
    var self = this, sh = null, rows = [];
    function go(fn) { return function () { if (sh) sh.remove(); fn(); }; }
    if (t.type === 'diag') rows.push(mrow('x', U.tx('Skip the whole quick check', '실력 확인 전체 건너뛰기', 1), null, go(function () { self.skipTask(t); }), 'skip-task'));
    else if (t.type === 'cards') {
      if (this._skipWord) rows.push(mrow('chev', L.skipWord, null, go(this._skipWord), 'skip-word'));
      rows.push(mrow('x', L.skipAll, null, go(function () { self.askSkipAll(t); }), 'skip-all'));
    } else rows.push(mrow('chev', L.skip, null, go(function () { self.skipTask(t); }), 'skip-task'));
    sh = this.sheet(L.more, rows, 'more-sheet');
    return sh;
  };
  /* T146a 단어 시험 전체 건너뛰기 확인 (v2 판) */
  App.prototype.askSkipAll = function (t) {
    var self = this, sh = null, left = (t._q && t._q.length) || t.steps.filter(function (s) { return !s.sub; }).length;
    sh = this.sheet(L.skipAllQ, [el('p', { class: 'small', 'data-act': 'skip-all-note' }, L.skipAllNote.replace('{n}', left)),
      el('div', { class: 'actions' }, B(L.skipAllOk, 'pri', function () { sh.remove(); self.skipTask(t); }, { 'data-act': 'skip-all-confirm' }))], 'skip-all-sheet');
    var cl = sh.querySelector('[data-act="skip-all-sheet-close"]'); if (cl) cl.textContent = L.keep;
    return sh;
  };
  App.prototype.askSkip = function () {
    var self = this, sh = null;
    sh = this.sheet(L.restQ, [el('div', { class: 'actions' }, B(L.restOk, 'pri', function () { sh.remove(); self.skip(false); }, { 'data-act': 'skip-confirm' }))], 'skip-sheet');
  };
  App.prototype.askWrite = function (then, change) {
    var self = this, touch = U.hasTouch(), sh = null, opts = [['pad', L.pad], ['paper', L.paper]];
    if (this.data.student.allow_type) opts.push(['type', L.typing]);
    var sug = touch ? 'pad' : 'paper';
    sh = this.sheet(L.howWrite, opts.map(function (o) {
      return mrow(o[0] === 'pad' ? 'pen' : o[0] === 'paper' ? 'book' : 'lines', o[1], o[0] === (change ? U.writeMode() : sug) ? '✓' : null, function () {
        U.setWriteMode(o[0]); U.call('student.device', { key: self.key, mode: o[0], touch: touch }).catch(function () {}); sh.remove(); then();
      }, 'mode-' + o[0]);
    }), 'device-ask');
  };
  App.prototype.deviceAsk = function () { return null; };

  /* 다시 불러와도 지금 보던 카드 면(답면·녹음·펼침)은 그대로 */
  var oldReload = App.prototype.reloadDay;
  App.prototype.reloadDay = function () {
    var keep = {}, F = ['_phase', '_typed', '_rec', '_more', '_draft', '_lastImg', '_lastTyped', '_skipW', '_enPick', '_prac', '_q', '_att', '_first'];   // T132 _prac
    (this.day ? this.day.tasks : []).forEach(function (t) { keep[t.task_id] = t; });
    var self = this;
    return oldReload.call(this).then(function (r) {
      var again = false;
      self.day.tasks.forEach(function (t) { var o = keep[t.task_id]; if (o) F.forEach(function (f) { if (o[f] !== undefined && t[f] === undefined) { t[f] = o[f]; again = true; } }); });
      if (again && !self.midTask()) self.render();
      return r;
    });
  };

  /* 쉬기 · 되돌리기: 목록으로 */
  var oldSkip = App.prototype.skip;
  App.prototype.skip = function (undo) { this.view = 'list'; return oldSkip.call(this, undo); };

  var oldMount = SA.mount;
  SA.mount = function (root, opts) {
    document.documentElement.classList.add('v2');
    var a = oldMount(root, opts);
    window.KWD_APP = a;   // T146zd 시험(390px 캡처)이 다른 날 세트를 열 때만 씀
    return a;
  };
  SA.V2 = true;
})();
