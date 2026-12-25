/* student.js — 학생 화면 v3
 * 오늘 숙제 = 묶음(단어 · 한영 번역 · 영한 번역 · 질문에 답하기 · 문장 연습 · 읽기) → 묶음을 펼치면 카드 목록 → 카드를 펼치면 단계(✓).
 * 꺼내기 먼저(뜻 → 말하기/타자 → 답 + [발음] + 소리), 말하기 먼저(단어·문형·읽기에도 녹음),
 * 한국어 글은 어디서나 '모르겠어요' 표시(낱말 누르기 / 끌어서 고르기) → 선생님에게. 순서 강요 없음. '시작하기 전에'는 학생마다 한 번.
 */
(function () {
  'use strict';
  var U = window.UI, el = U.el, btn = U.btn;
  var GROUPS = [
    ['preview', 'bookmark', 'Preview — read first', '예습'],   // 10/20: 다음 수업 예습이 맨 위
    ['words', 'cards', 'Words', '단어'], ['ko_en', 'mic', 'Korean → English', '한영 번역'], ['en_ko', 'pen', 'English → Korean', '영한 번역'],
    ['qa', 'chat', 'Questions & speaking', '질문에 답하기'], ['sentence', 'lines', 'Sentences', '문장 연습'], ['reading', 'book', 'Reading', '읽기'],
    ['listen', 'speaker', 'Listening', '듣기'],   // T114 수업후자동화 듣기 (소리 파일이 있는 문항만 옴)
    ['feedback', 'repeat', 'From your last class', '수업 피드백'],
    ['check', 'check', 'Quick check', '실력 확인']   // T154b 레벨 진단 (선생님이 승인한 학생만)
  ];
  var TYPE = {
    cards_review: 'Review words', cards_new: 'New words', ctx: 'Words in context', sp_ko_en: 'Korean → English', sp_en_ko: 'English → Korean',
    sp_qa: 'Question → Answer', mission: 'Speaking mission', grammar: 'Grammar check', reading: 'Reading', write: 'Writing', listen: 'Listening', diag: 'Quick check'
  };
  var HOW = {
    sp_ko_en: 'Read the Korean aloud, then type what it means in English.',
    sp_en_ko: 'Write it in Korean by hand, then say your sentence.',
    sp_qa: 'Read the question aloud, type its meaning, then write your answer in Korean by hand and say it.',
    reading: 'Read and mark what you don’t get. Then answer each question in Korean — write it and say it. Last: read the whole text aloud.',
    write: 'Write by hand — on screen or on paper (take a photo). Then read it aloud.',
    write_short: 'Write by hand — on screen or on paper (take a photo).',   // T093b 짧은 쓰기 = 손글씨 한 단계(녹음 없음)
    grammar: 'Do it, then read the finished sentence aloud.',
    ctx: 'Which word fits the sentence?',
    mission: 'Try to use the green words. Dongjae gets a short report.',
    listen: 'Play the sound. You can play it again as many times as you like.'
  };
  var HOW_KO = {
    sp_ko_en: '한국어를 소리 내어 읽고, 뜻을 영어로 쓰세요.',
    sp_en_ko: '한국어로 손으로 쓰고, 쓴 문장을 말해 보세요.',
    sp_qa: '질문을 소리 내어 읽고 뜻을 쓴 다음, 한국어 대답을 손으로 쓰고 소리 내어 읽어요.',
    reading: '읽으면서 모르는 곳을 표시하세요. 질문마다 한국어로 쓰고 말해요. 마지막에 글 전체를 소리 내어 읽어요.',
    write: '손으로 쓰세요. 화면에 쓰거나 종이에 쓰고 사진을 찍어요. 그다음 소리 내어 읽어요.',
    write_short: '손으로 쓰세요. 화면에 쓰거나 종이에 쓰고 사진을 찍어요.',
    grammar: '문제를 풀고, 완성한 문장을 소리 내어 읽어요.',
    ctx: '문장에 맞는 낱말은 무엇일까요?',
    mission: '초록색 낱말을 써 보세요. 선생님이 짧은 결과를 받아요.',
    listen: '소리를 들어 보세요. 몇 번이든 다시 들을 수 있어요.'
  };
  // 12/08 R8 초록 낱말(targets)이 없는 녹음(다음 수업 예행) = 'green words' 대신 질문에 소리 내어 답하라는 줄. targets 있는 녹음은 HOW 그대로
  var HOW_ASK = { en: ['Answer the question out loud. Dongjae gets a short report.', 'Answer each question out loud. Dongjae gets a short report.'],
    ko: ['질문에 소리 내어 대답하세요. 선생님이 짧은 결과를 받아요.', '질문마다 소리 내어 대답하세요. 선생님이 짧은 결과를 받아요.'] };
  function askHow(t, ko) { return t && t.type === 'mission' && !(t.targets || []).length ? HOW_ASK[ko ? 'ko' : 'en'][(t.turns || []).length === 1 ? 0 : 1] : null; }
  function curTask() { var a = window.KWD_APP; return a && a.day && a.cur ? (a.day.tasks || []).filter(function (x) { return x.task_id === a.cur; })[0] || null : null; }   // v2 화면은 how(type) 만 부름 = 지금 연 문항
  function how(type, t) { var x = (type === 'mission' && askHow(t || curTask(), U.lang() === 'ko')) || (U.lang() === 'ko' ? HOW_KO[type] : HOW[type]); return /^sp_(en_ko|qa)$/.test(type) ? dropHand(x) : x; }   // T125 타자로 쓰면 'by hand' 빼기
  /** T109e 서버 단계 이름(label_en)을 설정 언어로. 한국어 글은 학생이 읽는 말로 (서버 label_ko 는 선생님용 줄임말) */
  var STEP_KO = {
    'Read the Korean aloud': '한국어를 소리 내어 읽기', 'Type the meaning in English': '뜻을 영어로 쓰기',
    'Write it in Korean — by hand': '한국어로 손으로 쓰기', 'Say your Korean sentence': '쓴 문장 말하기',
    'Read the question aloud': '질문을 소리 내어 읽기', 'What does the question mean? (English)': '질문의 뜻을 영어로 쓰기',
    'Answer in Korean — say it': '한국어로 대답하기 (말하기)', 'Write your answer in Korean — by hand': '대답을 한국어로 손으로 쓰기',
    'Choose the word that fits': '알맞은 낱말 고르기', 'Write it by hand (canvas or photo of paper)': '손으로 쓰기 (화면 또는 종이 사진)',
    'Read what you wrote aloud': '쓴 글을 소리 내어 읽기', 'Read it. Mark what you don’t get': '읽고 모르는 곳 표시하기',
    'Read the first part aloud (the box below)': '앞부분을 소리 내어 읽기 (아래 글)', 'Read the whole text aloud': '글 전체를 소리 내어 읽기',
    'Choose the right sentence': '알맞은 문장 고르기', 'Write the whole sentence by hand': '문장 전체를 손으로 쓰기',
    'Read the completed sentence aloud': '완성한 문장을 소리 내어 읽기',
    'Listen and type what you hear': '듣고 들은 대로 쓰기', 'Listen and choose the meaning': '듣고 뜻 고르기',
    'Listen to the conversation and answer': '대화를 듣고 답 고르기'
  };
  /* T125 타자로 쓰는 기기면 'by hand'·'손글씨' 문구를 뺌 (지시와 입력 칸이 같게) */
  function typingNow() { return U.writeMode() === 'type'; }
  function dropHand(x) { return !typingNow() ? x : String(x || '').replace(/\s*[—,-]\s*by hand\b/i, '').replace(/\s+by hand\b/i, '').replace(/,\s*손글씨/, '').replace(/손글씨/, '쓰기').replace(/손으로 /, ''); }
  function stepLabel(st) { var x = stepLabel0(st); return st.kind === 'hand' ? dropHand(x) : x; }
  function stepLabel0(st) {
    var en = st.label_en || '';
    if (U.lang() !== 'ko') return en || st.label_ko || '';
    if (STEP_KO[en]) return STEP_KO[en];
    var m = /^Q(\d+) · answer in Korean/.exec(en); if (m) return '질문 ' + m[1] + ' · 한국어로 대답 (쓰기 + 말하기)';
    m = /^Answer (\d+) — say it in Korean/.exec(en); if (m) return '대답 ' + m[1] + ' · 한국어로 말하기';
    return st.label_ko || en;
  }
  /** T126 지난 수업 피드백 맥락 (automation T122 fb: situation_en · together · said · mistake_en · correct).
   *  상황 → 함께 배운 말 → 내가 한 말 → 무엇이 틀렸나 → 고쳐 쓰기. correct 는 제출 뒤에만 서버가 줌(모범 답 칸). fb 없으면 null */
  /* 이 함수는 문항 파일 또는 v1 전용 파일로 옮김 (목록 첫 화면에서 해석하지 않음) */

  function App(root, opts) {
    var self = this; this.root = root; this.key = opts.key; this.box = new U.Outbox('s_' + opts.key); this.open = null; this.gOpen = null; this.timers = {}; this.dayOverride = null;
    this.box.onHeld = function () { return self.retryAdv(); };   // 12/04 넘기기 다시 (인터넷 돌아옴·앱으로 돌아옴·15초 타이머, 간격 늘려 가며)
  }
  /** 12/04 '다음 과제 받기' 넘기기가 실패해 새 세트 답이 폰에서 기다리는 중 → 앱을 다시 열지 않아도 넘기기를 다시 함 (U.adv.run 이어서: 서버를 먼저 보고 아직 옛 세트일 때만 넘김).
   *  이미 넘기는 중이면 null. 끝나면 서버 값으로 맞추고 기다리던 답을 보냄 */
  App.prototype.retryAdv = function () {
    var self = this;
    // 12/12 hw-23 (S058) 지난 날을 보는 중(dayOverride, 허브 'Start with …')에도 넘기기는 다시 함 (전: null → 붙잡힌 답이 그 화면에 있는 내내 안 나감).
    //   화면은 지난 날 그대로 두고 저장본·보내기만 맞춤
    if (this._advancing || U.PREVIEW || !U.adv) return null;
    var mk = U.adv.get(this.key); if (!mk) return null;
    var gen = this._gen || 0, run = this._advancing = U.adv.run(this.key, Object.assign({}, mk, { resume: 1 }));
    var end = function () { if (self._advancing === run) self._advancing = null; };
    run.then(function (srv) {
      end();
      if (self.dayOverride && srv && srv.day && srv.student) U.dayCache.set(self.key, srv);
      else if ((self._gen || 0) === gen && srv && srv.day && srv.student) {
        U.dayCache.set(self.key, srv);
        if (self.midTask()) { self.dirty = true; self.fromServer = false; if (self.data && self.day && srv.day.dayset_id === self.day.dayset_id) self.data.next_set = srv.next_set; }
        else { self.reloaded(srv, gen, null); self.afterServer(srv); }
      }
      self.box.flush();
    }, function () { end(); });
    return run;
  };
  App.prototype.tm = function (tid) { return this.timers[tid] || (this.timers[tid] = { dwell: 0, openAt: null, stepStart: null }); };
  /** T146a 저장본이 오늘 것이면 (그 학생 시간대 기준) 바로 그림. 다른 날·지난 세트·선생님 검토(t=)는 저장본 안 씀 */
  App.prototype.cached = function () {
    if (this.dayOverride || (U.PREVIEW && U.hs('t'))) return null;
    var c = U.dayCache.get(this.key);
    // 11/23 수시 갱신 학생은 날짜가 달라도 지금 세트 저장본을 씀 (ui.js usable). 느린 망에서 옛 ui.js 가 섞여 와도(서비스 워커 저장본) 옛 규칙으로 돎
    var ok = U.dayCache.usable ? U.dayCache.usable(c) : !!c && c.d.day.local_date === U.todayIn(c.d.student.tz);
    return ok ? c : null;
  };
  /** 12/25 이 화면이 새 문항 유형을 안다는 표시(1판)를 화면을 열 때 늘 부르는 것에 실어 보냄: 새로 열 세트가 없는 학생(수시로 받는 학생이 다 끝낸 때)도 서버가 앎 (채점 5의 8번).
   *  이름이 client_id 인 이유: 오늘 화면의 서버 캐시는 부른 글이 같아야 쓰이는데 이 칸은 열쇠에서 빠짐 → 옛 서버에서도 전과 같은 캐시를 씀. 선생님 미리 보기는 안 보냄 */
  function ntMark() { return U.PREVIEW ? undefined : 'nt1'; }
  App.prototype.load = function (silent) {
    var self = this, t0 = Date.now(), gen = this._gen || 0;   // 11/23 gen: 이 불러오기가 시작된 뒤 '다음 과제 받기'를 눌렀으면 늦게 온 값(옛 세트)을 버림
    // T117 [다시 시도]는 앞 호출을 버리지 않음: 같은 묶음에서 먼저 온 답만 그림, 오류는 남은 호출이 없을 때만
    var grp = this._retry && this._grp && !this._grp.done ? this._grp : (this._grp = { done: false, n: 0, stop: function () {} });
    this._retry = false; grp.n++;
    // 10/20 선생님 검토: student.html?k=…#preview&t=<선생님 키>&d=<세트> → 그 세트 전체 (승인 전이어도), 아무것도 기록 안 함
    var tk = U.PREVIEW ? U.hs('t') : null;
    var c = this.cached(), n = U.qs('n'), drew = false;
    // T146a ① 저장본으로 바로 그림 → ② 서버에 버전만 물음(student.ver, 시트 안 엶) → 같으면 끝, 다르면 그때만 student.today
    if (c && !this.data) { drew = true; this.fromCache = true; this.gotData(c.d, true); window.KWD_PERF = { cache: true, first_ms: Date.now() - t0 }; }
    else if (!this.data && !tk && !this.dayOverride && U.snap && U.snap.pack) {
      var packed = U.snap.pack(this.key);
      if (packed) { c = packed; drew = true; this.fromCache = true; this.fromSnap = true; this.gotData(packed.d, true); window.KWD_PERF = { cache: 'snap', first_ms: Date.now() - t0 }; U.snap.load(this.key); }
      else if (!silent) this.root.innerHTML = '<div class="loading" role="status"><span class="spin" aria-hidden="true"></span><span>Loading… 불러오는 중</span></div>';
    }
    else if (!silent && !this.data) this.root.innerHTML = '<div class="loading" role="status"><span class="spin" aria-hidden="true"></span><span>Loading… 불러오는 중</span></div>';
    if (!drew) grp.stop = U.slowWatch(this.root, function () { self._retry = true; self.load(); });
    // 11/23b 저장본이 없으면 snapshot 파일(CDN, 1초 안)을 서버 호출과 나란히: 먼저 오면 저장본처럼 그리고, 서버 값이 오면 그 값으로 맞춤(아래 full 의 drew 길)
    var useSnap = !drew && !this.data && !tk && !this.dayOverride && U.snap && U.snap.on();
    if (useSnap) U.snap.today(this.key).then(function (sc) {
      if (!sc || drew || grp.done || self.data || (self._gen || 0) !== gen || self.dayOverride) return;
      c = sc; drew = true; self.fromCache = true; self.fromSnap = true; grp.stop();
      self.gotData(sc.d, true);
      window.KWD_PERF = { cache: 'snap', first_ms: Date.now() - t0 };
    });
    if (!tk && U.snap) U.snap.refresh(this.key);   // 11/23b 뒤에서 새 파일(다음 세트 사본) — 기기마다 20분에 한 번
    // 11/23b 지난번에 '다음 과제 받기'를 누른 뒤 넘기기가 끝나기 전에 닫았음 → 서버 지금 세트를 먼저 보고 아직 그 세트면 한 번만 넘김
    var mk = !tk && !this.dayOverride && !U.PREVIEW && U.adv ? U.adv.get(this.key) : null;
    // 12/10 SP1 속도: 다른 날(허브의 'Start with …' · 남은 과제)은 그 날 세트(student.history, 읽기)를 student.today 와 나란히 받음 (옛: today 가 온 뒤에야 history = 서버 두 번 차례로)
    this._hist = this.dayOverride && !tk ? { id: this.dayOverride, p: U.call('student.history', { key: this.key, dayset_id: this.dayOverride }) } : null;
    if (this._hist) this._hist.p.catch(function () { /* 받는 쪽(gotData)이 오류를 다룸 */ });
    var full = function () {
      var req = tk ? U.call('teacher.preview', { tkey: tk, key: self.key, dayset_id: U.hs('d') || '' })
        : mk ? U.adv.run(self.key, Object.assign({}, mk, { resume: 1 })) : U.call('student.today', { key: self.key, n: n, client_id: ntMark() }, drew);   // T146zb 저장본으로 그렸으면 뒤에서 (줄 안 보임)
      if (mk) { self._advancing = req; var adv0 = function () { if (self._advancing === req) self._advancing = null; self.box.flush(); }; req.then(adv0, adv0); }
      if (!tk) { self._pendToday = req; var clr = function () { if (self._pendToday === req) self._pendToday = null; }; req.then(clr, clr); }   // 11/23 '다음 과제 받기'가 이 호출을 같이 기다림(같은 무거운 호출을 또 부르지 않음)
      return req.then(function (d) {
        if (grp.done) return;
        if ((self._gen || 0) !== gen) { grp.done = true; grp.stop(); return; }   // 11/23 그사이 '다음 과제 받기'가 화면을 맡음 → 이 값은 그쪽이 씀
        var fin = function () { if (grp.done) return; grp.done = true; grp.stop(); return self.afterServer(d); };
        if (!tk && !self.dayOverride) U.dayCache.set(self.key, d);
        var same = drew && JSON.stringify(Object.assign({}, c.d, { ver: null, local_now: null })) === JSON.stringify(Object.assign({}, d, { ver: null, local_now: null }));
        if (same) { self.data.ver = d.ver; return fin(); }
        var g = self.gotData(d, false, drew);
        return g && g.then ? g.then(fin) : fin();   // T117 지난 세트(student.history) 실패도 아래 오류 화면으로 (전엔 빈 칸이 끝없이 남음)
      });
    };
    var p = drew && !n && !tk && !mk ? U.call('student.ver', { key: this.key, client_id: ntMark() }, true).then(function (r) {
      if ((self._gen || 0) !== gen) return;
      if (r && r.v && r.v === c.v) { if (window.KWD_PERF) window.KWD_PERF.ver_same = true; self._verSeen = r.v; self._verOk = r.orphan_ok; return self.afterServer(c.d, true); }
      return full();
    }, function () { return full(); }) : full();
    return p.then(function () { if (window.KWD_PERF) window.KWD_PERF.server_ms = Date.now() - t0; else window.KWD_PERF = { cache: false, first_ms: Date.now() - t0 }; }, function (e) {
      grp.n--;
      if (grp.done || grp.n > 0) return;   // T117 다른 시도가 이미 그렸거나 아직 기다리는 중
      grp.stop();
      if (e.message === 'unknown key') U.dayCache.drop(self.key);
      if (drew && e.message !== 'unknown key') return;   // 인터넷이 없어도 저장본으로 계속 (제출은 기기에 줄 세움)
      self.root.innerHTML = '';
      self.root.appendChild(el('div', { class: 'wrap' }, el('div', { class: 'state err', role: 'alert', 'data-act': 'load-error' }, el('div', { class: 'state-ic', 'aria-hidden': 'true' }, '!'), el('h2', {}, 'Could not load'), el('p', { class: 'small' }, e.message === 'unknown key' ? 'This link is not valid. Please ask Dongjae for your link. 링크를 확인해 주세요.' : 'Check your internet and try again. 인터넷 연결을 확인해 주세요. (' + e.message + ')'), btn('Try again', 'primary', function () { self.load(); }, { 'data-act': 'retry' }))));
    });
  };
  /** 받은 화면 값 넣기. again = 저장본으로 이미 그린 뒤 새 값 → 보던 문항 화면이면 다시 그리지 않고 돌아갈 때 반영 */
  App.prototype.gotData = function (d, fromCache, again) {
    var self = this;
    if (d && d.student && !this._pf) { this._pf = true; U.prefs(d.student.student_id).then(function (ch) { if (ch) { window.dispatchEvent(new Event('hw-prefs')); if (self.day) self.render(); } }); }   // T146k 학생 기본 설정(언어·로마자)
    var beg_ = d && d.student ? d.student.level || d.student.band : '';   // T125 초급(L0~L1) 화면 단추·안내는 영어 하나
    if (!beg_ && d && d.day && d.day.tasks && d.day.tasks[0]) beg_ = d.day.tasks[0].band || '';
    if (beg_) { var isB = /^L[01]$/.test(beg_); if (isB !== !!U.BEGINNER) { U.BEGINNER = isB; window.dispatchEvent(new Event('hw-prefs')); } }
    var prevDay = this.day;   // T146zr 저장본으로 그린 뒤 늦게 온 서버 값: 이 기기에서 이미 한 단계는 남김
    if (again && !this.dayOverride && !U.PREVIEW && this.view === 'task') { this.dirty = true; return; }   // T146zs 문항 화면: day 를 바꾸지 않음(단추가 옛 문항을 잡음) → 목록으로 갈 때 뒤에서 다시 받음
    if (again && !this.dayOverride && /^(task|progress|settings|langs)$/.test(this.view || '')) {   // v2 문항·진척·설정 화면에 있을 때만 (목록은 바로 다시 그림)
      var keep = {}; (this.day ? this.day.tasks : []).forEach(function (t) { keep[t.task_id] = t; });
      this.data = d;
      this.day = d.day; this.overlayOutbox(); this.keepLocal(prevDay);
      // 보던 문항의 이 기기 상태(카드 순서·답면·방금 쓴 답)는 그대로
      this.day.tasks.forEach(function (t) { var o = keep[t.task_id]; if (o) ['_q', '_att', '_first', '_phase', '_typed', '_rec', '_lastRec', '_more', '_draft', '_lastImg', '_lastTyped', '_skipW', '_enPick'].forEach(function (f) { if (o[f] !== undefined) t[f] = o[f]; }); });
      return;
    }
    this.data = d;
    var hp = this._hist && this._hist.id === this.dayOverride ? this._hist.p : null; this._hist = null;   // 12/10 SP1 load 가 먼저 보낸 것
    if (this.dayOverride) return (hp || U.call('student.history', { key: self.key, dayset_id: self.dayOverride })).then(function (h) { self.day = h.day; self.overlayOutbox(); self.keepLocal(prevDay); self.render(); });
    this.day = d.day; this.overlayOutbox(); this.keepLocal(prevDay); this.render();
    if (U.warmTask) U.warmTask();   // 12/18 목록이 그려졌으니 문항 화면 파일을 실행해 둠(받기는 ui.js 가 이미 시작)
  };
  /** T146zr 서버 값으로 day 를 바꿀 때 이 기기에서 이미 끝낸 단계·넘긴 문항은 그대로 둔다.
   * 서버 값은 요청한 때의 것이라 그 뒤에 한 단계(미리 보기는 서버에 아예 없음)를 지우면 목록이 0/4 로 돌아가고
   * 카드 순서(_q)만 남아 '9 cards done' ↔ 목록 1/9 · Continue 무한 반복이 됨 (학생 11/04) */
  /** T117f 소리 없는 녹음 안내가 붙은 제출인가 (글자 = Code.gs REC_AGAIN_RE 와 같게) */
  function recAgain(s) { return !!s && (s.feedback || []).some(function (f) { return f.source === 'teacher' && /couldn.t hear your recording/i.test(f.comment || ''); }); }
  App.prototype.keepLocal = function (prev) {
    var self = this, day = this.day, hit = false;
    if (!prev || !day || !day.tasks || prev.dayset_id !== day.dayset_id) return;
    var old = {}; (prev.tasks || []).forEach(function (t) { old[t.task_id] = t; });
    day.tasks.forEach(function (t) {
      var o = old[t.task_id]; if (!o) return;
      var ch = false, os = {}, om = {}; (o.steps || []).forEach(function (s) { if (s.sub) os[s.step_id] = s.sub; if (s.must_record) om[s.step_id] = 1; });
      t.steps.forEach(function (s) { if (om[s.step_id]) s.must_record = 1; });   // T117f 서버 값은 요청한 때 것 — 다시 녹음 표시 유지
      t.steps.forEach(function (s) {
        var prevSub = os[s.step_id]; if (!prevSub) return;
        // 완료 기록(hw_done_)이 서버 답보다 먼저 빈 단계에 '이 기기에만' 표시를 붙이면, 방금 받은 채점 상태(기다리는 중)가 지워짐
        var stub = s.sub && s.sub._local && !prevSub._local && prevSub.grade_status && prevSub.grade_status !== 'sending';
        if (!s.sub || stub) { s.sub = prevSub; ch = true; }
      });
      if (ch) { self.localCard(t); hit = true; }
      if (o.status === 'skipped' && !finished(t) && t.status !== 'skipped') { t.status = 'skipped'; hit = true; }
    });
    if (hit) this.localRatio();
  };
  /* T146zr 미리 보기: 이 탭(sessionStorage)에서만 한 단계·넘긴 문항을 기억 — 서버 저장 0, 새로 고침·허브 다녀와도 그대로 */
  var PVK = 'hw_pv_done';
  function pvGet() { try { return JSON.parse(sessionStorage.getItem(PVK) || '{}'); } catch (e) { return {}; } }
  function pvPut(fn) { if (!U.PREVIEW) return; var m = pvGet(); fn(m); try { sessionStorage.setItem(PVK, JSON.stringify(m)); } catch (e) { /* 사생활 모드 = 메모리만 */ } }
  function pvKey(day, t) { return (day && day.dayset_id) + '|' + t.task_id; }
  App.prototype.pvStep = function (t, st) { var k = pvKey(this.day, t); pvPut(function (m) { var x = m[k] || (m[k] = { s: {} }); x.s[st.step_id] = 1; }); };
  App.prototype.pvSkip = function (t, on) { var k = pvKey(this.day, t); pvPut(function (m) { var x = m[k] || (m[k] = { s: {} }); if (on) x.k = 1; else delete x.k; }); };
  App.prototype.pvClear = function (t, st) { var k = pvKey(this.day, t); pvPut(function (m) { var x = m[k]; if (!x) return; if (st) delete x.s[st.step_id]; else delete m[k]; }); };
  /** 서버에서 받은 뒤 한 번: 연 시각 기록 · '바빠요' 링크 */
  App.prototype.afterServer = function (d, verOnly) {
    var self = this;
    this.fromServer = true; this._srvAt = Date.now();   // 11/23 서버 값으로 확인한 때 ('다음 과제 받기' 전에 옛 화면인지 판단)
    this.sendOpen(d);
    this.watchDay(); this.box.report(this.key);   // T146zy 날 바뀜 감시 · 오래 못 보낸 답 서버에 알림
    this.advSettled(d, verOnly);
    // 12/08 서버에 닿았음 → 폰 줄에 남은 답을 바로 보냄 (전: 15초 타이머를 기다림 → 앱을 15초 안에 닫으면 며칠씩 남음. 학생 폰 답 2건 4.6일, tests/test_stuck_queue_1208.py)
    if (!U.PREVIEW) this.box.flush();
    // 12/07 서버의 이 학생 자료 판을 알았음 → 간직한 '저장 못 한 답'을 판마다 한 번 다시 보냄 (ui.js Outbox.revive)
    // 12/07b 셋째 = 방금 받은 응답(student.ver 또는 student.today)의 orphan_ok — 빠진 과제·단계의 답도 받는 서버면 세트로 거르지 않음 (옛 서버 = 칸 없음 → 거름)
    if (!U.PREVIEW && d) this.box.revive(verOnly ? this._verSeen || d.ver : d.ver, [d.day, this.day], !!(verOnly ? this._verOk : d.orphan_ok));
    // 알림·이메일의 'Too busy today 😭' 링크(&busy=1) — 한 번 누른 것으로 끝 (화면에서 되돌리기 가능)
    if (U.qs('busy') === '1' && !self.busyDone) {
      self.busyDone = true;
      try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])busy=1&?/, '$1').replace(/[?&]$/, '') + location.hash); } catch (e) { /* 무시 */ }
      if (!d.day.skipped_at && d.day.ratio < 0.999) self.skip(false);
    }
  };
  /** 12/12 hw-23 (S058) 서버가 이미 '넘기기 전 세트'(mk.from)가 아닌 세트에 있으면 넘기기는 끝난 것(다른 기기·자동 넘김·앞 요청) → 기기 표시를 지움.
   *  전: 표시를 지우는 곳은 U.adv.run 하나뿐이고 지난 날 화면(dayOverride)으로 열면 run 을 안 불러, 그 세트 답이 몇 주씩 폰에 붙잡힘(띠는 '보내는 중…').
   *  verOnly(저장본이 서버 판과 같다는 확인)는 세트를 새로 본 것이 아니라 건너뜀. 넘기는 중(_advancing)이면 run 이 맡음 */
  App.prototype.advSettled = function (d, verOnly) {
    if (verOnly || U.PREVIEW || !U.adv || this._advancing || !d || !d.day || !d.student || !d.day.dayset_id) return;
    var mk = U.adv.get(this.key); if (!mk || mk.from === d.day.dayset_id) return;
    U.adv.clear(this.key);
    this.box.flush();
  };
  /** T146zy 열람 기록은 세트마다 한 번 (옛: 앱 한 번 → 날이 바뀐 탭은 새 날 열람이 안 감) */
  App.prototype.sendOpen = function (d) {
    if (!d || !d.day || d.day.opened_at || this.openSent === d.day.dayset_id) return;
    this.openSent = d.day.dayset_id; U.call('student.open', { key: this.key, dayset_id: d.day.dayset_id, nt: 1 }, true).catch(function () {});
  };
  /* T146zy 탭·앱을 열어 둔 채 다음 날이 되면 옛 날 세트를 계속 보여 주던 것 (학생 11/02~04: 서버 흔적 0, 학생은 '했다').
   * 화면이 다시 보일 때·1분마다 학생 시간대 오늘과 비교 → 바뀌었으면 오늘 세트를 받음 (쓰는 중이면 목록으로 갈 때) */
  App.prototype.watchDay = function () {
    if (this._dw || U.PREVIEW) return; this._dw = true;
    try { this._dayFor = U.todayIn(this.data.student.tz); } catch (e) { /* 없음 */ }
    var self = this, chk = function () { if (!document.hidden) self.dayCheck(); };
    document.addEventListener('visibilitychange', chk); window.addEventListener('focus', chk); window.addEventListener('pageshow', chk);
    setInterval(chk, 60000);
  };
  App.prototype.dayCheck = function () {
    var d = this.data; if (!d || !d.day || !d.student || this.dayOverride || this._dayBusy) return false;
    if (d.schedule_mode === 'on_demand' || !d.day.local_date) return false;
    var today = U.todayIn(d.student.tz);
    if (today <= d.day.local_date || this._dayFor === today) return false;   // 오늘 세트가 없어 서버가 옛 날을 준 경우: 한 날에 한 번만 다시 받음
    if (this.midTask()) { this.dirty = true; return false; }
    var self = this; this._dayFor = today; this._dayBusy = true; this.open = null; this.view = 'list';
    U.toast(U.tx('New day — loading today’s homework.', '새 날이에요. 오늘 숙제를 불러와요.'));
    this.data = null; this.day = null;
    var p = this.load(); return (p && p.then ? p : Promise.resolve()).then(function () { self._dayBusy = false; }, function () { self._dayBusy = false; });
  };
  /* T146zs 이 폰의 완료 기록(localStorage, 10일): 한 단계·넘긴 문항. 저장본(hw_day_*)이 옛것이거나 서버 값이 늦게·비어 와도 '완료'가 이김.
   * 보낸 뒤 줄(Outbox)에서 빠진 답은 overlayOutbox 가 못 보던 것 → 다시 열면 저장본으로 0/1 이 보이던 원인 */
  function doneKey(key) { return 'hw_done_' + String(key || '').slice(0, 80); }
  App.prototype.ledger = function (fn) {
    if (U.PREVIEW) return {};
    var k = doneKey(this.key), m = U.store.get(k, {}) || {};
    if (fn) { fn(m); var now = Date.now(); Object.keys(m).forEach(function (x) { if (now - m[x] > 10 * 864e5) delete m[x]; }); U.store.set(k, m); }
    return m;
  };
  App.prototype.markDone = function (t, st, on) { var id = this.day.dayset_id + '|' + t.task_id + '|' + (st ? st.step_id : '*skip'); this.ledger(function (m) { if (on === false) delete m[id]; else m[id] = Date.now(); }); };
  App.prototype.clearDone = function (t) { var pre = this.day.dayset_id + '|' + t.task_id + '|'; this.ledger(function (m) { Object.keys(m).forEach(function (x) { if (x.indexOf(pre) === 0) delete m[x]; }); }); };
  var RANK = { todo: 0, open: 0, doing: 1, sent: 2, done: 3 };
  /** T146zs 서버가 준 카드 상태와 이 기기 상태 합치기: 완료가 이김 (앞 단계의 늦은 답이 'doing'·n_done 1 을 주어도 되돌리지 않음) */
  App.prototype.mergeCard = function (t, card) {
    var wasSkip = t.status === 'skipped';
    this.localCard(t);
    if (wasSkip && t.status !== 'sent') { t.status = 'skipped'; this.localRatio(); return; }   // 앞 단계 답이 넘긴 뒤에 와도 '넘김' 그대로
    if (card && (RANK[card.status] || 0) > (RANK[t.status] || 0)) t.status = card.status;
    if (card && card.score != null) t.score = card.score;
    if (card && card.n_done > t.n_done) t.n_done = card.n_done;
  };
  /** T146a 아직 서버에 못 보낸 제출(기기 줄)을 화면에 반영 — 저장본·새 값 모두 (같은 단계를 두 번 하지 않게) */
  App.prototype.overlayOutbox = function () {
    var self = this, day = this.day, hit = false; if (!day || !day.tasks) return;
    var led = this.ledger();   // T146zs 이 폰의 완료 기록
    day.tasks.forEach(function (t) {
      var pre = day.dayset_id + '|' + t.task_id + '|', ch = false;
      t.steps.forEach(function (s) { if (!s.sub && led[pre + s.step_id]) { s.sub = { grade_status: 'pending', _local: 1, auto: null, feedback: [] }; ch = true; } });
      if (ch) { self.localCard(t); hit = true; }
      if (led[pre + '*skip'] && !finished(t) && t.status !== 'skipped') { t.status = 'skipped'; hit = true; }
    });
    if (U.PREVIEW) {   // T146zr 미리 보기: 이 탭에서 한 것
      var pv = pvGet();
      day.tasks.forEach(function (t) {
        var x = pv[pvKey(day, t)]; if (!x) return; var ch = false;
        t.steps.forEach(function (s) { if (!s.sub && x.s && x.s[s.step_id]) { s.sub = { grade_status: 'preview', auto: null, feedback: [] }; ch = true; } });
        if (ch) self.localCard(t);
        if (x.k && !finished(t)) t.status = 'skipped';
        hit = hit || ch || !!x.k;
      });
    }
    (this.box.mem || []).concat(this.box.failed || []).forEach(function (it) {   // T146zp 서버가 받지 않은 답(실패 줄)도 이 기기에선 한 것으로 — 다시 불러와도 0으로 돌아가지 않게
      var p = it.payload || {}; if (p.dayset_id !== day.dayset_id) return;
      var t = day.tasks.filter(function (x) { return x.task_id === p.task_id; })[0]; if (!t) return;
      hit = true;
      if (it.action === 'student.step') { var st = t.steps.filter(function (x) { return x.step_id === p.step_id; })[0]; var ik = !!(p.answer || {}).idk; if (st && (!st.sub || ik && st.sub._local)) { st.sub = { grade_status: 'pending', _local: 1, _failed: it.err || undefined, auto: null, feedback: [], _idk: ik ? 1 : undefined }; self.localCard(t); } }
      if (it.action === 'student.skip_task') { if (p.undo) self.localCard(t); else if (t.status !== 'sent' && t.status !== 'done') t.status = 'skipped'; }
    });
    if (hit) this.localRatio();
  };
  /* 이 함수는 문항 파일 또는 v1 전용 파일로 옮김 (목록 첫 화면에서 해석하지 않음) */
  App.prototype.skip = function (undo) {
    var self = this;
    return U.call('student.skip', { key: this.key, undo: !!undo, reason: 'busy' }).then(function (r) {
      self.data.day = r.day; self.day = r.day; self.data.streak = r.streak; self.open = null; self.render(); window.scrollTo(0, 0);
      U.toast(undo ? U.tx('Welcome back — let’s go!', '다시 시작해요!') : U.tx('Rest today — see you tomorrow', '오늘은 쉬어요. 내일 만나요'));
    }, function (e) { U.toast(U.tx('Could not change — try again', '바꾸지 못했어요. 다시 해 주세요') + ' (' + e.message + ')'); });
  };
  App.prototype.askSkip = function () {
    var self = this;
    var sheet = el('div', { class: 'sheet bottom', role: 'dialog', 'aria-label': 'Take a rest day?', 'data-act': 'skip-sheet' }, el('div', { class: 'wrap' },
      el('h2', {}, 'Take a rest day?'),
      el('p', { class: 'small' }, 'Your streak stays, and what you haven’t started moves to tomorrow. 오늘은 쉬어도 괜찮아요.'),
      el('div', { class: 'actions' }, btn('Rest today', 'primary', function () { sheet.remove(); self.skip(false); }, { 'data-act': 'skip-confirm' }),
        btn('Keep going', 'ghost', function () { sheet.remove(); }, { 'data-act': 'skip-cancel' }))));
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.remove(); });
    document.body.appendChild(sheet);
  };
  function dayName(ymd, today) {
    var diff = Math.round((new Date(today) - new Date(ymd)) / 864e5);
    if (diff === 1) return U.tx('Yesterday', '어제');
    return new Date(ymd + 'T12:00:00Z').toLocaleDateString(U.lang() === 'ko' ? 'ko-KR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  }
  function finished(t) { return t.status === 'sent' || t.status === 'done' || t.status === 'skipped'; }   // T119 넘긴 문항도 '끝난 것'으로 (다음으로)
  /* 이 함수는 문항 파일 또는 v1 전용 파일로 옮김 (목록 첫 화면에서 해석하지 않음) */
  function typeKey(t) { return t.type === 'cards' ? 'cards_' + t.mode : t.type; }
  function listenName(t) { if (t.mode === 'dialogue') return U.tx('Listen to a conversation from class', '수업 대화 듣기'); return t.mode === 'meaning' ? U.tx('Listen and choose the meaning', '듣고 뜻 고르기') : U.tx('Listen and write it in Korean', '듣고 받아쓰기'); }
  function mainTitle(s) { return String(s || '').replace(/\s*\(.*\)\s*$/, ''); }
  function subTitle(s) { var m = String(s || '').match(/\((.*)\)\s*$/); return m ? m[1] : ''; }
  /* 이 함수는 문항 파일 또는 v1 전용 파일로 옮김 (목록 첫 화면에서 해석하지 않음) */

  /* 이 함수는 문항 파일 또는 v1 전용 파일로 옮김 (목록 첫 화면에서 해석하지 않음) */
  App.prototype.task = function (tid) { return this.day.tasks.filter(function (t) { return t.task_id === tid; })[0]; };
  /* 이 함수는 문항 파일 또는 v1 전용 파일로 옮김 (목록 첫 화면에서 해석하지 않음) */

  /* 이 함수는 문항 파일 또는 v1 전용 파일로 옮김 (목록 첫 화면에서 해석하지 않음) */
  /* 문항 몸통(카드·단계·손글씨·녹음·진단)은 student-task.js. 목록·제출(submitStep)·기기 줄은 여기. */
  App.prototype.submitStep = function (t, st, ans, getMedia, doneBtn, getMedia2) {
    var cur = this.task(t.task_id);   // T146zs 화면을 그린 뒤 day 가 바뀌었으면 지금 day 의 같은 문항·단계에 씀 (옛 객체에 쓰면 완료가 사라짐)
    if (cur && cur !== t) { var cs = cur.steps.filter(function (x) { return x.step_id === st.step_id; })[0]; if (cs) { ['_q', '_att', '_first', '_skipW', '_prac'].forEach(function (f) { if (t[f] !== undefined && cur[f] === undefined) cur[f] = t[f]; }); t = cur; st = cs; } }
    var self = this, tm = this.tm(t.task_id), now = U.actMs(), wall = Date.now();
    // 12/04 단계 시간은 낼 때 바로 셈하고 다음 단계 시작을 지금으로 (옛: 서버 답이 온 뒤에야 다시 시작 → 답이 줄에 쌓이면 단계 시간이 겹쳐 늘었음 11/29 78.9분).
    // 앞 제출부터의 벽시계보다 길 수 없음
    var stepMs = Math.max(0, now - (tm.stepStart || now));
    if (tm.lastWall) stepMs = Math.min(stepMs, Math.max(0, wall - tm.lastWall));
    var dwellMs = tm.dwell + (tm.openAt ? now - tm.openAt : 0);
    tm.stepStart = now; tm.lastWall = wall;
    if (st._busy) return;
    st._busy = true;
    if (doneBtn) { doneBtn.disabled = true; doneBtn.setAttribute('aria-busy', 'true'); if (!doneBtn.getAttribute('data-label')) doneBtn.setAttribute('data-label', doneBtn.textContent); doneBtn.textContent = U.tx('Sending…', '보내는 중…'); }
    var m1 = getMedia ? getMedia() : Promise.resolve(null), m2 = getMedia2 ? getMedia2() : Promise.resolve(null);
    // T146q (선생님 A8·A9) 서버 답(녹음은 10초 걸리기도)을 기다리지 않음: 이 기기에서 이 단계를 먼저 끝난 것으로 → 목록 숫자·다음 단계가 바로.
    // 보내기는 Outbox 가 뒤에서 차례로(화면 아래 '보내는 중' 알약, ui.js netBusy). 카드는 부르는 쪽이 바로 다음 카드를 그림
    var optimistic = true;   // T146w C3: 미리 보기도 학생과 같은 순서(앞 단계 답을 기다리지 않음) — 미리 보기 시험이 학생 화면 문제를 놓치지 않게
    if (t.nt && ans && ans.text) (t._ntMine = t._ntMine || {})[st.step_id] = ans.text;   // 12/25 새 문항 유형: 읽기의 물음마다 내가 쓴 답
    if (ans && ans.text) { t._lastEn = ans.text; (this._mineEn = this._mineEn || {})[t.task_id] = ans.text; }   // T146u M4b 끝 화면 '내 답' (12/07 hw-14 다시 그려도 남게 화면에도)
    if (optimistic) { st.sub = { grade_status: 'sending', auto: null, feedback: [], _choice: ans ? ans.choice : undefined }; t._active = null; this.localCard(t); if (t.type !== 'cards' && t.type !== 'diag') this.rerenderList(); }
    Promise.all([m1, m2]).then(function (ms) {
      var m = ms[0];
      if (m && m.mode) { ans.mode = m.mode; delete m.mode; }
      if (m && m.typed !== undefined) {   // 한국어를 타자로 씀 (사진 없음)
        ans.typed = m.typed; m = null;
        if (st.sub) st.sub._typed = ans.typed;   // T125 기기에서 바로 판정 한 줄
        if (self.view === 'task' && self.cur === t.task_id && finished(t)) self.render();
      }
      var payload = { key: self.key, dayset_id: self.day.dayset_id, task_id: t.task_id, step_id: st.step_id, answer: ans, media: m, media2: ms[1],
        time_ms: stepMs, dwell_ms: dwellMs };
      if (U.PREVIEW) { self.pvStep(t, st); return { preview: true }; }   // T146zr 이 탭에서 기억 · T119 미리 보기: 서버에 쓰지 않고 학생과 똑같이 다음으로
      self.markDone(t, st);   // T146zs 폰의 완료 기록 (보내기 전에)
      return self.box.send('student.step', payload);
    }).then(function (res) {
      if (t.nt) self.ntDraft(t, st, '');   // 12/25 서버나 기기 줄이 답을 받은 뒤에만 쓰던 글을 지움
      if (res.preview || res.queued) st.sub = { grade_status: res.preview ? 'preview' : 'pending', _local: res.queued ? 1 : undefined, auto: null, feedback: [], _choice: ans ? ans.choice : undefined, _typed: ans ? ans.typed : undefined };   // T146zf _local = 이 폰에만 (서버 아직)   // T146zb 고른 것 유지   // T125 옛 'will send when you are online' 알림 없앰(서버가 바쁠 때도 떠서 사실과 다름)
      else { st.sub = res.step; if (st.sub && ans && ans.typed) st.sub._typed = ans.typed; }
      t._active = null;
      self.mergeCard(t, res.card);   // T146zs 옛: t.status = res.card.status (앞 단계의 늦은 답 'doing' 이 끝난 문항을 0/1 로 되돌림)
      if (res.day && res.day.ratio > self.day.ratio) self.day.ratio = res.day.ratio;   // 진척 막대도 줄지 않게
      if (U.CLEAN) { if (t._idkN && finished(t)) { t._idkN = 0; if (!self.sendIdk(t)) { t._idk = 1; self.skipTask(t, true); } } if (!res.preview && !res.queued && finished(t) && t.type !== 'cards' && t.type !== 'diag' && U.sentPop) U.sentPop(); }   // 12/24 서버가 받은 뒤에만
      if (optimistic && self.open === t.task_id && !finished(t)) return;   // T146q 학생은 벌써 이 문항의 다음 단계를 하는 중 — 쓰던 것을 지우지 않게 다시 그리지 않음
      var away = self.open && self.open !== t.task_id;   // T146a 보내는 사이 다른 문항을 엶 → 그 화면(녹음·쓰던 답)은 다시 그리지 않고, 새 값은 닫을 때 받음
      if (!away && self.view === 'task' && finished(t)) self.rerenderList();
      if (res.card && (self.dirty || res.card.status === 'sent' || res.card.status === 'done')) { if (away) { self.dirty = true; return; } self.dirty = false; return self.reloadDay(); }
      if (!away) self.rerenderList();
    }).catch(function (e) {
      if (e.message === 'consent required') { st._busy = false; st.sub = null; self.markDone(t, st, false); self.localCard(t); if (doneBtn) { doneBtn.disabled = false; doneBtn.textContent = doneBtn.getAttribute('data-label') || U.tx('Done ✓', '완료 ✓'); } self.data.student.consent_at = null; self.render(); return; }
      // T119 보내지 못해도 제자리에 멈추지 않음: 이 단계는 끝난 것으로 보고 다음으로 (네트워크 문제는 위 queued 길로 기기에 저장됨)
      st.sub = { grade_status: 'pending', auto: null, feedback: [], local_error: e.message }; t._active = null; self.localCard(t);
      st._retry = function () { st._busy = false; st.sub = null; self.localCard(t); self.submitStep(t, st, ans, getMedia, null, getMedia2); };   // T146u M4b
      U.toast(e.message === 'already submitted' ? U.tx('Already sent.', '이미 보냈어요.') : U.tx('Could not send this step — moving on.', '이 단계는 보내지 못했어요. 다음으로 넘어가요.') + ' (' + e.message + ')');
      if (!(self.open && self.open !== t.task_id)) self.rerenderList();
    });
  };
  /** 12/25 새 읽기: 물음 몇 개만 '모르겠어요'면 그 물음만 점수 없이 끝난 것으로 보냄(answer.idk) → 답한 물음의 채점은 그대로 보임. 답한 물음이 없으면 false(전처럼 문항을 건너뜀) */
  App.prototype.sendIdk = function (t) {
    var self = this;
    if (t.nt !== 'read_q' || !t.steps.some(function (s) { return s.q !== undefined && s.sub && !s.sub._idk; })) return false;
    t.steps.forEach(function (s) {
      if (!s.sub || !s.sub._idk || s.sub._sent) return;
      s.sub._sent = 1; if (U.PREVIEW) return;
      self.markDone(t, s);
      self.box.send('student.step', { key: self.key, dayset_id: self.day.dayset_id, task_id: t.task_id, step_id: s.step_id, answer: { idk: 1 }, time_ms: 0, dwell_ms: 0 }).then(function (res) {
        if (!res || res.queued) return;
        if (res.step) s.sub = res.step;
        self.mergeCard(t, res.card);
        if (self.open && self.open !== t.task_id) { self.dirty = true; return; }
        self.rerenderList(); if (res.card && (res.card.status === 'sent' || res.card.status === 'done')) self.reloadDay();
      }).catch(function () { /* 줄에 남아 다시 보냄 */ });
    });
    return true;
  };
  /** 12/25 새 유형의 쓰던 글을 이 폰에 남김(hw_draft: {세트|문항|단계: [글, 때]}, 14일·30개까지). v 없음 = 읽기, '' = 지움. 미리 보기는 이 탭에서만 */
  App.prototype.ntDraft = function (t, st, v) {
    var id = this.day.dayset_id + '|' + t.task_id + '|' + st.step_id, m = U.PREVIEW ? (this._dr = this._dr || {}) : U.store.get('hw_draft', {}), now = Date.now();
    if (v === undefined) return (m[id] || [''])[0];
    if (v) m[id] = [v, now]; else if (m[id]) delete m[id]; else return '';
    var ks = Object.keys(m).sort(function (a, b) { return m[b][1] - m[a][1]; }); ks.forEach(function (k, i) { if (i >= 30 || now - m[k][1] > 14 * 864e5) delete m[k]; });
    if (!U.PREVIEW) U.store.set('hw_draft', m);
    return v;
  };
  /** 서버 답 없이(미리 보기·오프라인 저장·보내기 실패) 이 기기에서 카드 상태를 셈 */
  App.prototype.localCard = function (t) {
    var n = t.steps.filter(function (x) { return x.sub; }).length;
    t.n_done = n; t.status = n >= t.steps.length ? 'sent' : n ? 'doing' : 'todo';
    this.localRatio();
  };
  App.prototype.localRatio = function () {
    var tot = 0, dn = 0; this.day.tasks.forEach(function (x) { if (x.status === 'skipped') return; tot += x.steps.length; dn += x.steps.filter(function (y) { return y.sub; }).length; });
    this.day.ratio = tot ? dn / tot : 0;
  };
  /* ---------- T119 문항 넘어가기: 언제나 켜짐, 확인 없이 다음 문항으로. 서버에는 skipped (채점·과제율에서 빠짐) ---------- */
  App.prototype.skipRow = function (t) {
    var self = this;
    var cards = t.type === 'cards';   // T146a 단어 카드: 이 버튼은 단어 시험 전체 → 글자로 분명히 + 확인 한 번
    return el('div', { class: 'actions skip-row' }, el('span', { class: 'grow' }), btn(cards ? U.tx('Skip the whole word test ›', '단어 시험 전체 건너뛰기 ›') : U.tx('Skip this question ›', '이 문제 건너뛰기 ›'), 'ghost xs', function () { if (cards) self.askSkipAll(t); else self.skipTask(t); }, { 'data-act': cards ? 'skip-all' : 'skip-task' }));
  };
  /** T146a 단어 시험 전체 건너뛰기 확인 (남은 단어 수 + 나중에 다시 할 수 있음) */
  App.prototype.askSkipAll = function (t) {
    var self = this, left = (t._q && t._q.length) || t.steps.filter(function (s) { return !s.sub; }).length;
    var sh = el('div', { class: 'sheet bottom', role: 'dialog', 'aria-label': U.tx('Skip the whole word test?', '단어 시험 전체를 건너뛸까요?'), 'data-act': 'skip-all-sheet' }, el('div', { class: 'wrap' },
      el('h2', {}, U.tx('Skip the whole word test?', '단어 시험 전체를 건너뛸까요?')),
      el('p', { class: 'small' }, U.tx(left + ' words are left. You can come back from the list any time: “Skipped · Redo”.', '남은 단어 ' + left + '개를 건너뛰어요. 목록의 ‘건너뜀 · 다시 하기’로 언제든 돌아올 수 있어요.')),
      el('div', { class: 'actions' }, btn(U.tx('Skip all', '전체 건너뛰기'), 'primary', function () { sh.remove(); self.skipTask(t); }, { 'data-act': 'skip-all-confirm' }),
        btn(U.tx('Keep going', '계속하기'), 'ghost', function () { sh.remove(); }, { 'data-act': 'skip-all-cancel' }))));
    sh.addEventListener('click', function (e) { if (e.target === sh) sh.remove(); });
    document.body.appendChild(sh);
    return sh;
  };
  /** T146a 단어 하나 건너뛰기: 이 단어는 맨 뒤로 (이번 시험 끝에 다시 나옴, 서버 기록 없음) */
  App.prototype.skipWord = function (t, idx) {
    t._skipW = t._skipW || {}; t._skipW[idx] = 1;
    if (t._q && t._q[0] === idx && t._q.length > 1) t._q.push(t._q.shift());
    t._phase = null; t._typed = null; t._rec = null;
    U.toast(U.tx('Skipped this word — it comes back at the end.', '이 단어는 건너뛰었어요. 마지막에 다시 나와요.'));
    this.rerenderList();
  };
  /** T146a 건너뛴 문제·단어 시험 다시 하기: 이 기기에서 바로 열고, 서버 기록은 '다시 풂'으로 (student.skip_task undo) */
  App.prototype.unskipTask = function (t) {
    var self = this;
    t._q = null; t.status = 'open'; t.skipped = false; this.localCard(t);
    this.markDone(t, null, false);   // T146zs
    if (U.PREVIEW) this.pvSkip(t, false);
    if (U.PREVIEW) U.toast(U.tx('Preview — not saved', '미리 보기 — 저장 안 함'));
    else this.box.send('student.skip_task', { key: this.key, dayset_id: this.day.dayset_id, task_id: t.task_id, undo: true })
      .then(function (res) { self.localRatio();   /* T146zs 서버 비율은 보낸 때 것 — 이 기기 값으로 */ },
        function (e) { U.toast(U.tx('Could not save — try again later', '저장하지 못했어요. 나중에 다시 해 주세요') + ' (' + e.message + ')'); });
    this.open = t.task_id; this.rerenderList();
  };
  /** T146t 보낸 뒤(채점 뒤에도) '다시 하기': 이 기기에서 문항을 다시 열고, 서버는 앞 기록을 남긴 채 새로 보낸 것을 씀 (student.skip_task redo) */
  App.prototype.redoTask = function (t) {
    var self = this;
    t.steps.forEach(function (s) { s._busy = false; if (s.kind === 'record' && recAgain(s.sub)) s.must_record = 1; s.sub = null; }); t._q = null; t._phase = null; t._typed = null; t._lastRec = null;   // T117f t._rec = null; t._lastImg = null; t._lastTyped = null;
    this.clearDone(t);   // T146zs
    this.localCard(t); t.status = 'open';
    if (U.PREVIEW) this.pvClear(t);
    if (U.PREVIEW) U.toast(U.tx('Preview — not saved', '미리 보기 — 저장 안 함'));
    else this.box.send('student.skip_task', { key: this.key, dayset_id: this.day.dayset_id, task_id: t.task_id, redo: true })
      .then(function (res) { self.localRatio();   /* T146zs 서버 비율은 보낸 때 것 — 이 기기 값으로 */ },
        function (e) { U.toast(U.tx('Could not save — try again later', '저장하지 못했어요. 나중에 다시 해 주세요') + ' (' + e.message + ')'); });
    this.open = t.task_id; this.rerenderList();
  };
  /** T146zj 녹음 한 단계만 다시: 앞 녹음은 서버에 남기고(superseded) 이 단계만 엶 */
  App.prototype.redoStep = function (t, st) {
    var self = this;
    if (st.kind === 'record' && recAgain(st.sub)) st.must_record = 1;   // T117f
    st._busy = false; st.sub = null; t._rec = null; t._lastRec = null; t._phase = null; t._q = null;
    this.markDone(t, st, false);   // T146zs
    this.localCard(t); t.status = 'open';
    if (U.PREVIEW) this.pvClear(t, st);
    if (U.PREVIEW) U.toast(U.tx('Preview — not saved', '미리 보기 — 저장 안 함'));
    else this.box.send('student.skip_task', { key: this.key, dayset_id: this.day.dayset_id, task_id: t.task_id, step_id: st.step_id, redo: true })
      .then(function (res) { self.localRatio();   /* T146zs 서버 비율은 보낸 때 것 — 이 기기 값으로 */ },
        function (e) { U.toast(U.tx('Could not save — try again later', '저장하지 못했어요. 나중에 다시 해 주세요') + ' (' + e.message + ')'); });
    this.open = t.task_id; this.rerenderList();
  };
  App.prototype.skipTask = function (t, stay) {
    var self = this, tm = this.tm(t.task_id), now = U.actMs();
    t.status = 'skipped'; t._phase = null; t._typed = null; t._rec = null;
    this.localRatio(); this.markDone(t, null);   // T146zs
    if (U.PREVIEW) this.pvSkip(t, true);
    if (U.PREVIEW) U.toast(U.tx('Preview — skipped, not saved', '미리 보기 — 넘겼어요 (저장 안 함)'));
    else this.box.send('student.skip_task', { key: this.key, dayset_id: this.day.dayset_id, task_id: t.task_id, dwell_ms: tm.dwell + (tm.openAt ? now - tm.openAt : 0) })
      .then(function (res) { if (res.queued) U.toast(U.tx('Saved — will send when you are online.', '저장했어요. 인터넷이 되면 보내요.')); else self.localRatio(); },
        function (e) { U.toast(U.tx('Skipped here, but not saved', '넘겼지만 저장하지 못했어요') + ' (' + e.message + ')'); });
    if (stay) return;
    if (U.CLEAN && t._idk && (t.type !== 'reading' || t.nt)) { this.rerenderList(); return; }   // 12/24 모르겠어요 = 답을 보여 주고 그 자리에
    this.afterTask(t);
  };
  /** 문항 하나를 끝내거나 넘긴 뒤: 다음 안 끝난 문항을 엶. 없으면 목록(결과) */
  App.prototype.afterTask = function (t) {
    var next = this.day.tasks.filter(function (x) { return x.task_id !== t.task_id && !finished(x); })[0];
    if (next) return this.toggle(next.task_id);
    this.open = null; this.rerenderList();
  };
  /** T146zs 지금 안 끝난 문항 화면(쓰는 중) — 뒤에서 온 서버 값으로 다시 그리지 않음 */
  App.prototype.midTask = function () {
    if (this.view !== 'task' || !this.cur) return false;
    var t = this.task(this.cur); return !!(t && !finished(t) && t.steps.some(function (s) { return !s.sub; }));
  };
  /* 11/23 뒤에서 다시 받기는 한 번에 하나: 문항을 연달아 끝내면 15~30초짜리 student.today 가 겹쳐 서버가 더 느려지던 것.
   * 받는 중에 또 부르면 끝난 뒤 한 번만 더 받음. 그사이 '다음 과제 받기'·지난 세트 보기로 화면이 바뀌었으면(_gen·dayOverride) 온 값은 버림 */
  App.prototype.reloadDay = function () {
    var self = this;
    if (this._rl) { this._rlAgain = true; return this._rl; }
    var gen = this._gen || 0, ov = this.dayOverride;
    var p = this.dayOverride ? U.call('student.history', { key: this.key, dayset_id: this.dayOverride }, true) : U.call('student.today', { key: this.key }, true);   // T146zb 화면은 이미 이 기기 값으로 그렸음 → 뒤에서
    var end = function () { self._rl = null; if (self._rlAgain) { self._rlAgain = false; if ((self._gen || 0) === gen && self.dayOverride === ov) self.reloadDay().catch(function () {}); } };
    this._rl = p.then(function (d) { return self.reloaded(d, gen, ov); });
    this._rl.then(end, end);
    return this._rl;
  };
  App.prototype.reloaded = function (d, gen, ov) {
    var self = this;
    if ((self._gen || 0) !== gen || self.dayOverride !== ov) return;
    if (self._advancing && !ov) { self.dirty = true; return; }   // 11/23b 넘기는 중: 서버는 아직 옛 세트일 수 있음 → 넘기기가 끝나면 그 값으로
    var mkr = !ov && U.adv ? U.adv.get(self.key) : null;
    if (mkr && d && d.day && d.day.dayset_id === mkr.from) return;   // 11/23b 넘기기가 못 끝남(인터넷 등): 옛 세트로 되돌아가지 않음 — 다음 열기 때 이어서 넘김
    if (d) {
      if (self.midTask()) { self.dirty = true; return; }   // T146zs 쓰는 중: day 를 바꾸면 화면 단추가 옛 문항을 잡아 Done 이 안 먹음 → 목록으로 갈 때 다시
      if (d.student) { self.data = d; self._srvAt = Date.now(); U.dayCache.set(self.key, d); if (!self.dayOverride) self.sendOpen(d); }   // T146a 저장본도 새 값으로 · T146zy 날이 바뀌어 새 세트면 열람
      var keep = {}, prevDay = self.day; (self.day ? self.day.tasks : []).forEach(function (t) { keep[t.task_id] = t; });
      self.day = d.day;
      self.day.tasks.forEach(function (t) { var o = keep[t.task_id]; if (o) { t._lastImg = o._lastImg; t._lastTyped = o._lastTyped; t._lastRec = o._lastRec; t._q = o._q; t._att = o._att; t._first = o._first; t._skipW = o._skipW; } });
      self.overlayOutbox(); self.keepLocal(prevDay);   // T146zr
      self.rerenderList();
    }
  };

  /* 이 함수는 문항 파일 또는 v1 전용 파일로 옮김 (목록 첫 화면에서 해석하지 않음) */
  App.prototype.enablePush = function () {
    var self = this, C = window.HW_CONFIG || {};
    if (window.DemoApi && window.DemoApi.enabled()) { U.toast('Demo: in the real app your phone asks “Allow notifications?” here.'); return; }
    if (!U.pushCan()) { U.toast('This browser cannot get notifications.'); return; }
    U.pushOn(function (sub) {
      return U.call('student.push_sub', { key: self.key, subscription: sub, ua: navigator.userAgent });
    }).then(function () { U.toast('Reminders on'); }, function (e) { U.toast('Could not turn on (' + e.message + ')'); });
  };

  window.StudentApp = {
    App: App,   // T108c: student-v2.js 가 화면만 바꿔 씀 (서버 호출·단계 처리는 그대로)
    _h: { GROUPS: GROUPS, TYPE: TYPE, HOW: HOW, how: how, stepLabel: stepLabel, finished: finished, dayName: dayName, typeKey: typeKey, mainTitle: mainTitle, subTitle: subTitle, listenName: listenName },
    mount: function (root, opts) {
      document.documentElement.classList.add('sx');   // T077 앱 디자인 (app.css 'html.sx')
      var a = new App(root, opts);
      if (U.romanWatch) U.romanWatch(root);   // T146zc 로마자 = 한국어 보이는 모든 칸
      window.addEventListener('hw-demo-graded', function () { if (!root.isConnected) return; if (a.open) a.dirty = true; else a.reloadDay(); });
      window.addEventListener('hw-demo-changed', function () { if (root.isConnected && !a.open) a.load(true); });
      a.load();
      return a;
    }
  };
  window.__kwdInstallTask = function (install) {
    install({ App: App, HOW: HOW, TYPE: TYPE, U: U, askHow: askHow, btn: btn, dropHand: dropHand, el: el, finished: finished, mainTitle: mainTitle, recAgain: recAgain, subTitle: subTitle, typeKey: typeKey, H: window.StudentApp._h });
  };
  window.__kwdInstallV1 = function (install) {
    install({ App: App, el: el, btn: btn, U: U, GROUPS: GROUPS, TYPE: TYPE, dayName: dayName, finished: finished, typeKey: typeKey, listenName: listenName, mainTitle: mainTitle });
  };
  if (window.__kwdV1Install) window.__kwdInstallV1(window.__kwdV1Install);
  if (window.__kwdTaskInstall) window.__kwdInstallTask(window.__kwdTaskInstall);
})();
