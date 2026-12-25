# 이어서 하기 (2026-12-25)

합치는 브랜치 `claude/project-thread-qh347d`(사용자 PC). `main`은 예전 역사 앱 그대로이고, 올리면 바로 공개되니 승인 뒤에만. 왜 이렇게 했는지는 `DECISIONS.md`, 자리별 근거와 어림은 각 파일 머리말 주석.
## 지금
- 인문 8동, 자연 30동. 걷기·달리기·점프·날기, 길찾기, 코스, 찾기, 낮/밤, 사계절, 시간여행. 새 판이 나오면 "새 지도 열기" 단추(`ui/fresh.ts`, 보던 자리로 돌아옴)
- 나무는 세 단계(`trees.ts`: 115m 안 자세히, 240m 안 중간, 그 밖은 덩어리). 날 때도 똑같이 적용, 바닥 그림은 높이에 따라 넓게(`engine.ts`의 `refine`)
- 2026-12-25 사용자가 사진으로 짚은 인문 열 곳과 자연 다섯 곳은 모두 고쳐서 합침(브랜치 `w2y7na` 5dbfe8a, `pez706` cf054d7, `qtvj4u` 5bfc643까지, 앞머리는 `claude/project-thread-`). 사용자가 다시 보고 말한 것부터 이어서 한다
- 휴대폰 화면: 세로 `tall`, 눕힘 `low` 두 꼴(조건은 `ui/phone.ts`와 `styles.css` 끝의 두 묶음에 똑같이). 오른쪽 단추는 `더 보기`에 접힘, 걷는 동안 아래 메뉴 숨김, 뒤로 가기는 열린 것부터 닫음, 두 번 누르기는 `controls.ts`가 직접 셈. 새 단추를 넣으면 `tests/map.spec.ts`의 `휴대폰 …` 시험이 가림과 잘림을 잡는다. 접힌 단추를 누르는 시험은 `tool()`을 쓴다
## 이 PC에서 합치고 시험하고 반영하기
1. 합칠 브랜치를 이름으로 fetch. 합치기 전에 `git log -p HEAD..origin/<브랜치> -- . ':!src/map/data' ':!*.json'`에서 `panoid|pano_id|map.kakao|photo-section`이 0줄이고 그림 파일이 없는지 본다. 있으면 올리기 전에 사용자에게 알린다
2. `git merge --no-edit`, 이 문서는 손으로 합침, `npx tsc --noEmit -p .`
3. 맡은 파일만 커밋한 뒤 `bash .preview/release.sh`(10분쯤, 백그라운드). 시험·계단 오르기·인문 길 72개·자연 정문 길·속도를 돌리고, 모두 통과해야 반영(`바꿈`)하고 푸시한다. 도는 동안 `src/`를 고치지 않는다(작업 폴더로 빌드함)
4. 사용자가 보는 지도: http://localhost:5173/MJUTime/ (`.preview/live`). 켜는 법 `npx vite preview --outDir .preview/live --host 127.0.0.1 --port 5173 --strictPort`(백그라운드). 켠 세션이 끝나면 같이 꺼질 수 있으니 먼저 열리는지 보고, 안 열리면 다시 켠다. `.preview/live`는 `publish.sh`로만 바꾼다
5. 작업용 서버: `npx vite --config .preview/pc.config.ts --host 127.0.0.1 --port 5174 --strictPort`. 끝나면 끈다. `node .preview/open.mjs stop`은 화면 찍는 브라우저를 끈다
## PC 밖으로 나가면 안 되는 것
- 측량 등고선으로 만든 인문 땅: `.preview/local/topo/human.json`(sha1 `e9537e881e11`), `.preview/local/human-topo.json`, `.preview/live`. 국외 반출 확인 전에는 커밋·푸시·전송 금지. `pc.config.ts`가 5174와 5173에만 끼운다. 저장소의 인문 땅은 위성 자료(측량점과 평균 5.6m 차이, PC용은 0.7m)이고 `check`는 이것으로 돈다. 공개 배포 전에 풀어야 할 문제
- 거리뷰·항공사진·유튜브·학교 사진은 보기만. 그림, 자리 번호, 여는 스크립트를 커밋하지 않는다(`.preview/`는 git이 무시)
## 도구 (`.preview/`, 5174가 켜져 있어야 함)
- `look.mjs 이름:h:w:x,z,yaw,pitch …`(걷는 눈, yaw 0 북, + 서쪽) / `이름:h:x,z,거리,방향,각`. 여러 자리를 한 번에 찍고 `python .preview/join.py 2 900 이름들` → `shots/join.jpg` 한 장만 본다
- `pair.mjs 이름:h:x,z,방위각`: 왼쪽 거리뷰, 오른쪽 우리 지도(`CACHE=1`이면 거리뷰 재사용)
- `fly.mjs`(날 때 화면과 멈칫거림), `go.mjs h x0,z0,x1,z1`(걸어 보기), `hy.mjs h x0,z0,x1,z1 간격`(땅 높이), `rings.mjs`·`hedge2.mjs h x,z,r`(둘레 모양·떨기), `ed.py`(줄바꿈을 지키는 고치기)
- 인문 영상: 유튜브 05KWkcsJ4Wg(2025년), CkrnYH8wEFE(2023년), eMux2jfogJY(겨울)
## 함정
- 땅이 바닥이나 계단을 뚫으면 그 자리에 `deck`이 없는 것. `deck` 아래 땅은 저절로 내려간다. 넓은 곳은 `works.ts`의 `PADS`(뒤의 것이 앞의 것을 덮음, 벽 뒤 2.4m까지)
- 땅 일부만 고칠 때는 `ground.around`. 계단은 `works.ts`의 `STAIRS`, 중간 참은 `rest`
- `campus.ts`, `nature/index.ts`, 함께 쓰는 `engine`·`world`·`trees`는 꼭 필요할 때만, 다른 스레드에 알리고 고친다. 자연 파일은 자연 스레드 몫
- 건물 모양을 바꾸면 `doors.ts`(문)와 `nature/outline.ts`(윤곽)도 같이. 못 오르는 계단은 `tests/map.spec.ts`의 `KNOWN`
- 길 끝은 보도나 다른 길에 닿게(`nature/myeongwon.ts`의 `WAYS`), 보도 바닥은 찻길 턱까지(`curb.ts`). 실행 중 받는 파일은 `horse.bin` 하나
- 거리뷰가 알려 주는 카메라 자리는 2m쯤 어긋난다. 찍은 해가 다르면 최근 거리뷰를 따른다
## 아직 어림인 것
- 인문: 종합관 계단 중간 참 자리(영상, 50cm 안팎), 종합관 서쪽 끝과 북쪽 벽 서쪽 절반, 국제관 옥상 높이와 북쪽 벽, 도서관 큰길 쪽 층 높이(1m), 큰길 건너 상가의 높이·뒷벽·간판, 축대 위 집들과 주택가 빈 땅(`infill.py`), 생활관 뒷문 북쪽 집의 창과 문, 자전거 지붕 높이, MCC 가운데 계단 참 길이(1.8m), 나무와 떨기 자리 대부분
- 자연: 층수 모르는 건물 10동(`guess`), 명승관·학군단 뒷면, 3동·31동 북쪽, 창조예술관 뒤 언덕과 정류장 옆 돌마당 높이, 백마상 왼쪽 옆구리와 공 뒷면(`horse.ts`, 조각은 `scripts/map/horse.py`가 만듦), 체육관 남쪽 모서리 계단(323, -36)의 처마 밑 아래쪽 절반과 문, 채플관 큰 계단 옆 비탈의 나무 자리, 1·5공학관 정문(`steps.ts`) 앞 계단 세 묶음의 간격, 명원 남쪽 디딤돌 간격, 방목기념관 뒤 오솔길 굽이와 앞 담 높이, 계단 칸수 여럿. 잰 곳 밖의 땅은 자료 그대로
- 못 본 것: 실제 휴대폰(노치 여백, iOS 두 번 누르기, 글자판이 뜬 목록, 속도와 발열), Safari, Firefox. 클라우드에서는 점프·날기 시험이 화면이 느려 떨어질 수 있다(`deviceScaleFactor`를 .25로 낮추면 통과)
## 다음 후보
- 인문: 생활관 동쪽 돌계단(-280, 211) 맨 아래 두 칸에 땅이 몇 cm 덮임, 도서관 건너 큰길 북쪽 가게 줄(보도 폭 4m쯤 모자람), 도서관 1층 북쪽 안쪽
- 자연: 생활관 일대는 두 번째로 안 봄(제5공학관·채플관·체육관 남쪽은 봄). 약한 곳: 1공학관 서쪽 주차장 바닥의 잔디 블록 무늬가 없음, 채플관 앞 버스 석 대 중 한 대뿐
- 공개 배포: 측량 땅 문제를 푼 뒤 PR → `main`(승인 필요)
