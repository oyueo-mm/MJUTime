import { Flower2, Leaf, Moon, Snowflake, Sun, Sunset, TreeDeciduous, type LucideIcon } from 'lucide-react'
import type { Time } from '../map/sky'
import type { Season } from '../map/trees'

export const TIMES: [Time, string, LucideIcon][] = [['day', '낮', Sun], ['dusk', '노을', Sunset], ['night', '밤', Moon]]
export const SEASONS: [Season, string, LucideIcon][] = [['spring', '봄', Flower2], ['summer', '여름', TreeDeciduous], ['autumn', '가을', Leaf], ['winter', '겨울', Snowflake]]
/** 하늘과 계절을 한눈에 놓고 고른다. 고른 뒤에도 열려 있어 이것저것 눌러 볼 수 있다 */
export function Scenery({ time, season, onTime, onSeason }: { time: Time; season: Season; onTime: (time: Time) => void; onSeason: (season: Season) => void }) {
  return <div className="scenery">
    <div role="group" aria-label="시간">{TIMES.map(([id, name, Icon]) => <button key={id} data-look={id} aria-pressed={id === time} onClick={() => onTime(id)}><Icon size={17} aria-hidden />{name}</button>)}</div>
    <div role="group" aria-label="계절">{SEASONS.map(([id, name, Icon]) => <button key={id} data-look={id} aria-pressed={id === season} onClick={() => onSeason(id)}><Icon size={17} aria-hidden />{name}</button>)}</div>
  </div>
}
