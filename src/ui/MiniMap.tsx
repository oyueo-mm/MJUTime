import { Maximize2 } from 'lucide-react'
import { useEffect, useRef, type PointerEvent } from 'react'
import type { Engine } from '../map/engine'
import type { Path } from '../map/route'

export type Pose = { x: number; z: number; yaw: number }
const SPAN = 260
/** 걷는 동안 보이는 작은 지도. 북쪽이 위. 누르면 그 자리로 간다. 화면에 든 건물에는 이름을 적는다 */
export function MiniMap({ engine, path, listen, onJump, onOpen }: { engine: Engine; path: Path | null; listen: (draw: ((pose: Pose) => void) | null) => void; onJump: (x: number, z: number) => void; onOpen: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), last = useRef<Pose | null>(null)
  useEffect(() => {
    const canvas = ref.current!, c = canvas.getContext('2d')!, size = canvas.width, font = 11 * size / (canvas.clientWidth || 168), plan = engine.plan(); if (!plan) return
    const draw = (pose: Pose) => {
      last.current = pose; const scale = plan.canvas.width / (plan.box[2] - plan.box[0]), k = size / SPAN, to = (x: number, z: number): [number, number] => [(x - pose.x) * k + size / 2, (z - pose.z) * k + size / 2]
      c.fillStyle = '#c9d3b4'; c.fillRect(0, 0, size, size); c.drawImage(plan.canvas, (pose.x - SPAN / 2 - plan.box[0]) * scale, (pose.z - SPAN / 2 - plan.box[1]) * scale, SPAN * scale, SPAN * scale, 0, 0, size, size)
      if (path) { c.beginPath(); path.points.forEach((p, i) => i ? c.lineTo(...to(...p)) : c.moveTo(...to(...p))); c.lineWidth = 7; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#1d6bff'; c.stroke() }
      const corner = size * (1 - 38 / (canvas.clientWidth || 168)), used = [[corner, corner, size, size]]; c.font = `700 ${font}px "Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'
      for (const place of plan.places) {
        const { name, at } = place
        const [x, y] = to(...at), half = c.measureText(name).width / 2 + 5, box = [x - half, y - font * .7, x + half, y + font * .7]
        if (box[0] < 0 || box[1] < 0 || box[2] > size || box[3] > size || used.some(u => box[0] < u[2] && box[2] > u[0] && box[1] < u[3] && box[3] > u[1])) continue
        used.push(box); c.lineWidth = font * .34; c.strokeStyle = '#ffffffe6'; c.strokeText(name, x, y); c.fillStyle = 'open' in place ? '#1f5a3d' : '#13294b'; c.fillText(name, x, y)
      }
      c.save(); c.translate(size / 2, size / 2); c.rotate(-pose.yaw)
      const cone = c.createRadialGradient(0, 0, 0, 0, 0, 90); cone.addColorStop(0, '#1d5fd199'); cone.addColorStop(1, '#1d5fd100'); c.fillStyle = cone; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 90, -Math.PI / 2 - .55, -Math.PI / 2 + .55); c.fill()
      c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fillStyle = '#1d5fd1'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); c.restore()
    }
    listen(draw); const p = engine.debug(); draw(last.current ?? { x: p.camera[0], z: p.camera[2], yaw: p.yaw }); return () => listen(null)
  }, [engine, path, listen])
  const tap = (event: PointerEvent<HTMLCanvasElement>) => { const rect = event.currentTarget.getBoundingClientRect(), p = last.current; if (p) onJump(p.x + ((event.clientX - rect.left) / rect.width - .5) * SPAN, p.z + ((event.clientY - rect.top) / rect.height - .5) * SPAN) }
  return <div className="mini"><canvas ref={ref} width={336} height={336} role="img" aria-label="작은 지도" onPointerUp={tap} /><button aria-label="큰 지도 펼치기" onClick={onOpen}><Maximize2 size={14} /></button></div>
}
