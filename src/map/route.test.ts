import { describe, expect, it } from 'vitest'
import { byFloor, byId, collect, kinds, placesOf, type CampusId } from './campus'
import { entryOf } from './doors'
import { Paths, type Path, type Space } from './route'

const ids: CampusId[] = ['human', 'nature']
/** 작은 세상: 벽은 네모, 높이는 함수. 벽에서는 바깥으로 밀려난다 */
const world = (walls: number[][], height: (x: number, z: number) => number = () => 0, cost: (x: number, z: number, level?: number) => number = () => 1): Space => ({
  clear: (x, z, r) => !walls.some(([x0, z0, x1, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r),
  box: [-50, -50, 50, 50], floor: height, soil: height, cost,
  push: (x, z, r) => { for (const [x0, z0, x1, z1] of walls) if (x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) return [x0 - r - .01, z]; return [x, z] },
})
const length = (path: Path) => path.points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - path.points[i][0], p[1] - path.points[i][1]), 0)
describe('길찾기', () => {
  it('막힌 게 없으면 곧장 간다', () => {
    const path = new Paths(world([])).find({ at: [-20, -7] }, { at: [18, 12] })!
    expect(path.points).toHaveLength(2); expect(path.meters).toBeCloseTo(Math.hypot(38, 19), 3); expect(path.minutes).toBe(1)
  })
  it('얇은 벽도 뚫지 않고 끝을 돌아간다', () => {
    const path = new Paths(world([[-.1, -30, .1, 10]])).find({ at: [-10, 0] }, { at: [10, 0] })!
    expect(path.meters).toBeCloseTo(length(path), 3); expect(path.meters).toBeGreaterThan(27); expect(path.meters).toBeLessThan(33); expect(Math.max(...path.points.map(p => p[1]))).toBeGreaterThan(10.5)
  })
  it('높은 턱은 비탈로 돌아 오르고, 오를 때가 더 오래 걸린다', () => {
    const paths = new Paths(world([], (x, z) => z > 14 ? Math.max(0, Math.min(6, (x + 15) / 5)) : x > 0 ? 6 : 0)), up = paths.find({ at: [-20, 0] }, { at: [18, 0] })!, down = paths.find({ at: [18, 0] }, { at: [-20, 0] })!
    expect(Math.max(...up.points.map(p => p[1]))).toBeGreaterThan(14); expect(up.climb).toBeCloseTo(6, 1); expect(down.climb).toBeCloseTo(0, 1); expect(up.levels.at(-1)).toBe(6)
  })
  it('풀밭보다 조금 먼 포장길로 간다', () => {
    const path = new Paths(world([], undefined, (_, z) => z > 5 ? 1 : 4)).find({ at: [-25, 0] }, { at: [25, 0] })!; expect(Math.max(...path.points.map(p => p[1]))).toBeGreaterThan(4.5)
  })
  it('갇힌 곳이면 못 찾는다', () => expect(new Paths(world([[-30, -30, 0, 30]])).find({ at: [-45, 0] }, { at: [-15, 0], rings: [[[-20, -5], [-10, -5], [-10, 5], [-20, 5]]] })?.points.at(-1)![0] ?? -31).toBeLessThan(-30))
  it('건물마다 문 자리가 있다', () => { for (const id of ids) for (const place of placesOf(id)) expect(entryOf(place.id), place.name).not.toBeNull() })
})
describe('모아 보기', () => {
  it('종류마다 어딘가에는 있고, 고른 글이 그 종류와 맞다', () => {
    for (const kind of kinds) { const all = ids.flatMap(id => [...collect(kind.id, id)]); expect(all.length, kind.name).toBeGreaterThan(0) }
    expect(collect('cafe', 'nature').get('n-create')).toBe('파리바게뜨 4층'); expect(collect('cafe', 'human').get('h-student')).toBe('리에또 카페 3층')
    expect(collect('store', 'nature').get('n-dorm2')).toBe('세븐일레븐 1층'); expect(collect('cafe', 'human').get('h-mcc')).toBe('스타벅스 1층 외 2곳')
  })
  it('시설을 층으로 묶어 높은 층부터', () => {
    expect(byFloor(byId.get('n-myeongjin')!)).toEqual([{ floor: '4·5층', items: ['열람실'] }, { floor: '4층', items: ['그룹스터디룸'] }, { floor: '1층', items: ['노트북열람실'] }])
    expect(byFloor(byId.get('h-library')!).at(-1)).toEqual({ floor: '지하', items: ['주차장'] })
  })
})
