# 이어서 하기 (2026-12-25)

합치는 브랜치 `claude/project-thread-qh347d`(사용자 PC). `main`은 예전 역사 앱 그대로이고, 올리면 바로 공개되니 승인 뒤에만. 왜 이렇게 했는지는 `DECISIONS.md`, 자리별 근거와 어림은 각 파일 머리말 주석.
## 지금
- 인문 8동, 자연 30동. 걷기·달리기·점프·날기, 길찾기, 코스, 찾기, 낮/밤, 사계절, 시간여행. 새 판이 나오면 "새 지도 열기" 단추(`ui/fresh.ts`, 보던 자리로 돌아옴)
- 나무는 세 단계(`trees.ts`: 115m 안 자세히, 240m 안 중간, 그 밖은 덩어리). 날 때도 똑같이 적용, 바닥 그림은 높이에 따라 넓게(`engine.ts`의 `refine`)
- 2026-12-25 사용자가 사진으로 짚은 곳. 인문 여섯 곳(종합관 앞 돌계단·양옆·올라가는 계단, 학생회관 일대, 학생회관·도서관·국제관 사이, 학생회관과 국제관 사이 길)은 고침. 나머지(인문 도서관 뒤쪽 길, 생활관 옆·뒤, MCC 가운데 계단, 정문 앞 횡단보도와 자연 다섯 곳)는 다른 두 스레드의 브랜치 `claude/project-thread-w2y7na`, `claude/project-thread-pez706`으로 들어옴. 그쪽은 측량 땅이 없으니 인문 높이는 여기서 다시 본다
## 이 PC에서 합치고 시험하고 반영하기
1. 두 브랜치를 이름으로 fetch. 합치기 전에 `git log -p HEAD..origin/<브랜치> -- . ':!src/map/data' ':!*.json'`에서 `panoid|pano_id|map.kakao|photo-section`이 0줄이고 그림 파일이 없는지 본다. 있으면 올리기 전에 사용자에게 알린다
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
- 거리뷰가 알려 주는 카메라 자리는 2m쯤 어긋난다. 찍은 해가 다르면 최근 거리뷰를 따른다
## 아직 어림인 것
- 인문: 종합관 계단 중간 참 자리(영상, 50cm 안팎), 종합관 서쪽 끝과 북쪽 벽 서쪽 절반, 국제관 옥상 높이와 북쪽 벽, 도서관 큰길 쪽 층 높이(1m), 큰길 건너 상가의 높이·뒷벽·간판, 축대 위 집들과 주택가 빈 땅(`infill.py`), 나무와 떨기 자리 대부분
- 자연: 층수 모르는 건물 10동(`guess`), 명승관·학군단 뒷면, 3동·31동 북쪽, 창조예술관 뒤 언덕, 계단 칸수 여럿, 버스 주차장 북쪽 넓이. 잰 곳 밖의 땅은 자료 그대로
- 못 본 것: 실제 휴대폰, Safari, Firefox
## 다음 후보
- 도서관 건너 큰길 북쪽 가게 줄(보도 폭 4m쯤 모자람), 도서관 1층 북쪽 안쪽
- 공개 배포: 측량 땅 문제를 푼 뒤 PR → `main`(승인 필요)
