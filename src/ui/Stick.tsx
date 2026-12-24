import { useState, type PointerEvent } from 'react'

export function Stick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const [at, setAt] = useState<[number, number]>([0, 0])
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect(), x = (event.clientX - rect.left) / rect.width * 2 - 1, y = (event.clientY - rect.top) / rect.height * 2 - 1, k = 1 / Math.max(1, Math.hypot(x, y))
    setAt([x * k, y * k]); onMove(x * k, y * k)
  }
  const end = () => { setAt([0, 0]); onMove(0, 0) }
  return <div className="stick" aria-hidden onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); move(event) }} onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event) }} onPointerUp={end} onPointerCancel={end}><i style={{ transform: `translate(${at[0] * 34}px,${at[1] * 34}px)` }} /></div>
}
