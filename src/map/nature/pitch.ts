import type { Grain } from '../grain'
import type { Point } from '../campus'
import { GRASS, TURF } from './track'

/**
 * 자연캠 경기장 바닥 그림.
 * 소운동장은 2026년 9월에 인조잔디 축구장이 됐다. 크기(94.7×53.6m)와 자리는 용인시 준공식 영상의 카메라를 선 자리로 풀어 구했고(오차 1m 안팎), 두 빛 줄무늬도 거기서 쟀다.
 * 풋살장·농구장은 항공사진과 2025년 거리뷰.
 */
const MID: Point = [2.2, 194.8], U: Point = [-.587, .81], V: Point = [.81, .587]
export const LONG = 94.7, WIDE = 53.6
/** 소운동장 자리. u는 북동 골대에서 남서 골대 쪽, v는 서쪽 찻길에서 동쪽 울타리 쪽 */
export const small = (u: number, v: number): Point => [MID[0] + U[0] * u + V[0] * v, MID[1] + U[1] * u + V[1] * v]
/** 인조잔디가 깔린 데까지. 북서쪽 모서리는 찻길 비탈에 깎인다 */
export const SMALL: Point[] = ([[-45.4, -29.4], [-49.2, -25], [-50.6, -8], [-51.6, 14], [-52.4, 30.6], [50, 30.6], [50, -29.4]] as Point[]).map(p => small(...p))
/** 풋살장 울타리 네 모서리와 농구장 두 면 */
export const FUTSAL: Point[] = [[146, -240], [139, -216.4], [180, -203.8], [187.4, -227.4]]
const HOOPS: Point[][] = [[[209.2, -271], [200.6, -245.3], [213.5, -241], [222.1, -266.7]], [[198.6, -240.4], [190, -214.7], [202.9, -210.4], [211.5, -236.1]]]
/** 원본 지도에 있던 예전 흙 운동장과 풋살장: 여기서 새로 그린다 */
export const OLD: Point[] = [[2, 194], [163.4, -221.8], [-38, 255], [-60, 302]]
/** 주차장 남쪽, 오래된 콘크리트 바닥 */
const LOT: Point[] = [[121.6, -246], [138.4, -243.6], [145.2, -241], [137, -216], [133, -224], [124, -234]]
/** 서쪽 테니스장 두 단 */
export const WEST: Point[][] = [[[-64.2, 217.4], [-5.3, 263.6], [-26.5, 291], [-84.7, 243.8], [-64.2, 217.4]], [[-64.2, 276.6], [-30, 300], [-54, 326], [-85.4, 302], [-64.2, 276.6]]]
export const TENNIS: Point[] = [[-67.6, 238], [-53.3, 249.3], [-38.6, 260.7], [-24.3, 271.8], [-65.8, 296], [-52, 307]]
/** 관중석 위 나무 띠. 짙은 흙이 아니라 마른 풀이 섞인 누런 흙이다 */
export const DRY = '#a8946f'

/** 인조잔디: 풀잎이 돋지 않는다 */
export const FAKE: Point[][] = [SMALL, FUTSAL, GRASS, ...TURF]

type Fill = (ring: Point[], color: string, kind?: Grain) => void
/** 네 모서리 판의 가운데로 옮기고, 첫 점에서 끝 점으로 가는 쪽을 가로로 눕힌다 */
function lay(c: CanvasRenderingContext2D, [a, , e, g]: Point[], draw: (w: number, h: number) => void) {
  const x = g[0] - a[0], z = g[1] - a[1]; c.save(); c.translate((a[0] + e[0]) / 2, (a[1] + e[1]) / 2); c.rotate(Math.atan2(z, x)); draw(Math.hypot(x, z), Math.hypot(e[0] - g[0], e[1] - g[1])); c.restore()
}
export function grounds(c: CanvasRenderingContext2D, fill: Fill, seen: (ring: Point[], m?: number) => boolean) {
  const row = (...p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke() }
  const arc = (x: number, z: number, r: number, from = 0, to = Math.PI * 2) => { c.beginPath(); c.arc(x, z, r, from, to); c.stroke() }
  const chalk = (w = .12) => { c.strokeStyle = '#f3f2ec'; c.lineWidth = w; c.lineCap = 'butt' }
  fill(LOT, '#bfb8ab', 'asphalt'); fill([[-85.4, 302], [-64.2, 276.6], [-66.8, 274], [-88.4, 299.6]], '#b3a88f', 'loose'); for (const ring of WEST) fill(ring, '#79a88a', 'asphalt')
  // 서쪽 테니스 코트 여섯 면. 자리는 항공사진
  for (const [x, z] of TENNIS) if (seen([[x, z]], 16)) {
    c.save(); c.translate(x, z); c.rotate(Math.atan2(.785, -.62)); chalk(.1); c.fillStyle = '#5182b0'; c.fillRect(-11.9, -5.5, 23.8, 11); c.strokeRect(-11.9, -5.5, 23.8, 11); for (const t of [-1, 1]) { row(-11.9, t * 4.1, 11.9, t * 4.1); row(t * 6.4, -4.1, t * 6.4, 4.1) } row(-6.4, 0, 6.4, 0); c.restore()
  }
  if (seen(SMALL)) {
    fill(SMALL, '#4a7a3a', 'grass')
    // 잔디 두 빛: 4.2m마다 바뀐다
    for (let u = -LONG / 2 + 1.4 - 4.2 * 2; u < 50; u += 8.4) { const a = Math.max(u, -LONG / 2 - 3), e = Math.min(u + 4.2, 50); if (e > a) fill([small(a, -29.4), small(e, -29.4), small(e, 30.6), small(a, 30.6)].map((p, i) => a < -45 && (i === 0 || i === 3) ? small(a, i ? 30.6 : -25) : p), '#5e7f3d', 'grass') }
    c.save(); c.translate(...MID); c.rotate(Math.atan2(U[1], U[0])); chalk(.17); const a = LONG / 2, b = WIDE / 2
    c.strokeRect(-a, -b, LONG, WIDE); row(0, -b, 0, b); arc(0, 0, 9.15); arc(0, 0, .16)
    for (const s of [-1, 1]) {
      c.strokeRect(s > 0 ? a - 16.5 : -a, -20.16, 16.5, 40.32); c.strokeRect(s > 0 ? a - 5.5 : -a, -9.16, 5.5, 18.32); arc(s * (a - 11), 0, .16)
      const turn = Math.acos(5.5 / 9.15); arc(s * (a - 11), 0, 9.15, (s > 0 ? Math.PI : 0) - turn, (s > 0 ? Math.PI : 0) + turn)
      for (const t of [-1, 1]) { const from = s > 0 ? t > 0 ? Math.PI : Math.PI / 2 : t > 0 ? -Math.PI / 2 : 0; arc(s * a, t * b, 1, from, from + Math.PI / 2) }
    }
    c.restore()
  }
  if (seen(FUTSAL)) {
    // 풋살장: 무늬 없는 짙은 잔디에 큰 반원
    fill(FUTSAL, '#3b7443', 'grass')
    lay(c, FUTSAL, (w, h) => { chalk(.1); const a = w / 2 - 1.3, b = h / 2 - 1.5; c.strokeRect(-a, -b, a * 2, b * 2); row(0, -b, 0, b); arc(0, 0, 3); arc(0, 0, .12); for (const s of [-1, 1]) { const g = s * a; arc(g, -1.6, 6, s > 0 ? Math.PI : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : 0); arc(g, 1.6, 6, s > 0 ? Math.PI / 2 : 0, s > 0 ? Math.PI : Math.PI / 2); row(g - s * 6, -1.6, g - s * 6, 1.6) } })
  }
  for (const ring of HOOPS) if (seen(ring)) {
    // 농구장: 옅은 풀빛 한 가지, 자유투 칸은 줄로만
    fill(ring, '#8dbb99', 'asphalt')
    lay(c, [ring[1], ring[2], ring[3], ring[0]], (w, h) => { chalk(.08); const a = w / 2 - .3, b = h / 2 - .3; c.strokeRect(-a, -b, a * 2, b * 2); row(0, -b, 0, b); arc(0, 0, 1.8); for (const s of [-1, 1]) { c.strokeRect(s > 0 ? a - 5.8 : -a, -2.45, 5.8, 4.9); arc(s * (a - 5.8), 0, 1.8); arc(s * (a - 1.6), 0, Math.min(b - .3, 6.25), s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); for (const t of [-1, 1]) row(s * a, t * Math.min(b - .3, 6.25), s * (a - 1.6), t * Math.min(b - .3, 6.25)) } })
  }
}
