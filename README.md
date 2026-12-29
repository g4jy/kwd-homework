# KWD 숙제

학생 화면 `student.html` · 선생님 화면 `teacher.html`.
데이터는 선생님 서버(Apps Script·시트)에만 있습니다. 이 저장소에는 학생 정보·비밀이 없습니다.

`snap/` 폴더: 학생 화면을 빨리 열기 위한 암호 파일입니다. 파일마다 그 학생의 개인 링크로만 풀리고, 이름으로는 누구 것인지 알 수 없습니다.

## 내보내기 (배포)

화면 코드의 주석과 빈칸은 학생 기기까지 갈 필요가 없습니다. `.github/workflows/pages.yml` 이 main 에 올라온 것을 내보낼 때
`tools/build-site.mjs` 로 주석·빈칸만 빼서 올립니다(받는 양 약 3분의 1 줄어듦). 저장소의 파일은 주석이 있는 그대로이고, 고치는 곳도 전과 같습니다.

- 켜기(한 번): Settings → Pages → Build and deployment → Source 를 **GitHub Actions** 로. 그 전에는 워크플로가 만들어 보기만 하고 전처럼 main 가지가 그대로 나갑니다.
- 되돌리기: 같은 곳에서 Source 를 **Deploy from a branch**(main, / root) 로.
- 빼는 파일: 맨 위 폴더의 `.js`·`.css`. `sw.js`·`sw-teacher.js`·`config.js`·HTML·자료 파일은 바이트 그대로 나갑니다.
- 뺀 뒤 원본과 같은 프로그램인지 매번 대조합니다(JS: 문법 나무가 같음, 줄 번호도 같음 · CSS: 빈칸·주석을 뺀 글이 같음). 다르면 그 파일은 원본 그대로 나갑니다.
- 화면 파일을 고쳤을 때 판 번호(`?v=`)와 서비스 워커 판 이름을 올리는 것은 전과 같습니다.
- 손으로 만들어 보기: `cd tools && npm ci && cd .. && node tools/build-site.mjs _site --check` · 확인: `node tests/built-site.mjs`
