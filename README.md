# 명지대 캠퍼스 탐방

명지대 인문·자연 캠퍼스를 3D로 둘러보고 걸어 보는 온라인 탐방. 학교와 관계없는 비공식 프로젝트.

**[열어 보기](https://oyueo-mm.github.io/MJUTime/)** · 설치 없음, 컴퓨터와 휴대폰

![위에서 본 인문캠퍼스](docs/images/human.jpg)

| 인문 정문 | 자연 정문 |
| --- | --- |
| ![인문캠퍼스 정문 앞에서 걷기](docs/images/human-gate.jpg) | ![자연캠퍼스 정문 길 걷기](docs/images/nature-gate.jpg) |

![위에서 본 자연캠퍼스](docs/images/nature.jpg)

## 할 수 있는 것

- **지도** 건물, 명소, 식당, 카페, 편의점 찾기
- **길찾기** 거리, 걷는 시간, 오르막. 눈높이로 미리 걸어 보기
- **걷기** 걷기, 달리기, 점프, 날기. 휴대폰은 화면 속 스틱
- **캠퍼스 한 바퀴** 추천 순서로 보거나 걸어서 돌기
- 낮·노을·밤, 봄·여름·가을·겨울, 사진 저장

## 직접 켜 보기

Node.js 24.

```sh
npm ci
npm run dev                # http://127.0.0.1:5173/MJUTime/
npm run check              # 타입, 단위 테스트, 빌드
npm run check -- --e2e     # 화면 테스트까지
```

## 폴더

| 자리 | 내용 |
| --- | --- |
| `src/App.tsx`, `src/ui/` | 화면 |
| `src/map/` | 3D 지도. 건물, 땅, 나무, 걷기, 길찾기 |
| `src/map/nature/` | 자연캠퍼스 장소 |
| `src/map/data/` | 건물 윤곽, 길, 땅 높이 |
| `scripts/map/` | 위 자료를 공개 원본에서 다시 만드는 도구 |
| `tests/` | 화면 테스트 |

기술: TypeScript, Three.js, React, Vite. `main`에 올리면 GitHub Pages에 배포.

## 자료와 정확도

| 무엇 | 어디서 | 참고 |
| --- | --- | --- |
| 건물 윤곽, 길, 운동장 | [OpenStreetMap](https://www.openstreetmap.org/copyright) 기여자 (ODbL 1.0) | 없는 건물과 어긋난 길은 손으로 고침 |
| 빠진 주변 건물 | [East Asian Buildings](https://doi.org/10.5281/zenodo.8174931), Shi 외 (CC BY 4.0) | Overture Maps를 거쳐 받음. 높이는 어림 |
| 그래도 빈 주택가 | 없음 | 골목 방향과 집 크기만 맞춘 어림. 진짜 윤곽이 아님 |
| 땅 높이, 먼 산 | [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) (Mapzen, SRTM·GMTED2010 courtesy of the U.S. Geological Survey), [Copernicus DEM GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) | © DLR e.V. 2010–2014, © Airbus Defence and Space GmbH 2014–2018, EU·ESA 제공. 원자료가 30m 간격이라 실제와 몇 미터 다를 수 있음 |
| 건물 이름, 층수, 시설 | 학교 누리집과 안내 책자, 공개 위키 | 바뀔 수 있음. 모르면 "모름" |
| 겉모습 | 공개된 거리 사진과 영상을 보고 새로 그림 | 사진은 들어 있지 않음. 크기와 색은 어림 |
| 걷는 시간 | 계산값 | 평지 75m/분, 오르막 10m마다 1분 |

나무, 차, 가로등, 의자, 가게 간판은 꾸밈.

## 권리

- `src/map/data/`의 지도 자료는 OpenStreetMap에서 만든 파생 데이터라 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)을 따름. 위 표의 다른 출처도 함께 표시.
- 코드에는 아직 이용 허락을 붙이지 않음.
- 학교 이름, 교표, 가게 이름과 상표는 각 주인의 것. 실제 장소를 나타내려고만 씀.
- 틀린 곳이나 빼야 할 것은 [Issues](https://github.com/oyueo-mm/MJUTime/issues)로.
