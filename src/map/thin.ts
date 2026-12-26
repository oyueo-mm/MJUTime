/**
 * 땅 그물 줄이기. 평평하거나 고르게 기운 곳은 큰 삼각형으로, 턱과 비탈 끝은 촘촘히 남긴다.
 * 직각삼각형을 반으로 쪼개 가는 방식(RTIN)이라 크고 작은 조각이 만나는 곳에 틈이 없다.
 * tell(k, a, b)는 칸점 k를 빼고 a와 b를 곧게 이었을 때의 어긋남. 1을 넘으면 k를 남긴다.
 */
export function thin(cols: number, tell: (k: number, a: number, b: number) => number): Uint32Array {
  let size = 1; while (size < cols - 1) size *= 2
  const last = cols - 1, side = size + 1, worst = new Float32Array(side * side), own = new Float32Array(side * side).fill(-1)
  /** 삼각형 하나: 빗변의 두 끝(a, b)과 직각(c). 자식의 어긋남을 물려받는다 */
  const step = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, leaf: boolean) => {
    if (ax >= last && bx >= last && cx >= last || ay >= last && by >= last && cy >= last) return
    const mid = ((ay + by) >> 1) * side + ((ax + bx) >> 1), wide = ax > last || bx > last || ay > last || by > last
    let off = own[mid]; if (off < 0) off = own[mid] = wide ? Infinity : tell(((ay + by) >> 1) * cols + ((ax + bx) >> 1), ay * cols + ax, by * cols + bx) // 빗변을 맞댄 둘은 같은 값이라 한 번만 잰다
    if (wide || cx > last || cy > last) off = Infinity
    if (!leaf) { const p = worst[((ay + cy) >> 1) * side + ((ax + cx) >> 1)], q = worst[((by + cy) >> 1) * side + ((bx + cx) >> 1)]; if (p > off) off = p; if (q > off) off = q }
    if (off > worst[mid]) worst[mid] = off
  }
  // 작은 것부터: 한 변이 s인 칸의 변이 빗변인 것, 그 칸의 대각선이 빗변인 것. 대각선은 칸마다 엇갈린다
  for (let s = 2; s <= size; s *= 2) {
    const h = s / 2
    for (let y = 0; y <= size; y += s) for (let x = 0; x < size; x += s) { // 칸의 변. 직각은 양옆 칸의 가운데
      if (y > 0) { step(x, y, x + s, y, x + h, y - h, s === 2); step(y, x, y, x + s, y - h, x + h, s === 2) }
      if (y < size) { step(x, y, x + s, y, x + h, y + h, s === 2); step(y, x, y, x + s, y + h, x + h, s === 2) }
    }
    for (let y = 0; y < size; y += s) for (let x = 0; x < size; x += s) {
      if ((x + y) / s % 2 === 0) { step(x, y, x + s, y + s, x + s, y, false); step(x, y, x + s, y + s, x, y + s, false) } else { step(x + s, y, x, y + s, x, y, false); step(x + s, y, x, y + s, x + s, y + s, false) }
    }
  }
  const out: number[] = []
  const cut = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => {
    if (Math.min(ax, bx, cx) >= last || Math.min(ay, by, cy) >= last) return
    const mx = (ax + bx) >> 1, my = (ay + by) >> 1
    if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && worst[my * side + mx] > 1) { cut(cx, cy, ax, ay, mx, my); cut(bx, by, cx, cy, mx, my) }
    else out.push(ay * cols + ax, by * cols + bx, cy * cols + cx)
  }
  cut(0, 0, size, size, size, 0); cut(size, size, 0, 0, 0, size)
  return Uint32Array.from(out)
}
