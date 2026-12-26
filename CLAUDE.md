# MJUTime — 명지대 3D 지도

설명·보고는 한국어. 목표: 온라인 명지대 캠퍼스 탐방(3D 지도). 메뉴는 지도·길찾기·걷기만. 역사 화면은 서비스에서 뺌.

## 시작할 때
`docs/HANDOFF.md`만 읽고 시작. 나머지는 필요할 때 해당 부분만.

| 하려는 일 | 볼 곳 |
| --- | --- |
| 건물 이름·층수·시설 | `src/map/campus.ts` |
| 강의실 번호 읽기 | `src/map/rooms.ts` |
| 가게·시간·TMI | `src/map/info.ts` (근거 `docs/PLACE-SOURCES.md`) |
| 명소(건물 아닌 곳) 이름·자리 | `src/map/spots.ts`, `campus.ts`의 `spots` |
| 건물 모양 | `src/map/buildings.ts`, 도서관·MCC는 `landmarks.ts`(MCC 겉벽 `mcc.ts`), 벽과 창은 `skin.ts` |
| 둘레 집 옥상 | `src/map/rooftops.ts` |
| 땅 그림·하늘·나무 | `src/map/paint.ts`, `sky.ts`, `trees.ts` |
| 상가 가게 앞면·간판 | `src/map/shops.ts`(큰길 건너), `arcade.ts`(MCC관 1층), `ipark.ts`(MCC관 옆), `rows.ts`(도서관 옆 삼거리·큰길 동쪽), `nature/gatefront.ts`(자연캠 정문 밖), 그리는 틀 `fronts.ts`, 유리 너머 가게 안 `inside.ts`·`stock.ts` |
| 길 폭·횡단보도·신호등 자리 | `src/map/street.ts`, 길가 물건은 `props.ts` |
| 인문 광장·길가 | `src/map/yards.ts`, 장소별 `gate`·`avenue`·`main`·`bookside`·`dormside`·`library`·`mirae`·`admin`·`pond`·`woods`·`side`·`park.ts` |
| 꽃밭·풀 포기(철마다) | `src/map/flowers.ts` |
| 자연 장소 | `src/map/nature/` |
| 땅 고르기, 재는 도구 | `src/map/works.ts`의 `PADS`, `scripts/survey/` |
| 길찾기, 건물 문 자리 | `src/map/route.ts`, `doors.ts` |
| 지도 조작 / 걷기 / 이름표 | `src/map/controls.ts` / `walker.ts` / `engine.ts` |
| 부딪힘·발 높이·모두 모으기 | `src/map/world.ts` |
| 화면 | `src/App.tsx`, `src/ui/`, `src/styles.css` |
| 지형 계산 | `scripts/map/build.py`(미리 다듬기), `src/map/geo.ts` |
| 왜 이렇게 했나 | `docs/DECISIONS.md` |
| 예전 기능 | `src/history/`, `experiments/geography/` (요청이 있을 때만) |

읽지 않기: `src/map/data/*.json`, `experiments/geography/data/`, `**/generated/`, `package-lock.json`, `dist/`. 필요하면 스크립트로 요약해서 본다.

## 확인: 바꾼 크기만큼
| 바꾼 것 | 확인 |
| --- | --- |
| 문서, 문구 | 없음 또는 타입만 |
| 건물 정보, 스타일 | `npm run check` + 바뀐 화면 캡처 1장 |
| 3D, 카메라, 화면 동작 | `npm run check -- --e2e` + 데스크톱·모바일 캡처 |
| 의존성, 빌드, 예전 기능, main에 올리기 전 | `npm run check -- --full` |

- 화면 캡처: dev 서버를 켜고 `node scripts/shot.mjs <이름> '#nature/n-gym' 걷기 [--mobile]`. 여러 장은 `+`로 이어 한 번에 찍고 `sheet.png` 한 장만 본다(예: `shot.mjs a '#human' 걷기 + b '#nature/n-gym' --mobile`).
- `check`는 통과하면 줄 하나, 실패하면 원인 줄만 나온다. 전체 로그를 읽지 않는다.
- 서로 독립인 명령은 한 번에 같이 돌린다. 기다리면서 반복 조회하지 않는다.

## 지킬 것
- 화면 글: 짧은 말. 문장보다 단어. 설명조·홍보조 금지.
- 모르는 값은 지어내지 않는다. 추정은 `guess`에 메모만 하고 화면에는 안 적는다. 어디서 찾았는지, 잰 값인지도 화면에 적지 않는다(사용자, 2026-12-26).
- 학교 홈페이지 사진·안내도 이미지, `.preview/`의 원본은 커밋 금지. 재사용 허락 없음.
- OpenStreetMap 출처 표시를 지우지 않는다.
- `main`에 올리면 바로 공개 배포된다. 사용자 승인 뒤에만.
- 커밋은 파일을 지정해서. `experiments/geography/restoration/generated/`의 8개 파일은 줄바꿈만 달라 수정됨으로 보인다. 커밋하지도 되돌리지도 않는다.

## 끝낼 때
`docs/HANDOFF.md`를 고쳐 쓴다(덧붙이지 않기, 40줄 이내). 되돌리기 어려운 선택만 `docs/DECISIONS.md`에 한 줄.

## Compact Instructions
남길 것: 목표, 지금 브랜치, 끝난 일과 다음 일, 승인 대기, 아직 확인 못 한 것.
