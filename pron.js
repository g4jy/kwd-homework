/* pron.js — 표준 발음 보여 주기: "먹어요 → [머거요] 연음". 단어 카드·문장 답 공개 때 씀 (한국어의 5가지 어려움 중 '소리 바뀜').
 * 어절 안에서만 적용: ㅎ 탈락·격음화 → 구개음화 → 연음 → 받침 대표음 → 비음화 → 유음화 → 경음화 (+ 관형사형 ㄹ 뒤 거/것/게/수/지 된소리)
 * 결과: { text: '머거요', rules: ['연음'], sure: true } — 철자와 같으면 rules = []. sure = 확실한가(모르는 단어가 있거나, 단어 사이에서 소리가 더 바뀔 수 있으면 false → 단어 카드는 발음을 안 보임).
 * 12/25 은행의 낱말 카드 모두를 사전 발음과 견줌 = kwd-ops tests/test_pron_bank_1225.js. 셈으로 알 수 없는 낱말은 아래 KNOWN
 */
(function (root) {
  'use strict';
  var CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  var JUNG = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'];
  var JONG = ['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  // 겹받침: [남는 것, 뒤로 넘어가는 것]
  var SPLIT = { 'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'], 'ㄺ': ['ㄹ', 'ㄱ'], 'ㄻ': ['ㄹ', 'ㅁ'], 'ㄼ': ['ㄹ', 'ㅂ'], 'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ'] };
  var REP = { 'ㄲ': 'ㄱ', 'ㅋ': 'ㄱ', 'ㄳ': 'ㄱ', 'ㄺ': 'ㄱ', 'ㅅ': 'ㄷ', 'ㅆ': 'ㄷ', 'ㅈ': 'ㄷ', 'ㅊ': 'ㄷ', 'ㅌ': 'ㄷ', 'ㅎ': 'ㄷ',
    'ㅍ': 'ㅂ', 'ㅄ': 'ㅂ', 'ㄿ': 'ㅂ', 'ㄵ': 'ㄴ', 'ㄶ': 'ㄴ', 'ㄻ': 'ㅁ', 'ㄼ': 'ㄹ', 'ㄽ': 'ㄹ', 'ㄾ': 'ㄹ', 'ㅀ': 'ㄹ' };
  var ASP = { 'ㄱ': 'ㅋ', 'ㄷ': 'ㅌ', 'ㅈ': 'ㅊ', 'ㅂ': 'ㅍ' };
  var TENSE = { 'ㄱ': 'ㄲ', 'ㄷ': 'ㄸ', 'ㅂ': 'ㅃ', 'ㅅ': 'ㅆ', 'ㅈ': 'ㅉ' };
  var NASAL = { 'ㄱ': 'ㅇ', 'ㄷ': 'ㄴ', 'ㅂ': 'ㅁ' };

  function parse(word) {
    return Array.from(word).map(function (ch) {
      var n = ch.charCodeAt(0) - 0xAC00;
      if (n < 0 || n > 11171) return { raw: ch };
      return { c: CHO[Math.floor(n / 588)], v: JUNG[Math.floor((n % 588) / 28)], j: JONG[n % 28] };
    });
  }
  function build(syl) {
    return syl.map(function (s) { return s.raw !== undefined ? s.raw : String.fromCharCode(0xAC00 + CHO.indexOf(s.c) * 588 + JUNG.indexOf(s.v) * 28 + JONG.indexOf(s.j)); }).join('');
  }
  function word(w, rules, noTense) {
    var S = parse(w), i, a, b, add = function (r) { if (rules.indexOf(r) < 0) rules.push(r); };
    // 1) ㅎ 받침
    for (i = 0; i < S.length - 1; i++) {
      a = S[i]; b = S[i + 1];
      if (a.raw !== undefined || b.raw !== undefined) continue;
      var hj = a.j === 'ㅎ' ? '' : a.j === 'ㄶ' ? 'ㄴ' : a.j === 'ㅀ' ? 'ㄹ' : null;
      if (hj !== null) {
        if (b.c === 'ㅇ') { a.j = hj; add('ㅎ 탈락'); }
        else if (ASP[b.c]) { a.j = hj; b.c = ASP[b.c]; add('격음화'); }
        else if (b.c === 'ㅅ') { a.j = hj; if (!noTense) b.c = 'ㅆ'; add('경음화'); }
        else if (b.c === 'ㄴ' && hj === '') { a.j = 'ㄴ'; add('비음화'); }
      } else if (b.c === 'ㅎ' && a.j) {   // 받침 + ㅎ → 거센소리
        var keep = SPLIT[a.j] ? SPLIT[a.j][0] : '', last = SPLIT[a.j] ? SPLIT[a.j][1] : a.j;
        var base = REP[last] || last;
        if (ASP[base] || last === 'ㅅ' || last === 'ㅈ' || last === 'ㅊ') {
          var asp = ASP[base] || 'ㅌ', hi = b.v === 'ㅣ' || b.v === 'ㅕ' && (b.j === '' || b.j === 'ㅆ');   // 히·혀·혔 (맏형 [마텽]은 아님)
          if (last === 'ㅈ' && (keep || hi)) asp = 'ㅊ';   // 앉혀 → 안처, 맞혀 → 마처 (제12항). 낮하고 [나타고]
          else if (last === 'ㄷ' && hi) asp = 'ㅊ';   // 닫히다 → 다치다, 닫혀 → 다처 (제17항)
          a.j = keep; b.c = asp; add(asp === 'ㅊ' && last === 'ㄷ' ? '구개음화' : '격음화');
        }
      }
    }
    // 2) 구개음화: ㄷ·ㅌ + 이·여·였 (붙여 → 부처)
    for (i = 0; i < S.length - 1; i++) {
      a = S[i]; b = S[i + 1];
      if (a.raw !== undefined || b.raw !== undefined) continue;
      if (b.c === 'ㅇ' && (b.v === 'ㅣ' || b.v === 'ㅕ' && (b.j === '' || b.j === 'ㅆ')) && (a.j === 'ㄷ' || a.j === 'ㅌ' || a.j === 'ㄾ')) {
        b.c = a.j === 'ㄷ' ? 'ㅈ' : 'ㅊ'; a.j = a.j === 'ㄾ' ? 'ㄹ' : ''; add('구개음화');
      }
    }
    // 3) 연음: 받침 + 모음으로 시작하는 음절
    for (i = 0; i < S.length - 1; i++) {
      a = S[i]; b = S[i + 1];
      if (a.raw !== undefined || b.raw !== undefined) continue;
      if (b.c === 'ㅇ' && a.j && a.j !== 'ㅇ') {
        if (SPLIT[a.j]) { b.c = SPLIT[a.j][1]; a.j = SPLIT[a.j][0]; }
        else { b.c = a.j; a.j = ''; }
        add('연음');
      }
    }
    // 3-2) 겹받침 뒤의 된소리 (제10·11·25항): 넓다 [널따] · 밟다 [밥따] · 읽고 [일꼬] (이름씨 닭·흙·여덟은 아님)
    for (i = 0; i < S.length - 1; i++) {
      a = S[i]; b = S[i + 1];
      if (a.raw !== undefined || b.raw !== undefined || b.c === 'ㅇ') continue;
      var ch = w.charAt(i);
      if (a.j === 'ㄼ' && ch === '밟') a.j = 'ㅂ';
      else if ((a.j === 'ㄼ' && ch !== '덟' || a.j === 'ㄾ' || a.j === 'ㄵ') && TENSE[b.c]) { if (!noTense) b.c = TENSE[b.c]; add('경음화'); }
      else if (a.j === 'ㄺ' && b.c === 'ㄱ' && '닭흙칡삵슭'.indexOf(ch) < 0) { a.j = 'ㄹ'; if (!noTense) b.c = 'ㄲ'; add('경음화'); }
    }
    // 4) 받침 대표음 (뒤가 모음이 아닌 곳)
    for (i = 0; i < S.length; i++) { a = S[i]; if (a.raw === undefined && REP[a.j]) a.j = REP[a.j]; }
    // 5–7) 이어지는 자음
    for (i = 0; i < S.length - 1; i++) {
      a = S[i]; b = S[i + 1];
      if (a.raw !== undefined || b.raw !== undefined || !a.j) continue;
      if (b.c === 'ㄹ' && (a.j === 'ㅁ' || a.j === 'ㅇ')) { b.c = 'ㄴ'; add('비음화'); }
      else if (b.c === 'ㄹ' && NASAL[a.j]) { b.c = 'ㄴ'; a.j = NASAL[a.j]; add('비음화'); }
      if ((b.c === 'ㄴ' || b.c === 'ㅁ') && NASAL[a.j]) { a.j = NASAL[a.j]; add('비음화'); }
      else if (a.j === 'ㄴ' && b.c === 'ㄹ') { a.j = 'ㄹ'; add('유음화'); }
      else if (a.j === 'ㄹ' && b.c === 'ㄴ') { b.c = 'ㄹ'; add('유음화'); }
      else if (NASAL[a.j] && TENSE[b.c]) { if (!noTense) b.c = TENSE[b.c]; add('경음화'); }
    }
    // 8) 홀소리 (제5항): 가져 → 가저, 다쳐 → 다처 · 띄어 → 띠어, 희망 → 히망 (합의 [하븨]는 그대로)
    var ORG = parse(w);
    if (!noTense) S.forEach(function (x, i) {
      if (x.raw !== undefined) return;
      if (x.v === 'ㅕ' && (x.c === 'ㅈ' || x.c === 'ㅉ' || x.c === 'ㅊ')) { x.v = 'ㅓ'; add('ㅕ'); }
      else if (x.v === 'ㅢ' && x.c !== 'ㅇ' && ORG[i].c !== 'ㅇ') { x.v = 'ㅣ'; add('ㅢ'); }
    });
    return S;
  }
  /* 셈으로는 알 수 없는 낱말의 표준 발음 (국립국어원 사전). 낱말 카드에서는 이 표가 단어 앱 노트보다 먼저 */
  var KNOWN = { '전달자': '전달짜', '활성화': '활썽화', '자율성': '자율썽', '오랫동안': '오래똥안', '열대': '열때', '임계점': '임계쩜', '실재': '실째', '일단': '일딴', '태양열': '태양녈', '본격적': '본껵쩍', '밤낮없이': '밤나덥씨', '할당하다': '할땅하다', '상한가': '상한까', '탈세': '탈쎄', '감점': '감쩜', '간결성': '간결썽', '심기일전': '심기일쩐', '배점': '배쩜', '수준급': '수준끕', '종착역': '종창녁', '물고기': '물꼬기',
    // 여기부터는 단어 앱 노트의 발음이 사전과 다른 낱말
    '장인': '장인', '공약': '공약', '상여금': '상여금', '공익': '공익', '상인': '상인', '등장인물': '등장인물', '본점': '본점', '방역': '방역', '인증': '인증', '강약': '강약', '궁여지책': '궁여지책', '상여': '상여', '공예': '공예', '말씀하시다': '말씀하시다', '덧붙여': '덛뿌처', '어쩔 수 없이': '어쩔 쑤 업씨', '살지 말지': '살찌 말지',
    // 들리는 대로 적기로 한 외래어 (kwd-ops cloud/curriculum/PRON_RULES_1210.md 8절)
    '버스': '뻐쓰', '고속버스': '고속뻐쓰', '시내버스': '시내뻐쓰', '시외버스': '시외뻐쓰', '통근버스': '통근뻐쓰', '테니스': '테니쓰', '게임': '께임', '택시': '택씨', '뉴스': '뉴쓰', '사이즈': '싸이즈', '사이트': '싸이트', '달러': '딸러', '콘서트': '콘써트', '사우나': '싸우나' };
  /* 구 안의 단어 (12/25 채점 5의 5번): 단어 DB 의 사전 발음에서 kwd-ops tools/pron_words.py 가 뽑음. 손으로 고치지 않음.
     WORDS = 셈과 소리가 다른 단어(소리가 ''이면 갈려서 모름) · FINE = 사전에서 셈과 같은 것을 확인한 단어. 둘 다에 없고 소리가 갈릴 자리가 있으면 모르는 단어 = 그 구의 발음을 안 보임 */
  // PRON_WORDS_BEGIN
  var WORDS = { '가능성': '가능썽', '가점': '가쩜', '간접화법': '간저퐈뻡', '갈등': '갈뜽', '갈지': '갈찌', '개별적으로': '개별쩌그로', '결정': '결쩡', '결정된': '결쩡된', '기권표': '기꿘표', '길가': '', '남다': '남따', '넓적다리': '', '넘다': '넘따', '눈가': '', '다양성': '다양썽', '단점': '단쩜', '달성': '달썽', '동영상': '동녕상', '둔화세': '둔화쎄', '문과': '', '물가': '', '물질': '물찔', '발등': '발뜽', '발신함': '발씬함', '불감증': '불감쯩', '불이행': '불리행', '비빔밥': '비빔빱', '사원증': '사원쯩', '선별적': '선별쩍', '성과': '성꽈', '성과주의': '성꽈주의', '손익분기점': '소닉뿐기쩜', '시점': '시쩜', '신다': '신따', '실수': '실쑤', '실적치': '실쩍치', '실제': '실쩨', '실제로': '실쩨로', '싫증': '', '안건지': '안껀지', '안과': '', '어떠실지요': '어떠실찌요', '열두': '열뚜', '요점만': '요쩜만', '우려점': '우려쩜', '의사결정': '의사결쩡', '의사결정권': '의사결쩡꿘', '인사평가': '인사평까', '일자리': '일짜리', '일정': '일쩡', '자릿수': '자리쑤', '장점': '장쩜', '전자결재': '전자결째', '제시가': '제시까', '조건': '조껀', '직접화법': '직쩌퐈뻡', '초점': '초쩜', '출산': '출싼', '평가절하': '평까절하', '활동': '활똥', '횟수': '회쑤', '희망가': '히망까' };
  var FINE = '가감 가게 가격 가구 가방 가벼운 가슴 가시 가져가다 가져오다 가족 가지 가지다 가치 간단명료 간략 간접 감기 갔는데 개인적으로는 개인차 거기 거들다 거리 거절하다 걱정하지 건강 건강해지다 건방지다 건설업 결과 결론 결백 겸연쩍다 경과 경기 경우 경험 계속 계속해 계절 계획 고개 고생하셨습니다 고장 고향 공간 공격받다 공부 공부하다 공사 공식 공연 공원 공유한 공인 과거 과정 과제 과제를 관계 관련 관리 관리비 괜찮아 괜찮으시다면 교대 구속되다 구조 구체적으로 권리 규칙 그대로 그림 그만둔 근거 근거하다 근력 글 글씨 급여 기 기간 기계 기다리다 기대가 기대와 기록 기본 기분 기술 기억 기온 기준 기차 기회 길 김치 깊어지다 깨지다 꺼지다 꺾은선 꾸밈없다 끌어내다 끌어들이다 끌어올리다 끼니 나가다 나빠지다 나아지다 나중 난색 난이도 날씨 날짜 남기다 내던지다 내려가다 내용 노동자 노래 노래방 노사 노숙자 높이다 놓아주다 놓이다 누구 누그러지다 누명 누적 누적된 눈 눈치 눌러살다 느려지다 늘어지다 능수능란 늦잠 다르게 다물지 다섯 다시 다음 단계 단서 단어 단연 단연코 단위 단정하다 달 달라지다 달랐는데 달려들다 달력 담배 답장 대상 대안 대조 더러워지다 더불다 더워지다 던지다 덧붙이다 덮이다 도서관 도움 돈 돋우다 돌보다 돌아오는 돌아오다 동료 동작 두고 두드러지다 두절 둥글다 뒤집다 뒤집어쓰다 뒤집히다 뒤처지다 드나들다 들리십니까 들어 들어가 들어가다 들여오다 들이다 등 따뜻해지다 따지다 땀 떠들다 떨어뜨리다 뜨개질을 뜻 뜻이에요 라디오를 마감 마세요 마셔 마시다 마음 마지막 만 만나서 만들다 만연 만지다 많을수록 말 말끝 말지 말투 맛있는데 망가지다 맞아요 매달다 매듭 매주 맴돌다 머리 머지않다 머지않아 먹는데 먼저 먼지 멀거든요 멀잖아요 명예 모르겠습니다 모르겠어요 모여들다 목소리 목표 몰려들다 묘사 무너지다 무릎 무상 무슨 묶이다 문 문장 문제 물 물건 물고 물러서다 미끄러지다 미뤄지다 바느질 바람 바빠지다 바쁘거든요 바쁘게 바쁘신 바쁘잖아요 바쁠수록 박수 박차고 박탈감 밖 반가워요 반갑다 반복 반복되는 반열 받아들이다 발돋움 발음 발표 밤 밥 방 방금 방법 방식 방지 배 배경 배울수록 백분위 벌어지다 범위 변경 변화가 병들다 병원 보겠습니다 보고드립니다 보도 보이십니까 보장 보편적 부담 부러지다 부산 부서지다 분명하게 분실물 불 불고기 불구하고 불러들이다 불우 불편 붙이다 비 비교 비교하다 비난받다 비슷하다 비싸거든요 비용 비행기 빈부 빗나가다 빠지다 빨간 빨개지다 빨라지다 빨래 사견입니다만 사과하다 사라지다 사람 사료됩니다 사분위 사상 사생활 사슬 사실 사십 사십오 사용할수록 사정 사진 사회 산업 살 삼십 삼십오 삼아 상기 상기시키다 상대 상대적 상승 상태 상황 생각 생각하다 생각할수록 생기다 생활 석방되다 석연치 선물 선택 설명 설명서 세대 소리 소설 소정 속 손 수 수고하셨습니다 수수료 수업 수정하다 수지 수치 숙소 숙이다 순서 쉬워지다 스러지다 습관 시 시각 시간 시끄러워지다 시들다 시범 시설 시원해지다 시작 시작되다 시작하다 시작한 시절 시험 시험공부 신발 신세 신입 신청서 신청할지 실기 실내 실력 실업 실용 싫어 싫어해요 심사숙고 심야 십오 쌓여 쌓이다 쏟아 쓰러지다 아이 아직 안 안경 안전 알게 알겠습니다 알려지다 알수록 알아보다 앞 야단치다 야무지다 약 약속 약속했잖아요 약이다 어둡다 어려울수록 어려움 어려워지다 어이가 없는데 에둘러 여덟 여섯 여지 여행 역 역할 연 연결 연락 연락처 연락하다 연습 연습하다 연습하더니 연습할수록 연장 영상 영향 영화 예 예보 예상 예상한 예약 예전에는 오늘 오십 오십오 오전 오해 옷 완주 왔어요 외국 외국인 요즘 요즘에는 우산 우선순위 운동 운영 운전 원래 원인 월별 위급하다 위반 위치 유명해지다 유지하다 육아 윤리 은혜 음료 음식 음악 음주 의견 의심 의자 이거 이동 이루어지다 이름 이목 이번 이번에는 이사한 이상 이십 이십오 이야기 이야기하다 이어지다 이유 이해 익숙해지다 인공 인과 인력 인상 인원 일 일곱 일기 일리 일어나다 일용직 일인 읽을수록 잃어버리다 잃어버린 임금 입 입구 있는데 있다가 잊어버리다 자료 자리 자세하다 자신감 자전거 자주 자취 작업 잔인하다 잘되다 잘살다 잘생기다 잠 잠들다 잠시 장비 장소 재미있는데 재발 재생 저장하다 전 전달드릴게요 전략 전망 전수 전시 전원 전자 전해지다 전화 절반 절이다 점검 점심 점점 접수 정도 정리 정보 정해진 제공 제도 제시하다 제주도 조금 조금씩 조사 조심하다 조심해서 조용해지다 조절하다 조정 조정하다 졸업한 졸이다 좁혀지다 종결 종일 좋아 좋아하거든요 좋아해요 좋은데 좌석 죄송스럽지만 주말이잖아요 주셔서 주소 주장하다 준비 준비물 준비하다 줄 줄이다 중 중간 중앙선 중이다 중인 지갑 지금 지금은 지하철 직원 질문 짐 집 집단주의 집중 징검다리 쫓아내다 찜질방 차분한 찬반 참가 참고 참고하겠습니다 참여하다 창문 찾으십니까 책 책망 챙겨 챙기다 처음이거든요 첨부 청소하다 체증 최대 추가 추워지다 추측 출구 출근 출발 출발하다 충전하다 취소 친구 친구잖아요 친절하다 침대 침범 커지다 켜져 켜지다 크게 탄소 터지다 털어놓다 토요일이에요 통근 퇴근하겠습니다 퇴직자 틀리고 판단 팟캐스트를 편들다 편집하다 편해지다 평일 포기하는 포기하지 포문 포장하다 표 표본 표정이 표현 풍속 필요하거든요 필요하다 필요한 핑계 학교 학생이거든요 학생이잖아요 학생인데 학위 한국 한국어 한마디 한복 한쪽 합의 해결 해결하다 해수면 행간 행동 행정 헤어지다 현재 혼자 혼자서 화상 화자 확인 확인서 확인하다 확인한 확인할 확인했습니다 확정 확정된 환경 환불 환승 회사 회사원인데 회의 후 후생 후속 후일 훼손 휘둥그레지다 휴가 휴대전화를 휴식 휴일이거든요 휴직 흐트러지다 흔들다 흡연 희망퇴직 힘 힘들다';
  // PRON_WORDS_END
  Object.keys(WORDS).forEach(function (w) { if (WORDS[w] && !KNOWN[w]) KNOWN[w] = WORDS[w]; });   // 앱 노트보다 먼저
  var FINE_ = {}; FINE.split(' ').forEach(function (w) { FINE_[w] = 1; });
  var JOSA_V = /^(을|이|은|에|에서|에게|에게서|에는|에도|에서는|에서도|에게는|의|으로|으로는|으로도|으로의|으로부터|이나|이랑|이라도|를|는|로|로는|로도|로의|나|랑|와|만|만큼|마다|처럼|한테|한테서|까지|까지의|들|들이|들을|들은|들의|들과|들에게)$/, JOSA_C = /^(가|과|도|부터|보다|조차|대로|밖에|하고)$/;
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  /** 셈만으로 확실한 어절인가: 사전을 봐야 아는 자리(모음·ㄴㅁㅇㄹ 뒤의 ㄱㄷㅂㅅㅈ, 받침 뒤의 모음, ㄴ 뒤의 ㄹ)가 없음 */
  function clear(w) {
    var S = parse(w), i, a, b;
    for (i = 0; i < S.length; i++) {
      b = S[i]; a = S[i - 1]; if (b.raw !== undefined) return false; if (!a) continue;
      if (TENSE[b.c] && (!a.j || 'ㄴㅁㅇㄹㄻ'.indexOf(a.j) >= 0) && !(w[i] === '다' && i === w.length - 1 && (!a.j || a.j === 'ㄹ'))) return false;   // 가다, 팔다의 '다'는 늘 그대로
      if (b.c === 'ㅇ' && a.j && (a.j !== 'ㅇ' || 'ㅣㅑㅕㅛㅠㅖㅒ'.indexOf(b.v) >= 0)) return false;
      if (b.c === 'ㄹ' && a.j === 'ㄴ') return false;
    }
    return true;
  }
  /** 어절 w 가 아는 단어 h(소리 hs)로 시작할 때: 같은 글자까지는 단어의 소리, 그 뒤(조사, 바뀐 어미)는 셈 S. 마지막으로 같은 글자는 첫소리만(받침은 뒤 글자에 따라 달라짐) */
  function follow(h, hs, w, S) {
    var H = parse(hs), n = 0; if (H.length !== h.length || S.length !== w.length) return S;
    while (n < h.length && h[n] === w[n]) n++;
    return S.map(function (x, i) { return i < n - 1 || (i === n - 1 && n === w.length) ? H[i] : i === n - 1 && x.raw === undefined ? { c: H[i].c, v: x.v, j: x.j } : x; });
  }
  /** 어절 하나 → {S: 소리, sure: 사전이나 셈으로 확실한가, noun: 아는 이름씨 + 조사인가} */
  function look(w, S) {
    var t = has(KNOWN, w) ? KNOWN[w] : has(WORDS, w) ? WORDS[w] : null, k, h, r;
    if (t !== null) return { S: t ? follow(w, t, w, S) : S, sure: !!t };
    if (FINE_[w]) return { S: S, sure: true };
    for (k = w.length - 1; k > 0; k--) {
      h = w.slice(0, k); r = w.slice(k); if (!JOSA_V.test(r) && !JOSA_C.test(r)) continue;
      t = has(KNOWN, h) ? KNOWN[h] : has(WORDS, h) ? WORDS[h] : null;
      if (t !== null) return { S: t ? follow(h, t, w, S) : S, sure: !!t, noun: true };
      if (FINE_[h] || (JOSA_V.test(r) && clear(h))) return { S: S, sure: true, noun: !!FINE_[h] };   // 남은(남다)도 '남 + 은'으로 보이므로 아는 단어일 때만 이름씨
    }
    return { S: S, sure: clear(w) };
  }
  var DET = /^(한|두|세|네|몇|여러|이|그|저|제|내|우리|새|첫|다른|어느|무슨|모든|매|안|못|더|다|또|좀)$|[은는운던한된른런의]$/, ONE = /^(수|주|달|밤|밥|길|집|방|병|값|줄|불|국|돈|술|점|죄|법|권|과|증)(가|이|를|을|는|은|도|에|의|와|과|만|로|으로)?$/;
  /** 단어 사이에서 소리가 더 바뀔 수 있는 자리면 false (못 해요 [모태요], 한 일 [한닐], 갈 곳 [갈꼳], 다음 주 [다음쭈], 일 년 [일련]). noun = 앞말이 이름씨 + 조사 */
  function sureGap(p, S, q, last, noun) {
    var e = S[S.length - 1]; if (!e || e.raw !== undefined) return true;
    if (e.j && NASAL[e.j]) return false;   // 받침 소리 ㄱㄷㅂ 뒤
    if (ONE.test(q) && !noun && !DET.test(p)) return false;   // 이름씨 + 한 글자 이름씨 (사람 수 [사람쑤])
    if (!e.j) return true;
    if (/[을를은는]$/.test(p) && !(/을$/.test(p) && !last) && (noun || !/[은는]$/.test(p))) return true;   // 조사 (먹을 것처럼 뒤에 말이 더 있는 '을'은 모름)
    var f = parse(q.charAt(0))[0] || {}, c = f.c;
    if (c === 'ㅇ' && 'ㅣㅑㅕㅛㅠㅖㅒ'.indexOf(f.v) >= 0) return false;   // ㄴ 소리가 생길 수 있음 (한 일 [한닐], 창문 옆 [창문녑])
    return !(e.j === 'ㄹ' && (TENSE[c] || c === 'ㄴ') || c === 'ㄹ');
  }
  /** 문장(띄어쓰기 유지) → {text, rules, sure}. k, ks = 같은 말의 다른 꼴과 그 소리(기본형. 확인하다 → 확인해요): 마지막 어절은 그 소리를 따라감 */
  function pron(text, k0, ks) {
    var rules = [], parts = String(text || '').split(/(\s+)/), out = [], sure = true, kp = String(k0 || '').split(' '), sp = String(ks || '').split(' '), lk;
    if (!ks || k0.length !== ks.length || kp.length !== sp.length || kp.length * 2 - 1 !== parts.length) kp = null;
    for (var k = 0; k < parts.length; k++) {
      var p = parts[k];
      if (!p || /^\s+$/.test(p)) { out.push(p); continue; }
      var S = word(p, rules), nx = parts[k + 2] || '', e1, e2, tail = p.match(/[.,?!]*$/)[0], q = tail ? p.slice(0, -tail.length) : p;
      // 어미의 ㄹ 뒤 된소리 (제27항): 할수록 → 할쑤록, 할게요 → 할께요, 할지 → 할찌 (알지, 길게처럼 줄기의 ㄹ 은 아님)
      if (S.length > 1 && (e1 = q.match(/(수록)$|(게요)$|[을할될일볼올](지|지요|지도|지는|지라도|지언정|걸요?|게)$/)) && (e2 = q.length - (e1[1] || e1[2] || e1[3]).length) > 0 && S[e2 - 1].j === 'ㄹ' && TENSE[S[e2].c]) { S[e2].c = TENSE[S[e2].c]; if (rules.indexOf('경음화') < 0) rules.push('경음화'); }
      if (kp && k + 1 === parts.length) lk = { S: follow(kp[kp.length - 1], sp[sp.length - 1], q, S.slice(0, q.length)), sure: true };
      else lk = look(q, S.slice(0, q.length));
      if (!lk.sure) sure = false;
      if (rules.indexOf('사전') < 0 && build(lk.S) !== build(S.slice(0, q.length))) rules.push('사전');
      S = lk.S.concat(S.slice(q.length)); e1 = S[S.length - 1]; e2 = S[S.length - 2];
      // 풀이말 줄기 ㄴ·ㅁ 뒤의 -고·-지·-게 (제24항): 신고 있어요 → 신꼬, 참지 않아요 → 참찌
      if (e2 && e2.raw === undefined && (e2.j === 'ㄴ' || e2.j === 'ㅁ') && (/고$/.test(p) && /^(있|싶|계)/.test(nx) || /지$/.test(p) && /^(않|못|말|마)/.test(nx) || /게$/.test(p) && /^(되|돼|됐)/.test(nx)) && TENSE[e1.c]) { e1.c = TENSE[e1.c]; if (rules.indexOf('경음화') < 0) rules.push('경음화'); }
      // 관형사형 ㄹ 뒤의 매인이름씨만 된소리: 갈 거예요 → 갈 꺼예요, 할 수 있어요 → 할 쑤 이써요 (비용을 줄여요 · 약속을 지켜요는 아님)
      var nxt = parts[k + 2];
      if (nxt && S.length && S[S.length - 1].j === 'ㄹ' && /^(거|거야|거예요|거죠|거니까|거라고|거라서|거고|거면|거지요?|거였.{1,3}|거잖아요?|건데요?|건가요?|건지|겁니다|겁니까|것.{0,3}|게|게요|수|수가|수도|수는|수밖에|지|지도|데|데가|데도|줄|줄은|줄도|듯|듯이|듯한|듯하다|듯해요)[.,?!]*$/.test(nxt)) {
        var first = nxt.charCodeAt(0) - 0xAC00, c = CHO[Math.floor(first / 588)];
        if (TENSE[c]) { parts[k + 2] = String.fromCharCode(nxt.charCodeAt(0) + (CHO.indexOf(TENSE[c]) - CHO.indexOf(c)) * 588) + nxt.slice(1); if (rules.indexOf('경음화') < 0) rules.push('경음화'); }
      } else if (nxt && !sureGap(p, S, nxt, k + 3 >= parts.length, lk.noun)) sure = false;
      out.push(build(S));
    }
    var t = out.join('');
    return { text: t, rules: t === text ? [] : rules, sure: sure };
  }
  /* T146k 로마자(국어의 로마자 표기법): 소리 바뀜은 따르고 된소리는 표기하지 않음 — 읽다 → ikda, 학생 → haksaeng, 먹어요 → meogeoyo */
  var RC = { 'ㄱ': 'g', 'ㄲ': 'kk', 'ㄴ': 'n', 'ㄷ': 'd', 'ㄸ': 'tt', 'ㄹ': 'r', 'ㅁ': 'm', 'ㅂ': 'b', 'ㅃ': 'pp', 'ㅅ': 's', 'ㅆ': 'ss', 'ㅇ': '', 'ㅈ': 'j', 'ㅉ': 'jj', 'ㅊ': 'ch', 'ㅋ': 'k', 'ㅌ': 't', 'ㅍ': 'p', 'ㅎ': 'h' };
  var RV = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  var RF = { 'ㄱ': 'k', 'ㄴ': 'n', 'ㄷ': 't', 'ㄹ': 'l', 'ㅁ': 'm', 'ㅂ': 'p', 'ㅇ': 'ng' };
  function roman(text) {
    var parts = String(text || '').split(/(\s+)/), out = [];
    parts.forEach(function (p) {
      if (!p || /^\s+$/.test(p)) { out.push(p); return; }
      var S = word(p, [], true), r = '';
      S.forEach(function (x, i) {
        if (x.raw !== undefined) { r += x.raw; return; }
        var prev = S[i - 1], c = RC[x.c];
        if (x.c === 'ㄹ' && prev && prev.j === 'ㄹ') c = 'l';
        r += c + RV[JUNG.indexOf(x.v)] + (x.j ? (RF[REP[x.j] || x.j] || RF[(SPLIT[x.j] || [x.j])[0]] || '') : '');
      });
      out.push(r);
    });
    return out.join('');
  }
  /* T146k 발음 규칙 한 줄 = 플래시카드 앱 scripts/pron_rules.py RULES 와 같은 글(ko, en, 예). 앱 노트의 pron_why.rules id 를 그대로 씀 */
  var RULES = {
    liaison: ['받침이 뒤의 빈 ㅇ 자리로 넘어가요.', 'A final consonant moves over to the next syllable when it starts with the silent ㅇ.', '먹어요 → [머거요]'],
    liaison2: ['겹받침은 하나만 남고 하나는 뒤로 넘어가요.', 'Of a double final consonant, one stays and one moves to the next syllable.', '읽어요 → [일거요]'],
    tense: ['받침 ㄱ·ㄷ·ㅂ 뒤에서 ㄱ ㄷ ㅂ ㅅ ㅈ는 된소리(ㄲ ㄸ ㅃ ㅆ ㅉ)가 돼요.', 'After a final ㄱ, ㄷ or ㅂ sound, ㄱ ㄷ ㅂ ㅅ ㅈ become tense (ㄲ ㄸ ㅃ ㅆ ㅉ).', '학생 → [학쌩]'],
    tense2: ['이 단어에서는 ㄴ·ㅁ·ㄹ 받침 뒤인데도 된소리로 읽어요. (단어마다 달라서 외워요)', 'In this word the consonant is tense even after ㄴ, ㅁ or ㄹ — it depends on the word, so just remember it.', '신발장 → [신발짱]'],
    nasal: ['ㄴ·ㅁ 앞에서 ㄱ은 ㅇ, ㄷ은 ㄴ, ㅂ은 ㅁ으로 소리 나요.', 'Before ㄴ or ㅁ, a final ㄱ sounds like ㅇ, ㄷ like ㄴ, and ㅂ like ㅁ.', '감사합니다 → [감사함니다]'],
    nasal_l: ['ㅁ·ㅇ 받침 뒤의 ㄹ은 ㄴ으로 소리 나요.', 'After a final ㅁ or ㅇ, ㄹ sounds like ㄴ.', '정류장 → [정뉴장]'],
    nasal_l2: ['ㄱ·ㅂ 받침과 ㄹ이 만나면 둘 다 바뀌어요: 받침은 ㅇ·ㅁ, ㄹ은 ㄴ.', 'When a final ㄱ or ㅂ meets ㄹ, both change: the final becomes ㅇ or ㅁ and the ㄹ becomes ㄴ.', '목록 → [몽녹]'],
    liquid: ['ㄴ은 ㄹ 옆에서 ㄹ로 소리 나요.', 'ㄴ next to ㄹ sounds like ㄹ.', '연락 → [열락]'],
    h_drop: ['ㅎ은 모음 앞에서 소리가 없어요.', 'ㅎ is silent before a vowel.', '좋아요 → [조아요]'],
    asp: ['ㅎ과 ㄱ·ㄷ·ㅂ·ㅈ가 만나면 ㅋ·ㅌ·ㅍ·ㅊ 하나로 합쳐져요.', 'ㅎ next to ㄱ, ㄷ, ㅂ or ㅈ merges into one sound: ㅋ, ㅌ, ㅍ or ㅊ.', '축하 → [추카]'],
    final: ['받침에서는 ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ이 모두 ㄷ, ㅋ ㄲ은 ㄱ, ㅍ은 ㅂ으로 소리 나요.', 'At the end of a syllable ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ all sound like ㄷ, ㅋ and ㄲ like ㄱ, and ㅍ like ㅂ.', '옷 → [옫]'],
    final2: ['겹받침은 소리가 하나만 나요.', 'Only one of a double final consonant is pronounced.', '여덟 → [여덜]'],
    palatal: ["받침 ㄷ·ㅌ 뒤에 '이'가 오면 지·치로 소리 나요.", 'A final ㄷ or ㅌ followed by 이 sounds like 지 or 치.', '같이 → [가치]'],
    n_add: ['받침 뒤에 이·야·여·요·유가 오면 ㄴ 소리가 생겨요.', 'After a final consonant, 이 야 여 요 유 get an added ㄴ sound.', '한여름 → [한녀름]'],
    saisiot: ['이 ㅅ(사이시옷)은 소리가 없고, 뒤의 자음을 된소리로 만들어요.', 'This ㅅ (사이시옷) is silent itself; it makes the next consonant tense.', '바닷가 → [바다까]'],
    oe: ['ㅚ는 요즘 [ㅞ]처럼 소리 내요. 둘 다 맞아요.', 'ㅚ is usually pronounced like ㅞ today; both are accepted.', '퇴근 → [퉤근]'],
    jyeo: ['ㅈ·ㅉ·ㅊ 뒤의 ㅕ는 ㅓ로 소리 나요.', 'After ㅈ, ㅉ or ㅊ, ㅕ sounds like ㅓ.', '가져요 → [가저요]'],
    n_add_l: ['받침 ㄹ 뒤에 이·야·여·요·유가 오면 ㄴ 소리가 생기고, 그 ㄴ은 ㄹ로 바뀌어요.', 'After a final ㄹ, 이 야 여 요 유 get an added ㄴ, which then turns into ㄹ.', '지하철역 → [지하철력]'],
    ui: ["ㅢ는 자음 뒤에서 ㅣ로, 조사 '의'는 ㅔ로 소리 나요.", "ㅢ sounds like ㅣ after a consonant; the particle 의 sounds like ㅔ.", '희망 → [히망]'],
    other: ['이 단어는 소리가 조금 달라요. 들리는 대로 외워요.', 'This word simply sounds a bit different from its spelling — learn it by ear.', '']
  };
  /* 이 파일의 규칙 이름 → 앱 규칙 id (앱 노트가 없을 때) */
  var RID = { '사전': 'other', '연음': 'liaison', '경음화': 'tense', '비음화': 'nasal', '유음화': 'liquid', 'ㅎ 탈락': 'h_drop', '격음화': 'asp', '구개음화': 'palatal', 'ㅕ': 'jyeo', 'ㅢ': 'ui' };
  /* T146zv 글자 ↔ 소리 비교로 바뀌는 자모 목록(앱 노트 wc 와 같은 꼴 [음절, 'c'|'v'|'f', 'auto', 받침이 넘어가는 음절 또는 -1]).
     앱 노트에 wc 가 없는 카드(관리비 등)도 '왜?' 움직임이 돌게. 받침이 뒤의 ㅇ·ㅎ 자리로 넘어가면 이동, 아니면 그 자리에서 바뀜 */
  function changes(ko, pr) {
    var A = parse(String(ko || '')), B = parse(String(pr || '')), out = [], into = {};
    if (A.length !== B.length) return out;
    for (var i = 0; i < A.length; i++) {
      var a = A[i], b = B[i];
      if (a.raw !== undefined || b.raw !== undefined) continue;
      if (a.c !== b.c && !(into[i] && into[i] === b.c)) out.push([i, 'c', 'auto', -1]);
      if (a.v !== b.v) out.push([i, 'v', 'auto', -1]);
      if (a.j !== b.j) {
        var n = A[i + 1], m = B[i + 1], to = -1;
        if (n && m && n.raw === undefined && m.raw === undefined && (n.c === 'ㅇ' || n.c === 'ㅎ') && m.c !== n.c && m.c !== 'ㅇ') {
          to = i + 1; var mv = SPLIT[a.j] ? SPLIT[a.j][1] : a.j; into[i + 1] = n.c === 'ㅇ' ? m.c : (mv === m.c ? m.c : null);
        }
        out.push([i, 'f', 'auto', to]);
      }
    }
    return out;
  }
  root.Pron = { pron: pron, KNOWN: KNOWN, roman: roman, RULES: RULES, changes: changes, ruleId: function (k) { return RULES[k] ? k : RID[k] || null; } };
})(typeof window !== 'undefined' ? window : globalThis);
