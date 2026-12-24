/* config.js — 바꿀 곳은 여기뿐. 비밀은 넣지 않습니다 (선생님 키·VAPID 개인 키는 여기 없음).
 * APPS_SCRIPT_URL: Apps Script 웹 앱 주소 (SETUP.md) · VAPID_PUBLIC_KEY: 앱 푸시 공개 키 (공개해도 됨, notify/SETUP 참고)
 */
window.HW_CONFIG = {
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbzfasitMV64GEhj65A-YSm7sgs6STki7-Gwi2cqMn7Jml8aEHpFPlSLaUVGItjMSG8n/exec',
  VAPID_PUBLIC_KEY: 'BI_Xq9a7Y8VPf-5xkwpl24SUR4h6KWYLLLvTy0sS4Tpx50oDmyXBkK6tuaXTbTBpAhKikER3jzj5wmVtAaxQDFM',
  // 11/23b 학생 snapshot 파일 주소(끝에 / 까지, 예 'https://…/snap/'). 비우면 이 층이 꺼짐 = speed-1123 그대로 (RELEASE_1123b.md)
  SNAP_URL: 'snap/',
  // 12/24 지금 앱의 작은 것 셋(small3.js) 스위치: 'fixed,short' 가운데 켤 것(fixed = 어제 고친 말, short = 쉬다 온 날의 짧은 한 벌). 빈칸 = 꺼짐. SMALL3_SKIP = 빼는 학생(번호를 섞은 값, KWD_S3._mix)
  SMALL3: 'fixed,short',
  SMALL3_SKIP: ['lrghep', 'vtcjem'],
  // 12/24 화면 줄인 판(clean.js·clean.css): 안내 글 없음, 방법 그림 단추, 모르겠어요, 보냄 팝업, 뜻 덩어리 줄바꿈, 우리 글꼴. '' = 옛 화면 그대로
  CLEAN: '1',
  get API_URL() { return this.APPS_SCRIPT_URL; },
  // T140f 단어 카드 앱(kwd-app)은 이 파일에서 script.google.com 주소만 찾는다 → Apps Script 거울(@37)이 Supabase 로 넘김. 앱이 위 주소를 읽게 되면 지움
  APP_WORDS: { APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbzfasitMV64GEhj65A-YSm7sgs6STki7-Gwi2cqMn7Jml8aEHpFPlSLaUVGItjMSG8n/exec' }
};
