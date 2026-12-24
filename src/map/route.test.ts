import { describe, expect, it } from 'vitest'
import { byFloor, byId, campuses, collect, kinds, placesOf, type CampusId } from './campus'
import { edgeDistance, Ground, loadMap } from './geo'
import { Paths, type Path } from './route'

const ids: CampusId[] = ['human', 'nature']
const setup = async (id: CampusId) => {
  const data = await loadMap(id), ground = new Ground(data), known = new Map(data.buildings.map(b => [b.id, b.p]))
  return { paths: new Paths(data, (x, z) => ground.at(x, z)), gate: campuses[id].gate.at, rings: (place: string) => { const p = byId.get(place)!; return p.rings ?? p.osm!.map(osm => known.get(osm)!) } }
}
const length = (path: Path) => path.points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - path.points[i][0], p[1] - path.points[i][1]), 0)
describe('길찾기', () => {
  it.each(ids)('%s: 정문에서 모든 건물까지 이어지고 건물 가까이에서 끝난다', async id => {
    const { paths, gate, rings } = await setup(id)
    for (const place of placesOf(id)) {
      const path = paths.find(gate, rings(place.id))!, target = rings(place.id); expect(path, place.name).not.toBeNull()
      expect(path.points[0]).toEqual(gate); expect(Math.min(...target.map(ring => edgeDistance(...path.points.at(-1)!, ring))), place.name).toBeLessThan(55)
      expect(path.meters).toBeCloseTo(length(path), 3); expect(path.meters, place.name).toBeLessThan(1500)
      expect(path.meters).toBeGreaterThanOrEqual(Math.min(...target.map(ring => edgeDistance(...gate, ring))) - 50)
    }
  })
  it('오르막으로 갈 때가 내려올 때보다 오래 걸린다', async () => {
    const { paths, gate, rings } = await setup('nature'), up = paths.find(gate, rings('n-eng3'))!, down = paths.find(rings('n-eng3'), gate)!
    expect(up.climb).toBeGreaterThan(down.climb + 15); expect(up.minutes).toBeGreaterThan(down.minutes)
  })
})
describe('모아 보기', () => {
  it('종류마다 어딘가에는 있고, 고른 글이 그 종류와 맞다', () => {
    for (const kind of kinds) { const all = ids.flatMap(id => [...collect(kind.id, id)]); expect(all.length, kind.name).toBeGreaterThan(0) }
    expect(collect('cafe', 'nature').get('n-create')).toBe('파리바게뜨 4층'); expect(collect('cafe', 'human').size).toBe(0)
    expect(collect('store', 'nature').get('n-dorm2')).toBe('편의점 1층')
  })
  it('시설을 층으로 묶어 높은 층부터', () => {
    expect(byFloor(byId.get('n-myeongjin')!)).toEqual([{ floor: '6층', items: ['박물관'] }, { floor: '4층', items: ['복사실'] }, { floor: '지하', items: ['학생식당', '세븐일레븐'] }])
    expect(byFloor(byId.get('h-library')!)[0]).toEqual({ floor: '3·4층', items: ['자료실'] })
  })
})
