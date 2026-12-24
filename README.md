# 명지대 3D 지도

명지대 인문·자연 캠퍼스를 3D로 둘러보는 지도. 비공식 프로젝트.

- **지도** 건물 찾기, 층수와 안에 있는 시설
- **걷기** 사람 눈높이로 돌아다니기 (WASD, 휴대폰은 조이스틱)
- **코스** 캠퍼스별 추천 순서
- **시간여행** 연도별로 그때 있던 건물만 보기. 예전 화면인 [역사 타임머신](docs/HISTORY_APP.md)과 [남가좌동 변화 지도](experiments/geography/README.md)도 여기서 연결

## 실행

```sh
npm ci
npm run dev      # http://127.0.0.1:5173/MJUTime/
npm run check    # 타입 + 단위 테스트 + 빌드. 화면까지는 -- --e2e, 전부는 -- --full
```

Chromium이 없고 Chrome이 있으면 `PLAYWRIGHT_CHANNEL=chrome`.

## 자료와 정확도

| 무엇 | 어디서 | 참고 |
| --- | --- | --- |
| 건물 윤곽, 길, 운동장 | [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) | 제2공학관·방목기념관은 없어서 눈대중으로 넣음 |
| 땅 높이 | [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) | 원자료 간격이 넓어 계단·옹벽은 안 나옴 |
| 인문 층수·준공 | 학교 시설 현황(2023) | |
| 자연 건물 이름 | [학교 안내도](https://gsit.mju.ac.kr/bbs/mjukr/147/5556/download.do) | 안내도와 윤곽을 대조해 연결 |
| 자연 층수·개관 | 공개 위키(나무위키 미러) | 공식 자료로 재확인 필요. 못 찾은 건물은 화면에 "모름" |
| 식당·가게 | [자연 복지시설](https://www.mju.ac.kr/mjukr/492/subview.do), OpenStreetMap | 바뀔 수 있음 |

창문, 옥상, 나무는 꾸밈. 학교 사진은 쓰지 않음.

지도 데이터 다시 만들기: `npm run map:fetch` → `npm run map:build` (Python, Pillow).
`src/map/data/*.json`은 OpenStreetMap에서 만든 파생 데이터라 ODbL을 따른다.
