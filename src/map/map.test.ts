import { describe, expect, it } from 'vitest'
import { ABOUT, WORDS } from './about'
import { SHOPS, TMI } from './info'
import { campuses, placesOf, places, search, spots, collect, byId, offers, type CampusId } from './campus'
import { codeOf, findRooms, floorName, roomAt } from './rooms'
import { nearness, SITES } from './spots'
import { VIEWS } from './tour'
import { area, Ground, inRing, loadMap, middle } from './geo'
import { settle } from './heights'

const ids: CampusId[] = ['human', 'nature']
describe('건물 목록', () => {
  it('id가 겹치지 않고 명소마다 자리가 있다', () => {
    expect(byId.size).toBe(places.length + spots.length); for (const id of [...Object.keys(ABOUT), ...Object.keys(WORDS), ...Object.keys(VIEWS), ...Object.keys(SHOPS), ...Object.keys(TMI)]) expect(byId.has(id), id).toBe(true)
    for (const spot of spots) { expect(VIEWS[spot.id], spot.id).toBeDefined(); expect(SITES[spot.id], spot.id).toBeDefined() }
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
  it.each([['명진당', 'nature', 'n-myeongjin'], ['3공학관', 'nature', 'n-eng3'], ['본관', 'human', 'h-main'], ['파리바게뜨', 'nature', 'n-create'], ['도서관', 'human', 'h-library'], ['60주년 채플관', 'human', 'n-chapel'],
    ['학관', 'human', 'h-student'], ['학관', 'nature', 'n-student'], ['학식', 'human', 'h-student'], ['복지관', 'nature', 'n-welfare'], ['차과관', 'nature', 'n-science'], ['5공', 'nature', 'n-eng5'], ['3공', 'human', 'n-eng3'], ['19', 'nature', 'n-eng3'],
    ['중도', 'nature', 'n-myeongjin'], ['도서관', 'nature', 'n-myeongjin'], ['기숙사', 'human', 'h-dorm'], ['긱사', 'human', 'h-dorm'], ['셔틀', 'nature', 'n-shuttle'], ['백마상', 'human', 'n-horse'], ['명원', 'nature', 'n-garden'], ['운동장', 'human', 'h-field'], ['강경대', 'human', 'h-minju'], ['농구장', 'nature', 'n-hoops'], ['종합운동장', 'nature', 'n-stadium'], ['연못', 'human', 'h-pond'], ['한옥', 'human', 'n-hanok'], ['운동장', 'nature', 'n-stadium'], ['정문', 'nature', 'n-gate'],
    ['함박관 편의점', 'nature', 'n-hambak'], ['명지대 종합관', 'human', 'h-main'], ['자연캠 도서관', 'human', 'n-myeongjin'], ['경영대', 'human', 'h-mcc'], ['토목', 'nature', 'n-eng4'], ['건축대학', 'nature', 'n-design'], ['헬스장', 'human', 'h-mcc'], ['박물관', 'human', 'n-myeongjin'], ['방목', 'nature', 'n-bangmok'], ['교직원식당', 'nature', 'n-bangmok'], ['종합관 편의점', 'human', 'h-main'], ['스타벅스', 'human', 'h-mcc'], ['다이소', 'nature', 'h-mcc'], ['보건소', 'human', 'h-intl']] as const)('%s', (query, campus, expected) => {
    expect(search(query, campus)[0].id).toBe(expected)
  })
  it('빈 검색은 지금 캠퍼스 전체, 없는 말은 빈 목록', () => { expect(search(' ', 'human')).toHaveLength(8); expect(search('없는건물', 'human')).toHaveLength(0) })
})
describe('강의실 번호', () => {
  it.each([['S4318', 'human', 'h-intl', '3층 18호', 'S4318'], ['S11011', 'human', 'h-main', '10층 11호', 'S11011'], ['S10303', 'human', 'h-mcc', '3층 03호', 'S10303'], ['S1350', 'human', 'h-main', '3층 50호', 'S1350'], ['Y5445', 'human', 'n-eng5', '4층 45호', 'Y5445'], ['Y19035', 'nature', 'n-eng3', '지하 35호', 'Y19035'], ['Y23721', 'nature', 'n-science', '7층 21호', 'Y23721'],
    ['Y123', 'nature', 'n-eng1', '1층 23호', 'Y123'], ['s 4318', 'nature', 'h-intl', '3층 18호', 'S4318'], ['s-4318', 'human', 'h-intl', '3층 18호', 'S4318'], ['S4-318호', 'human', 'h-intl', '3층 18호', 'S4318'], ['ㄴ4318', 'human', 'h-intl', '3층 18호', 'S4318'], ['ㅛ9530', 'human', 'n-hambak', '5층 30호', 'Y9530'], ['4318', 'human', 'h-intl', '3층 18호', 'S4318'], ['s1350-1', 'human', 'h-main', '3층 50-1호', 'S1350-1'],
    ['국제관 318호', 'human', 'h-intl', '3층 18호', 'S4318'], ['종합관 1011', 'human', 'h-main', '10층 11호', 'S11011'], ['종합관 1350', 'human', 'h-main', '3층 50호', 'S1350'], ['5공학관 445', 'nature', 'n-eng5', '4층 45호', 'Y5445'], ['국제관 S4318', 'human', 'h-intl', '3층 18호', 'S4318']] as const)('%s', (query, campus, place, where, code) => {
    const room = findRooms(query, campus)!.list[0]; expect(room.place.id).toBe(place); expect(floorName(room)).toBe(where); expect(codeOf(room)).toBe(code); expect(roomAt(code)).toEqual(room)
  })
  it('적는 중에도 건물과 층을 좁혀 준다', () => {
    const seen = (query: string) => findRooms(query, 'human')!.list.map(room => `${room.place.id} ${floorName(room)}`.trim())
    expect(seen('S4')).toEqual(['h-intl']); expect(seen('S1')).toEqual(['h-main', 'h-mcc']); expect(seen('S43')).toEqual(['h-intl 3층']); expect(seen('S431')).toEqual(['h-intl 3층']); expect(seen('S110')).toEqual(['h-main 1층', 'h-main 10층']); expect(seen('국제관 3층')).toEqual(['h-intl 3층'])
  })
  it('없는 번호에는 까닭을 말한다', () => {
    expect(findRooms('S7123', 'human')).toMatchObject({ list: [], hint: expect.stringContaining('없는 번호') }); expect(findRooms('S5918', 'human')).toMatchObject({ list: [{ place: { id: 'h-admin' }, floor: null }], hint: '행정동은 5층까지예요' })
    for (const other of ['종합관', '19', '도서관', '학생식당 3층', '버거 307', '']) expect(findRooms(other, 'human'), other).toBeNull(); expect(roomAt('h-main')).toBeNull()
  })
})
describe('명소 이름', () => {
  it('안에 들면 바로, 밖에서는 가까울 때만 친다', () => {
    const { at, reach } = SITES['n-horse']; expect(nearness(SITES['n-stadium'], 349, -212, 0)).toBe(1); expect(nearness(SITES['n-horse'], at[0], at[1] + reach + 1, 0)).toBeNull()
    expect(nearness(SITES['n-horse'], at[0], at[1] + 10, 0)!).toBeLessThan(nearness(SITES['n-horse'], at[0], at[1] + 10, Math.PI)!)
  })
  it('이름표 자리는 제 바깥선 안에 있다', () => { for (const [id, { at, ring }] of Object.entries(SITES)) if (ring && id !== 'n-stop') expect(inRing(...at, ring), id).toBe(true) })
})
describe('모아 보기', () => {
  it.each(ids)('%s: 명소를 모으고, 명소라고 찾아도 나온다', id => {
    const names = spots.filter(spot => spot.campus === id).map(spot => spot.id)
    expect([...collect('spot', id).keys()]).toEqual(names); expect(search('명소', id).slice(0, names.length).map(place => place.id).sort()).toEqual([...names].sort())
  })
})
describe('가게', () => {
  it.each([['human', 'store', ['h-main', 'h-student', 'h-admin', 'h-mcc', 'h-dorm']], ['human', 'cafe', ['h-student', 'h-mcc']], ['human', 'food', ['h-student', 'h-mcc']],
    ['nature', 'store', ['n-student', 'n-myeongjin', 'n-hambak', 'n-eng3', 'n-dorm2', 'n-dormb']], ['nature', 'cafe', ['n-student', 'n-create', 'n-hambak', 'n-design', 'n-eng3', 'n-welfare']], ['nature', 'food', ['n-student', 'n-myeongjin', 'n-hambak', 'n-bangmok', 'n-welfare', 'n-dormb']]] as const)('%s %s: 있는 건물이 다 나온다', (campus, kind, ids) => { expect([...collect(kind, campus).keys()].sort()).toEqual([...ids].sort()) })
  it('가게는 건물 안내와 찾기에도 들어 있다', () => { expect(byId.get('h-main')!.inside).toContain('이마트24 4층'); expect(offers(byId.get('h-mcc')!, 'cafe')).toHaveLength(3) })
  it('화면 글에 근거나 어림이라는 말이 없다', () => { for (const text of [...Object.values(ABOUT), ...Object.values(TMI).flat(), ...Object.values(SHOPS).flat().flatMap(item => [item.when ?? '', item.note ?? ''])]) expect(text).not.toMatch(/어림|추정|출처|거리뷰|항공사진|측정|확인|실제 건물/) })
})
describe('지형', () => {
  it.each(ids)('%s: 격자점 높이가 보간값과 같고 걷기 시작점이 건물 밖이다', async id => {
    const data = await loadMap(id), ground = new Ground(data), [x, z] = ground.point(40, 70)
    expect(ground.at(x, z)).toBeCloseTo(ground.heights[70 * ground.cols + 40], 3)
    expect(data.buildings.some(b => inRing(...campuses[id].gate.at, b.p))).toBe(false)
  })
  it('인문 공개판 땅은 재어 이은 높이로 맞추고, 다른 땅은 건드리지 않는다', async () => {
    const data = await loadMap('human'), ground = new Ground(data), up = (x: number, z: number) => ground.at(x, z) - ground.at(-252.2, 293.8)
    expect(settle(ground)).toBe(true); for (const [x, z, y] of [[-360, 424, -6.55], [-250, 254, 2.37], [-326, 201.6, 21.2], [-137.45, 224.8, -6.9]]) expect(Math.abs(up(x, z) - y), `${x},${z}`).toBeLessThan(.2)
    const other = new Ground(data); other.heights[0] += 1; const before = other.heights.slice(); expect(settle(other)).toBe(false); expect(other.heights).toEqual(before)
  })
})
