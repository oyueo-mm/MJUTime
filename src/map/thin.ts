/**
 * 땅 그물 줄이기. 평평하거나 고르게 기운 곳은 큰 삼각형으로, 턱과 비탈 끝은 촘촘히 남긴다.
 * 직각삼각형을 반으로 쪼개 가는 방식(RTIN)이라 크고 작은 조각이 만나는 곳에 틈이 없다.
 * tell(k, a, b)는 칸점 k를 빼고 a와 b를 곧게 이었을 때의 어긋남. 1을 넘으면 k를 남긴다.
 */
export function thin(cols: number, tell: (k: number, a: number, b: number) => number): Uint32Array {
  let size = 1; while (size < cols - 1) size *= 2
  const last = cols - 1, side = size + 1, worst = new Float32Array(side * side), own = new Float32Array(side * side).fill(-1), all = size * size * 2 - 2, least = all - size * size
  // 작은 삼각형부터 거슬러 올라가며 자식의 어긋남을 부모에 물려준다
  for (let i = all - 1; i >= 0; i--) {
    let id = i + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0
    if (id & 1) bx = by = cx = size; else ax = ay = cy = size
    while ((id >>= 1) > 1) { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (id & 1) { bx = ax; by = ay; ax = cx; ay = cy } else { ax = bx; ay = by; bx = cx; by = cy } cx = mx; cy = my }
    if (Math.min(ax, bx, cx) >= last || Math.min(ay, by, cy) >= last) continue
    const mx = (ax + bx) >> 1, my = (ay + by) >> 1, mid = my * side + mx
    let off = own[mid]; if (off < 0) off = Math.max(ax, bx) > last || Math.max(ay, by) > last ? Infinity : tell(my * cols + mx, ay * cols + ax, by * cols + bx) // 빗변을 맞댄 둘은 같은 값이라 한 번만 잰다
    own[mid] = off; if (Math.max(ax, bx, cx) > last || Math.max(ay, by, cy) > last) off = Infinity
    if (i < least) off = Math.max(off, worst[((ay + cy) >> 1) * side + ((ax + cx) >> 1)], worst[((by + cy) >> 1) * side + ((bx + cx) >> 1)])
    if (off > worst[mid]) worst[mid] = off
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
