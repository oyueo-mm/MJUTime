import { FastForward, Footprints, Route, X } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { Point } from '../map/campus'
import type { Engine } from '../map/engine'
import { inRing } from '../map/geo'
import type { Path } from '../map/route'

/** 고른 곳. id가 없으면 누른 땅 */
export interface Aim { id?: string; name: string; at: Point }
const EDGE = 45, FONT = '"Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif'
/** 걷다가 펼치는 캠퍼스 전체 지도. 건물이나 땅을 고르고, 걸어서 갈지 바로 갈지 정한다 */
export function BigMap({ engine, name, path, onWalk, onJump, onTour, onClose }: { engine: Engine; name: string; path: Path | null; onWalk: (aim: Aim) => void; onJump: (aim: Aim) => void; onTour?: () => void; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), [aim, setAim] = useState<Aim | null>(null), [size, setSize] = useState([innerWidth, innerHeight]), [plan] = useState(() => engine.plan()), [me] = useState(() => engine.afoot())
  useEffect(() => { const look = () => setSize([innerWidth, innerHeight]); addEventListener('resize', look); return () => removeEventListener('resize', look) }, [])
  const boxes = useRef<[string, number[]][]>([]), all = plan?.places ?? [], spots = [...all.flatMap(place => [place.at, ...place.rings.flat()]), [me.x, me.z] as Point], xs = spots.map(p => p[0]), zs = spots.map(p => p[1])
  const x0 = Math.min(...xs) - EDGE, z0 = Math.min(...zs) - EDGE, wide = Math.max(...xs) + EDGE - x0, long = Math.max(...zs) + EDGE - z0
  const low = size[1] < 500 && size[0] > size[1], k = Math.min((Math.min(size[0], 860) - (low ? 250 : 20)) / wide, (size[1] - (low ? 24 : 210)) / long), w = Math.round(wide * k), h = Math.round(long * k)
  useEffect(() => {
    const c = ref.current?.getContext('2d'); if (!c || !plan) return
    const fine = Math.min(2, Math.max(1, devicePixelRatio)), to = ([x, z]: Point): Point => [(x - x0) * k, (z - z0) * k], [bx, bz, right] = plan.box, s = plan.canvas.width / (right - bx), trace = (line: Point[]) => { c.beginPath(); line.forEach((p, i) => i ? c.lineTo(...to(p)) : c.moveTo(...to(p))) }
    c.canvas.width = w * fine; c.canvas.height = h * fine; c.scale(fine, fine); c.fillStyle = '#c9d3b4'; c.fillRect(0, 0, w, h); c.imageSmoothingQuality = 'high'; c.drawImage(plan.canvas, (x0 - bx) * s, (z0 - bz) * s, wide * s, long * s, 0, 0, w, h)
    for (const place of all) for (const ring of place.rings) { trace(ring); c.closePath(); c.fillStyle = place.id === aim?.id ? '#1d5fd1' : '#ffffffd9'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = '#13294b99'; c.stroke() }
    if (path) { trace(path.points); c.lineWidth = 4; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#1d6bff'; c.stroke() }
    const used: number[][] = [], [mx, my] = to([me.x, me.z]); c.font = `650 12px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; boxes.current = []
    for (const place of [...all].sort((a, b) => Number(b.id === aim?.id) - Number(a.id === aim?.id) || b.size - a.size)) {
      const at = to(place.at), half = c.measureText(place.name).width / 2 + 5, x = Math.max(half + 2, Math.min(w - half - 2, at[0])), y = Math.max(12, Math.min(h - 12, at[1])), box = [x - half, y - 10, x + half, y + 10], on = place.id === aim?.id
      if (!on && used.some(u => box[0] < u[2] && box[2] > u[0] && box[1] < u[3] && box[3] > u[1])) { c.beginPath(); c.arc(...at, 3, 0, 7); c.fillStyle = 'open' in place ? '#2c6a4c' : '#13294b'; c.fill(); continue }
      used.push(box); boxes.current.push([place.id, box]); c.beginPath(); c.roundRect(box[0], box[1], half * 2, 20, 6); c.fillStyle = on ? '#1d5fd1' : 'open' in place ? '#2c6a4c' : '#13294b'; c.fill(); c.fillStyle = '#fff'; c.fillText(place.name, x, y + .5)
    }
    if (aim && !aim.id) { c.beginPath(); c.arc(...to(aim.at), 6, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#1d5fd1'; c.stroke() }
    c.save(); c.translate(mx, my); c.rotate(-me.yaw); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 30, -Math.PI / 2 - .5, -Math.PI / 2 + .5); c.fillStyle = '#e0452e55'; c.fill(); c.restore(); c.beginPath(); c.arc(mx, my, 7, 0, 7); c.fillStyle = '#e0452e'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.stroke()
  })
  const pick = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect(), at: Point = [x0 + (event.clientX - rect.left) / k, z0 + (event.clientY - rect.top) / k], far = (p: Point) => Math.hypot(p[0] - at[0], p[1] - at[1])
    const near = all.filter(place => far(place.at) * k < 22).sort((a, b) => far(a.at) - far(b.at))[0], named = boxes.current.find(([, box]) => { const x = event.clientX - rect.left, y = event.clientY - rect.top; return x > box[0] && x < box[2] && y > box[1] && y < box[3] })?.[0], place = all.find(item => item.id === named) ?? all.find(item => item.rings.some(ring => inRing(...at, ring))) ?? near
    setAim(place ? { id: place.id, name: place.name, at: place.at } : { name: '고른 자리', at })
  }
  // 시험이 건물을 누를 수 있게 자리를 비율로 적어 둔다: data-h-main="0.41,0.62"
  const marks = Object.fromEntries(all.map(({ id, at }) => [`data-${id}`, `${((at[0] - x0) / wide).toFixed(4)},${((at[1] - z0) / long).toFixed(4)}`]))
  if (!plan) return null
  return <div className="big" role="dialog" aria-label="큰 지도" onPointerDown={event => { if (event.target === event.currentTarget) onClose() }}><div className={low ? 'side' : ''} style={{ width: low ? undefined : w + 12 }}>
    <header><h2>{name}</h2>{onTour && <button className="loop" onClick={onTour}><Route size={15} aria-hidden />한 바퀴</button>}<button autoFocus aria-label="큰 지도 닫기" onClick={onClose}><X size={18} /></button></header>
    <canvas ref={ref} {...marks} style={{ width: w, height: h }} role="img" aria-label="캠퍼스 전체" onPointerUp={pick} />
    <div className="foot">{aim ? <><p><b>{aim.name}</b> <span>{Math.round(Math.hypot(aim.at[0] - me.x, aim.at[1] - me.z) / 10) * 10}m</span></p><button onClick={() => onJump(aim)}><FastForward size={15} />바로 가기</button><button className="next" onClick={() => onWalk(aim)}><Footprints size={15} />걸어서 가기</button></> : <p><i />지금 자리 · 갈 곳을 누르세요</p>}</div>
  </div></div>
}
