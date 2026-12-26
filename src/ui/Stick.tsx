import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { ArrowDown, ArrowUp, ChevronsUp, Footprints, Plane, PlaneLanding } from 'lucide-react'

/** 왼쪽 아래 어디든 누르면 거기서 스틱이 나온다. */
export function Stick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const from = useRef<[number, number] | null>(null), [at, setAt] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null), R = 46
  const down = (event: PointerEvent<HTMLDivElement>) => { event.currentTarget.setPointerCapture(event.pointerId); const rect = event.currentTarget.getBoundingClientRect(); from.current = [event.clientX, event.clientY]; setAt({ x: event.clientX - rect.left, y: event.clientY - rect.top, dx: 0, dy: 0 }) }
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!from.current) return
    const x = (event.clientX - from.current[0]) / R, y = (event.clientY - from.current[1]) / R, d = Math.hypot(x, y), k = 1 / Math.max(1, d), dead = d < .14 ? 0 : 1
    setAt(old => old && { ...old, dx: x * k, dy: y * k }); onMove(x * k * dead, y * k * dead)
  }
  const end = () => { from.current = null; setAt(null); onMove(0, 0) }
  return <div className="stick" aria-hidden onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}><span style={at ? { left: at.x, top: at.y, bottom: 'auto' } : undefined} data-on={Boolean(at)}><i style={{ transform: `translate(${(at?.dx ?? 0) * 34}px,${(at?.dy ?? 0) * 34}px)` }} /></span></div>
}

/** 오른쪽 아래 단추. 달리기는 켜고 끄고, 점프는 누르고 있으면 이어서 뛴다. */
export function Moves({ run, fly, onJump, onSink, onRun, onFly }: { run: boolean; fly: boolean; onJump: (on: boolean) => void; onSink: (on: boolean) => void; onRun: () => void; onFly: () => void }) {
  const hold = (act: (on: boolean) => void) => ({ onPointerDown: (event: PointerEvent<HTMLButtonElement>) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); act(true) }, onPointerUp: () => act(false), onPointerCancel: () => act(false), onContextMenu: (event: MouseEvent) => event.preventDefault() })
  return <div className="moves">
    <button aria-label="달리기" aria-pressed={run} onPointerDown={event => { event.preventDefault(); onRun() }}><Footprints size={19} /><span>달리기</span></button>
    <button aria-label="날기" aria-pressed={fly} onPointerDown={event => { event.preventDefault(); onFly() }}>{fly ? <PlaneLanding size={19} /> : <Plane size={19} />}<span>{fly ? '내리기' : '날기'}</span></button>
    {fly && <button aria-label="내려가기" {...hold(onSink)}><ArrowDown size={20} /><span>아래로</span></button>}
    <button aria-label={fly ? '올라가기' : '점프'} {...hold(onJump)}>{fly ? <ArrowUp size={24} /> : <ChevronsUp size={24} />}<span>{fly ? '위로' : '점프'}</span></button>
  </div>
}
