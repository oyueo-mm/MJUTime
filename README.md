<div align="center">

# 명지대학교 3D 캠퍼스

인문캠퍼스와 자연캠퍼스를 웹에서 둘러보고, 걸어 보고, 길을 찾는 3D 지도

### [▶ 캠퍼스 열기](https://oyueo-mm.github.io/mju-3d-campus/)

설치 없음 · 컴퓨터와 휴대폰 · 학교와 관계없는 비공식 프로젝트

<img src="docs/images/human.jpg" alt="위에서 내려다본 인문캠퍼스" width="100%">

</div>

| 인문 정문 | 해 질 녘 도서관 앞 |
| --- | --- |
| ![인문캠퍼스 정문 앞에서 걷기](docs/images/human-gate.jpg) | ![노을 진 방목학술정보관 앞 광장](docs/images/library-dusk.jpg) |
| **밤의 인문캠퍼스** | **가을, 자연 정문 길** |
| ![불 켜진 밤의 인문캠퍼스](docs/images/human-night.jpg) | ![단풍 든 자연캠퍼스 정문 길](docs/images/nature-autumn.jpg) |
| **MCC관 앞 큰길** | **같은 자리, 밤** |
| ![버스가 지나는 MCC관 앞 큰길과 가게](docs/images/street.jpg) | ![가게 불이 켜진 밤의 큰길](docs/images/street-night.jpg) |
| **건물을 누르면** | **생활관 앞 띵냥이** |
| ![종합관을 눌러 연 건물 정보](docs/images/card.jpg) | ![생활관 편의점 앞 마루에 엎드린 고양이 띵냥이](docs/images/cat.jpg) |

![위에서 내려다본 자연캠퍼스](docs/images/nature.jpg)

## 할 수 있는 것

| | |
| --- | --- |
| **지도** | 인문 8동, 자연 30동. 건물, 명소, 식당, 카페, 편의점 찾기 |
| **강의실 찾기** | 찾기에 `S4318`처럼 번호를 넣으면 건물과 층을 알려 줌 |
| **건물 정보** | 건물을 누르면 식당, 카페, 편의점, 은행의 층과 여는 시간, 몰라도 되는 TMI |
| **길찾기** | 거리, 걷는 시간, 오르막. 눈높이로 미리 걸어 보기, 링크로 보내기 |
| **걷기** | 걷기, 달리기, 점프, 날기. 휴대폰은 화면 속 스틱 |
| **움직이는 것** | 띵냥이와 자연캠 고양이들, 명지호수의 잉어, 까치와 비둘기, 셔틀버스, 학교 앞을 지나는 실제 노선 버스(실제보다 자주 옴) |
| **시간과 계절** | 낮·노을·밤, 봄·여름·가을·겨울. 사진 저장 |

## 직접 켜 보기

Node.js 24.

```sh
npm ci
npm run dev                # http://127.0.0.1:5173/mju-3d-campus/
npm run check              # 타입, 단위 테스트, 빌드
npm run check -- --e2e     # 화면 테스트까지
```

`main`에 올리면 확인을 거쳐 GitHub Pages에 배포된다.

## 만든 방식

TypeScript, [Three.js](https://threejs.org/), React, Vite. 지도 서비스나 서버 없이 브라우저에서 모두 그린다. 건물, 계단, 나무는 코드로 짓고, 길찾기는 지은 땅 위에서 걸을 수 있는 자리를 직접 찾는다.

| 자리 | 내용 |
| --- | --- |
| `src/App.tsx`, `src/ui/` | 화면 |
| `src/map/` | 3D 지도. 건물, 땅, 나무, 걷기, 길찾기 |
| `src/map/nature/` | 자연캠퍼스 장소 |
| `src/map/data/` | 건물 윤곽, 길, 땅 높이 |
| `scripts/map/` | 위 자료와 조각을 다시 만드는 도구 |
| `tests/` | 화면 테스트 |

## 자료와 정확도

실제와 다를 수 있다. 크기와 색은 대부분 어림이고, 나무, 차, 의자, 가게 간판은 꾸밈이다.

| 무엇 | 어디서 | 참고 |
| --- | --- | --- |
| 건물 윤곽, 길, 운동장 | [OpenStreetMap](https://www.openstreetmap.org/copyright) 기여자 (ODbL 1.0) | 없는 건물과 어긋난 길은 손으로 고침 |
| 빠진 주변 건물 | [East Asian Buildings](https://doi.org/10.5281/zenodo.8174931), Shi 외 (CC BY 4.0) | Overture Maps를 거쳐 받음. 높이는 어림 |
| 그래도 빈 주택가 | 없음 | 골목 방향과 집 크기만 맞춘 어림. 진짜 윤곽이 아님 |
| 땅 높이, 먼 산 | [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) (Mapzen, SRTM·GMTED2010 courtesy of the U.S. Geological Survey), [Copernicus DEM GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) | © DLR e.V. 2010–2014, © Airbus Defence and Space GmbH 2014–2018, EU·ESA 제공. 실제와 몇 미터 다를 수 있음 |
| 건물 이름, 층수, 시설 | 학교 누리집과 안내 책자, 나무위키 | 바뀔 수 있음. 모르면 "모름" |
| 가게, 여는 시간, 버스 노선 | 학교 누리집, 카카오맵에서 확인 (2026년 12월) | 바뀔 수 있음. 가기 전에 확인 |
| TMI | 학교 누리집, 나무위키, 한국민족문화대백과사전 | 다른 곳과 맞춰 보지 못한 것도 있음 |
| 겉모습 | 공개된 거리 사진과 영상을 보고 새로 그림 | 사진은 들어 있지 않음 |
| 동상의 머리와 손 | [MakeHuman](http://www.makehumancommunity.org/) (CC0) 기본 모양을 고쳐 빚음 | 닮게 만든 것. 똑같지 않음 |
| 걷는 시간 | 계산값 | 평지 75m/분, 오르막 10m마다 1분 |

## 권리

- `src/map/data/`의 지도 자료는 OpenStreetMap에서 만든 파생 데이터라 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)을 따른다. 위 표의 다른 출처도 함께 표시한다.
- 코드에는 아직 이용 허락을 붙이지 않았다.
- 학교 이름, 교표, 가게 이름과 상표는 각 주인의 것이고, 실제 장소를 나타내려고만 쓴다.
- 틀린 곳이나 빼야 할 것은 [Issues](https://github.com/oyueo-mm/mju-3d-campus/issues)로.
