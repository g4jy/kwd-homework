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
      typeNote: 'Type the Korean word before you see the answer.', cnMore: 'Teacher’s note, examples and more', tForm: 'How it changes', tDict: 'From the dictionary', tMix: 'Easy to mix up', tNote: 'Teacher’s note', tAlso: 'Surprising uses', tCommon: 'Common phrases', tCasual: 'Casual Korean', tEx: 'More examples', roman: 'Show romanization (ikda)', romanNote: 'Turn it off once Hangul feels easy.', wordCards: 'Word cards', showYo: 'Show 해요 form (타다 / 타요)', showPron: 'Show pronunciation [익따]', recOk: 'Recorded — tap Show answer when ready',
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
      typeNote: '답을 보기 전에 한국어 단어를 타자로 써요.', cnMore: '선생님 설명, 예문, 더 보기', tForm: '이렇게 바뀌어요', tDict: '사전 예문', tMix: '헷갈리기 쉬운 말', tNote: '선생님 설명', tAlso: '뜻밖의 쓰임', tCommon: '자주 쓰는 표현', tCasual: '편한 말 · 줄임말', tEx: '예문 더 보기', roman: '로마자 보기 (ikda)', romanNote: '한글이 익숙해지면 끄는 게 좋아요.', wordCards: '단어 카드', showYo: '해요체 함께 보기 (타다 / 타요)', showPron: '발음 보기 [익따]', recOk: '녹음했어요 — 준비되면 답 보기를 누르세요',
      introT: '시작하기 전에', introOnce: '이 화면은 한 번만 나와요.', start: '시작하기', guardian: '보호자(부모님)가 읽고 동의했어요.',
      intro: ['숙제는 하루 한 번, 약 {m}분이에요. 순서는 자유예요.', '소리 내어 말하고(녹음), 한국어는 손으로 써요. 화면에 쓰거나 종이에 쓰고 사진을 찍어요.', '모르는 것이 있으면 눌러서 선생님께 보내요.', '숙제는 선생님만 봐요. AI가 먼저 채점하고, 선생님이 확인한 뒤에 보여요.', '녹음과 손글씨 사진은 90일 뒤에 지워져요. 점수는 남아요.'],
      g: { preview: '예습', words: '단어', ko_en: '영어로 옮기기', en_ko: '한국어로 옮기기', qa: '말하기', sentence: '문장', reading: '읽기', listen: '듣기', feedback: '지난 수업', check: '실력 확인' } }
  };
  /* T146a 4단계 언어 (플래시카드 앱과 같음): 1 = 버튼 · 2 = 제목 · 3 = 설명. 고른 단계 이상인 말만 한국어 */
  var T1 = 'go next done show again got retry back close say stop check start skip hint more keep restOk unskip redo skipWord skipAll skipAllOk on off'.split(' ');
  var T2 = 'cnMore tForm tDict tMix tNote tAlso tCommon tCasual tEx today prog menu settings lang writing wordCards showYo showPron typeCards remind ansEn g newW revW cardsN skipped skippedRedo yours model text ls qs streak known week weeks allDone empty busy rest restPlanned pad paper typing explained comments notDone'.split(' ');
  function tierOf(k) { return T1.indexOf(k) >= 0 ? 1 : T2.indexOf(k) >= 0 ? 2 : 3; }
  function mkL() { var n = U.TIER[U.level()] || 0, o = {}; Object.keys(S.en).forEach(function (k) { o[k] = n >= tierOf(k) ? S.ko[k] : S.en[k]; }); return o; }
  function setL() {   // 화면 언어가 바뀌면 이미 불러 온 문항·진척 함수도 새 글을 보게 (그 파일은 L 을 그때 값으로 받음)
    L = mkL();
    if (U.taskReady && window.__kwdV2TaskInstall && window.__kwdInstallV2Task) window.__kwdInstallV2Task(window.__kwdV2TaskInstall);
    if (U.moreReady && window.__kwdV2MoreInstall && window.__kwdInstallV2More) window.__kwdInstallV2More(window.__kwdV2MoreInstall);
  }
  var L = mkL();
  window.addEventListener('hw-prefs', setL);   // T146k 학생 기본 설정이 늦게 오면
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
    return !!((d.unread_notifs || []).length || (d.marks || []).some(function (m) { return m.status === 'approved' && !sn[mKey(m)]; }) || (d.previous || []).some(function (p) { return fbNew(p).any; }));
  };
  /* T125b 선생님 코멘트: 본 것 기억(hw_fb_seen) + 학생이 고정한 것(hw_fb_pin, 홈 위 작은 줄). 이 기기만, 서버 0 */
  function pKey(p) { return 'p:' + p.dayset_id + ':' + p.feedback + (p.feedback_ai ? ':a' + p.feedback_ai : ''); }   // 04-16 AI 몫이 없으면 옛 열쇠 그대로
  function fbN(p) { return (p.feedback || 0) + (p.feedback_ai || 0); }   // 04-16 선생님 글 + 공개된 AI 피드백(서버 TODAY_AI_FB 켜짐일 때만 옴)
  function mKey(m) { return 'm:' + (m.mark_id || m.id || m.text); }
  function fbSeen() { return U.store.get('hw_fb_seen', {}); }
  /** 12/25 안 본 글이 있나 {t: 선생님 글, a: AI 확인, any}. 서버가 마지막 글의 때(fb_at · ai_at)를 주면 본 때와 견줌 → 다시 푼 답에 새 글을 달아 수가 같아도 뜨고, 본 글은 다른 답이 확인돼도 다시 안 뜸.
   *  때를 안 주는 서버(옛 판, 스위치 꺼짐)면 전과 똑같이 세트 + 답글 수. 때를 처음 받은 날 = 그 수로 이미 본 글은 본 것으로 옮겨 적음 */
  function fbNew(p) {
    var sn = fbSeen(), t = 't:' + p.dayset_id, a = 'a:' + p.dayset_id;
    if (!p.fb_at && !p.ai_at) { var u = !!fbN(p) && !sn[pKey(p)]; return { t: u && !!p.feedback, a: u && !p.feedback, any: u }; }
    if (p.fb_at && !sn[t] && sn['p:' + p.dayset_id + ':' + p.feedback]) { sn[t] = p.fb_at; U.store.set('hw_fb_seen', sn); }
    var nt = !!p.feedback && !(sn[t] >= p.fb_at), na = !!p.feedback_ai && !(sn[a] >= p.ai_at);
    return { t: nt, a: na, any: nt || na };
  }
  function fbMark(sn, p) { if (p.fb_at) sn['t:' + p.dayset_id] = p.fb_at; if (p.ai_at) sn['a:' + p.dayset_id] = p.ai_at; sn[pKey(p)] = 1; if (p.fb_at) sn['p:' + p.dayset_id + ':' + p.feedback] = 1; }
  function fbSeeAll(d) { var sn = fbSeen(); (d.previous || []).forEach(function (p) { if (fbN(p)) fbMark(sn, p); }); (d.marks || []).forEach(function (m) { if (m.status === 'approved') sn[mKey(m)] = 1; }); U.store.set('hw_fb_seen', sn); }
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
    if (this.view === 'task' && this.task(this.cur)) { var tk = this.renderTask(); this.fbShown(); return tk; }
    if (this.view === 'complete' && allDone(this.day)) return this.renderComplete();
    if (this.view === 'progress' && this._prog) return this.drawProgress(this._prog);
    if (this.view === 'settings') return this.renderSettings();
    if (this.view === 'langs') return this.renderLangs();
    this.view = 'list'; this.open = null;
    if (this.restorePos()) return;   // T146zb 허브에서 돌아오면 하던 문항
    var out = this.renderList(); this.hello(); this.fbGo(); return out;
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
    scr.appendChild(el('p', { class: 'teacher-line', 'data-act': 'teacher-line' }, U.tx('Dongjae checks this before your next lesson', '동재 선생님이 다음 수업 전에 확인해요', 2)));
    this.leftLoad();
    var ask = this.leftAsk(); if (ask) scr.appendChild(ask);
    if (this.dayOverride && gs.length && gs.every(function (x) { return x.n === x.ts.length; })) leftMark(this.dayOverride);   // (건너뜀 포함 '끝' = 예전 그대로)   // 하다 만 세트를 끝냄 → 다시 안 물음
    var nAll = day.tasks.length, nDone = day.tasks.filter(realDone).length, minLeft = minutesLeft(day), allFin = day.tasks.every(finished);   // 12/11 HW2 B1 묶음 수 대신 문항 수와 남은 분
    var heroBig = allFin ? [String(nDone), el('small', {}, U.tx(' of ' + nAll + ' done', '/' + nAll + ' 끝', 2))]
      : minLeft > 0 ? [String(minLeft), el('small', {}, U.tx(' min left', '분 남음', 2))] : [String(nAll - nDone), el('small', {}, U.tx(' items left', '문항 남음', 2))];
    var heroSub = allFin ? null : nDone ? U.tx(nDone + ' of ' + nAll + ' done', nAll + '문항 중 ' + nDone + '개 끝', 2) : U.tx(nAll + (nAll === 1 ? ' item' : ' items'), nAll + '문항', 2);
    scr.appendChild(el('div', { class: 'hero2', 'data-act': 'hero', 'data-min': String(minLeft), 'data-items': String(nAll), 'data-done': String(nDone) },
      el('div', { class: 'hero-n', 'data-act': 'hero-n' }, heroBig), heroSub ? el('p', { class: 'hero-sub', 'data-act': 'hero-sub' }, heroSub) : null, prog(nAll ? nDone / nAll : 0),
      (function () {
        if (!nAll || nAll > 8) return null;
        var row = el('div', { class: 'segs', 'data-act': 'task-segs' });
        day.tasks.forEach(function (t) { row.appendChild(el('i', { class: finished(t) ? 'on' : '' })); });
        return row;
      })(),
      day.waiting_review ? el('p', { class: 'hint1', style: { textAlign: 'left' }, 'data-act': 'waiting-review' }, L.waitShort) : null,
      startedNote(day, d.student && d.student.tz),
      skipTs.length ? el('button', { class: 'linkbtn', type: 'button', 'data-act': 'skip-redo-all', 'data-n': String(skipTs.length), onclick: function () { var t = skipTs[0]; self.unskipTask(t); self.goTask(t.task_id); } },
        U.tx('Skipped ' + skipTs.length + ' · Do them now', '건너뜀 ' + skipTs.length + '개 · 지금 하기', 2)) : null,
      earlier.length ? el('button', { class: 'linkbtn', type: 'button', 'data-act': 'todo-link', 'data-n': String(earlier.length), onclick: function () { self.openTodo(); } },
        U.tx('Earlier homework: ' + earlier.length + (earlier.length === 1 ? ' day' : ' days') + ' · What to do first', '지난 과제 ' + earlier.length + '일 · 무엇부터 할까요', 2)) : null));
    if (!this.dayOverride) {
      var unreadPrev = (d.previous || []).filter(function (p) { return fbNew(p).any; }), tchP = unreadPrev.filter(function (p) { return fbNew(p).t; }), tchN = tchP.length;
      if (unreadPrev.length) {
        var topPrev = tchP[0] || unreadPrev[0], fbAns = tchP.reduce(function (a, p) { return a + (p.feedback || 0); }, 0), aiAns = unreadPrev.reduce(function (a, p) { return a + (p.feedback_ai || 0); }, 0);
        scr.appendChild(el('button', { class: 'fb-banner', type: 'button', 'data-act': 'fb-unread-banner', 'data-kind': tchN ? 'teacher' : 'ai', onclick: function () { self.openFb(topPrev, !tchN && !!topPrev.feedback); } },
          el('span', { class: 'fb-b-ic', 'aria-hidden': 'true' }, ic('check')),
          el('span', { class: 'fb-b-t' }, tchN ? U.tx('Dongjae checked ' + fbAns + (fbAns === 1 ? ' answer' : ' answers'), '선생님이 답 ' + fbAns + '개를 봤어요', 2)
            : U.tx('Your answers were checked (' + aiAns + ')', '답 확인이 끝났어요 (' + aiAns + '개)', 2),   // 12/25 날 수가 아니라 답 수 · 글이 화면에 나오면 본 것으로 적음(fbDone. 전: 메뉴를 열어야 띠가 없어짐)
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
        onclick: function (e) { if (e.target.closest && e.target.closest('.chev')) { self.toggleGroup(x.g); return; } self.goGroup(x.g); } },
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
      [].forEach.call(document.querySelectorAll('[data-act="row-sending"]'), function (x) { if (!(x.getAttribute('data-ids') || '').split(' ').some(function (k) { return p[k]; })) x.remove(); else if (!x.classList.contains('bad')) { var wl = waitLbl(self.box); if (x.textContent !== wl) x.textContent = wl; } });   // 12/18 오래 못 보내면 행 표도 'On this phone'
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
    if (x.s === 'stuck') {   // 12/18 (S012 12/15: 서버 쪽 저장 공간이 차서 반나절 못 받음 → 학생은 '앱이 고장'으로 봄) 잃은 것 없음·할 일 없음을 먼저 말함
      head(U.tx('Not sent yet — your answers are safe', '아직 못 보냄 — 답은 안전해요', 1));
      sub(U.tx(q + (q > 1 ? ' answers are' : ' answer is') + ' saved on this phone. They are sent automatically while the app is open — closing it is fine, nothing is lost. You can keep going.', '답 ' + q + '개가 이 폰에 저장돼 있어요. 앱이 열려 있으면 저절로 보내져요 — 앱을 닫아도 잃어버리지 않아요. 계속해도 돼요.'));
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
    return el('span', { class: 'sbadge ' + (bad ? 'bad' : 'wait'), 'data-act': 'row-sending', 'data-ids': ids.join(' ') }, bad ? U.tx('Not saved', '저장 안 됨', 1) : waitLbl(this.box));
  };
  /* 12/18 (S012 12/15 'Sending' 이 반나절 남음) 행 표: 보내는 중이면 'Sending', 여러 번 못 보냈거나(stuck) 넘기기를 기다리면(held) 'On this phone' */
  function waitLbl(box) { var s = box && box.state ? box.state().s : ''; return s === 'stuck' || s === 'held' ? U.tx('On this phone', '폰에 있음', 1) : U.tx('Sending', '보내는 중', 1); }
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
    var self = this;
    // 문항 파일(녹음·손글씨·카드)은 목록을 그린 뒤에 받음. 열기 직전에 끝나고 나서 화면을 바꿈
    if (!U.taskReady) return U.needTask().then(function () { return self.goTask(tid); }, function () { U.toast(U.tx('Could not open this item. Check your internet and try again.', '이 문항을 열지 못했어요. 인터넷을 확인하고 다시 해 주세요.')); });
    var now = U.actMs();   // T146s 활동 시계
    if (this.open && this.open !== tid) { var a = this.tm(this.open); if (a.openAt) { a.dwell += now - a.openAt; a.openAt = null; } }
    var t = this.task(tid); if (!t) { this.view = 'list'; this.open = null; return this.render(); }
    if (this.open !== tid) { var b = this.tm(tid); b.openAt = now; b.stepStart = now; }
    this.open = tid; this.cur = tid; this.g = grpOf(t); this.view = 'task';
    if (t.has_teacher) { var sn = U.store.get('hw2_seen', {}); sn[this.day.dayset_id + tid] = 1; U.store.set('hw2_seen', sn); }
    var needWrite = t.steps.some(function (s) { return !s.sub && (s.kind === 'hand' || s.kind === 'ko_answer'); });
    if (needWrite && !U.CLEAN && !U.writeMode() && !U.PREVIEW) return this.askWrite(function () { self.goTask(tid); });
    // T146zs 옛: dirty 면 return this.reloadDay() → 서버(11~51초)를 기다린 뒤에야 다음 문항이 열림 = 모범 답 화면 Next 멈춤. 이제 바로 그리고 새 값은 목록으로 갈 때 뒤에서
    this.render(); window.scrollTo(0, 0);
  };
  /** 12/25 새 피드백 띠를 누름 = 그 날을 열고, 선생님 글이 있는 문항으로 바로 감. 여럿이면 [다음]이 차례로 데려가고(_fbQ) 끝나면 그날 목록.
   *  선생님 글이 없는 날(AI 확인만)은 전처럼 그날 목록까지만.
   *  본 것으로 적는 때 = 누른 때가 아니라 그날에 달린 글이 하나도 빠짐없이 화면에 보인 뒤(채점 6의 3~6번). 하나라도 안 보였으면(못 받음, 도중에 나감, 화면 아래에 있는데 안 내림) _fb 만 버려지고 띠가 다시 뜸 (채점 5의 6번) */
  App.prototype.openFb = function (p, aiOnly) {   // aiOnly = 이미 본 선생님 글이 있는 날의 AI 확인: 그 글로 데려가지 않음
    this._fb = { p: p, aiOnly: aiOnly }; this.dayOverride = p.dayset_id; this.view = 'list'; this._fbQ = this._fbT = null;
    this.load(true);
  };
  /** 그 날 목록이 그려진 뒤(늦게 왔거나 [다시 시도]로 왔어도): 선생님 글이 있는 첫 문항으로 */
  App.prototype.fbGo = function () {
    var self = this, f = this._fb, id = f && f.p.dayset_id; if (!f || f.busy) return;
    if (this.dayOverride !== id) { this._fb = null; return; }   // 다른 날로 감
    if (!this.day || this.day.dayset_id !== id) return;   // 아직 안 옴
    if (f.aiOnly) return this.fbDone();
    f.busy = 1;
    (U.taskReady ? Promise.resolve() : U.needTask()).then(function () {   // 문항 파일이 온 뒤에(H.teacherSaid 도 거기 있음)
      f.busy = 0; if (self._fb !== f || self.view !== 'list' || !self.day || self.day.dayset_id !== id) return;   // 그사이 다른 것을 눌렀음 → 그대로
      var q = self.day.tasks.filter(H.teacherSaid), n = 0; f.todo = {};   // todo = 아직 화면에 안 보인 글 {문항|단계|몇 번째: 1}
      q.forEach(function (t) {
        t.steps.filter(H.stepSaid).forEach(function (s) { n++; s.sub.feedback.forEach(function (x, i) { f.todo[t.task_id + '|' + s.step_id + '|' + i] = 1; }); });
        (t.card_feedback || []).forEach(function (x, i) { f.todo[t.task_id + '||' + i] = 1; });
      });
      if (n < (f.p.feedback || 0)) f.todo.gone = 1;   // 서버가 센 글이 이 화면에 다 없음(선생님이 다시 거둔 글 같은 것) → 본 것으로 안 적음
      if (!q.length) return n < (f.p.feedback || 0) ? null : self.fbDone();
      self._fbQ = q.map(function (t) { return t.task_id; }); self.fbNext();
    }).catch(function () { f.busy = 0; /* 문항 파일을 못 받음 → 그날 목록에 그대로, 본 것으로 안 적음 */ });
  };
  App.prototype.fbNext = function () { this._fbT = this._fbQ.shift(); return this.goTask(this._fbT); };   // _fbT = 띠가 데려온 문항 (다시 풀기를 누르면 비움)
  /** 띠에서 온 문항이 그려진 뒤: 그 문항에 달린 글마다 화면에 보였는지 보고, 그날의 글이 모두 보였으면 본 것으로 적음. 숨어 있거나 아래에 있는 글은 보일 때까지 안 셈.
   *  보였다 = 상자나 이름 줄이 아니라 글자(.fb-cmt)가 한 줄 넘게, 아래 단추 줄 위로 나옴. 글자가 없는 글은 목소리 단추, 별점만이면 별 (채점 7의 5·6번) */
  App.prototype.fbShown = function () {
    var self = this, f = this._fb, th = [], i; if (this._fbIO) { this._fbIO.disconnect(); this._fbIO = null; } if (!f || !f.todo) return;
    var saw = function (x) { if (self._fb !== f) return; delete f.todo[x.getAttribute('data-fb')]; if (!Object.keys(f.todo).length) self.fbDone(); };
    var all = [].filter.call(this.root.querySelectorAll('[data-fb]'), function (x) { return f.todo[x.getAttribute('data-fb')]; }); if (!all.length) return;
    if (!window.IntersectionObserver) return all.forEach(function (x) { if (x.getClientRects().length) saw(x); });
    var look = all.map(function (x) { return x.querySelector('.fb-cmt') || x.querySelector('[data-act="teacher-voice"]') || x.querySelector('.stars') || x; });
    var line = function (w) { var c = getComputedStyle(w); return parseFloat(c.lineHeight) || parseFloat(c.fontSize) * 1.2 || 20; };
    var ft = this.root.querySelector('.foot'), low = ft ? Math.ceil(ft.getBoundingClientRect().height) : 0;   // 아래 단추 줄의 실제 높이 (아이폰은 아래 여백만큼 더 큼)
    for (i = 0; i <= 100; i++) th.push(i / 100);
    var io = this._fbIO = new IntersectionObserver(function (es) { es.forEach(function (e) {
      if (!e.isIntersecting || !e.boundingClientRect.height || e.intersectionRect.height < Math.min(line(e.target), e.boundingClientRect.height) - 1) return;
      io.unobserve(e.target); saw(all[look.indexOf(e.target)]);
    }); }, { rootMargin: '0px 0px -' + low + 'px 0px', threshold: th });
    look.forEach(function (w) { io.observe(w); });
    if (!this._fbRS) { this._fbRS = 1; window.addEventListener('resize', function () { self.fbShown(); }); }   // 폰을 돌리면 단추 줄의 높이가 달라짐
  };
  App.prototype.fbDone = function () {
    var f = this._fb; this._fb = null;
    if (f && (f.p.fb_at || f.p.ai_at)) { var sn = fbSeen(); fbMark(sn, f.p); U.store.set('hw_fb_seen', sn); }
  };
  App.prototype.closeTask = function () {
    var now = U.actMs(); this._fbQ = this._fb = this._fbT = null;
    if (this.open) { var a = this.tm(this.open); if (a.openAt) { a.dwell += now - a.openAt; a.openAt = null; } }
    this.open = null; this.view = 'list'; if (this.g) this._openG = this.g;   // 돌아오면 하던 묶음이 펼쳐진 채로
    this.render(); window.scrollTo(0, 0);   // T146zs 바로 목록 → 서버 새 값은 뒤에서 (옛: reloadDay 를 기다림)
    if (this.dirty) { this.dirty = false; this.reloadDay().catch(function () {}); }
  };
  App.prototype.nextTask = function () {
    var self = this, cur = this.cur;
    if (this._fbQ) return this._fbQ.length ? this.fbNext() : this.closeTask();   // 12/25 띠에서 온 길: 선생님 글이 있는 다음 문항, 없으면 목록
    var ts = this.day.tasks.filter(function (t) { return grpOf(t) === self.g; });
    var nx = ts.filter(function (t) { return t.task_id !== cur && !finished(t); })[0];
    if (nx) return this.goTask(nx.task_id);
    if (allDone(this.day)) { this.open = null; this.view = 'complete'; this.render(); window.scrollTo(0, 0); return; }
    this.closeTask();
  };
  App.prototype.renderComplete = function () {
    var self = this, top = el('header', { class: 'bar-top' }, el('h1', {}, L.allDone));
    var scr = el('section', { class: 'screen', 'data-act': 'complete' }, this.saveNode(), this.endCard(0, 0));
    var foot = el('footer', { class: 'foot' }, B(U.tx('Back to today', '오늘로 돌아가기', 1), 'pri', function () { self.view = 'list'; self.open = null; self.render(); window.scrollTo(0, 0); }, { 'data-act': 'back-today' }));
    if (!this._hap) { this._hap = 1; try { if (localStorage.getItem('hw_haptic') !== '0' && navigator.vibrate) navigator.vibrate(12); } catch (e) { /* 없음 */ } }
    return this.shell(top, scr, foot);
  };

  /* T146zx 선생님 11/04: 그날 마지막 단계를 끝내면 바로 끝 화면(맨 위 노란 '보내는 중…' → 초록 'Done ✓'). 보내기는 뒤에서 이어짐 */
  function allDone(day) { return !!(day && day.tasks && day.tasks.length && day.tasks.every(finished)); }
  var submit0 = App.prototype.submitStep;
  App.prototype.submitStep = function () {
    return submit0.apply(this, arguments);
  };
  App.prototype.afterTask = function () { this.nextTask(); };   // T119 넘어가기 뒤: 같은 묶음 다음 문항, 없으면 목록

  /* 문항 화면은 student-v2-task.js. 열기 전에 그 파일을 불러온 뒤에 진짜 함수로 바뀜 */
  function taskStub() {
    var self = this;
    return U.needTask().then(function () {
      if (self.view === 'task' && self.renderTask !== taskStub) return self.renderTask();
    }, function () { U.toast(U.tx('Could not open this item. Check your internet and try again.', '이 문항을 열지 못했어요. 인터넷을 확인하고 다시 해 주세요.')); });
  }
  App.prototype.renderTask = taskStub;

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
  /* 진척·단원 화면은 student-v2-more.js (unit-meta.js 와 함께). 열 때 불러옴 */
  function progressStub() {
    var self = this;
    return U.needMore().then(function () {
      if (self.renderProgress !== progressStub) return self.renderProgress();
    }, function () { U.toast(U.tx('Could not open progress. Check your internet and try again.', '진척을 열지 못했어요. 인터넷을 확인하고 다시 해 주세요.')); });
  }
  App.prototype.renderProgress = progressStub;

  /* ---------- 메뉴(알림 옆): 알림·선생님 설명·지난 세트 · 쉬기 · 쓰기 방식 · 카드 타자 · 언어 · 알림 받기 ---------- */
  function closeSheet(sh) {
    if (!sh || !sh.parentNode || sh._out) return;
    sh._out = 1; sh.classList.add('out');
    var ms = 180; try { if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 0; } catch (e) { /* 없음 */ }
    setTimeout(function () { if (sh.parentNode) sh.remove(); }, ms);
  }
  App.prototype.sheet = function (title, rows, act) {
    var sh = el('div', { class: 'sheet bottom', role: 'dialog', 'aria-label': title, 'data-act': act }, el('div', { class: 'wrap' }, el('h2', {}, title), rows,
      B(L.close, 'ghost', function () { closeSheet(sh); }, { 'data-act': act + '-close' })));
    sh.addEventListener('click', function (e) { if (e.target === sh) closeSheet(sh); });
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
    var pins = fbPins();   // T125b 선생님 코멘트 목록 = 코멘트 있는 지난 세트 전부(최근 8), 새것만 '새' 표시, 고정 단추를 누르면 홈 위에 작게 고정
    (d.previous || []).filter(function (p) { return fbN(p); }).slice(0, 8).forEach(function (p) {
      var r = mrow('chat', H.dayName(p.local_date, d.day.local_date) + ' · ' + (p.feedback ? p.feedback + ' ' + L.comments : p.feedback_ai + ' ' + U.tx('answers checked', '답 확인됨')) + (fbNew(p).any ? ' · ' + U.tx('new', '새') : ''), null, go(function () { self.dayOverride = p.dayset_id; self.view = 'list'; self.load(true); }), 'previous');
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
    function sw(label, on, set, act) {
      var i = el('input', { type: 'checkbox', class: 'switch', role: 'switch', 'aria-label': label, 'data-act': act, onchange: function () { set(i.checked); } }); i.checked = on;
      return el('label', { class: 'grow-row', 'data-act': act + '-row' }, el('span', { class: 'fill' }, el('span', {}, label)), i);
    }
    scr.appendChild(el('div', { class: 'glabel' }, L.wordCards));   // 12/25 (선생님 11:04) 해요체·발음 하나씩 끄고 켜기 — 플래시카드 앱 설정과 같은 이름·같은 처음 값(켜짐)
    scr.appendChild(el('div', { class: 'glist' }, sw(L.showYo, U.showYo(), U.setShowYo, 'set-show-yo'), sw(L.showPron, U.showPron(), U.setShowPron, 'set-show-pron')));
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
        U.setLevel(x[0]); setL(); self.render();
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
    var sug = touch ? 'pad' : 'paper', pick = change ? (U.writeMode() || sug) : sug;
    var rows = opts.map(function (o) {
      return mrow(o[0] === 'pad' ? 'pen' : o[0] === 'paper' ? 'book' : 'lines', o[1], null, function () {
        pick = o[0];
        [].forEach.call(sh.querySelectorAll('[data-act^="mode-"]'), function (b) {
          if (b.getAttribute('data-act') === 'mode-start') return;
          var on = b.getAttribute('data-act') === 'mode-' + pick;
          b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('on', on);
        });
      }, 'mode-' + o[0]);
    });
    rows.push(el('div', { class: 'actions' }, B(U.tx('Start', '시작'), 'pri', function () {
      if (!U.PREVIEW) { U.setWriteMode(pick); U.call('student.device', { key: self.key, mode: pick, touch: touch }).catch(function () {}); }
      closeSheet(sh); then();
    }, { 'data-act': 'mode-start' })));
    sh = this.sheet(L.howWrite, rows, 'device-ask');
    var cur = sh.querySelector('[data-act="mode-' + pick + '"]'); if (cur) { cur.setAttribute('aria-pressed', 'true'); cur.classList.add('on'); }
  };
  App.prototype.deviceAsk = function () { return null; };

  /* 다시 불러와도 지금 보던 카드 면(답면·녹음·펼침)은 그대로 */
  var oldReload = App.prototype.reloadDay;
  App.prototype.reloadDay = function () {
    var keep = {}, F = ['_phase', '_typed', '_rec', '_lastRec', '_more', '_draft', '_lastImg', '_lastTyped', '_skipW', '_enPick', '_prac', '_q', '_att', '_first'];   // T132 _prac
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
  window.__kwdInstallV2Task = function (install) {
    install({ App: App, B: B, CARD_SEE_MAX: CARD_SEE_MAX, H: H, get L() { return L; }, U: U, el: el, finished: finished, grpOf: grpOf, ic: ic, iconBtn: iconBtn, long: long, once: once, prog: prog, seen: seen });
  };
  window.__kwdInstallV2More = function (install) {
    install({ App: App, B: B, get L() { return L; }, U: U, el: el, grpOf: grpOf, ic: ic, iconBtn: iconBtn, itemText: itemText, prog: prog, progCache: progCache, realDone: realDone, state: state });
  };
  if (window.__kwdV2TaskInstall) window.__kwdInstallV2Task(window.__kwdV2TaskInstall);
  if (window.__kwdV2MoreInstall) window.__kwdInstallV2More(window.__kwdV2MoreInstall);
})();
