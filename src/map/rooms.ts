import { byId, places, type CampusId, type Place } from './campus'
import { WORDS } from './about'

/** 강의실 번호. 학교 안내(문화예술대학원 수강신청 공지, 2026-1): S(서울캠퍼스) + 건물번호 + 층수 + 호수, 예) S10303은 MCC관 3층 03호.
 *  자연은 Y로 시작하고 규칙은 같다(2025~2026년 강의시간표의 번호로 확인). 다만 제1공학관은 건물 번호 없이 Y + 층 + 호(시간표 Y123 = 공과대학 안내의 제1공학관 123호). 층 자리의 0은 지하로 읽는다(예: Y19035).
 *  미래관 3과 생활관 8은 나무위키의 건물 번호. 방의 정확한 자리는 자료가 없어 건물과 층까지만 알려 준다 */
export interface Room { place: Place; /** 0은 지하, 아직 안 적었으면 null */ floor: number | null; room: string | null }
export interface Rooms { list: Room[]; /** 맞는 방이 없거나 덜 적었을 때 한 줄 */ hint?: string }

const LETTER: Record<CampusId, string> = { human: 'S', nature: 'Y' }, SHORT = 'n-eng1', RULE = '건물 번호, 층, 호 순서예요. 예: S4318'
const plain = (text: string) => text.replace(/[\s·]/g, '').toLowerCase()
/** 가장 높은 층. MCC관처럼 안에 적힌 층이 더 높으면 그쪽 */
export const topOf = (place: Place) => Math.max(place.floors, ...(place.inside ?? []).flatMap(text => /층$/.test(text) ? (text.match(/\d+(?=[·\d]*층$)/g) ?? []).map(Number) : []))
const fits = (place: Place, floor: number) => floor ? floor <= topOf(place) : Boolean(place.below)
export const floorName = ({ floor, room }: Room) => [floor === null ? '' : floor ? `${floor}층` : '지하', room ? `${room}호` : ''].filter(Boolean).join(' ')
/** 주소와 화면에 쓰는 번호. 방까지 적었을 때만 */
export const codeOf = ({ place, floor, room }: Room) => room === null ? null : `${LETTER[place.campus]}${place.id === SHORT ? '' : place.no}${floor}${room}`
const numbered = (campus: CampusId, no: string) => places.find(place => place.campus === campus && place.no === no)

/** 다 적은 번호. 두 자리 건물 번호(S10303)를 먼저 보고, 없으면 열 층이 넘는 방(S11011)으로 읽는다 */
function whole(campus: CampusId, digits: string): Room[] {
  if (digits.length === 3) return campus === 'nature' ? [{ place: byId.get(SHORT)!, floor: Number(digits[0]), room: digits.slice(1) }] : []
  return [2, 1].flatMap((size): Room[] => {
    const place = numbered(campus, digits.slice(0, size)), rest = digits.slice(size)
    return place && (rest.length === 3 || rest.length === 4 && rest[0] !== '0') ? [{ place, floor: Number(rest.slice(0, -2)), room: rest.slice(-2) }] : []
  })
}
/** 적는 중인 번호에 맞는 건물과 층 */
function partial(campus: CampusId, digits: string): Room[] {
  const inside = [2, 1].flatMap((size): Room[] => {
    const place = numbered(campus, digits.slice(0, size)), rest = digits.slice(size); if (!place || digits.length < size) return []
    return rest ? [...new Set([rest.slice(0, 1), rest])].map(Number).filter(floor => floor && fits(place, floor)).map(floor => ({ place, floor, room: null })) : [{ place, floor: null, room: null }]
  })
  return digits.length === 1 ? [...inside, ...places.filter(place => place.campus === campus && place.no?.length === 2 && place.no[0] === digits).map(place => ({ place, floor: null, room: null }))] : inside
}
const topic = (name: string) => (name.charCodeAt(name.length - 1) - 0xac00) % 28 ? `${name}은` : `${name}는`
const over = (place: Place, floor: number): Rooms => ({ list: [{ place, floor: null, room: null }], hint: floor ? `${topic(place.name)} ${topOf(place)}층까지예요` : `${place.name}에는 지하가 없어요` })

/** 강의실 번호로 읽히면 그 방들, 아니면 null. 소문자, 띄어쓰기, 붙임표, 한글 자판(ㄴ4318), '국제관 318호'도 읽는다 */
export function findRooms(query: string, campus: CampusId): Rooms | null {
  const text = query.replace(/\s/g, '').toUpperCase().replace(/^ㄴ(?=[-\d])/, 'S').replace(/^ㅛ(?=[-\d])/, 'Y').replace(/(호실|호|강의실)$/, '')
  const [, main, sub = ''] = /^([^-]*\d{4,})(-\d{1,2}|[A-Z])$/.exec(text) ?? [null, text], bare = main.replace(/[-_.]/g, ''), code = /^([SY]?)(\d{1,6})$/.exec(bare)
  const order: CampusId[] = campus === 'human' ? ['human', 'nature'] : ['nature', 'human'], tail = (rooms: Room[]) => rooms.map(room => room.room ? { ...room, room: room.room + sub } : room)
  if (code) {
    const [, letter, digits] = code, sides = letter ? order.filter(id => LETTER[id] === letter) : order
    if (!letter && digits.length < 3) return null // 건물 번호로 찾는 것
    if (!letter && digits.length === 3) { const rooms = campus === 'nature' ? whole(campus, digits).filter(room => fits(room.place, room.floor!)) : []; return rooms.length ? { list: rooms } : { list: [], hint: RULE } }
    const read = sides.flatMap(id => whole(id, digits)), good = read.filter((room, i) => fits(room.place, room.floor!) && read.findIndex(other => other.place.campus === room.place.campus && fits(other.place, other.floor!)) === i)
    if (digits.length < 4) { const list = [...good, ...partial(sides[0], digits)]; return { list, hint: list.length ? undefined : RULE } }
    if (good.length) return { list: tail(good) }
    const near = letter ? read.at(-1) : undefined; return near ? over(near.place, near.floor!) : { list: [], hint: letter ? `${sides[0] === 'human' ? '인문캠' : '자연캠'}에 없는 번호예요. ${RULE}` : `없는 번호예요. ${RULE}` }
  }
  const named = /^(.*?[^\dSY-])-?(?:([SY]?)(\d{3,5})|(지하)|(\d{1,2})층)$/.exec(main); if (!named) return null
  const [, name, , digits, under, level] = named, call = plain(name), hits = places.filter(place => [place.name, ...(place.alias ?? []), ...(WORDS[place.id] ?? [])].some(word => plain(word) === call)).sort((a, b) => order.indexOf(a.campus) - order.indexOf(b.campus))
  if (!hits.length) return null
  const rooms = hits.flatMap((place): Room[] => {
    if (!digits) return [{ place, floor: under ? 0 : Number(level), room: null }]
    const ways = [digits, ...(place.no && digits.startsWith(place.no) ? [digits.slice(place.no.length)] : [])].filter(rest => rest.length > 2 && rest.length < 5).map(rest => ({ place, floor: Number(rest.slice(0, -2)), room: rest.slice(-2) }))
    const way = ways.find(room => fits(place, room.floor)) ?? ways[0]; return way ? [way] : []
  }), good = rooms.filter(room => fits(room.place, room.floor!))
  return good.length ? { list: tail(good) } : rooms.length ? over(rooms[0].place, rooms[0].floor!) : null
}
/** 주소에 적힌 번호 하나 */
export const roomAt = (code: string): Room | null => { const room = /^[SY]\d{3,6}(-\d{1,2}|[A-Z])?$/.test(code) ? findRooms(code, code[0] === 'S' ? 'human' : 'nature')?.list[0] : null; return room?.room ? room : null }
