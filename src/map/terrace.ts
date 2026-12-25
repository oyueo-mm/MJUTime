import * as THREE from 'three'
import type { Builder } from './builder'
import type { Point } from './campus'
import type { Deck, Solid } from './buildings'

/** 단의 맨 아래 선과 맨 위 선. 같은 순서끼리 이어진다. 자리는 항공사진, 단 수와 모양은 2025년 산책 영상 */
const LOW: Point[] = [[-361.4, 317.2], [-349.5, 317], [-346, 316.8], [-343, 316.7], [-340.6, 316.6], [-329.5, 316.1], [-327.5, 316], [-318, 315.6], [-316, 315.5], [-304.6, 315.1], [-302.6, 315], [-300, 314.9], [-298, 314.8], [-291, 314.5], [-287.6, 313.2], [-285.2, 310.6], [-284.3, 307], [-284.2, 301.3]]
const HIGH: Point[] = [[-361.4, 304], [-349.5, 304], [-346, 303.8], [-343, 303.7], [-340.6, 303.6], [-329.5, 303.2], [-327.5, 303.2], [-318, 302.9], [-316, 302.8], [-304.6, 302.6], [-302.6, 302.6], [-300, 302.5], [-298, 302.5], [-296, 302.4], [-295.2, 302.2], [-294.6, 301.9], [-294.3, 301.6], [-294.2, 301.3]]
/** 칸마다: 풀 단, 계단 통로, 위쪽만 통로(아래는 잔디 비탈), 위쪽만 풀 단 */
const KIND = ['hedge', 'steps', 'hedge', 'steps', 'lawn', 'lawnsteps', 'lawn', 'lawnsteps', 'lawn', 'steps', 'hedge', 'steps', 'hedge', 'hedge', 'hedge', 'hedge', 'hedge'] as const
const WALLS = [0, .13, .27, .62, .75, .88], WALK = [.37, .6]
const WALL = '#918d84', CAP = '#a8a49a', PAVE = '#d3ccbd'
const at = (i: number, t: number): Point => [LOW[i][0] + (HIGH[i][0] - LOW[i][0]) * t, LOW[i][1] + (HIGH[i][1] - LOW[i][1]) * t]
/** 단마다 심은 낮은 풀. 높이는 심을 때 단 위로 잡힌다 */
export const TERRACE_HEDGES = KIND.flatMap((kind, i) => { const rows = kind === 'hedge' ? [-.035, .05, .09, .175, .22, .31, .345, .665, .705, .795, .835, .93] : kind === 'lawn' ? [.665, .705, .795, .835, .93] : []; return rows.map(t => ({ line: [at(i, t), at(i + 1, t)], size: .29, gap: .5 })) })

/** 종합관 앞 비탈: 콘크리트 벽 여섯 단에 풀을 심고, 가운데로 산책로가 지난다. 동쪽 끝은 계단 쪽으로 둥글게 감는다 */
export function buildTerrace(b: Builder, field: number, street: (x: number) => number, decks: Deck[], solids: Solid[]) {
  const full = (i: number) => street(Math.min(HIGH[i][0], -297)) - field
  const cell = (i: number, t0: number, t1: number) => [at(i, t0), at(i + 1, t0), at(i + 1, t1), at(i, t1)]
  const lump = (ring: Point[], top: number, tone: string, from = field - .3) => { b.volume(ring, from, top, tone); solids.push({ ring, top, bottom: field - .4 }) }
  for (let i = 0; i < KIND.length; i++) {
    const kind = KIND[i], H = (full(i) + full(i + 1)) / 2, rise = H / WALLS.length, lawn = kind === 'lawn' || kind === 'lawnsteps', steps = kind === 'steps'
    WALLS.forEach((t, k) => {
      const end = WALLS[k + 1] ?? 1, top = field + rise * (k + 1), climb = steps || kind === 'lawnsteps' && k > 2; if (lawn && k < 2) return
      const deep = Math.hypot(at(i, 1)[0] - at(i, 0)[0], at(i, 1)[1] - at(i, 0)[1]), lip = .2 / deep
      if (lawn && k === 2) { // 잔디 비탈에서 산책로로
        const [a, c, d, e] = cell(i, .02, WALK[0]), y0 = field + .35, g = new THREE.BufferGeometry(); lump(cell(i, 0, .02), y0 + .04, WALL); g.setAttribute('position', new THREE.Float32BufferAttribute([a[0], y0, a[1], c[0], y0, c[1], d[0], top, d[1], a[0], y0, a[1], d[0], top, d[1], e[0], top, e[1]], 3)); g.computeVertexNormals(); b.add(g, '#8ba35a')
        const ring = cell(i, .02, WALK[0]); decks.push({ ring, at: (x, z) => { const f = (x - a[0]) / (c[0] - a[0]), z0 = a[1] + (c[1] - a[1]) * f, z1 = e[1] + (d[1] - e[1]) * f; return y0 + (top - y0) * Math.max(0, Math.min(1, (z0 - z) / (z0 - z1))) } }); lump(cell(i, WALK[0], end), top, PAVE)
      } else {
        lump(cell(i, t, end), top, climb ? '#c4bfb3' : WALL); if (climb) { const half = cell(i, t - .36 / deep, t); lump(half, top - rise / 2, '#cbc6ba') }
        else { b.volume(cell(i, t - .03 / deep, t + lip), top - .02, top + .03, CAP); const g1 = k === 2 ? WALK[0] : end; b.volume(cell(i, t + lip, g1 - .02 / deep), top, top + .05, '#7f9652'); decks.push({ ring: cell(i, t + lip, g1), at: () => top }) }
        if (k === 2 || climb) decks.push({ ring: cell(i, k === 2 ? WALK[0] : t, end), at: () => top }) // 아래 땅이 솟지 않게
        if (k === 2) b.volume(cell(i, WALK[0], WALK[1]), top, top + .06, PAVE)
      }
    })
    if (!steps && !lawn) b.volume(cell(i, -.075, -.062), field - .1, field + .16, CAP)
  }
  // 운동장과 단 사이 흙길
  const path: Point[] = [...LOW.slice(1).map(([x, z]): Point => [x, z + (x > -290 ? .2 : .95)]), [-281.7, 301.4], [-280.4, 313.7], [-271.6, 313.7], [-272.2, 317.6], [-346, 321.6], [-349.5, 321.6]]; b.volume(path, field - .05, field + .035, '#c2b292')
}
