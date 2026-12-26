import { X } from 'lucide-react'

type Row = [string, string]
const MAP: Row[] = [['끌기', '옮기기'], ['오른쪽 끌기', '돌리기·기울이기'], ['휠', '가리킨 곳 확대'], ['두 번 누르기', '가까이'], ['빈 땅 누르기', '거기서 걷기'], ['W A S D', '옮기기'], ['Q E', '돌리기'], ['/', '찾기']]
const WALK: Row[] = [['W A S D', '걷기'], ['Shift', '달리기 켜고 끄기'], ['Space', '점프, 공중에서 한 번 더'], ['Space 꾹', '이어서 점프'], ['R', '날기 · 1초 만에 내려앉기'], ['날 때 Space · C', '위로 · 아래로 (E · Q도)'], ['날 때 내려다보며 W', '비스듬히 아래로'], ['끌기', '둘러보기'], ['← →', '고개 돌리기'], ['G', '곁의 고양이 쓰다듬기'], ['F', '마우스로 시선 고정'], ['M', '큰 지도'], ['바닥 누르기', '그곳으로'], ['이름 누르기', '정보'], ['휠', '멀리·넓게'], ['Esc', '나가기']]
const MAP_TOUCH: Row[] = [['한 손가락', '옮기기'], ['두 손가락 벌리기', '확대'], ['두 손가락 비틀기', '돌리기'], ['두 손가락 위아래', '기울이기'], ['두 번 누르기', '가까이'], ['빈 땅 누르기', '거기서 걷기']]
const WALK_TOUCH: Row[] = [['왼쪽 스틱', '걷기'], ['오른쪽 단추', '달리기, 날기, 점프'], ['날 때 ↑ ↓', '누르는 동안 위로 · 아래로'], ['날기 다시 누르기', '1초 만에 내려앉기'], ['화면 끌기', '둘러보기'], ['바닥 누르기', '그곳으로'], ['이름 누르기', '정보'], ['고양이 문지르기', '쓰다듬기'], ['작은 지도', '바로 이동'], ['작은 지도 모서리', '큰 지도에서 갈 곳 고르기']]
export function Help({ touch, onClose }: { touch: boolean; onClose: () => void }) {
  const list = (name: string, rows: Row[]) => <section><h3>{name}</h3><dl>{rows.map(([key, what]) => <div key={key}><dt>{key}</dt><dd>{what}</dd></div>)}</dl></section>
  return <div className="help" role="dialog" aria-label="조작법" onPointerDown={event => { if (event.target === event.currentTarget) onClose() }}><div><button autoFocus aria-label="조작법 닫기" onClick={onClose}><X size={18} /></button>{list('지도', touch ? MAP_TOUCH : MAP)}{list('걷기', touch ? WALK_TOUCH : WALK)}
    <p className="source">길·건물 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap 기여자</a> · 빠진 주변 건물 <a href="https://doi.org/10.5281/zenodo.8174931" target="_blank" rel="noreferrer">East Asian Buildings, Shi 외 (CC BY 4.0)</a><br />고도·먼 산 <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noreferrer">Terrain Tiles</a> (Mapzen, SRTM·GMTED2010 courtesy of the U.S. Geological Survey) · <a href="https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM" target="_blank" rel="noreferrer">Copernicus DEM</a> © DLR e.V. 2010–2014, © Airbus Defence and Space GmbH 2014–2018, EU·ESA 제공</p></div></div>
}
