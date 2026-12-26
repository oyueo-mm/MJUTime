import * as THREE from 'three'
import type { Point } from '../campus'
import type { Kit, Yard } from '../yards'
import { kerb, type Tree } from './draw'
import { nearby } from './near'
import { side } from './side'

/**
 * 제2공학관 남서쪽 모퉁이: 서쪽 벽 밑으로 길게 파인 채광 마당과 그 난간, 침목을 박은 잔디 비탈, 둥글게 도는 찻길 턱과 붉은 시선봉
 * 자리는 항공사진, 생김새는 2025년 거리뷰 네 자리. 어림: 마당 바닥 깊이와 그 안의 떨기
 */
const W2 = side([-5.3, 34.3], [-47.3, -31.7], [-18.8, -3.6])
/** 벽에서 마당 바깥벽까지, 마당의 두 끝 */
const OUT = 5, FROM = .4, TO = 18.4
export const WELL2: { ring: Point[]; foot: Point; up: number } = { ring: W2.quad(FROM, TO, -OUT, .4), foot: [-21.5, 41.3], up: -1.3 }
/** 찻길 턱. 서쪽 길에서 남쪽 길로 둥글게 돈다 */
const TURN: Point[] = [[-24.7, 22], [-22.7, 26], [-20.4, 31.6], [-18.2, 36], [-15, 38.9], [-10.6, 40], [-6, 39.2], [-1.4, 37.5], [5.6, 35.6], [13.5, 33.8]]
const PALE = '#a9b0b3', RIM = '#92989b'

export const back2: Partial<Yard> = {
  floors: [
    { ring: [...TURN, [14.4, 37], [6, 39.4], [0, 41], [-7, 43], [-16, 44], [-22, 40], [-26, 31], [-28, 24]], look: 'asphalt' },
    { ring: [...TURN, [14, 31], [9.9, 24.2], [-5.3, 34.4], [-16, 17.6], [-22, 20]], look: 'grass' },
  ],
  lines: [kerb(...TURN)],
  trees: [[-6.8, 37.9, 4, 1.2], [-1.8, 35.6, 4, .95], [-14.6, 34.8, 0, .45], [9.8, 31, 0, .95], [14.6, 31.4, 8, .6]] as Tree[],
  // 덧심긴 나무가 들어서지 않게. 이 잔디에는 떨기 둘뿐이다
  clear: [[[-6, 33.4], [6, 28], [8.4, 33.4], [-4, 38.4]]],
  build: (k: Kit) => {
    const G = k.y(...WELL2.foot) - .1, floor = G + WELL2.up, [n, s, e] = [W2.at(TO, -OUT), W2.at(FROM, -OUT), W2.at(FROM, 0)], out = (p: Point, m: number, o: number): Point => [p[0] + W2.u[0] * m - W2.n[0] * o, p[1] + W2.u[1] * m - W2.n[1] * o]
    const yn = k.y(...out(n, 0, .6)) + .16, ys = Math.max(k.y(...out(s, 2, .6)) + .1, yn - .9), rail = 1.15, { fine, close } = nearby({ add: (o: THREE.Object3D) => { k.out.push(o) } } as unknown as THREE.Group, s, ys, 170)
    // 바닥과 바깥 두 벽. 나올 길이 없어 걸어 들어가지 못한다
    k.b.volume(WELL2.ring, floor - .4, floor + .03, '#66704a'); k.blocks.push({ ring: WELL2.ring, top: ys + 1.1, bottom: floor - .4 })
    k.lean(n, s, .3, yn, ys, RIM, undefined, { from: floor - .5 }); k.lean(s, e, .3, ys, ys, RIM, undefined, { from: floor - .5 }); { const q = W2.at(TO, .1); k.lean(q, n, .3, yn, yn, RIM, undefined, { from: floor - .5 }) }
    for (const [a, c, ya, yc] of [[n, s, yn, ys], [s, e, ys, ys]] as const) {
      const d = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), posts = Math.round(d / 1.9), at = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f], [mx, mz] = at(.5)
      for (const h of [.12, rail]) k.b.add(new THREE.BoxGeometry(Math.hypot(d, yc - ya), .06, .06).rotateZ(Math.atan2(yc - ya, d)).rotateY(yaw).translate(mx, (ya + yc) / 2 + h, mz), PALE)
      for (let i = 0; i <= posts; i++) { const [x, z] = at(i / posts); k.b.box(.07, rail, .07, x, ya + (yc - ya) * i / posts + rail / 2, z, PALE, yaw) }
      for (let m = .15; m < d; m += .15) { const [x, z] = at(m / d); fine.box(.03, rail - .12, .03, x, ya + (yc - ya) * m / d + rail / 2 + .06, z, PALE, yaw) }
      k.solid(mx, mz, d, .12, yaw, Math.max(ya, yc) + rail, Math.min(ya, yc) - 1)
    }
    // 잔디 비탈에 두 무더기로 박은 침목
    { const a: Point = [-12.6, 37.6], c: Point = [-20.9, 24.6], yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]); for (let i = 0; i < 20; i++) { if (i > 8 && i < 12) continue; const f = (i + .5) / 20, x = a[0] + (c[0] - a[0]) * f + Math.sin(i * 7) * .07, z = a[1] + (c[1] - a[1]) * f; k.b.box(.24, .16, 1.55 + Math.sin(i * 5) * .1, x, k.y(x, z) + .02, z, i % 3 ? '#8b8375' : '#7b7265', yaw + Math.sin(i * 3) * .04) } }
    // 턱을 따라 선 붉은 시선봉: 흰 반사띠 두 줄
    let run = 0; for (let i = 1; i < TURN.length; i++) { const [a, c] = [TURN[i - 1], TURN[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]); for (; run < d; run += 2.3) { const f = run / d, x = a[0] + (c[0] - a[0]) * f + (a[1] - c[1]) / d * .55, z = a[1] + (c[1] - a[1]) * f + (c[0] - a[0]) / d * .55, y = k.y(x, z); if (z < 29) continue; fine.add(new THREE.CylinderGeometry(.04, .045, .74, 8).translate(x, y + .4, z), '#d4502c'); fine.add(new THREE.CylinderGeometry(.11, .13, .05, 10).translate(x, y + .03, z), '#3a3a3a'); for (const h of [.52, .64]) fine.add(new THREE.CylinderGeometry(.047, .047, .05, 8).translate(x, y + h, z), '#eceae4') } run -= d }
    close()
  },
}
