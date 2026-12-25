/** 돌무늬: N x N 그림의 점마다, K x K 칸에 하나씩 흩어 놓은 돌 가운데 가장 가까운 것과 그다음까지의 거리를 잰다. 그림은 이어 붙는다.
 *  stretch는 돌마다 가로와 세로를 늘이는 정도. visit은 왼쪽 위부터 차례로: 점 번호, 가까운 거리, 그다음 거리, 돌 번호, 돌에서 잰 세로 자리 */
export function stones(N: number, K: number, spots: readonly (readonly number[])[], visit: (i: number, near: number, next: number, own: number, up: number) => void, stretch?: (spot: readonly number[]) => readonly [number, number]) {
  const SIDE = 25, sheet = new Float64Array(K * SIDE * 4), owner = new Int32Array(K * SIDE), scale = spots.map(spot => stretch?.(spot) ?? [1, 1] as const); let row = -1
  for (let y = 0; y < N; y++) {
    const J = Math.floor(y / N * K)
    if (J !== row) { row = J; for (let I = 0; I < K; I++) for (let dj = -2, k = I * SIDE; dj <= 2; dj++) for (let di = -2; di <= 2; di++, k++) { const own = (J + dj + K) % K * K + (I + di + K) % K, spot = spots[own]; owner[k] = own; sheet[k * 4] = spot[0] + Math.floor((I + di) / K) * N; sheet[k * 4 + 1] = spot[1] + Math.floor((J + dj) / K) * N; sheet[k * 4 + 2] = scale[own][0]; sheet[k * 4 + 3] = scale[own][1] } }
    for (let x = 0; x < N; x++) {
      const from = Math.floor(x / N * K) * SIDE; let a = 1e18, b = 1e18, best = from, up = 0
      for (let k = from; k < from + SIDE; k++) { const dx = (x - sheet[k * 4]) * sheet[k * 4 + 2], dy = (y - sheet[k * 4 + 1]) * sheet[k * 4 + 3], d = dx * dx + dy * dy; if (d < a) { b = a; a = d; best = k; up = dy } else if (d < b) b = d }
      visit(y * N + x, Math.sqrt(a), Math.sqrt(b), owner[best], up)
    }
  }
}
