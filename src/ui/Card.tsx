import { Footprints, Link, Navigation, X } from 'lucide-react'
import { aboutOf, byFloor, type Place } from '../map/campus'

const opened = (value?: string) => value ? `${value.slice(0, 4)}년 ${Number(value.slice(5))}월` : '모름'
export function Card({ place, onClose, onWalk, onRoute, onShare }: { place: Place; onClose: () => void; onWalk: () => void; onRoute?: () => void; onShare: () => void }) {
  const groups = byFloor(place), alias = (place.alias ?? []).filter(name => name !== place.use), known = !place.guess?.startsWith('층수'), about = aboutOf(place)
  return <aside className="card" aria-label={place.name}>
    <div className="corner"><button aria-label="링크 복사" onClick={onShare}><Link size={17} /></button><button aria-label="닫기" onClick={onClose}><X size={18} /></button></div>
    <p className="kind">{place.no && <i>{place.no}</i>}{place.use}</p>
    <h2>{place.name}</h2>
    {alias.length > 0 && <p className="alias">{alias.join(' · ')}</p>}
    {about && <p className="about">{about}</p>}
    <div className="actions">{onRoute && <button className="primary" onClick={onRoute}><Navigation size={16} />길찾기</button>}<button className="second" onClick={onWalk}><Footprints size={16} />여기서 걷기</button></div>
    {!place.open && <dl><div><dt>층수</dt><dd>{known ? <>지상 {place.floors}{place.below ? ` · 지하 ${place.below}` : ''}</> : '모름'}</dd></div><div><dt>문 연 때</dt><dd>{opened(place.opened)}</dd></div></dl>}
    {groups.length > 0 && <ul className="floors">{groups.map(group => <li key={group.floor}><i>{group.floor || '안에'}</i><span>{group.items.join(', ')}</span></li>)}</ul>}
    {place.guess && <p className="guess">{place.guess}</p>}
  </aside>
}
