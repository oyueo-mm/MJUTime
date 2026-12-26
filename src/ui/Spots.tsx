import { useEffect, useRef } from 'react'
import { spotsOf, type CampusId } from '../map/campus'

/** 먼저 보여 줄 곳. 나머지는 campus.ts의 차례대로 */
const FIRST = ['h-gate', 'h-pond', 'h-minju', 'h-field', 'h-letters', 'n-gate', 'n-garden', 'n-horse', 'n-hanok', 'n-pavilion', 'n-theatre', 'n-stadium']
const rank = (id: string) => { const at = FIRST.indexOf(id); return at < 0 ? FIRST.length : at }
/** 명소를 그림으로 훑어보고 고른다. 그림은 지도를 찍은 것(scripts/survey/spots.mjs)이고 이 줄을 열 때만 받는다 */
export function Spots({ campus, selected, onPick }: { campus: CampusId; selected: string | null; onPick: (id: string) => void }) {
  const row = useRef<HTMLDivElement>(null), list = [...spotsOf(campus)].sort((a, b) => rank(a.id) - rank(b.id))
  useEffect(() => { row.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }) }, [selected])
  useEffect(() => { // 마우스 휠로도 옆으로 넘긴다
    const el = row.current!, turn = (event: WheelEvent) => { if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) { event.preventDefault(); el.scrollLeft += event.deltaY } }
    el.addEventListener('wheel', turn, { passive: false }); return () => el.removeEventListener('wheel', turn)
  }, [])
  return <div className="spots" ref={row} role="group" aria-label="명소 고르기">{list.map(({ id, name }) => <button key={id} aria-pressed={id === selected} onClick={() => onPick(id)}><img src={`${import.meta.env.BASE_URL}spots/${id}.jpg`} alt="" width={240} height={150} loading="lazy" decoding="async" draggable={false} /><b>{name}</b></button>)}</div>
}
