# 명지대 3D 지도

명지대 인문·자연 캠퍼스를 3D로 둘러보는 지도. 비공식 프로젝트.

- **지도** 건물 찾기, 층수와 안에 있는 시설
- **모아 보기** 식당, 카페, 편의점, 도서관, 은행
- **길찾기** 거리, 걷는 시간, 오르막. 눈높이로 미리 걷기, 링크 공유
- **걷기** 사람 눈높이로 돌아다니기 (WASD, 마우스 시선 고정, 바닥이나 작은 지도 누르기, 휴대폰은 조이스틱). MCC관 큰 계단과 옥상 운동장도 걸어 올라감
- **낮·노을·밤, 봄·여름·가을·겨울**, 사진 저장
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
| 빠진 주변 건물 | [East Asian Buildings](https://doi.org/10.5281/zenodo.8174931), Shi 외 (CC BY 4.0) | Overture Maps를 거쳐 받음. 위치만 있고 높이는 어림 |
| 그래도 빈 주택가 | 없음 | 골목 방향과 집 크기만 맞춰 채운 어림(`scripts/map/infill.py`). 진짜 윤곽이 아님 |
| 땅 높이, 먼 산 | [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) (Mapzen, SRTM·GMTED2010 courtesy of the U.S. Geological Survey) + [Copernicus DEM GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) | © DLR e.V. 2010–2014, © Airbus Defence and Space GmbH 2014–2018, EU·ESA 제공. 원자료가 30m 간격이라 길과 터를 따라 다듬음. 옹벽은 정확하지 않음 |
| 횡단보도, 신호등, 정류장 | 인문은 OpenStreetMap | 자연 횡단보도와 길 폭·차선은 항공사진과 거리뷰를 보고 어림 |
| 인문 층수·준공 | 학교 시설 현황(2023) | |
| 자연 건물 이름 | [학교 안내도](https://gsit.mju.ac.kr/bbs/mjukr/147/5556/download.do) | 안내도와 윤곽을 대조해 연결 |
| 자연 층수·개관 | 공개 위키(나무위키 미러) | 공식 자료로 재확인 필요. 못 찾은 건물은 화면에 "모름" |
| 자연 생활관 층수·시설 | [생활관 안내](https://dorm.mju.ac.kr/dorm/6640/subview.do) | |
| 걷는 시간 | 계산값 | 평지 75m/분, 오르막 10m마다 1분. 입구 위치는 반영 못 함 |
| 식당·가게 | [자연 복지시설](https://www.mju.ac.kr/mjukr/492/subview.do), OpenStreetMap | 바뀔 수 있음 |

건물 겉모습은 어림. 나무, 차, 가로등, 관중석, 의자, 가게 간판은 꾸밈. 학교 사진은 쓰지 않음.

지도 데이터 다시 만들기: `npm run map:fetch` → `npm run map:build` (Python, Pillow, NumPy, OpenCV). 주변 건물은 `python scripts/map/fetch_buildings.py` (DuckDB).
`src/map/data/*.json`은 OpenStreetMap에서 만든 파생 데이터라 ODbL을 따른다. 위 표의 다른 출처도 함께 표시한다.
