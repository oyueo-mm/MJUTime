import { describe, expect, it } from 'vitest'
import { campuses, placesOf, places, search, stateAt, byId, type CampusId } from './campus'
import { area, Ground, inRing, loadMap, middle } from './geo'

const ids: CampusId[] = ['human', 'nature']
describe('건물 목록', () => {
  it('id가 겹치지 않고 코스의 건물이 모두 있다', () => {
    expect(byId.size).toBe(places.length)
    for (const id of ids) for (const stop of campuses[id].course.stops) expect(byId.get(stop.place)?.campus).toBe(id)
  })
  it.each(ids)('%s: 모든 건물에 윤곽이 있고 캠퍼스 지도 안에 있다', async id => {
    const data = await loadMap(id), known = new Map(data.buildings.map(b => [b.id, b.p]))
    for (const place of placesOf(id)) {
      const rings = place.rings ?? place.osm!.map(osm => known.get(osm)!)
      for (const ring of rings) {
        expect(ring, place.name).toBeDefined(); expect(Math.abs(area(ring)), place.name).toBeGreaterThan(25)
        const [x, z] = middle(ring); expect(x > data.box[0] && x < data.box[2] && z > data.box[1] && z < data.box[3]).toBe(true)
      }
    }
  })
  it('직접 넣은 윤곽이 다른 건물과 겹치지 않는다', async () => {
    const data = await loadMap('nature'), manual = placesOf('nature').filter(place => place.rings)
    const named = new Set(['778045609', '778045620', ...placesOf('nature').flatMap(place => place.osm ?? [])]), others = data.buildings.filter(b => !named.has(b.id))
    for (const place of manual) for (const b of others) expect(inRing(...middle(place.rings![0]), b.p), `${place.name} ${b.id}`).toBe(false)
  })
})
describe('찾기', () => {
  it.each([['명진당', 'nature', 'n-myeongjin'], ['3공학관', 'nature', 'n-eng3'], ['본관', 'human', 'h-main'], ['파리바게뜨', 'nature', 'n-create'], ['도서관', 'human', 'h-library'], ['60주년 채플관', 'human', 'n-chapel']] as const)('%s', (query, campus, expected) => {
    expect(search(query, campus)[0].id).toBe(expected)
  })
  it('빈 검색은 지금 캠퍼스 전체, 없는 말은 빈 목록', () => { expect(search(' ', 'human')).toHaveLength(8); expect(search('없는건물', 'human')).toHaveLength(0) })
})
describe('시간', () => {
  it('준공 전에는 없고, 시기를 모르면 따로 표시', () => {
    expect([2020, 2021].map(year => stateAt(byId.get('h-mcc')!, year))).toEqual(['none', 'built'])
    expect(stateAt(byId.get('n-welfare')!, 1990)).toBe('unknown')
  })
})
describe('지형', () => {
  it.each(ids)('%s: 격자점 높이가 보간값과 같고 걷기 시작점이 건물 밖이다', async id => {
    const data = await loadMap(id), ground = new Ground(data), [x, z] = ground.point(40, 70)
    expect(ground.at(x, z)).toBeCloseTo(ground.heights[70 * ground.cols + 40], 3)
    expect(data.buildings.some(b => inRing(...campuses[id].gate.at, b.p))).toBe(false)
  })
})
