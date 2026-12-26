import { Coffee, FileText, Footprints, HeartHandshake, Landmark, Link, Navigation, ShoppingBasket, Sparkles, Store, Ticket, Utensils, X } from 'lucide-react'
import { aboutOf, byFloor, shopsOf, type Place } from '../map/campus'
import { TMI, type Kind } from '../map/info'
import { codeOf, floorName, topOf, type Room } from '../map/rooms'

const SHOP_ICONS: Record<Kind, typeof Store> = { food: Utensils, cafe: Coffee, store: Store, mart: ShoppingBasket, bank: Landmark, copy: FileText, care: HeartHandshake, play: Ticket }
const opened = (value: string) => `${value.slice(0, 4)}년 ${Number(value.slice(5))}월`
/** 이름 옆 짧은 말. 가게가 있으면 가게부터 */
export const gist = (place: Place) => { const names = [...new Set(shopsOf(place).filter(({ name }) => !/ATM|발급기/.test(name)).map(({ name }) => name))]; return names.length > 1 || names.length && !place.inside?.length ? names.slice(0, 3).join(' · ') : place.inside?.slice(0, 2).join(' · ') || place.use }
/** 소개, 가게와 시간, 층별 안내, 이야기. 지도의 건물 창과 걷기의 소개가 같이 쓴다 */
export function Details({ place, children }: { place: Place; children?: React.ReactNode }) {
  const shops = shopsOf(place), groups = byFloor(place), tmi = TMI[place.id] ?? [], about = aboutOf(place)
  const size = place.size ?? (place.guess?.startsWith('층수') ? '' : `지상 ${place.floors}${place.below ? ` · 지하 ${place.below}` : ''}`)
  return <>
    {about && <p className="about">{about}</p>}
    {children}
    {shops.length > 0 && <ul className="shops" aria-label="가게와 편의시설">{shops.map(({ name, floor, kinds, when, note }) => { const Icon = SHOP_ICONS[kinds[0]]; return <li key={`${name} ${floor}`}><Icon size={16} aria-hidden /><div><b>{name}</b>{when?.split(/, (?=\D)/).map(line => <span key={line}>{line}</span>)}{note && <span>{note}</span>}</div>{floor && <i>{floor}</i>}</li> })}</ul>}
    {tmi.length > 0 && <section className="tmi"><h3><Sparkles size={14} aria-hidden />TMI</h3><ul>{tmi.map(text => <li key={text}>{text}</li>)}</ul></section>}
    {groups.length > 0 && <ul className="floors" aria-label="층별 안내">{groups.map(group => <li key={group.floor}><i>{group.floor || '안에'}</i><span>{group.items.join(', ')}</span></li>)}</ul>}
    {!place.open && (size || place.opened) && <dl>{size && <div><dt>층수</dt><dd>{size}</dd></div>}{place.opened && <div><dt>문 연 때</dt><dd>{opened(place.opened)}</dd></div>}</dl>}
  </>
}
export function Card({ place, room, onClose, onWalk, onRoute, onShare }: { place: Place; room: Room | null; onClose: () => void; onWalk: () => void; onRoute?: () => void; onShare: () => void }) {
  const alias = (place.alias ?? []).filter(name => name !== place.use)
  const actions = <div className="actions"><button className="primary" onClick={onWalk}><Footprints size={16} />여기서 걷기</button>{onRoute && <button className="second" onClick={onRoute}><Navigation size={16} />길찾기</button>}</div>
  return <aside className="card" aria-label={place.name} key={place.id}>
    <div className="corner"><button aria-label="링크 복사" onClick={onShare}><Link size={17} /></button><button aria-label="닫기" onClick={onClose}><X size={18} /></button></div>
    <p className="kind">{place.no && <i>{place.no}</i>}{place.use}</p>
    <h2>{place.name}</h2>
    {alias.length > 0 && <p className="alias">{alias.join(' · ')}</p>}
    {room ? <><Where room={room} />{actions}<Details place={place} /></> : <Details place={place}>{actions}</Details>}
  </aside>
}
/** 찾은 강의실이 몇 층인지. 막대는 아래가 1층 */
function Where({ room }: { room: Room }) {
  return <div className="room"><p><b>{floorName(room)}</b><span>{codeOf(room)}</span></p>{Boolean(room.floor) && <div aria-hidden>{Array.from({ length: topOf(room.place) }, (_, i) => <i key={i} data-on={i + 1 === room.floor} />)}</div>}</div>
}
