# 재기와 확인 도구

만들 때만 쓰는 스크립트. 지도 앱에는 들어가지 않는다. 결과 그림과 카메라 값은 `.preview/`에만 두고 커밋하지 않는다.
쓰기 전에 `.preview/`로 복사한다: `cp scripts/survey/*.{py,mjs} .preview/`. `.mjs`는 `http://127.0.0.1:5174/MJUTime/`에 켜 둔 dev 서버를 본다.

크롬과 지도 탭은 켜 둔 채 다시 쓴다(`open.mjs`). 코드를 고치면 다음 실행 때 알아서 새로 열고, 20분 안 쓰면 꺼진다. 바로 끄기 `node .preview/open.mjs stop`, 새로 열기 `FRESH=1`. 볼 자리가 여럿이면 한 번에 넘긴다. 새 도구도 `open`·`settle`·`free`·`close`를 쓴다.

| 파일 | 하는 일 |
| --- | --- |
| `tri.py` | 여러 자리에서 본 같은 점의 픽셀로 카메라 자리·방향과 점의 위치·높이를 함께 맞춘다. `solve`, 그다음 `Pose`의 `at`(땅 위 점)·`up`(세운 것 높이)·`cut`(벽 위 점) |
| `t-mirae.py`, `m-mirae.py` | 미래관을 잰 예 |
| `grid.py`, `zoom.py`, `join.py` | 위에서 본 그림에 자 긋기, 일부 확대, 여러 장 붙이기 |
| `look.mjs`, `top.mjs` | 우리 지도를 눈높이에서, 위에서 찍기 |
| `ht.mjs`, `ev.mjs` | 땅 높이, 엔진 값 읽기 |
| `go.mjs` | 두 점 사이를 실제로 걸어 막히는 곳 찾기 |
| `reach.mjs` | 정문에서 걸어서 닿는 곳을 모두 퍼뜨려(`src/map/reach.ts`) 못 닿는 곳, 못 나오는 곳, 막힌 다리 끝, 좁은 틈을 적는다. `node .preview/reach.mjs [h\|n]`, 캠퍼스마다 40초쯤. `OLD=예전.json`이면 새로 생긴 것만 |
| `float.mjs` | 땅에서 떠 있는 조각 찾기 |
| `walkperf.mjs` | 걷기와 끌기의 프레임 시간 |
| `frame.mjs` | 한 장 그리는 그래픽 장치 시간. 나무 있을 때와 없을 때, 여러 커밋을 나란히 |

좌표는 미터. +x 동쪽, +z 남쪽. 그림은 1280×800, 초점 400px, 가운데 (640, 400).
