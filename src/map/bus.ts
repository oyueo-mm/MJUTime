import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BASE, LONG, NOSE, spot, Traffic, tracks, WIDE, type Bus, type Light, type Line, type Person, type Track } from './busline'
import type { Point } from './campus'
import type { Ground, MapData } from './geo'
import { glassy } from './glass'
import { signalHeads } from './props'
import { lamp } from './skin'
import type { Street } from './street'

/** 정문 앞 큰길을 다니는 7734번과 7612번. 길과 움직임은 busline.ts.
 *  생김새는 2026년 7월 거리뷰에 찍힌 두 버스: 연두 차체, 검은 창 띠, 앞 전광판의 노란 번호, 옆과 뒤의 흰 번호.
 *  7612는 지붕 옆에 흰 물결이 있는 전기버스, 7734는 앞 지붕에 가스통 덮개가 솟은 차. 광고와 회사 표시는 뺐다. 치수는 어림(11m급 저상버스). */
const HALF = WIDE / 2, FRONT = BASE / 2 + NOSE, REAR = FRONT - LONG, AXLE = BASE / 2, WHEEL = .48
const GREEN = '#5ccb42', SHADE = '#49a934', BLACK = '#121416', PANE = '#1d2427', WHITE = '#eef0ec', TRIM = '#26292b'
/** 가까이서만 자세히 그린다(m) */
const NEAR = 95, FAR = 1500
type Vec = [number, number, number]

/** 세모를 모아 한 덩어리로. 앞은 +z, 문이 있는 오른쪽은 -x, 바닥은 0 */
class Shell {
  readonly at: number[] = []; readonly normal: number[] = []; readonly tone: number[] = []; private readonly color = new THREE.Color()
  tri(p: Vec[], color: string, normals?: Vec[]) {
    const [a, b, c] = p, n = normals ?? (() => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], d = Math.hypot(x, y, z) || 1, one: Vec = [x / d, y / d, z / d]; return [one, one, one] })()
    this.color.set(color); p.forEach((q, i) => { this.at.push(...q); this.normal.push(...n[i]); this.tone.push(this.color.r, this.color.g, this.color.b) })
  }
  quad(a: Vec, b: Vec, c: Vec, d: Vec, color: string, n?: Vec[]) { this.tri([a, b, c], color, n && [n[0], n[1], n[2]]); this.tri([a, c, d], color, n && [n[0], n[2], n[3]]) }
  add(g: THREE.BufferGeometry, color: string) { const f = g.index ? g.toNonIndexed() : g, p = f.getAttribute('position'), n = f.getAttribute('normal'), v = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number): Vec => [a.getX(i), a.getY(i), a.getZ(i)]; for (let i = 0; i < p.count; i += 3) this.tri([v(p, i), v(p, i + 1), v(p, i + 2)], color, [v(n, i), v(n, i + 1), v(n, i + 2)]); f.dispose(); g.dispose() }
  /** 안쪽에서 보는 상자 */
  room(w: number, h: number, d: number, x: number, y: number, z: number, color: string) { const g = new THREE.BoxGeometry(w, h, d).scale(-1, 1, 1), n = g.getAttribute('normal'); for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); this.add(g.translate(x, y, z), color) }
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string) { this.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color) }
  get geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.tone, 3)); g.computeBoundingSphere(); return g }
}
/** 문: 앞문과 가운데 문. [뒤, 앞] */
const DOORS: [number, number][] = [[3.5, 4.72], [-.72, .6]]
const HOLE = .64 // 바퀴 구멍의 반 너비
const LEVELS = [.3, .44, 1.06, 1.3, 2.36, 2.62, 2.9, 3.02]
/** 왼쪽 반의 윤곽: 앞 한가운데에서 옆을 지나 뒤 한가운데로 */
const EDGE: Point[] = [[0, FRONT], [.62, FRONT - .015], [.95, FRONT - .07], [1.13, FRONT - .17], [HALF - .015, FRONT - .33], [HALF, FRONT - .5],
  ...[DOORS[0][1], DOORS[0][0], AXLE + HOLE, AXLE - HOLE, DOORS[1][1], DOORS[1][0], -AXLE + HOLE, -AXLE - HOLE, -4.92, REAR + .3].map((z): Point => [HALF, z]), [HALF - .05, REAR + .1], [HALF - .16, REAR + .02], [.93, REAR + .008], [0, REAR]]

function shell(line: Line) {
  const body = new Shell(), glass = new Shell(), electric = line === '7612', top = electric ? 2.98 : 3.02
  const levels = LEVELS.map((y, i) => i === 7 ? top : y), shape = (k: number): Point[] => EDGE.map(([x, z], i) => { // 앞 유리는 위로 갈수록 눕고, 지붕 모서리는 안으로 굽는다
    const y = levels[k], lean = i < 6 ? Math.max(0, y - 1) * .075 : i > 15 ? Math.max(0, y - 1.3) * .035 : 0, roll = k === 7 ? .13 : 0
    return [Math.max(0, x - (x > .9 ? roll : 0)), z + (i < 6 ? -lean - roll : i > 15 ? lean + roll : 0)]
  })
  const rings = levels.map((_, k) => shape(k)), flat = EDGE.map((_, i): Point => { const a = EDGE[Math.max(0, i - 1)], b = EDGE[Math.min(EDGE.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return i > 4 && i < 16 ? [1, 0] : [(a[1] - b[1]) / d, (b[0] - a[0]) / d] })
  for (const side of [1, -1]) for (let k = 0; k < 7; k++) for (let i = 1; i < EDGE.length; i++) {
    const right = side < 0, front = i <= 4, rear = i >= 17, z = (EDGE[i][1] + EDGE[i - 1][1]) / 2, door = right && DOORS.some(([a, b]) => z > a && z < b), arch = [AXLE, -AXLE].some(a => Math.abs(z - a) < HOLE - .01 && i > 5)
    if (arch && k < 2 || door && k < 4) continue
    let color = k ? GREEN : front || rear ? BLACK : SHADE, clear = false
    if (front) { if (k === 2 && i < 4 || k === 3 || k === 4 || k === 5 && i < 4) clear = true } // 앞 유리와 그 위 전광판 자리
    else if (rear) { if (k === 4 && i > 18) clear = true; if (k === 3 && i > 18 && electric) color = BLACK }
    else if (k === 3 || k === 4 && !electric && i > 5) { if (i > 5 && i < 15) { clear = k === 3; if (!clear) color = GREEN } }
    if (!front && !rear && k === 2 && i === 5) color = GREEN
    const [a, b, c, d] = [rings[k][i - 1], rings[k][i], rings[k + 1][i], rings[k + 1][i - 1]], tilt = k === 6 ? .75 : 0, n = (j: number, up: number): Vec => { const m = Math.hypot(1, up); return [flat[j][0] * side / m, up / m, flat[j][1] / m] }
    const p: Vec[] = [[a[0] * side, levels[k], a[1]], [b[0] * side, levels[k], b[1]], [c[0] * side, levels[k + 1], c[1]], [d[0] * side, levels[k + 1], d[1]]], ns = [n(i - 1, 0), n(i, 0), n(i, tilt), n(i - 1, tilt)], to = clear ? glass : body; if (clear && front) ns.forEach((_, j) => { ns[j] = [side * EDGE[i - (j === 0 || j === 3 ? 1 : 0)][0] * .12, -.24, .96] }) /* 굽은 앞 유리에 비친 것이 자글거리지 않게 아래로 조금 숙인다 */
    const paint = clear ? PANE : color
    if (!right) to.quad(p[0], p[1], p[2], p[3], paint, ns); else to.quad(p[1], p[0], p[3], p[2], paint, [ns[1], ns[0], ns[3], ns[2]])
  }
  { const ring = rings[7]; for (let i = 1; i < ring.length; i++) { const [a, b] = [ring[i - 1], ring[i]]; body.quad([-a[0], top, a[1]], [a[0], top, a[1]], [b[0], top, b[1]], [-b[0], top, b[1]], a[1] < (electric ? -1.2 : .9) && b[1] > REAR + .25 ? WHITE : GREEN) } }
  const low = rings[0]; for (let i = 1; i < low.length; i++) { const [a, b] = [low[i - 1], low[i]]; body.quad([a[0], .3, a[1]], [-a[0], .3, a[1]], [-b[0], .3, b[1]], [b[0], .3, b[1]], '#17191a') }
  for (const side of [1, -1]) {
    const x = side * HALF, out = side * .004, face = side > 0 ? Math.PI / 2 : -Math.PI / 2
    for (const z of [AXLE, -AXLE]) { // 바퀴 구멍: 둥근 테와 어두운 속
      const s = new THREE.Shape([[-HOLE, .3], [-HOLE, 1.06], [HOLE, 1.06], [HOLE, .3], [.55, .3]].map(([a, b]) => new THREE.Vector2(a, b))); s.absarc(0, WHEEL, .57, Math.asin((.3 - WHEEL) / .57), Math.PI - Math.asin((.3 - WHEEL) / .57), false)
      body.add(new THREE.ShapeGeometry(s, 14).rotateY(face).translate(x, 0, z), GREEN); const rim = new THREE.RingGeometry(.555, .6, 20, 1, 0, Math.PI).rotateY(face).translate(x + out, WHEEL, z); body.add(rim, SHADE)
      body.room(.5, .9, HOLE * 2 - .02, x - side * .252, .64, z, '#0c0d0e')
    }
    // 창 사이 기둥과 여닫이 창의 가로 살
    const posts = side > 0 ? [4.72, 3.42, 1.95, .55, -.85, -2.2, -3.5, -4.75] : [4.8, 3.42, 1.95, .68, -.8, -2.2, -3.5, -4.75], high = 2.36
    for (const z of posts) body.box(.012, high - 1.3, .075, x + side * .001, (1.3 + high) / 2, z, BLACK)
    for (let i = 1; i < posts.length - 1; i++) { const a = posts[i], b = posts[i + 1]; if (side < 0 && i === 3) continue; body.box(.012, .035, a - b, x + side * .001, 1.93, (a + b) / 2, TRIM); body.box(.012, .63, .03, x + side * .001, 1.62, (a + b) / 2, TRIM) }
    for (const y of [1.3, 2.36]) for (const [a, b] of side > 0 ? [[-4.95, 4.8]] : [[-4.95, DOORS[1][0]], [DOORS[1][1], DOORS[0][0]]]) body.box(.014, .05, b - a, x + side * .001, y, (a + b) / 2, BLACK)
    if (side > 0) body.box(.01, .5, .9, x + .002, .74, .1, SHADE) // 배터리와 점검구 뚜껑
    for (const z of [-4.2, 1.2]) body.box(.01, .34, .42, x + side * .002, .72, z - (side < 0 ? .35 : 0), SHADE)
    body.box(.012, .07, .1, x + side * .002, .95, 4.55 - (side < 0 ? 1.12 : 0), '#e8902c'); body.box(.012, .06, .1, x + side * .002, .62, -1.4, '#e8902c')
    // 거울
    body.box(.24, .05, .3, side * 1.27, 2.5, FRONT - .14, BLACK); body.box(.2, .4, .09, side * 1.36, 2.26, FRONT + .02, BLACK)
    if (electric) { // 지붕 옆 덮개와 흰 물결
      const wave = (z: number) => 2.6 + .19 * Math.sin((z + .6) * .78), n = 40, width = (z: number) => .035 + .13 * Math.max(0, (z - 3) / 2) ** 1.4 + .09 * Math.max(0, (-z - 2.6) / 2.4)
      for (let i = 0; i < n; i++) { const z0 = 4.72 - i * 9.8 / n, z1 = z0 - 9.8 / n, y = (z: number) => Math.max(2.47, Math.min(2.83, wave(z))), v = (z: number, s: number): Vec => [x + side * .006, Math.max(2.4, Math.min(2.9, y(z) + s * width(z))), z]; const q = [v(z0, -1), v(z1, -1), v(z1, 1), v(z0, 1)]; if (side > 0) body.quad(q[0], q[1], q[2], q[3], WHITE); else body.quad(q[1], q[0], q[3], q[2], WHITE) }
    }
  }
  // 지붕 위
  const hood = (z0: number, z1: number, w: number, h: number, nose: number, tail: number, color: string) => { const y = top - .02, a: Vec[] = [[-w, y, z0], [w, y, z0], [w, y, z1], [-w, y, z1]], b: Vec[] = [[-w + .16, y + h, z0 + tail], [w - .16, y + h, z0 + tail], [w - .16, y + h, z1 - nose], [-w + .16, y + h, z1 - nose]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; body.quad(a[j], a[i], b[i], b[j], color) } body.quad(b[3], b[2], b[1], b[0], color) }
  if (electric) { hood(-1.5, 4.75, 1.02, .3, .55, .35, GREEN); hood(-5, -1.3, .92, .17, .1, .3, WHITE); for (let i = 0; i < 7; i++) body.box(1.3, .02, .06, 0, top + .16, -2 - i * .2, '#b9bdb8'); body.box(1.5, .02, .8, 0, top + .29, 2.6, SHADE) }
  else { hood(.75, 4.8, 1.08, .42, .95, .16, GREEN); hood(-4.9, .7, 1.02, .13, .06, .3, WHITE); for (const s of [-1, 1]) for (let i = 0; i < 14; i++) if (i % 5 !== 4) body.box(.2, .02, .09, s * .62, top + .115, .2 - i * .28, '#9da19c') }
  // 앞: 전광판 자리의 검은 테, 와이퍼, 전조등 받침, 번호판
  const nose = (y: number) => FRONT - Math.max(0, y - 1) * .075; for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(.03, .75, .02).rotateZ(s * .95 - .2).translate(s * .5, 1.24, nose(1.24) + .012); body.add(g, BLACK) }
  body.box(1.1, .1, .02, 0, .9, FRONT - .003, SHADE); body.box(.36, .17, .02, 0, .56, FRONT + .004, '#e9b732'); body.box(.36, .18, .02, 0, .86, REAR - .005, '#e9b732')
  body.box(2.3, .26, .08, 0, .5, REAR + .02, BLACK); body.box(1.5, .3, .02, 0, 1.13, REAR + .001, SHADE)
  // 문 안: 바닥, 뒷벽, 손잡이
  for (const [a, b] of DOORS) { const z = (a + b) / 2, d = b - a; body.room(.75, 2, d, -HALF + .378, 1.37, z, '#25292b'); body.box(.7, .02, d - .02, -HALF + .37, .39, z, '#5a5f61'); body.box(.03, 1.9, .03, -HALF + .3, 1.35, z, '#d8a92c'); body.box(.05, .06, d, -HALF + .024, 2.38, z, BLACK) }
  return { body: body.geometry, glass: glass.geometry }
}
/** 문짝 넷. 열리면 안으로 접힌다 */
function leaves() {
  const shut = new Shell(), open = new Shell()
  for (const [a, b] of DOORS) for (const [hinge, way] of [[b, -1], [a, 1]] as const) {
    const wide = (b - a) / 2 - .01
    for (const [to, turn] of [[shut, 0], [open, 1.4]] as const) { const c = Math.cos(turn), s = Math.sin(turn), put = (d: number, y: number, deep: number): Vec => [-HALF + .012 + d * s + deep * c, y, hinge + way * (d * c + (turn ? .03 : 0))], pane = (d0: number, d1: number, y0: number, y1: number, deep: number, color: string) => { const q = [put(d0, y0, deep), put(d1, y0, deep), put(d1, y1, deep), put(d0, y1, deep)]; if (way < 0) { to.quad(q[0], q[1], q[2], q[3], color); to.quad(q[1], q[0], q[3], q[2], color) } else { to.quad(q[1], q[0], q[3], q[2], color); to.quad(q[0], q[1], q[2], q[3], color) } }
      pane(0, wide, .4, 2.34, 0, BLACK); pane(.07, wide - .06, .62, 2.26, -.006, '#39454a'); pane(wide - .1, wide - .07, .95, 1.5, -.02, '#d8a92c') }
  }
  const g = shut.geometry; g.morphAttributes.position = [open.geometry.getAttribute('position')]; g.morphAttributes.normal = [open.geometry.getAttribute('normal')]; return g
}
/** 멀리서 쓰는 단순한 모양 */
function plain(line: Line) {
  const s = new Shell(), z = (FRONT + REAR) / 2
  s.box(WIDE, .92, LONG, 0, .82, z, GREEN); s.box(WIDE, 1.1, LONG - .04, 0, 1.82, z, PANE); s.box(WIDE, .62, LONG - .12, 0, 2.67, z, GREEN); s.box(1.9, .1, 4.4, 0, 3.02, -3, WHITE)
  s.box(2, line === '7612' ? .3 : .42, line === '7612' ? 5.4 : 3.6, 0, 3.12, line === '7612' ? 1.8 : 2.5, GREEN); s.box(1.9, .9, .02, 0, 1.1, REAR - .01, GREEN); for (const a of [AXLE, -AXLE]) s.box(WIDE + .02, .8, .96, 0, .42, a, BLACK)
  if (line === '7612') s.box(WIDE + .02, .12, LONG - 1, 0, 2.7, z, WHITE)
  return s.geometry
}
function wheel(sides: number[], z = 0) {
  const s = new Shell(); for (const side of sides) {
    const x = side * .14, turn = side > 0 ? Math.PI / 2 : -Math.PI / 2; s.add(new THREE.CylinderGeometry(WHEEL, WHEEL, .27, 26).rotateZ(Math.PI / 2).translate(sides.length > 1 ? side * (HALF - .17) : 0, 0, z), '#1a1b1c')
    const at = (g: THREE.BufferGeometry, deep: number, color: string) => s.add(g.rotateY(turn).translate((sides.length > 1 ? side * (HALF - .17) : 0) + x + side * deep, 0, z), color)
    at(new THREE.CircleGeometry(.3, 22), -.001, '#b4b9bb'); at(new THREE.RingGeometry(.255, .3, 22), .006, '#8d9395'); at(new THREE.CircleGeometry(.105, 14), .012, '#6f7577')
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; at(new THREE.CircleGeometry(.034, 8).translate(Math.cos(a) * .19, Math.sin(a) * .19, 0), .004, '#34383a') }
  } return s.geometry
}
/** 번호 넷: 앞 전광판, 옆 창 아래(양쪽), 뒤 창, 문 옆. 글꼴은 전광판처럼 점으로 찍는다 */
function signs({ line, out }: Track) {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 256; const c = canvas.getContext('2d')!, font = (px: number) => `800 ${px}px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif`
  c.fillStyle = '#0a0b0b'; c.fillRect(0, 0, 512, 256); c.textBaseline = 'middle'; c.fillStyle = '#ffe14a'; c.font = font(100); c.textAlign = 'center'
  if (line === '7612') { c.save(); c.translate(256, 66); [...line].forEach((d, i) => c.fillText(d, (i - 1.5) * 92, 0)); c.restore() }
  else { c.textAlign = 'left'; c.fillText(line, 14, 66); c.font = font(48); c.fillText(out ? '홍대입구' : '진관차고지', 272, 66, 232) }
  c.fillStyle = 'rgba(10,11,11,.55)'; for (let x = 0; x < 512; x += 5) c.fillRect(x, 0, 1.4, 128); for (let y = 0; y < 128; y += 5) c.fillRect(0, y, 512, 1.4)
  c.fillStyle = '#f3f5f1'; c.font = font(92); c.textAlign = 'center'; c.fillText(line, 128, 196); c.fillStyle = '#ffd23c'; c.fillText(line, 384, 196)
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const part = (w: number, h: number, u0: number, v0: number, u1: number, v1: number) => { const g = new THREE.PlaneGeometry(w, h), uv = g.getAttribute('uv'); for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0); return g }
  const y = 2.42, list = [part(1.62, .4, 0, .5, 1, 1).rotateX(-.075).translate(0, y, FRONT - (y - 1) * .075 + .014), part(.62, .25, 0, .02, .5, .46).rotateY(Math.PI).translate(-.62, 2.12, REAR + .02)]
  for (const s of [-1, 1]) list.push(part(.5, .2, 0, .02, .5, .46).rotateY(s * Math.PI / 2).translate(s * (HALF + .012), 1.44, -4.05)); list.push(part(.66, .27, .5, .02, 1, .46).rotateY(-Math.PI / 2).translate(-HALF - .012, 2.14, 1.35))
  return { map, geometry: mergeGeometries(list) }
}
const lamps = (list: [number, number, number, number, number][]) => { const s = new Shell(); for (const [w, h, x, y, z] of list) s.box(w, h, .03, x, y, z, '#ffffff'); return s.geometry }
/** 전조등: 7612는 둥근 등 셋, 7734는 모서리를 따라 꺾인 등 하나 */
function eyes(line: Line) {
  const s = new Shell(); for (const side of [1, -1]) for (const [x, z, turn] of line === '7612' ? [[.72, FRONT - .02, .1], [.88, FRONT - .05, .3], [1.02, FRONT - .105, .55]] : [[.98, FRONT - .085, .5]]) s.add((line === '7612' ? new THREE.CircleGeometry(.062, 16) : new THREE.PlaneGeometry(.3, .14)).rotateY(side * turn).translate(side * x, line === '7612' ? .76 : .8, z + .016), '#ffffff')
  return s.geometry
}
/** 바닥 그늘과 전조등 빛. 가장자리가 옅어지는 그림 */
function blur(kind: 'shade' | 'beam') {
  const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 128; const c = canvas.getContext('2d')!, data = c.createImageData(64, 128), soft = (v: number) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t) }
  for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const u = Math.abs(i - 31.5) / 32, v = kind === 'shade' ? soft((1 - u) * 3.2) * soft((1 - Math.abs(j - 63.5) / 64) * 9) : soft((1 - u / (.35 + .65 * (1 - j / 128))) * 1.6) * soft((1 - j / 127) * 9) * soft(j / 128 * 1.5); data.data.set(kind === 'shade' ? [0, 0, 0, v * 255] : [255, 240, 205, v * 255], (j * 64 + i) * 4) }
  c.putImageData(data, 0, 0); return new THREE.CanvasTexture(canvas)
}

interface Car { bus: Bus; group: THREE.Group; close: THREE.Group; far: THREE.Mesh; doors: THREE.Mesh; front: THREE.Mesh[]; back: THREE.Mesh; tail: THREE.Mesh; blink: THREE.Mesh[]; shade: THREE.Mesh; beam: THREE.Mesh; roll: number; pitch: number; lift: number; seen: boolean; x: number; z: number; y: number; yaw: number }
export class Buses {
  readonly group = new THREE.Group(); readonly traffic: Traffic
  private readonly cars: Car[] = []; private readonly heights = new Map<Track, Float32Array>(); private readonly heads: THREE.InstancedMesh; private readonly own: { dispose(): void }[] = []
  private readonly tones: { x: number; z: number; mine: Light | 'walk' | 'stop' }[] = []; private shown: Light | null = null; private late = 0; private night = 0
  private readonly paint = { brake: new THREE.MeshBasicMaterial({ color: '#ff3b26', toneMapped: false }), idle: new THREE.MeshStandardMaterial({ color: '#8f1812', roughness: .3 }), head: new THREE.MeshStandardMaterial({ color: '#e9eeee', roughness: .2, emissive: '#fff3d6', emissiveIntensity: .15 }), beam: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) }

  constructor(data: MapData, street: Street, private readonly ground: Ground, light: boolean, private readonly still: boolean) {
    const list = tracks(data, street.crossings); this.traffic = new Traffic(list, light ? 1 : 2); this.group.name = 'buses'
    const keep = <T extends { dispose(): void }>(one: T) => { this.own.push(one); return one }
    const body = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .05 })), glass = keep(glassy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, emissive: '#ffe2b0', emissiveIntensity: 0 }), lamp)); { const own = glass.onBeforeCompile; glass.onBeforeCompile = (shader, renderer) => { own.call(glass, shader, renderer); shader.fragmentShader = shader.fragmentShader.replace('(1.-kLamp*.92)', '.5*(1.-kLamp*.92)') }; glass.customProgramCacheKey = () => 'busglass' } // 버스 창은 짙어서 덜 비친다
    const door = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3 })), dark = keep(new THREE.MeshBasicMaterial({ map: keep(blur('shade')), transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), amber = keep(new THREE.MeshBasicMaterial({ color: '#ff9d1e', toneMapped: false }))
    Object.values(this.paint).forEach(keep); this.paint.beam.map = keep(blur('beam'))
    const shapes = new Map<Line, { body: THREE.BufferGeometry; glass: THREE.BufferGeometry; far: THREE.BufferGeometry; eyes: THREE.BufferGeometry }>(), boards = new Map<Track, { geometry: THREE.BufferGeometry; material: THREE.Material }>()
    for (const track of list) {
      if (!shapes.has(track.line)) { const s = shell(track.line); shapes.set(track.line, { body: keep(s.body), glass: keep(s.glass), far: keep(plain(track.line)), eyes: keep(eyes(track.line)) }) }
      const { map, geometry } = signs(track); keep(map); boards.set(track, { geometry: keep(geometry), material: keep(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: .75, roughness: .4 })) })
      // 길을 따라 왼쪽과 오른쪽 바퀴 밑 높이. 땅에서 바로 읽으므로 땅이 바뀌어도 맞는다
      const high = new Float32Array(track.at.length * 2); track.at.forEach(([x, z], i) => { const a = track.at[Math.max(0, i - 1)], b = track.at[Math.min(track.at.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, rx = -(b[1] - a[1]) / d, rz = (b[0] - a[0]) / d; high[i * 2] = ground.at(x - rx * 1.05, z - rz * 1.05); high[i * 2 + 1] = ground.at(x + rx * 1.05, z + rz * 1.05) }); this.heights.set(track, high)
    }
    const door0 = keep(leaves()), single = [keep(wheel([1])), keep(wheel([-1]))], pair = keep(wheel([1, -1])), tail = keep(lamps([[.17, .2, 1.03, 1.27, REAR + .012], [.17, .2, -1.03, 1.27, REAR + .012], [.17, .16, 1.03, 1.05, REAR + .01], [.17, .16, -1.03, 1.05, REAR + .01]]))
    const blink = [1, -1].map(s => keep(mergeGeometries([lamps([[.17, .1, s * 1.03, .9, REAR + .01], [.16, .1, s * 1.08, .98, FRONT - .13]]), (() => { const b = new Shell(); b.box(.03, .07, .1, s * (HALF + .004), .95, s > 0 ? 4.55 : 3.43, '#ffffff'); return b.geometry })()])))
    const pad = keep(new THREE.PlaneGeometry(WIDE + .75, LONG + .8).rotateX(-Math.PI / 2).translate(0, 0, (FRONT + REAR) / 2)), beam = keep(new THREE.PlaneGeometry(6.5, 15).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, FRONT + 7))
    for (const bus of this.traffic.buses) {
      const shape = shapes.get(bus.track.line)!, board = boards.get(bus.track)!, group = new THREE.Group(), close = new THREE.Group(), add = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D = close) => { const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = m === body; to.add(mesh); return mesh }
      add(shape.body, body); add(shape.glass, glass).userData.glass = true; add(board.geometry, board.material); add(shape.eyes, this.paint.head); const doors = add(door0, door), front = single.map((g, i) => { const w = add(g, body); w.position.set((i ? -1 : 1) * (HALF - .17), WHEEL, AXLE); w.rotation.order = 'YXZ'; return w }), back = add(pair, body); back.position.set(0, WHEEL, -AXLE)
      const car: Car = { bus, group, close, far: add(shape.far, body, group), doors, front, back, tail: add(tail, this.paint.idle), blink: blink.map(g => add(g, amber)), shade: add(pad, dark, group), beam: add(beam, this.paint.beam, group), roll: 0, pitch: 0, lift: 0, seen: false, x: 0, z: 0, y: 0, yaw: 0 }
      car.shade.renderOrder = 1; car.beam.renderOrder = 2; group.add(close); group.visible = false; group.rotation.order = 'YXZ'; this.group.add(group); this.cars.push(car)
    }
    // 신호등에 불을 넣는다: 정문 앞과 삼거리
    const heads = street.crossings.filter(c => c.signal).flatMap(c => signalHeads(c, (x, z) => ground.at(x, z))); this.heads = new THREE.InstancedMesh(keep(new THREE.CircleGeometry(.142, 16)), keep(new THREE.MeshBasicMaterial({ toneMapped: false })), heads.length * 3); this.heads.frustumCulled = false; const m = new THREE.Matrix4(); let n = 0
    for (const { x, y, z, yaw, walk } of heads) (walk ? ['stop', 'walk'] as const : ['red', 'amber', 'green'] as const).forEach((mine, i, all) => { const o = (i - (all.length - 1) / 2) * .38, c = Math.cos(yaw), s = Math.sin(yaw), px = x + (walk ? 0 : o * c) + s * .205, pz = z - (walk ? 0 : o * s) + c * .205; m.makeRotationY(yaw).setPosition(px, y - (walk ? o : 0), pz); this.heads.setMatrixAt(n++, m); this.tones.push({ x: px, z: pz, mine }) })
    this.heads.count = n; this.group.add(this.heads); this.signal()
    if (still) { for (const car of this.cars) { const { bus } = car, stop = bus.track.stops.find(s => s.name === '명지대'); if (stop && (bus.track.line === '7612') !== bus.track.out && !this.cars.slice(0, this.cars.indexOf(car)).some(c => c.bus.track === bus.track)) { bus.s = stop.s; bus.v = 0; bus.next = bus.track.stops.indexOf(stop); bus.rest = 9 } else bus.away = 1 } }
  }
  private signal() {
    const { light } = this.traffic; if (light === this.shown) return false; this.shown = light; const color = new THREE.Color(), on = { red: '#ff4a34', amber: '#ffbf3a', green: '#35e07c', stop: '#ff4a34', walk: '#35e07c' }
    this.tones.forEach(({ mine }, i) => this.heads.setColorAt(i, color.set(mine === light || mine === (light === 'red' ? 'walk' : 'stop') ? on[mine] : '#241f1d'))); if (this.heads.instanceColor) this.heads.instanceColor.needsUpdate = true; return true
  }
  setLights(level: number) { this.night = level; this.paint.head.emissiveIntensity = .15 + level * 2.4; this.paint.beam.opacity = level * .5; this.paint.idle.emissive.set('#8f1812'); this.paint.idle.emissiveIntensity = level * .8 }
  /** 한 걸음 움직인다. 보이는 데서 달라진 것이 있으면 true */
  advance(dt: number, eye: THREE.Vector3, view: THREE.Frustum, sun: THREE.Vector3, person: (Person & { level: number }) | null) {
    if (!this.still) {
      const { traffic } = this, near = person && traffic.buses.some(({ track, s }) => { const p = spot(track, s); return Math.hypot(p[0] - person.x, p[1] - person.z) < 70 }), who = near && person && Math.abs(person.level - this.ground.at(person.x, person.z)) < 1.6 ? person : null
      this.late += dt; if (!this.cars.some(c => c.seen) && !near && this.late < .25) return false // 안 보일 때는 드문드문 셈만 한다
      for (; this.late > 0; this.late -= .05) traffic.step(Math.min(.05, this.late), who); this.late = 0
    }
    let changed = this.signal() && this.tones.some(t => Math.hypot(t.x - eye.x, t.z - eye.z) < 130)
    for (const car of this.cars) if (this.place(car, eye, view, sun, dt)) changed = true
    return changed
  }
  private place(car: Car, eye: THREE.Vector3, view: THREE.Frustum, sun: THREE.Vector3, dt: number) {
    const { bus, group } = car, { track, s } = bus, was = car.seen, high = this.heights.get(track)!
    const hide = () => { car.seen = group.visible = false; return was }; if (bus.away > 0) return hide()
    const f = spot(track, s - NOSE), r = spot(track, s - NOSE - BASE), x = (f[0] + r[0]) / 2, z = (f[1] + r[1]) / 2; car.x = x; car.z = z; car.yaw = Math.atan2(f[0] - r[0], f[1] - r[1])
    const at = (d: number, side: 0 | 1) => { const k = Math.max(0, Math.min(track.at.length - 2, s - d)), i = Math.floor(k); let sum = 0; for (const [o, w] of [[-1, .25], [0, .5], [1, .25]]) { const j = Math.max(0, Math.min(track.at.length - 2, i + o)); sum += w * (high[j * 2 + side] + (high[j * 2 + 2 + side] - high[j * 2 + side]) * (k - i)) } return sum }
    const fl = at(NOSE, 0), fr = at(NOSE, 1), rl = at(NOSE + BASE, 0), rr = at(NOSE + BASE, 1), y = car.y = (fl + fr + rl + rr) / 4, distance = Math.hypot(x - eye.x, y - eye.y, z - eye.z)
    ball.center.set(x, y + 1.5, z); ball.radius = 9; if (distance > FAR || !view.intersectsSphere(ball)) return hide()
    const moved = !was || bus.v > .01 || bus.rest > 0 || Math.abs(car.lift) > .002, old = { door: car.doors.morphTargetInfluences![0], tail: car.tail.material, blink: car.blink.some(b => b.visible) }
    car.seen = group.visible = true; group.position.set(x, y, z); group.rotation.set(-Math.atan2(fl + fr - rl - rr, 2 * BASE), car.yaw, Math.atan2(fl + rl - fr - rr, 4.2)) // 왼쪽이 +x
    const close = distance < NEAR, swap = car.close.visible !== close; car.close.visible = close; car.far.visible = !close; car.beam.visible = this.night > .1 && distance < 400
    const tilt = slope.copy(sun).setY(0).multiplyScalar(-.75 / Math.max(80, sun.y)); car.shade.position.set(tilt.x * Math.cos(car.yaw) - tilt.z * Math.sin(car.yaw), .03, tilt.x * Math.sin(car.yaw) + tilt.z * Math.cos(car.yaw)); car.beam.position.y = .05
    if (close) {
      // 멈추고 떠날 때 차체가 조금 숙었다 든다
      const lean = bus.rest > 0 || bus.v < .05 ? 0 : bus.braking ? -.012 : bus.v < 6 ? .007 : 0; car.lift += (lean - car.lift) * Math.min(1, dt * 3); car.close.rotation.x = -car.lift; car.close.position.y = 0
      const ahead = spot(track, s - NOSE + 1.2), steer = Math.atan2(ahead[0] - f[0], ahead[1] - f[1]) - car.yaw; car.roll = (s / WHEEL) % (Math.PI * 2)
      for (const w of car.front) w.rotation.set(car.roll, Math.max(-.6, Math.min(.6, Math.atan2(Math.sin(steer), Math.cos(steer)))), 0); car.back.rotation.x = car.roll
      car.doors.morphTargetInfluences![0] = bus.door; car.tail.material = bus.braking ? this.paint.brake : this.paint.idle
      const flash = this.traffic.time * 1.5 % 1 < .5 && !this.still; car.blink[0].visible = flash && bus.turn < 0; car.blink[1].visible = flash && bus.turn > 0
    }
    return moved && !this.still && (bus.v > .01 || !was) || swap || close && (old.door !== bus.door || old.tail !== car.tail.material || old.blink !== car.blink.some(b => b.visible) || Math.abs(car.lift) > .002 && bus.v > 0)
  }
  /** 지나가거나 정류장에 선 버스가 그 자리를 막고 있는지 */
  holds(x: number, z: number, level: number) { return this.shove(x, z, .9, level, true) !== null }
  /** 버스 옆에 선 사람을 차체 밖으로 밀어낸다. 안 닿으면 null */
  shove(x: number, z: number, r: number, level: number, busy = false): Point | null {
    for (const { bus, x: cx, z: cz, y, yaw } of this.cars) {
      if (bus.away > 0 || Math.abs(level - y) > 3 || busy && bus.v < .05 && !bus.rest) continue; const dx = x - cx, dz = z - cz; if (dx * dx + dz * dz > 80) continue
      const sin = Math.sin(yaw), cos = Math.cos(yaw), long = dx * sin + dz * cos, side = dx * cos - dz * sin; if (long > FRONT + r || long < REAR - r || Math.abs(side) > HALF + r) continue
      const out = [FRONT + r - long, long - REAR + r, HALF + r - side, HALF + r + side], best = out.indexOf(Math.min(...out)), l = best === 0 ? FRONT + r : best === 1 ? REAR - r : long, w = best === 2 ? HALF + r : best === 3 ? -HALF - r : side
      return [cx + sin * l + cos * w, cz + cos * l - sin * w]
    }
    return null
  }
  dispose() { this.own.forEach(one => one.dispose()); this.heads.dispose() }
}
const ball = new THREE.Sphere(), slope = new THREE.Vector3()
