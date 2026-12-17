/* student-v1.js — v2 를 끈 화면(HW_V2 아님)의 목록·처음 동의·진도.
   student.html 은 v2 를 쓰므로 이 파일을 받지 않음. 되돌리기(v2 스크립트를 빼기) 때만 student-boot.js 가 불러 옴. */
(function () {
  'use strict';
  function install(C) {
    var App = C.App, el = C.el, btn = C.btn, U = C.U, GROUPS = C.GROUPS, TYPE = C.TYPE;
    var dayName = C.dayName, finished = C.finished, typeKey = C.typeKey, listenName = C.listenName, mainTitle = C.mainTitle;
  App.prototype.render = function () {
    var d = this.data, self = this;
    this.root.innerHTML = '';
    if (!d.student.consent_at) return this.renderIntro();
    var w = el('div', { class: 'wrap' });
    w.appendChild(el('div', { class: 'top' }, el('div', { class: 'brand' }, 'Korean ', el('b', {}, 'with Dongjae')), el('span', { class: 'grow' }),
      btn([U.icon('chart'), 'Progress'], 'ghost sm', function () { self.renderProgress(); }, { 'data-act': 'progress' })));
    if (!U.writeMode() && !U.PREVIEW) w.appendChild(this.deviceAsk());
    (d.unread_notifs || []).slice(0, 1).forEach(function (n) {
      w.appendChild(el('button', { class: 'banner', type: 'button', 'data-act': 'notif', onclick: function () { self.openNotif(n); } },
        el('span', { class: 'ic' }, U.icon('bell')), el('span', { class: 'grow' }, el('b', {}, n.kind === 'teacher_nudge' ? 'Dongjae sent you a reminder' : 'Reminder'), el('br'), el('span', { class: 'small' }, n.message || 'Today’s Korean is ready. Tap to start.'))));
    });
    var answered = (d.marks || []).filter(function (m) { return m.status === 'approved'; });
    if (answered.length && !this.dayOverride) w.appendChild(el('div', { class: 'banner', style: { background: 'var(--accent-soft)', cursor: 'default' }, 'data-act': 'marks-answered' },
      el('span', { class: 'ic' }, U.icon('bulb')), el('span', { class: 'grow small' }, el('b', {}, 'Dongjae explained ' + answered.map(function (m) { return '“' + m.text + '”'; }).slice(0, 2).join(', ')), ' — now in your review cards.')));
    if (this.dayOverride) w.appendChild(btn('← Back to today', 'ghost sm', function () { self.dayOverride = null; self.open = null; self.load(true); }, { 'data-act': 'back-today' }));
    else (function (pv) { var f = function (k) { return pv.filter(k)[0]; }; var one = f(function (p) { return p.feedback; }) || f(function (p) { return p.feedback_ai; }) || f(function (p) { return p.status === 'partial'; }); return one ? [one] : []; })(d.previous || []).forEach(function (p) {   // 04-16 선생님 글 → 공개된 AI 피드백(서버 TODAY_AI_FB 켜짐일 때만) → 못 끝낸 날
      w.appendChild(el('button', { class: 'banner', type: 'button', 'data-act': p.feedback ? 'prev-teacher-fb' : p.feedback_ai ? 'prev-ai-fb' : 'prev-partial', style: { background: 'var(--surface-2)' }, onclick: function () { self.dayOverride = p.dayset_id; self.open = null; self.load(true); } },
        el('span', { class: 'ic' }, U.icon(p.feedback || p.feedback_ai ? 'chat' : 'clock')), el('span', { class: 'grow small' }, el('b', {}, dayName(p.local_date, d.day.local_date)), ' · ',
          p.feedback ? p.feedback + ' comment' + (p.feedback > 1 ? 's' : '') + ' from Dongjae' : p.feedback_ai ? p.feedback_ai + ' answer' + (p.feedback_ai > 1 ? 's' : '') + ' checked — tap to see the feedback' : 'not finished — you can still finish it'), el('span', { class: 'chev' }, '›')));
    });
    if (this.day.skipped_at && !this.dayOverride) { w.appendChild(this.renderRest()); this.root.appendChild(w); return; }
    if (this.day.waiting_review) w.appendChild(el('div', { class: 'banner', style: { background: 'var(--accent-soft)', cursor: 'default' }, 'data-act': 'waiting-review' },
      el('span', { class: 'ic' }, U.icon('calendar')), el('span', { class: 'grow small' }, el('b', {}, 'Dongjae is preparing today’s homework.'), ' ',
        this.day.tasks.length ? 'For now, review your words below.' : this.day.fallback ? 'Meanwhile you can finish an earlier set.' : 'Check back a little later!')));
    var fb = this.day.waiting_review && !this.dayOverride ? this.day.fallback : null;   // T037: 비지 않게 — 다 못 한 지난 세트 이어서 하기
    if (fb) w.appendChild(el('button', { class: 'banner', type: 'button', 'data-act': 'fallback', onclick: function () { self.dayOverride = fb.dayset_id; self.open = null; self.load(true); } },
      el('span', { class: 'ic' }, U.icon('book')), el('span', { class: 'grow small' }, el('b', {}, 'Finish ' + dayName(fb.local_date, d.day.local_date)), ' — continue where you stopped'), el('span', { class: 'chev' }, '›')));
    if (!this.day.tasks.length && this.day.waiting_review) { this.root.appendChild(w); return; }
    if (!this.day.tasks.length) {   // T077 빈 날: 이유 한 줄 + 다음 행동 하나
      w.appendChild(el('div', { class: 'state empty-day', 'data-act': 'empty-day' }, el('div', { class: 'state-ic', 'aria-hidden': 'true' }, U.icon('inbox')),
        el('h2', {}, 'No homework today'), el('p', { class: 'small' }, 'New homework shows up here. 새 숙제가 오면 여기에 나와요.'),
        btn('See my progress', '', function () { self.renderProgress(); }, { 'data-act': 'empty-progress' })));
      this.root.appendChild(w); return;
    }
    w.appendChild(this.renderHero());
    w.appendChild(this.renderGroups());
    this.root.appendChild(w);
  };
  /** 쉬는 날 (학생이 '바빠요'를 눌렀거나 선생님이 정한 쉬는 요일) — 할 일 목록 대신 한 줄 + 되돌리기 */
  App.prototype.renderRest = function () {
    var self = this, d = this.data, planned = this.day.skip_reason === 'rest';
    return el('div', { class: 'hero rest', 'data-act': 'rest-day' },
      el('div', { class: 'meta' }, el('h1', {}, planned ? 'Rest day' : 'Resting today', ' ', el('span', { class: 'en', style: { fontSize: '17px' } }, '오늘은 쉬어요')), el('span', { class: 'grow' }),
        d.streak ? el('span', { class: 'chip k', title: 'Days in a row' }, U.icon('flame'), ' ' + d.streak) : null),
      el('p', { class: 'small', style: { margin: '6px 0 12px' } }, planned ? 'No homework today — enjoy your day off. See you tomorrow!'
        : 'No problem — your streak is safe. What you didn’t start moves to tomorrow. 내일 만나요!'),
      btn(planned ? 'Study anyway' : 'I can do it after all', 'sm', function () { self.skip(true); }, { 'data-act': 'unskip' }));
  };
  App.prototype.renderHero = function () {
    var self = this, day = this.day, done = day.tasks.filter(finished).length, d = this.data;
    var mins = Math.round(day.est_min), left = Math.round(day.tasks.filter(function (t) { return !finished(t); }).reduce(function (a, t) { return a + (t.est || 0) * (1 - t.n_done / Math.max(1, t.n_steps)); }, 0));
    var title = this.dayOverride ? dayName(day.local_date, d.day.local_date) : 'Today';
    return el('div', { class: 'hero' },
      el('div', { class: 'meta' }, el('h1', {}, title, ' ', el('span', { class: 'en', style: { fontSize: '17px' } }, this.dayOverride ? '' : '오늘의 숙제')), el('span', { class: 'grow' }),
        d.streak ? el('span', { class: 'chip k', title: 'Days in a row · freezes left', 'data-act': 'streak' }, U.icon('flame'), ' ' + d.streak, d.freezes_left !== undefined ? [' · ', U.icon('snow'), ' ' + d.freezes_left] : null) : null),
      el('div', { class: 'small', id: 'heroLine' }, done === day.tasks.length ? 'All done for today — 수고했어요!' : done + ' of ' + day.tasks.length + ' done · about ' + (done ? left : mins) + ' min ' + (done ? 'left' : 'in total')),
      el('div', { class: 'progress', 'aria-hidden': 'true' }, el('i', { style: { width: Math.round(day.ratio * 100) + '%' } })),
      day.mode === 'lite' ? el('div', { class: 'small', 'data-act': 'lite' }, 'Light restart: a shorter set today. Finish two days in a row and we go back to your usual amount.') : null,
      !this.dayOverride && done < day.tasks.length ? el('div', { class: 'row', style: { marginTop: '4px' } }, el('span', { class: 'grow' }),
        btn('Too busy today? 😭', 'ghost xs', function () { self.askSkip(); }, { 'data-act': 'busy' })) : null);
  };
  App.prototype.chip = function (t) {
    var seen = U.store.get('hw2_seen', {});
    if (t.has_teacher && !seen[this.day.dayset_id + t.task_id]) return el('span', { class: 'chip new' }, 'New feedback');
    if (t.status === 'todo') return el('span', { class: 'chip todo' }, 'To do');
    if (t.status === 'doing') return el('span', { class: 'chip doing' }, t.n_done + '/' + t.n_steps);
    if (t.status === 'sent') return el('span', { class: 'chip sent' }, 'Sent ✓');
    if (t.status === 'skipped') return el('span', { class: 'chip rest', 'data-act': 'skipped' }, U.tx('Skipped', '넘김'));
    return el('span', { class: 'chip done' }, t.type === 'cards' ? 'Done ✓' : t.score !== null ? '✓ ' + Math.round(t.score * 100) + '%' : 'Checked ✓');
  };
  function preview(t) {
    if (t.type === 'cards') return t.cards.length + ' cards' + (t.mode === 'new' ? ' · guess first' : '');
    if (t.type === 'sp_ko_en') return t.ko;
    if (t.type === 'sp_en_ko') return t.en;
    if (t.type === 'sp_qa') return t.q_ko;
    if (t.type === 'reading') return mainTitle(t.title);
    if (t.type === 'write') return t.prompt;
    if (t.type === 'grammar') return U.choiceIns(t);
    if (t.type === 'ctx') return t.sentence;
    if (t.type === 'mission') return (t.turns || []).length + ' questions · ' + (t.targets || []).join(', ');
    if (t.type === 'listen') return listenName(t);
    return '';
  }
  /* ---------- 묶음 → 카드 ---------- */
  App.prototype.renderGroups = function () {
    var self = this, box = el('div', { class: 'acc', id: 'taskList' });
    var firstOpen = null;
    GROUPS.forEach(function (g) {
      var ts = self.day.tasks.filter(function (t) { return U.grp(t) === g[0]; });
      if (ts.length && !firstOpen && ts.some(function (t) { return !finished(t); })) firstOpen = g[0];
    });
    if (this.gOpen === null) { this.gOpen = {}; if (firstOpen) this.gOpen[firstOpen] = true; }
    GROUPS.forEach(function (g) {
      var ts = self.day.tasks.filter(function (t) { return U.grp(t) === g[0]; });
      if (!ts.length) return;
      var nDone = ts.filter(finished).length, open = !!self.gOpen[g[0]] || ts.some(function (t) { return t.task_id === self.open; });
      var grp = el('section', { class: 'grp' + (open ? ' open' : ''), 'data-group': g[0] });
      grp.appendChild(el('button', { class: 'grp-head', type: 'button', 'aria-expanded': String(open), 'data-act': 'group', onclick: function () { self.gOpen[g[0]] = !open; if (open && ts.some(function (t) { return t.task_id === self.open; })) self.open = null; self.rerenderList(); } },
        el('span', { class: 'typeicon', 'aria-hidden': 'true' }, U.icon(g[1])), el('span', { class: 'ttl' }, el('b', {}, g[3]), ' ', el('span', { class: 'small' }, g[2])),
        el('span', { class: 'chip ' + (nDone === ts.length ? 'done' : nDone ? 'doing' : 'todo') }, nDone + '/' + ts.length), el('span', { class: 'chev', 'aria-hidden': 'true' }, '›')));
      if (open) {
        var inner = el('div', { class: 'grp-body' });
        ts.forEach(function (t) { inner.appendChild(self.renderItem(t)); });
        grp.appendChild(inner);
      }
      box.appendChild(grp);
    });
    return box;
  };
  App.prototype.renderItem = function (t) {
    var self = this, isOpen = this.open === t.task_id;
    var item = el('div', { class: 'acc-item' + (isOpen ? ' open' : ''), 'data-task': t.task_id, 'data-type': typeKey(t) });
    item.appendChild(el('button', { class: 'acc-head', type: 'button', 'aria-expanded': String(isOpen), onclick: function () { self.toggle(t.task_id); } },
      el('span', { class: 'ttl' }, el('span', { class: 'k1' }, (TYPE[typeKey(t)] || t.type) + (t.repeat ? ' · again' : '') + (t.register ? ' · ' + t.register : '')),
        el('span', { class: 'k2', lang: /^(sp_en_ko|write|grammar|mission)$/.test(t.type) || t.type === 'cards' ? 'en' : 'ko' }, preview(t))),
      this.chip(t), el('span', { class: 'chev', 'aria-hidden': 'true' }, '›')));
    if (isOpen) {
      if (U.taskReady && this.renderBody) item.appendChild(this.renderBody(t));
      else { item.appendChild(el('div', { class: 'small', 'data-act': 'task-loading' }, U.tx('Loading…', '불러오는 중'))); U.needTask().then(function () { if (self.open === t.task_id) self.rerenderList(); }); }
    }
    return item;
  };
  App.prototype.toggle = function (tid) {
    var now = U.actMs();   // T146s 활동 시계(벽시계 아님)
    if (this.open) { var a = this.tm(this.open); if (a.openAt) { a.dwell += now - a.openAt; a.openAt = null; } }
    this.open = this.open === tid ? null : tid;
    if (this.open) {
      var b = this.tm(this.open); b.openAt = now; b.stepStart = now;
      var t = this.task(tid); if (t && t.has_teacher) { var seen = U.store.get('hw2_seen', {}); seen[this.day.dayset_id + tid] = 1; U.store.set('hw2_seen', seen); }
      if (this.data.unread_notifs && this.data.unread_notifs.length) this.openNotif(this.data.unread_notifs[0], true);
    }
    if (this.dirty) { this.dirty = false; this.reloadDay(); } else this.rerenderList();
    var openEl = this.root.querySelector('.acc-item.open');
    if (openEl && openEl.scrollIntoView) { var r = openEl.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight * 0.6) openEl.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  };
  App.prototype.rerenderList = function () {
    var old = this.root.querySelector('#taskList'); if (old) old.replaceWith(this.renderGroups());
    var hero = this.root.querySelector('.hero'); if (hero) hero.replaceWith(this.renderHero());
  };
  App.prototype.openNotif = function (n, quiet) {
    var self = this;
    this.data.unread_notifs = (this.data.unread_notifs || []).filter(function (x) { return x.notif_id !== n.notif_id; });
    U.call('student.notif', { key: this.key, notif_id: n.notif_id, event: 'opened' }).catch(function () {});
    var b = this.root.querySelector('[data-act="notif"]'); if (b) b.remove();
    if (!quiet) { var first = this.day.tasks.filter(function (t) { return !finished(t); })[0]; if (first && !self.open) self.toggle(first.task_id); }
  };
  /* 단어 카드·진단 그리기는 student-task.js */
  /* ---------- 처음 한 번: 시작하기 전에 ---------- */
  App.prototype.renderIntro = function () {
    var self = this, s = this.data.student, minor = s.minor, ok = !minor;
    var go = btn('Start · 시작하기', 'primary block', function () {
      go.disabled = true;
      U.call('student.consent', { key: self.key, guardian: minor ? true : false }).then(function () { self.data.student.consent_at = new Date().toISOString(); self.render(); },
        function (e) { go.disabled = false; U.toast(e.message); });
    }, { 'data-act': 'consent', disabled: !ok });
    var w = el('div', { class: 'wrap' }, el('div', { class: 'intro' },
      el('div', { class: 'top' }, el('div', { class: 'brand' }, 'Korean ', el('b', {}, 'with Dongjae'))),
      el('h1', {}, 'Before you start ', el('span', { class: 'en' }, '· 시작하기 전에')),
      el('p', { class: 'muted' }, 'You will see this only once.'),
      el('ul', {},
        el('li', {}, 'Homework comes ', el('b', {}, 'once a day'), ', about ', el('b', {}, s.daily_min + ' minutes'), '. Do the items in any order.'),
        el('li', {}, 'You will ', el('b', {}, 'speak a lot'), ' (record your voice) and ', el('b', {}, 'write Korean by hand'), ' (on screen or a photo of paper). English can be typed.'),
        el('li', {}, 'Don’t understand something? Tap or drag over it and send it to Dongjae. He turns it into a card for you.'),
        el('li', {}, 'Only Dongjae sees your work. An AI on his computer drafts the checking; he approves before you see it.'),
        el('li', {}, 'Recordings and handwriting photos are ', el('b', {}, 'deleted after 90 days'), '. Your scores stay.')),
      el('p', { class: 'small', lang: 'ko' }, '녹음·손글씨 사진은 선생님만 보고, 90일 뒤에 지워져요.'),
      minor ? el('label', { class: 'check' }, el('input', { type: 'checkbox', 'data-act': 'guardian', onchange: function (e) { go.disabled = !e.target.checked; } }),
        el('span', {}, 'A parent or guardian has read this and agrees. ', el('span', { class: 'small' }, '보호자(부모님)가 읽고 동의했어요.'))) : null,
      el('div', { style: { marginTop: '16px' } }, go)));
    this.root.appendChild(w);
  };

  /** 처음 열 때 한 번 (이 기기): 한국어를 어떻게 쓸까요? — 펜 없는 노트북이면 '종이+사진'을 먼저 권함 */
  App.prototype.deviceAsk = function () {
    var self = this, touch = U.hasTouch(), allowType = this.data.student.allow_type;
    var opts = [['pad', 'On the screen', 'finger or pen — phone, tablet'], ['paper', 'On paper, then a photo', 'no pen? write in a notebook']];
    if (allowType) opts.push(['type', 'Type with a Korean keyboard', 'you can switch back any time']);
    var rec = touch ? 'pad' : 'paper';
    function pick(m) {
      U.setWriteMode(m);
      U.call('student.device', { key: self.key, mode: m, touch: touch }).catch(function () {});
      U.toast(m === 'paper' ? 'OK — write on paper and take a photo. 종이에 쓰고 사진 찍기' : m === 'type' ? 'OK — typing. 타자로 쓰기' : 'OK — write on the screen. 화면에 쓰기');
      self.render();
    }
    return el('div', { class: 'card device-ask', 'data-act': 'device-ask', role: 'group', 'aria-label': 'How will you write Korean?' },
      el('b', {}, 'How will you write Korean on this device?'), el('div', { class: 'tiny', lang: 'ko' }, '이 기기에서 한국어를 어떻게 쓸까요? (Writing by hand helps you remember spelling.)'),
      el('div', { class: 'opts', style: { marginTop: '8px' } }, opts.map(function (o) {
        return el('button', { class: 'opt' + (o[0] === rec ? ' rec' : ''), type: 'button', 'data-mode': o[0], onclick: function () { pick(o[0]); } },
          el('span', {}, o[1]), el('span', { class: 'tiny' }, ' — ' + o[2] + (o[0] === rec ? ' · suggested' : '')));
      })),
      el('div', { class: 'tiny', style: { marginTop: '6px' } }, 'You can change this later in Progress.'));
  };
  /* ---------- 진도 (작은 버튼) ---------- */
  App.prototype.renderProgress = function () {
    var self = this, sheet = el('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Progress' });
    var w = el('div', { class: 'wrap' }, el('div', { class: 'top' }, btn('← Back', 'ghost sm', function () { sheet.remove(); }, { 'data-act': 'close' }), el('span', { class: 'grow' })), el('div', { class: 'loading' }, 'Loading…'));
    sheet.appendChild(w); document.body.appendChild(sheet);
    U.call('student.progress', { key: this.key }).then(function (p) {
      w.lastChild.remove();
      w.appendChild(el('h1', {}, 'Your progress'));
      w.appendChild(el('div', { class: 'stats', style: { margin: '10px 0 16px' } },
        el('div', { class: 'card stat' }, el('b', {}, U.icon('flame'), ' ' + p.streak), el('span', {}, 'days in a row · ', U.icon('snow'), ' ' + (self.data.freezes_left !== undefined ? self.data.freezes_left : 2) + ' freezes')),
        el('div', { class: 'card stat' }, el('b', {}, p.words_known), el('span', {}, 'words you know well (of ' + p.words_total + ')'))));
      w.appendChild(el('h3', {}, 'Last 6 weeks'));
      var cal = el('div', { class: 'calgrid', 'aria-label': 'Calendar' });
      p.calendar.forEach(function (c) { cal.appendChild(el('i', { class: c.status, title: c.date + ' · ' + c.status.replace('_', ' ') })); });
      w.appendChild(cal);
      w.appendChild(el('div', { class: 'legend', style: { marginTop: '8px' } }, [['on_time', 'var(--ok)', 'done'], ['late', 'var(--warn)', 'late'], ['partial', 'var(--seq2)', 'part'], ['skipped', 'var(--bad-soft)', 'missed'], ['rest', 'var(--surface-2)', 'rest']].map(function (x) { return el('span', {}, el('i', { style: { background: x[1] } }), x[2]); })));
      w.appendChild(el('h3', {}, 'Your questions to Dongjae'));
      var mk = self.data.marks || [];
      w.appendChild(mk.length ? el('div', { class: 'small' }, mk.map(function (m) { return el('div', {}, el('b', { lang: 'ko' }, m.text), ' · ', m.status === 'approved' ? 'answered ✓ (in your cards)' : m.status === 'dismissed' ? 'answered in class' : 'waiting'); })) : el('div', { class: 'tiny' }, 'Tap or drag over any Korean text you don’t get.'));
      w.appendChild(el('h3', {}, 'Lessons · 단원'));
      p.units.forEach(function (u) { w.appendChild(el('div', { class: 'bar-row' }, el('span', { lang: 'ko' }, u.title_ko), el('span', { class: 'track' }, el('i', { style: { width: Math.round(u.ratio * 100) + '%', background: 'var(--accent)' } })), el('span', { class: 'tiny' }, U.pct(u.ratio)))); });
      w.appendChild(el('h3', {}, 'Writing on this device'));
      w.appendChild(el('div', { class: 'card small', 'data-act': 'write-mode' }, (U.WRITE_MODES[U.writeMode()] || 'Not chosen yet') + ' ',
        btn('Change', 'sm', function () { U.store.set('hw_write_mode', null); U.store.set('hw_type_mode', false); sheet.remove(); self.render(); }, { 'data-act': 'write-mode-change' })));
      w.appendChild(el('h3', {}, 'Reminders'));
      w.appendChild(el('div', { class: 'card small' }, 'Get a phone notification when today’s set is ready. ', btn('Turn on', 'sm', function () { self.enablePush(); }, { 'data-act': 'push' }),
        el('div', { class: 'tiny', style: { marginTop: '6px' } }, 'iPhone: first tap Share → “Add to Home Screen”, then open from the icon.')));
    }, function (e) { w.lastChild.textContent = e.message; });
  };

  }
  window.__kwdV1Install = install;
  if (window.__kwdInstallV1) window.__kwdInstallV1(install);
})();
