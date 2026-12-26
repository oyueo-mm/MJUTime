import * as THREE from 'three'
import type { Point } from '../campus'
import type { ArtName } from '../prints'
import type { Kit } from '../yards'
import { Sheets } from '../library'
import { mix } from '../masonry'
import { laid } from '../paint'
import { BACK, verge, WALL } from './corner-plan'
import { nearby } from './near'
import { side } from './side'

/**
 * 제1공학관 북동쪽 모퉁이: 돌 축대와 그 위 잔디 비탈, 길을 마주 보는 현수막 틀, 벽 앞 풀띠의 게시판 둘.
 * 자리는 항공사진, 생김새는 2024년과 2025년 거리뷰와 탐방 영상에서 땄다.
 * 어림: 축대 높이, 둘째 게시판의 끝, 게시물의 글
 */
function bank(k: Kit) {
  const s = new Sheets(), line = WALL.map(([x, z]): Point => [x, z]), low = line.map(p => k.soil(...p)), tops = WALL.map((p, i) => low[i] + p[2])
  // 돌벽은 한 줄로 이어 무늬가 모퉁이를 돈다
  const near = (p: Point) => { let best = 1e9, at = 0; for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], l = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2, f = Math.max(0, Math.min(1, ((p[0] - a[0]) * (c[0] - a[0]) + (p[1] - a[1]) * (c[1] - a[1])) / l)), q = mix(a, c, f), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < best) { best = d; at = i - 1 + f } } return at }
  const rise = (list: number[]) => (p: Point) => { const f = near(p), i = Math.min(list.length - 2, Math.floor(f)); return list[i] + (list[i + 1] - list[i]) * (f - i) }, top = rise(tops), foot = rise(low)
  s.band(line, p => foot(p) - .9, top, 'field'); k.out.push(...s.finish())
  // 윗면에 얹힌 돌 한 줄: 풀과 벽이 맞닿는 턱
  for (let i = 1, n = 0; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), t = -Math.atan2(c[1] - a[1], c[0] - a[0]), m = Math.max(1, Math.round(d / .62)); for (let j = 0; j < m; j++, n++) { const p = mix(a, c, (j + .5) / m), h = .2 + Math.abs(Math.sin(n * 3.7)) * .09; k.b.add(new THREE.BoxGeometry(d / m - .03, h, .34).rotateY(t + Math.sin(n * 5.3) * .05).translate(p[0], top(p) + h / 2 - .13, p[1]), ['rock#6d6e68', 'rock#7d7d75', 'rock#62645f'][n % 3]) }
    k.solid((a[0] + c[0]) / 2 , (a[1] + c[1]) / 2, d, .5, t, Math.max(tops[i - 1], tops[i]) + .1, Math.min(low[i - 1], low[i]) - 1) }
  // 잔디 비탈: 축대 윗면에서 뒤 땅까지 다섯 켜로 부드럽게 이어진다
  const at: number[] = [], paint: number[] = [], ROWS = 6, row = (p: Point, q: Point, h: number) => Array.from({ length: ROWS + 1 }, (_, j) => { const f = j / ROWS, [x, z] = mix(p, q, f), e = f * f * (3 - 2 * f), y = h + (k.soil(...q) - h) * e; return [x, j === ROWS ? k.soil(x, z) - .12 : j ? Math.max(y, k.soil(x, z) + .05) : h, z] })
  let last: number[][] | null = null; for (let i = 1; i < line.length; i++) { const m = Math.max(1, Math.round(Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) / 1.1)); for (let j = i > 1 ? 1 : 0; j <= m; j++) { const f = j / m, now = row(mix(line[i - 1], line[i], f), mix(BACK[i - 1], BACK[i], f), tops[i - 1] + (tops[i] - tops[i - 1]) * f)
    if (last) for (let r = 0; r < ROWS; r++) { const [a, c, d, e] = [last[r], now[r], now[r + 1], last[r + 1]]; for (const v of [a, c, d, a, d, e]) { at.push(...v); paint.push(v[0] / 7, v[2] / 7) } const mid = (a[1] + c[1] + d[1] + e[1]) / 4; k.deck([a, c, d, e].map(([x, , z]): Point => [x, z]), () => mid) } last = now } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(paint, 2)); g.computeVertexNormals(); if (g.getAttribute('normal').getY(0) < 0) { const p = g.getAttribute('position'), u = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 3) for (const a of [p, u]) for (let c = 0; c < a.itemSize; c++) { const v = a.getComponent(i + 1, c); a.setComponent(i + 1, c, a.getComponent(i + 2, c)); a.setComponent(i + 2, c, v) } g.computeVertexNormals() }
  // 켜마다 모난 그늘이 지지 않게 법선을 위로 누인다
  { const n = g.getAttribute('normal'); for (let i = 0; i < n.count; i++) { const v = new THREE.Vector3(n.getX(i) * .4, n.getY(i), n.getZ(i) * .4).normalize(); n.setXYZ(i, v.x, v.y, v.z) } }
  const lawn = new THREE.Mesh(g, laid('grass', '#7f9f55')); lawn.receiveShadow = true; k.out.push(lawn)
  // 윗면에서 늘어진 덩굴: 북쪽 벽에만 무성하다
  for (let i = 1, n = 0; i < 6; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), out: Point = [(c[1] - a[1]) / d, -(c[0] - a[0]) / d]; for (let m = .5; m < d; m += .95, n++) { const p = mix(a, c, m / d), r = Math.sin(n * 7.3 + i), h = top(p) - foot(p); if (h > 1.2 && n % 5 !== 3) { k.grow(p[0] + out[0] * .05, top(p) - .3, p[1] + out[1] * .05, 4, .42 + r * .1); if (r > .1) k.grow(p[0] + out[0] * .04, top(p) - .8 - r * .5, p[1] + out[1] * .04, 4, .3) } } }
}

/** 현수막 틀: 사다리처럼 짠 쇠기둥 둘과 위를 잇는 들보. 앞이 길을 본다 */
function frame(k: Kit) {
  const A: Point = [44.5, -145], C: Point = [41, -150.3], d = Math.hypot(C[0] - A[0], C[1] - A[1]), u: Point = [(C[0] - A[0]) / d, (C[1] - A[1]) / d], yaw = -Math.atan2(u[1], u[0]), g = Math.max(k.soil(...A), k.soil(...C)), steel = '#b9bfc0', tall = 4.7, wide = .34, bar = (m0: number, m1: number, h0: number, h1: number, t = .06) => k.b.box(Math.abs(m1 - m0), h1 - h0, t, A[0] + u[0] * (m0 + m1) / 2, g + (h0 + h1) / 2, A[1] + u[1] * (m0 + m1) / 2, steel, yaw)
  for (const m of [0, d - wide]) { for (const e of [0, wide]) bar(m + e - .03, m + e + .03, -.6, tall); for (let h = .35; h < tall; h += .42) bar(m, m + wide, h, h + .035, .035); const [x, z] = [A[0] + u[0] * (m + wide / 2), A[1] + u[1] * (m + wide / 2)]; k.solid(x, z, .42, .1, yaw, g + tall, g - 1); k.b.box(.6, .12, .4, x, g + .02, z, '#a9a79f', yaw) }
  for (const h of [tall - .42, tall - .06]) bar(0, d, h, h + .06); for (let m = wide; m < d - .2; m += .5) bar(m, m + .03, tall - .4, tall - .04, .03)
  { const [x, z] = [A[0] + u[0] * d / 2, A[1] + u[1] * d / 2], n: Point = [Math.sin(yaw), Math.cos(yaw)]; { const c = Math.cos(yaw) * .36, e = Math.sin(yaw) * .36, X = x + n[0] * .08, Z = z + n[1] * .08; k.hang('seal', [X - c, g + tall + .2, Z + e], [X + c, g + tall + .2, Z - e], .72, { to: false, bow: 0, sag: 0 }) }
    for (const [i, art] of (['winter', 'grant', 'study'] as const).entries()) k.banner(art, x + n[0] * .05, z + n[1] * .05, 5.05, .94, 3.98 - i * 1.12, yaw, { base: g, to: [[A[0] + u[0] * wide, A[1] + u[1] * wide], [A[0] + u[0] * (d - wide), A[1] + u[1] * (d - wide)]], wrap: .06 }) }
}

/** 게시판 하나: 짙은 기둥 넷, 왼쪽 좁은 제목 칸, 넓은 옅은 판, 앞으로 내민 지붕 */
function board(k: Kit, m0: number, art: ArtName, side0: ArtName) {
  const long = 4.7, s = side(verge(m0, 2.62), verge(m0 + long, 2.62), verge(m0, 0)), y = Math.max(k.y(...s.at(0)), k.y(...s.at(long))) + .02, f = side(verge(m0, 2.62), verge(m0 + long, 2.62), verge(m0, 0), y), dark = '#34393c', trim = '#51585b', { fine, close } = nearby({ add: (o: THREE.Object3D) => { k.out.push(o) } } as unknown as THREE.Group, s.at(long / 2), y + 1, 110), { b } = k
  // 앞에서 보아 왼쪽은 m이 큰 쪽이다(길에서 벽을 본다)
  const at = (l: number) => long - l
  for (const l of [.1, 1.12, 1.5, long - .1]) f.box(b, at(l) - .09, at(l) + .09, -.7, 2.3, -.1, .1, dark); for (const l of [.1, 1.12, 1.5, long - .1]) f.box(b, at(l) - .16, at(l) + .16, -.6, .07, -.24, .24, trim)
  // 좁은 칸과 넓은 칸의 판, 위아래 턱
  for (const [l0, l1] of [[.19, 1.03], [1.59, long - .19]]) { f.box(b, at(l1), at(l0), .55, 2.12, -.02, .08, '#d4d8d7'); f.box(b, at(l1), at(l0), .42, .56, -.09, .1, trim); f.box(b, at(l1), at(l0), 2.08, 2.24, -.09, .1, dark) }
  const pin = (name: ArtName, l0: number, l1: number, h1: number, tall: number) => k.hang(name, [f.at(at(l0), -.035)[0], y + h1, f.at(at(l0), -.035)[1]], [f.at(at(l1), -.035)[0], y + h1, f.at(at(l1), -.035)[1]], tall, { to: false, bow: .004, sag: 0 })
  pin(side0, .26, .96, 2.02, 1.36); pin(art, 1.68, long - .28, 2.03, 1.4)
  for (let i = 0; i < 3; i++) f.box(fine, at(.36 + i * .25), at(.18 + i * .25) , .58, .78, -.075, -.03, '#aeb7b9')
  // 지붕: 가운데가 부른 얇은 쇠판이 길 쪽으로 더 나오고, 기둥마다 받침이 선다
  { const n = 7, arc = (t: number): Point => [-1.02 + 1.6 * t, 2.3 + .3 * Math.sin((.12 + t * .8) * Math.PI)]; for (let i = 0; i < n; i++) { const [k0, h0] = arc(i / n), [k1, h1] = arc((i + 1) / n), [x0, z0] = f.at(-.16, k0), [x1, z1] = f.at(long + .16, k0), [x2, z2] = f.at(long + .16, k1), [x3, z3] = f.at(-.16, k1); for (const [e, tone] of [[0, i ? '#7d8c84' : '#c9d0cb'], [-.045, '#aab2ad']] as const) k.face([[x0, y + h0 + e, z0], [x1, y + h0 + e, z1], [x2, y + h1 + e, z2], [x3, y + h1 + e, z3]], tone) }
    for (const t of [0, 1]) { const [e, h] = arc(t); f.box(b, -.18, long + .18, h - .07, h + .02, e - .03, e + .03, '#dfe4df') }
    for (const l of [.1, 1.12, 1.5, long - .1]) { const g = Array.from({ length: 5 }, (_, i) => arc(i / 4)); for (let i = 0; i < 4; i++) { const [k0, h0] = g[i], [k1, h1] = g[i + 1]; f.box(b, at(l) - .05, at(l) + .05, Math.min(h0, h1) - .16, Math.max(h0, h1) - .05, k0, k1, dark) } } }
  close(); const [x, z] = s.at(long / 2); k.solid(x, z, long, .4, s.yaw, y + 2.5, y - 1)
}

/** 축대 위 건물 벽을 따라 선 실외기 울타리 */
function units(k: Kit) {
  const s = side([46, -140], [-25.4, -93.6], [16, -108]), group: THREE.Object3D[] = [], { fine, close } = nearby({ add: (o: THREE.Object3D) => { group.push(o) } } as unknown as THREE.Group, s.at(9), k.y(...s.at(9, -1)) + 1, 120)
  for (let i = 0; i < 7; i++) { const m = 2.2 + i * 2.35, y = Math.max(...[[m, -.4], [m + 1.9, -.4], [m, -1.6], [m + 1.9, -1.6]].map(([a, c]) => k.soil(...s.at(a, c)))), f = side([46, -140], [-25.4, -93.6], [16, -108], y); f.box(k.b, m - .12, m + 2.02, -1, .16, -1.72, -.2, '#b3b1a8'); f.box(k.b, m, m + 1.9, .16, 1.86, -1.55, -.3, '#cdd1cf'); f.box(k.b, m + .09, m + 1.81, .28, 1.72, -1.58, -1.4, '#4b5356'); f.box(k.b, m + .92, m + .98, .28, 1.72, -1.61, -1.5, '#cdd1cf'); for (let h = .4; h < 1.7; h += .16) f.box(fine, m + .09, m + 1.81, h, h + .035, -1.63, -1.57, '#8f989a'); const [x, z] = f.at(m + .95, -.95); k.solid(x, z, 2.1, 1.5, f.yaw, y + 1.9, y - 1) }
  close(); k.out.push(...group)
}

export function corner15(k: Kit) { bank(k); frame(k); board(k, .1, 'postA', 'postC'); board(k, 5.9, 'postB', 'postD'); units(k) }
