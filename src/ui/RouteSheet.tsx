import { ArrowUpDown, Footprints, Link } from 'lucide-react'
import { placesOf, spotsOf, type CampusId } from '../map/campus'
import { entryOf } from '../map/doors'
import type { Path } from '../map/route'

export interface Trip { from: string; to: string }
export function RouteSheet({ campus, trip, path, room, onChange, onFollow, onShare }: { campus: CampusId; trip: Trip; path: Path | null; /** 도착한 건물 안에서 갈 곳 */ room: string | null; onChange: (trip: Trip) => void; onFollow: () => void; onShare: () => void }) {
  const options = [...placesOf(campus), ...spotsOf(campus).filter(spot => spot.name !== '정문')].map(place => <option key={place.id} value={place.id}>{place.name}</option>)
  const pick = (key: 'from' | 'to', name: string) => <label className={key}><span>{name}</span><select value={trip[key]} aria-label={name} onChange={event => onChange({ ...trip, [key]: event.target.value })}>{key === 'to' && <option value="">갈 곳 고르기</option>}<option value="gate">정문</option>{options}</select></label>
  return <section className="sheet trip" aria-label="길찾기">
    <div className="ends"><div>{pick('from', '출발')}{pick('to', '도착')}</div><button aria-label="출발과 도착 바꾸기" disabled={!trip.to} onClick={() => onChange({ ...trip, from: trip.to, to: trip.from })}><ArrowUpDown size={18} /></button></div>
    {path ? <>
      <div className="sum"><p><b>{path.minutes}분</b><span>{Math.round(path.meters / 10) * 10}m</span><span>오르막 {Math.round(path.climb)}m</span></p><Hill path={path} /></div>
      <div className="actions"><button className="primary" onClick={onFollow}><Footprints size={16} />걸어서 가기</button>
        <button className="second" onClick={onShare}><Link size={16} />공유</button></div>
      {room && <p className="goal">도착하면 <b>{room}</b></p>}
      <p className="small">시간은 어림값{[trip.from, trip.to].some(id => entryOf(id)?.guess) && '. 입구 자리도 어림'}</p>
    </> : <p className="empty">{!trip.to ? `지도에서 눌러도 돼요` : trip.from === trip.to ? '출발과 도착이 같아요' : '이어진 길을 못 찾았어요'}</p>}
  </section>
}
/** 길의 높낮이 */
function Hill({ path }: { path: Path }) {
  const levels = path.profile.map(p => p[1]), low = Math.min(...levels), rise = Math.max(12, Math.max(...levels) - low), x = (d: number) => (d / path.meters * 150).toFixed(1), y = (h: number) => (32 - (h - low) / rise * 27).toFixed(1)
  const line = path.profile.map(([d, h]) => `${x(d)},${y(h)}`).join(' ')
  return <svg viewBox="0 0 150 36" className="hill" role="img" aria-label={`길 높낮이, 가장 낮은 곳과 ${Math.round(Math.max(...levels) - low)}m 차이`}><polygon points={`0,36 ${line} 150,36`} /><polyline points={line} /></svg>
}
