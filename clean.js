/* clean.js — 12/24 화면 줄인 판의 덤(선생님 댓글): 방법 그림 단추 · 녹음 단추 이름 · 보냄 팝업 · 한국어 줄바꿈. config.js CLEAN 이 켜졌을 때만 읽음(ui.js taskFiles). 끄면 옛 화면 그대로 */
(function () {
  'use strict';
  var U = window.UI; if (!U || U.waysRow) return;
  var el = U.el;

  /* ---------- 답하는 방법 = 그림 단추 ---------- */
  var WAY = { type: ['keyboard', 'Type', '타자'], pad: ['pen', 'Write by hand', '손글씨'], paper: ['camera', 'Photo of your paper', '종이 사진'], speak: ['mic', 'Say it', '말하기'], photo: ['camera', 'Photo of your paper', '종이 사진'], mic: ['mic', 'Say it', '말하기'] };
  /** list 방법들 · get() 지금 방법 · set(m) 바꾸기 · x.mic(on) = 말하기 칸을 보이고 감춤(읽기 대답) */
  U.waysRow = function (list, get, set, x) {
    var mic = false, node = el('div', { class: 'ways', role: 'group', 'aria-label': U.tx('How to answer', '답하는 방법'), 'data-act': 'ways' }), bs = {};
    if (x && x.mic) list = list.concat(['mic']);
    function sync() { list.forEach(function (m) { var on = mic ? m === 'mic' : m === get(); bs[m].classList.toggle('on', on); bs[m].setAttribute('aria-pressed', on ? 'true' : 'false'); }); if (x && x.mic && node.parentNode) node.parentNode.classList.toggle('mic-on', mic); }
    list.forEach(function (m) {
      var w = WAY[m];
      bs[m] = el('button', { class: 'way', type: 'button', 'data-way': m, 'aria-label': U.tx(w[1], w[2]), title: U.tx(w[1], w[2]), onclick: function () {
        if (m === 'mic') { mic = true; x.mic(true); sync(); return; }
        if (mic) { mic = false; x.mic(false); }
        set(m); sync();
      } }, U.icon(w[0]));
      node.appendChild(bs[m]);
    });
    sync();
    return { node: node, sync: sync };
  };

  /** 녹음 단추 이름 하나로 할 일을 알게: 보이는 한국어를 읽나, 내 말을 하나 */
  U.recLabel = function (t, st) {
    var i = t.steps.indexOf(st), hand = t.steps.some(function (s, j) { return s.kind === 'hand' && j < i; });
    if (t.type === 'mission') return U.tx('Say it', '말하기');
    if (t.type === 'sp_qa' && st.step_id === 's3' && !hand) return U.tx('Answer in Korean', '한국어로 대답하기');
    if (t.type === 'write' && !hand) return U.tx('Say it in Korean', '한국어로 말하기');   // 12/25 내 이야기 말하기
    if (t.type === 'sp_en_ko' && !hand) return U.tx('Say it in Korean', '한국어로 말하기');
    return U.tx('Read aloud', '소리 내어 읽기');
  };

  /* ---------- 보냄 팝업: 서버가 받은 뒤 종이비행기가 날아와 체크로 바뀜. 누르기를 막지 않고 1.7초 뒤 사라짐 ---------- */
  U.sentPop = function () {
    [].forEach.call(document.querySelectorAll('.sentpop'), function (x) { x.remove(); });
    var n = el('div', { class: 'sentpop', role: 'status', 'data-act': 'sent-pop' },
      el('span', { class: 'sp-ic', 'aria-hidden': 'true', html: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle class="sp-c" cx="24" cy="24" r="20"/><path class="sp-k" d="M15 24.5l6.5 6.5L34 18" stroke-width="4"/><g class="sp-p"><path d="M40 8L20 28" stroke-width="3"/><path d="M40 8L27 40l-7-12-12-7z" stroke-width="3"/></g></svg>' }),
      el('b', null, U.tx('Sent to Dongjae!', '선생님께 보냈어요!')));
    document.body.appendChild(n);
    setTimeout(function () { n.classList.add('out'); }, 1700); setTimeout(function () { n.remove(); }, 2100);
    return n;
  };

  /* ---------- 한국어 줄바꿈: 글자 수가 아니라 뜻 덩어리로. 마침표 뒤에 한 어절만 남으면 마침표에서 줄을 바꿈 ---------- */
  var KL = U.koLines = {}, HAN = /[가-힣]/;
  var DET = /^(이|그|저|어떤|무슨|어느|한|두|세|네|몇|첫|새|헌|각|매|제|내|네|우리|다른|모든|여러|아주|너무|정말|더|덜|안|못|잘|또|꼭|가장|제일|많이|조금|다시|먼저|새로|갑자기|금방|벌써|이런|그런|저런|이번|지난|다음|맨|온갖|별로|아직|이미|거의|바로)$/, TIME = /^(요즘|오늘|어제|내일|모레|지금|매일|매주|매달|매년|올해|작년|내년|아까|나중|항상|보통|가끔|결국|혹시|만약|그런데|그럼|그러나)$/, ADV = /^(같이|함께|혼자|서로|직접|따로|빨리|천천히|열심히|일찍|늦게|계속|자주)$/;
  var AUX = /^(있|없|싶|않|보세요|봐요|봤|볼|보고|주세요|줘요|줬|줄|수|것|거|게|같|때|때문|적|동안|중|뒤|후|전|돼|되|버렸|버려|뿐|만큼|대로|정도|씨|님|거예요|거야|거든|편이|척|지)/;
  function jong(s) { var c = s.charCodeAt(s.length - 1) - 0xac00; return c >= 0 && c < 11172 ? c % 28 : -1; }
  /** a 와 b 사이에서 줄을 바꾸는 값 (작을수록 좋은 자리) */
  KL.cost = function (a, b) {
    var x = a.replace(/["'”’)\]]+$/, ''), w = x.replace(/[^가-힣]+$/, '');
    if (/[.?!…]$/.test(x)) return -0.5;
    if (/:$/.test(x)) return -0.3;
    if (/[,;]$/.test(x)) return -0.3;
    var n = b.replace(/^["'“‘(\[]+/, '');
    if (/^(씨|님)/.test(n)) return 2;
    if (/기로$/.test(w) && /^(했|하|한)/.test(n)) return 1;
    if (/(가지고|두고|데리고|들고)$/.test(w) && /^(가|갈|간|갔|오|올|온|와|왔|다니|나가)/.test(n)) return 1;
    if (/^[0-9]+$/.test(x) || /^(하나|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스무|몇)$/.test(w)) return 1.2;
    if (/기(는|도|만)$/.test(w) && /^(하|했|해|한|합)/.test(n)) return 1.2;   // 비싸기는 하지만
    if (TIME.test(w)) return /^(아침|점심|저녁|밤|새벽|오전|오후|낮)/.test(n) ? 0.9 : 0.2;
    if (ADV.test(w)) return 0.4;
    if (DET.test(w)) return 0.9;
    if (AUX.test(n) && !/^(전화|전부|전에는|전체|전시|수업|수분|수요일|수영|거기|거리|거의|게임|때로|후기|지금|지난|지하|지도|지갑|중국|중요|중간|되게|뒤에서|있지만)/.test(n)) return /(은|는|이|가|도|에|에서|에게|한테|만)$/.test(w) && /^(있|없|많)/.test(n) ? 0.35 : 1.1;
    if (/(하고|고|아서|어서|여서|해서|워서|와서|서|지만|는데|은데|던데|인데|니까|으면|면|려고|러|거나|으며|다가|도록|자마자|때문에|아도|어도|해도|는지|은지|더니)$/.test(w)) return -0.15;
    if (/(때|후에|전에|뒤에|동안)$/.test(w)) return -0.15;
    if (/(하는|있는|없는|되는|같은|많은|좋은|작은|높은|낮은|넓은|좁은|짧은|싶은|밝은|젊은|얇은|깊은|늦은|적은|가는|오는|쓰는|먹는|사는|보는|찾는|만드는|있을|없을|할|될|갈|볼|먹을|한|된|간|온|본|산)$/.test(w)) return 0.7;
    if (/의$/.test(w) && w.length > 1) return 0.5;
    if (/(은|는)$/.test(w)) return -0.05;
    if (/(을|를)$/.test(w)) return 0.3;
    if (/(처럼|만큼|보다)$/.test(w)) return 0.25;
    if (/(에서|에게|한테|으로|로|에|하고|와|과|이|가|도|만|부터|까지|마다|이랑|랑)$/.test(w)) return 0.08;
    var j = jong(w); if (j === 4 || j === 8) return 0.6;   // 꾸미는 말(가벼운·예쁜·먹을) 뒤
    if (/(요|다|까|죠|네|니다)$/.test(w)) return -0.1;
    return 0.85;   // 조사 없는 이름씨 + 다음 말 = 한 덩어리로 봄
  };
  /** 어절 [글자, 너비] · 빈칸 너비 · 줄 너비 → 줄이 시작하는 어절 번호들 (첫 줄 0 은 뺌) */
  KL.plan = function (ws, sp, W) {
    var n = ws.length, best = [0], from = [-1], end = ws.map(function (x) { return /[.?!…]["'”’)\]]*$/.test(x[0]); });
    for (var j = 1; j <= n; j++) {
      best[j] = Infinity;
      for (var i = j - 1, len = 0; i >= 0; i--) {
        len += ws[i][1] + (i < j - 1 ? sp : 0);
        if (len > W + 0.5 && i < j - 1) break;
        var gap = Math.max(0, W - len) / W, c = 0.16;
        if (j < n) c += gap * gap * 0.8 + (j === 1 && /:$/.test(ws[0][0]) ? 1.5 : KL.cost(ws[j - 1][0], ws[j][0]));   // '지수: …' 말하는 이 이름은 말과 붙여 둠
        else if (j - i === 1 && i > 0 && !end[i - 1]) c += 0.7;   // 마지막 줄에 한 어절만
        if (j - i > 1 && !end[j - 1] && end[j - 2]) c += 0.9;   // 마침표 뒤에 한 어절만 놓이고 줄이 바뀜
        if (j - i === 1 && j < n && !(end[i] && (!i || end[i - 1])) && gap > 0.4) c += gap > 0.75 ? 0.9 : 0.45;   // '저는' 같은 짧은 말 하나만 한 줄에 두지 않음
        if (j - i > 1 && end[i] && i > 0 && !end[i - 1]) c += 0.55;   // 앞 문장의 마지막 어절만 다음 줄로 넘어가고 새 문장이 붙음
        for (var q = i; q < j - 1; q++) if (end[q]) { c += end[j - 1] ? 0.12 : 0.4; break; }   // 앞 문장이 끝난 줄에서 다음 문장이 시작하다가 잘리면 덜 좋음
        if (best[i] + c < best[j]) { best[j] = best[i] + c; from[j] = i; }
      }
    }
    var out = []; for (var k = from[n]; k > 0; k = from[k]) out.unshift(k);
    return out;
  };
  function strip(box) { var b = box.querySelectorAll('br.lb'); if (!b.length) return; [].forEach.call(b, function (x) { x.remove(); }); box.normalize(); }
  /** 글 상자 하나를 고름 (글자는 그대로, <br class="lb"> 만 넣음) */
  KL.fit = function (box) {
    var cs = getComputedStyle(box), W = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (!(W > 40)) return;
    var key = Math.round(W) + '|' + cs.fontSize + '|' + (KL.fontOk ? 1 : 0) + '|' + box.textContent.length;
    if (box._lb === key) return;
    strip(box);
    var pre = /pre/.test(cs.whiteSpace), tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [], t;
    while ((t = tw.nextNode())) nodes.push(t);
    // 어절 = 빈칸 아닌 글자가 이어진 것(여러 글마디에 걸칠 수 있음). 단락 = \n (pre-line 상자만)
    var paras = [[]], cur = null;
    nodes.forEach(function (nd) {
      var s = nd.nodeValue, re = /(\n)|(\s+)|([^\s]+)/g, m;
      while ((m = re.exec(s))) {
        if (m[1] || (m[2] && m[2].indexOf('\n') >= 0)) { cur = null; if (pre) paras.push([]); }
        else if (m[2]) cur = null;
        else if (cur) { cur.tx += m[3]; cur.e = [nd, m.index + m[3].length]; }
        else { cur = { tx: m[3], s: [nd, m.index], e: [nd, m.index + m[3].length] }; paras[paras.length - 1].push(cur); }
      }
    });
    var rg = document.createRange(), sp = 0, cut = [];
    paras.forEach(function (ws) {
      if (ws.length < 3) return;
      ws.forEach(function (w) { rg.setStart(w.s[0], w.s[1]); rg.setEnd(w.e[0], w.e[1]); var rs = rg.getClientRects(); w.w = 0; w.y = rs.length ? rs[0].top : 0; [].forEach.call(rs, function (r) { if (Math.abs(r.top - w.y) < r.height * 0.6) w.w = Math.max(w.w, r.right) - 0; }); w.w = rs.length ? Math.max.apply(null, [].map.call(rs, function (r) { return r.right; })) - Math.min.apply(null, [].map.call(rs, function (r) { return r.left; })) : 0; w.x0 = rs.length ? rs[0].left : 0; w.x1 = w.x0 + w.w; });
      if (!sp) for (var i = 1; i < ws.length; i++) if (Math.abs(ws[i].y - ws[i - 1].y) < 3 && ws[i].x0 > ws[i - 1].x1) { sp = ws[i].x0 - ws[i - 1].x1; break; }
      if (!sp) sp = parseFloat(cs.fontSize) * 0.28;
      if (ws.every(function (w) { return Math.abs(w.y - ws[0].y) < w.w && Math.abs(w.y - ws[0].y) < 4; })) return;   // 한 줄에 다 들어감
      KL.plan(ws.map(function (w) { return [w.tx, w.w]; }), sp, W).forEach(function (k) { cut.push(ws[k]); });
    });
    cut.reverse().forEach(function (w) {   // 뒤에서부터 넣어야 앞 글마디 자리가 안 바뀜
      var nd = w.s[0], at = w.s[1], ref = nd;
      if (at > 0) ref = nd.splitText(at);
      else while (ref.parentNode !== box && ref.parentNode.firstChild === ref) ref = ref.parentNode;   // 어절을 싼 칸(.w) 앞
      ref.parentNode.insertBefore(el('br', { class: 'lb' }), ref);
    });
    box._lb = key;
  };
  function isBox(x) {
    if (/^(INPUT|TEXTAREA|SVG|BUTTON)$/.test(x.tagName) && !x.classList.contains('opt')) return false;
    if (!HAN.test(x.textContent) || x.closest('textarea,.toast,.chip,.tags')) return false;
    var han = (x.textContent.match(/[가-힣]/g) || []).length, lat = (x.textContent.match(/[A-Za-z]/g) || []).length; if (han < 8 || lat > han) return false;
    var d = getComputedStyle(x).display; if (!/^(block|list-item|flex|inline-block)$/.test(d) || (d === 'flex' && x.childElementCount)) return false;
    return ![].some.call(x.children, function (c) { return c.tagName !== 'BR' && !/^inline/.test(getComputedStyle(c).display) && getComputedStyle(c).display !== 'none'; });
  }
  KL.run = function (root) {
    KL.busy = true;
    try { [].forEach.call((root || document).querySelectorAll('[lang="ko"], .mat2, .prompt2, .passage'), function (x) { if (x.offsetParent !== null && isBox(x)) KL.fit(x); }); } catch (e) { /* 줄바꿈은 덤 — 화면을 막지 않음 */ }
    if (KL.mo) KL.mo.takeRecords(); KL.busy = false;
  };
  var raf = 0; function soon() { if (raf || KL.busy) return; raf = requestAnimationFrame(function () { raf = 0; KL.run(); }); }
  function start() {
    KL.mo = new MutationObserver(soon); KL.mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'open'] });
    window.addEventListener('resize', soon);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { KL.fontOk = !KL.fontOk; soon(); });
    soon();
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
