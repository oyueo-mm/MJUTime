import * as THREE from 'three'
import { Builder } from './builder'
import type { CampusId, Point } from './campus'
import { paving } from './paint'
import { plate } from './plate'
import type { Kind } from './trees'

/** 바닥 재료 */
export type Floor = 'stone' | 'brick' | 'pink' | 'sand' | 'grass' | 'asphalt' | 'wood' | 'check' | 'clay'
type Block = { ring: Point[]; top: number; bottom: number }
type Level = (x: number, z: number) => number
interface Yard {
  /** 바닥. 순서대로 덮는다 */
  floors: { ring: Point[]; look: Floor }[]
  /** 장식 나무·가로등을 비워 둘 곳 */
  clear: Point[][]
  /** x, z, 종류, 크기 */
  trees: [number, number, Kind, number][]
  /** 낮은 나무 울타리: 줄, 크기 */
  hedges: { line: Point[]; size: number; gap?: number }[]
  /** 손으로 넣은 횡단보도: x, z, 길 방향, 건너는 길이, 폭 */
  cross: [number, number, number, number, number, number][]
  /** 바닥 글씨: x, z, 위쪽 방향, 글, 크기 */
  words: [number, number, number, number, string, number][]
  build: (kit: Kit) => void
}
/** 광장과 길가에 놓는 것들. 자리와 크기는 거리뷰를 보고 어림. */
class Kit {
  readonly b = new Builder(); readonly out: THREE.Object3D[] = []; readonly blocks: Block[] = []
  constructor(readonly y: Level, readonly deck: (ring: Point[], at: Level) => void) {}
  /** 땅보다 높은 마당. 위를 걷는다 */
  platform(ring: Point[], top: number, look: Exclude<Floor, 'grass' | 'asphalt'>, side = '#cfcbc0', deep = 9) {
    this.b.volume(ring, top - deep, top - .02, side); const map = new THREE.CanvasTexture(paving(look)); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 12
    const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, top, 0), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.7, p.getZ(i) / 2.7)
    this.out.push(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: .95 }))); this.deck(ring, () => top); this.blocks.push({ ring, top: top - .04, bottom: top - deep })
  }
  /** 다리: 양끝 높이를 잇는 판과 난간, 기둥 */
  bridge(a: Point, c: Point, w: number, y0: number, y1: number, tone = '#8c8f8f', rail = '#d7d5cc') {
    const d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], n: Point = [-u[1], u[0]], yaw = -Math.atan2(u[1], u[0]), pitch = Math.atan2(y1 - y0, d), at = (s: number, v: number): Point => [a[0] + u[0] * s + n[0] * v, a[1] + u[1] * s + n[1] * v], h = (s: number) => y0 + (y1 - y0) * s / d
    const bar = (v: number, up: number, t: number, wide: number, color: string) => { const [x, z] = at(d / 2, v); this.b.add(new THREE.BoxGeometry(Math.hypot(d, y1 - y0), t, wide).rotateZ(pitch).rotateY(yaw).translate(x, (y0 + y1) / 2 + up, z), color) }
    bar(0, -.05, .1, w, tone); bar(0, -.45, .7, w + .3, '#bdbab0'); for (const s of [-1, 1]) { bar(s * w / 2, .3, .6, .3, rail); bar(s * w / 2, .95, .07, .08, '#9aa3a4'); for (let k = .5; k < d; k += 2) { const [x, z] = at(k, s * w / 2); this.b.box(.07, .5, .07, x, h(k) + .75, z, '#9aa3a4') } for (let k = 0; k < d; k += 4) { const m = Math.min(4, d - k), [x, z] = at(k + m / 2, s * w / 2); this.solid(x, z, m, .3, yaw, h(k + m / 2) + 1, h(k + m / 2) - 1) } }
    const floor = this.y; for (let k = 8; k < d - 2; k += 10) for (const s of [-1, 1]) { const [x, z] = at(k, s * w * .33), low = floor(x, z); if (h(k) - low > 1.6) { this.b.box(.8, h(k) - low, .8, x, (h(k) + low) / 2 - .6, z, '#c4c1b6', yaw); this.solid(x, z, .8, .8, yaw, h(k) - 1, low - 1) } }
    this.deck([at(-.2, -w / 2), at(d + .2, -w / 2), at(d + .2, w / 2), at(-.2, w / 2)], (x, z) => h(Math.max(0, Math.min(d, (x - a[0]) * u[0] + (z - a[1]) * u[1]))))
  }
  ball(x: number, y: number, z: number, r: number, sx: number, sy: number, sz: number, yaw: number, color: string, lean = 0) { this.b.add(new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz).rotateZ(lean).rotateY(yaw).translate(x, y, z), color) }
  private solid(x: number, z: number, w: number, d: number, yaw: number, top: number, bottom: number) { const c = Math.cos(yaw), s = Math.sin(yaw), p = (a: number, e: number): Point => [x + a * c + e * s, z - a * s + e * c]; this.blocks.push({ ring: [p(-w / 2, -d / 2), p(w / 2, -d / 2), p(w / 2, d / 2), p(-w / 2, d / 2)], top, bottom }) }
  /** 상자. y는 땅에서 띄운 높이(바닥 기준) */
  box(x: number, z: number, w: number, h: number, d: number, color: string, yaw = 0, up = 0, hard = false, base = this.y(x, z)) { this.b.box(w, h, d, x, base + up + h / 2, z, color, yaw); if (hard) this.solid(x, z, w, d, yaw, base + up + h, base + up - 1) }
  /** 벽 한 줄. 윗면 높이를 정하거나(top) 땅을 따라간다 */
  wall(line: Point[], h: number, color: string, o: { cap?: string; thick?: number; top?: number; rail?: string } = {}) {
    const t = o.thick ?? .35
    for (let i = 1; i < line.length; i++) {
      const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = o.top === undefined ? Math.max(1, Math.round(d / 3)) : 1, yaw = -Math.atan2(c[1] - a[1], c[0] - a[0])
      for (let k = 0; k < n; k++) {
        const f = (k + .5) / n, x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f, low = Math.min(this.y(x, z), this.y(a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n), this.y(a[0] + (c[0] - a[0]) * (k + 1) / n, a[1] + (c[1] - a[1]) * (k + 1) / n)) - .5, top = o.top ?? this.y(x, z) + h
        this.b.box(d / n + .02, top - low, t, x, (top + low) / 2, z, color, yaw); if (o.cap) this.b.box(d / n + .04, .12, t + .14, x, top + .06, z, o.cap, yaw); this.solid(x, z, d / n, t, yaw, top + (o.rail ? 1 : 0), low)
        if (o.rail) { for (const u of [.45, .95]) this.b.box(d / n, .05, .05, x, top + u, z, o.rail, yaw); this.b.box(.06, 1, .06, x, top + .5, z, o.rail) }
      }
    }
  }
  /** 세로 살 울타리 */
  fence(line: Point[], h: number, color: string, gap = 1.8) {
    for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / gap)), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]); for (let k = 0; k < n; k++) { const p = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f], s = p(k / n), e = p((k + 1) / n), ys = this.y(...s), ye = this.y(...e), len = Math.hypot(d / n, ye - ys), pitch = Math.atan2(ye - ys, d / n); this.b.box(.08, h, .08, s[0], ys + h / 2, s[1], color); for (const u of [.25, .5, .75, .98]) this.b.add(new THREE.BoxGeometry(len, .045, .045).rotateZ(pitch).rotateY(yaw).translate((s[0] + e[0]) / 2, (ys + ye) / 2 + h * u, (s[1] + e[1]) / 2), color); this.solid((s[0] + e[0]) / 2, (s[1] + e[1]) / 2, d / n, .12, yaw, (ys + ye) / 2 + h, Math.min(ys, ye) - .3) } }
  }
  /** 디딤 단. 앞(yaw 방향)에서 뒤로 오른다. 걸어 오르는 단은 한 단씩 막힌 덩어리로 둔다 */
  tiers(x: number, z: number, w: number, n: number, run: number, rise: number, yaw: number, color: string, back = 0, base = this.y(x, z)) {
    const s = Math.sin(yaw), c = Math.cos(yaw); for (let i = 0; i < n; i++) { const deep = i === n - 1 ? run + back : run, m = i * run + deep / 2, px = x - s * m, pz = z - c * m, top = base + rise * (i + 1); this.b.box(w, top - base + 1.2, deep + .01, px, (top + base - 1.2) / 2, pz, i % 2 ? color : shade(color, 1.05), yaw); this.b.box(w, .03, .05, x - s * (i * run + .03), top + .005, z - c * (i * run + .03), shade(color, .72), yaw); this.solid(px, pz, w, deep, yaw, top, base - 1) }
  }
  /** 등받이 없는 돌 의자 */
  slab(x: number, z: number, yaw = 0, w = 1.7, color = '#d9d6cc') { this.box(x, z, w, .45, .5, color, yaw, 0, true) }
  bench(x: number, z: number, yaw = 0, tone = '#a8754b') { const y = this.y(x, z), s = Math.sin(yaw), c = Math.cos(yaw), at = (a: number, d: number): Point => [x + a * c + d * s, z - a * s + d * c]; for (const d of [-.16, 0, .16]) { const [px, pz] = at(0, d); this.b.box(1.8, .05, .13, px, y + .45, pz, tone, yaw) } for (const h of [.65, .82]) { const [px, pz] = at(0, -.27); this.b.box(1.8, .12, .04, px, y + h, pz, tone, yaw) } for (const a of [-.75, .75]) { const [px, pz] = at(a, 0); this.b.box(.06, .45, .5, px, y + .22, pz, '#3b4145', yaw); const [qx, qz] = at(a, -.26); this.b.box(.06, .5, .05, qx, y + .66, qz, '#3b4145', yaw) } this.solid(x, z, 1.8, .55, yaw, y + .47, y - .5) }
  /** 흰 야외 탁자와 의자 */
  table(x: number, z: number, turn = 0) { const y = this.y(x, z); this.b.add(new THREE.CylinderGeometry(.42, .42, .04, 16).translate(x, y + .72, z), '#eceeec'); this.b.box(.06, .72, .06, x, y + .36, z, '#c9cdcc'); this.b.add(new THREE.CylinderGeometry(.24, .26, .03, 12).translate(x, y + .02, z), '#c9cdcc'); for (let i = 0; i < 3; i++) { const a = turn + i * 2.1, px = x + Math.sin(a) * .85, pz = z + Math.cos(a) * .85; this.b.box(.44, .05, .44, px, y + .44, pz, '#e8ebe9', a); this.b.box(.44, .42, .04, px + Math.sin(a) * .22, y + .7, pz + Math.cos(a) * .22, '#e8ebe9', a); for (const [u, v] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) this.b.box(.03, .44, .03, px + u, y + .22, pz + v, '#b9bfbe') } }
  /** 네모 화분틀 */
  planter(x: number, z: number, w: number, d: number, h = .45, color = '#4d5053', yaw = 0) { this.box(x, z, w, h, d, color, yaw, 0, true); this.box(x, z, w - .35, .06, d - .35, '#6d5a43', yaw, h) }
  /** 세 갈래 가로등. 깃발을 달 수 있다 */
  lamp(x: number, z: number, yaw = 0, flag = true) { const y = this.y(x, z); this.b.add(new THREE.CylinderGeometry(.06, .1, 5, 8).translate(x, y + 2.5, z), '#25282b'); this.b.add(new THREE.CylinderGeometry(.16, .18, .5, 8).translate(x, y + .25, z), '#25282b'); for (let i = 0; i < 3; i++) { const a = yaw + i * 2.094, px = x + Math.sin(a) * .5, pz = z + Math.cos(a) * .5; this.b.box(.05, .05, .5, x + Math.sin(a) * .25, y + 4.85, z + Math.cos(a) * .25, '#25282b', a); this.b.add(new THREE.CylinderGeometry(.13, .24, .4, 10).translate(px, y + 4.8, pz), '#25282b'); this.b.add(new THREE.CylinderGeometry(.2, .2, .04, 10).translate(px, y + 4.59, pz), '#f3ecd6') } if (flag) this.flags(x, z, yaw); this.solid(x, z, .3, .3, 0, y + 5, y - 1) }
  flags(x: number, z: number, yaw: number) { const y = this.y(x, z), c = Math.cos(yaw), s = Math.sin(yaw); for (const k of [-1, 1]) { this.b.box(.62, 1.7, .03, x + c * k * .4, y + 3, z - s * k * .4, '#22335c', yaw); this.b.box(.3, .3, .05, x + c * k * .4, y + 3.35, z - s * k * .4, '#dfe4ee', yaw); this.b.box(.42, .06, .05, x + c * k * .4, y + 3, z - s * k * .4, '#dfe4ee', yaw) } }
  /** 공 모양 등 */
  globe(x: number, z: number) { const y = this.y(x, z); this.b.add(new THREE.CylinderGeometry(.05, .09, 3.1, 8).translate(x, y + 1.55, z), '#5b4a3c'); this.b.add(new THREE.CylinderGeometry(.2, .1, .3, 10).translate(x, y + 3.15, z), '#2d2f31'); this.b.add(new THREE.SphereGeometry(.3, 14, 10).translate(x, y + 3.5, z), '#f4f0e2'); this.solid(x, z, .2, .2, 0, y + 3.6, y - 1) }
  pole(x: number, z: number, h: number, flag?: string) { const y = this.y(x, z); this.b.add(new THREE.CylinderGeometry(.04, .08, h, 8).translate(x, y + h / 2, z), '#cfd3d3'); this.b.add(new THREE.SphereGeometry(.1, 8, 6).translate(x, y + h, z), '#d8b65a'); if (flag) this.b.box(1.8, 1.2, .03, x + .95, y + h - .8, z, flag); this.solid(x, z, .2, .2, 0, y + h, y - 1) }
  bin(x: number, z: number, yaw = 0, color = '#24539c') { for (const k of [-.36, .36]) { const px = x + Math.cos(yaw) * k, pz = z - Math.sin(yaw) * k; this.box(px, pz, .66, .85, .55, color, yaw, .08, true); this.b.add(new THREE.CylinderGeometry(.29, .29, .66, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(yaw).translate(px, this.y(px, pz) + .93, pz), shade(color, 1.15)) } }
  /** 자연석 */
  rock(x: number, z: number, r: number, tone = '#9a8f7f') { const g = new THREE.DodecahedronGeometry(r, 0).scale(1.25, .75, 1).rotateY(x * 7 + z).translate(x, this.y(x, z) + r * .3, z); this.b.add(g, tone) }
  rocks(line: Point[], r: number, tone?: string) { for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / (r * 1.9))); for (let k = 0; k < n; k++) { const f = k / n, w = Math.sin((a[0] + k) * 13.7) * .2; this.rock(a[0] + (c[0] - a[0]) * f + w, a[1] + (c[1] - a[1]) * f - w, r * (.8 + Math.abs(w) * 2), tone) } } }
  sign(text: string, x: number, z: number, up: number, size: number, yaw: number, color = '#ffffff', back?: string, base = this.y(x, z)) { const mesh = plate(text, size, color, back); mesh.position.set(x, base + up, z); mesh.rotation.y = yaw; this.out.push(mesh) }
  bollards(line: Point[], gap = 1.5, tone = '#c9ccca') { for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / gap)); for (let k = 0; k <= n; k++) { const x = a[0] + (c[0] - a[0]) * k / n, z = a[1] + (c[1] - a[1]) * k / n; this.b.add(new THREE.CylinderGeometry(.08, .08, .8, 8).translate(x, this.y(x, z) + .4, z), tone); this.solid(x, z, .2, .2, 0, this.y(x, z) + .8, this.y(x, z) - .5) } } }
  /** 배수로 덮개처럼 바닥에 붙는 긴 띠 */
  strip(line: Point[], w: number, color: string, up = .02) { for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / 2)), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]); for (let k = 0; k < n; k++) { const f = (v: number): Point => [a[0] + (c[0] - a[0]) * v, a[1] + (c[1] - a[1]) * v], s = f(k / n), e = f((k + 1) / n), ys = this.y(...s), ye = this.y(...e); this.b.add(new THREE.BoxGeometry(Math.hypot(d / n, ye - ys) + .02, .1, w).rotateZ(Math.atan2(ye - ys, d / n)).rotateY(yaw).translate((s[0] + e[0]) / 2, (ys + ye) / 2 + up - .05, (s[1] + e[1]) / 2), color) } } }
  /** 네 꼭짓점 면(양면) */
  face(p: [number, number, number][], color: string) { const g = new THREE.BufferGeometry(), [a, c, d, e] = p; g.setAttribute('position', new THREE.Float32BufferAttribute([a, c, d, a, d, e, a, d, c, a, e, d].flat(), 3)); g.computeVertexNormals(); this.b.add(g, color) }
}
function shade(hex: string, k: number) { const c = new THREE.Color(hex).multiplyScalar(k); return `#${c.getHexString()}` }
const row = (a: Point, c: Point, n: number, kind: Kind, s: number): [number, number, Kind, number][] => Array.from({ length: n }, (_, i) => [a[0] + (c[0] - a[0]) * i / Math.max(1, n - 1), a[1] + (c[1] - a[1]) * i / Math.max(1, n - 1), kind, s * (1 + Math.sin(i * 5.3 + a[0]) * .1)])

export const YARDS: Record<CampusId, Yard> = {
  human: {
    floors: [
      { ring: [[-292, 281], [-256, 279], [-254, 290], [-262, 303], [-280, 304], [-292, 297]], look: 'asphalt' },
      { ring: [[-282, 292.6], [-274, 287.5], [-268, 288.2], [-266.5, 292], [-268.5, 295], [-278, 296.2]], look: 'clay' },
      { ring: [[-405, 303], [-370, 303], [-370, 311], [-405, 313]], look: 'sand' }, { ring: [[-355, 302.6], [-291, 302.2], [-291, 307], [-355, 310]], look: 'sand' },
      { ring: [[-374, 290], [-332, 288], [-332, 298.4], [-374, 299]], look: 'stone' },
      { ring: [[-417, 304.4], [-399.6, 303], [-400.6, 299.4], [-417, 301]], look: 'grass' }, { ring: [[-250, 256.4], [-229, 256.4], [-229, 263], [-250, 263]], look: 'brick' },
      { ring: [[-286, 246.6], [-279, 248.6], [-260, 248.6], [-256.6, 244], [-256.6, 200], [-268, 196], [-272, 222]], look: 'grass' }, { ring: [[-250.8, 190], [-247.6, 190], [-247.6, 243], [-250.8, 243]], look: 'grass' }, { ring: [[-228.4, 188], [-225.4, 188], [-225.4, 255], [-228.4, 255]], look: 'grass' },
      { ring: [[-386, 418], [-302, 415], [-312, 421], [-346, 451], [-384, 440]], look: 'stone' }, { ring: [[-353, 444.5], [-341.5, 434.5], [-346, 424], [-364, 428], [-364, 437]], look: 'grass' }, { ring: [[-338.4, 431.6], [-325, 419.6], [-338, 418.6], [-343, 422.4]], look: 'grass' }, { ring: [[-383, 424], [-368, 424], [-368, 437], [-383, 436]], look: 'grass' },
      { ring: [[-253, 291], [-238.5, 287], [-236.6, 300], [-234, 318], [-233.2, 323]], look: 'grass' },
    ],
    cross: [[-263.4, 298.2, .97, -.24, 7, 3.2]],
    words: [[-260.4, 291.6, 0, -1, '주차금지', 2.3], [-303.5, 299.6, 1, -.02, '일방통행', 1.7]],
    clear: [[[-440, 298], [-398, 296], [-398, 312], [-440, 314]], [[-288, 245], [-256, 249], [-228, 256], [-228, 264], [-252, 264], [-256, 252], [-288, 252]], [[-252, 187], [-225, 187], [-225, 256], [-252, 256]], [[-405, 288], [-255, 279], [-250, 303], [-256, 312], [-405, 313]], [[-256, 285], [-222, 283], [-212, 330], [-240, 333]], [[-388, 400], [-300, 400], [-306, 424], [-345, 452], [-385, 445]], [[-264, 322], [-238, 322], [-238, 362], [-264, 362]]],
    trees: [
      [-415.4, 303, 3, .55], [-409, 302.6, 5, .9], [-403, 302, 5, 1.15], ...row([-250, 192], [-250, 240], 9, 6, .8), ...row([-227, 191], [-227, 252], 8, 6, .72),
      ...row([-282, 244], [-261, 245.6], 5, 0, 1), ...row([-276, 236], [-261, 238], 4, 3, .95), ...row([-273, 226], [-260, 222], 3, 0, 1.05), ...row([-300, 247], [-283, 206], 8, 0, 1.1), [-279.5, 291.6, 0, .95], ...row([-255.6, 303.6], [-243.2, 320.4], 7, 5, .85),
      ...row([-400, 306], [-374, 305.6], 4, 2, 1.05), ...row([-349, 305], [-297, 304.4], 6, 2, 1.1), [-335, 304.6, 6, 1], [-311, 304.4, 6, .95],
      ...row([-329, 293.6], [-304, 292.4], 6, 6, 1.05), ...row([-398, 296.6], [-378, 295.8], 4, 6, 1),
      ...row([-361, 428], [-349, 426], 3, 0, .6), ...row([-380, 427], [-371, 434], 3, 0, .65), [-331, 420.6, 0, .55], [-339, 427, 0, .5], 
      ...row([-250, 293.6], [-235.5, 319], 6, 2, .85), [-240.5, 292, 0, .8], [-238.6, 299, 3, .8],
    ],
    hedges: [{ line: [[-284.6, 246], [-279, 247.4], [-260.6, 247.4], [-258, 243], [-258, 205]], size: .75 }, { line: [[-250.2, 190], [-250.2, 242]], size: .5 }, { line: [[-226, 189], [-226, 254]], size: .5 }, { line: [[-330, 296.6], [-302, 295.4]], size: .5 }, { line: [[-399, 297.8], [-376, 297.4]], size: .5 }, { line: [[-352, 443.4], [-341.8, 434.6], [-345.6, 425]], size: .4 }, { line: [[-353, 443], [-363, 436.6], [-363, 429]], size: .4 }, { line: [[-338.6, 430.8], [-326.4, 420]], size: .4 }, { line: [[-382.4, 425], [-382.4, 435.4], [-369, 436.2]], size: .4 }, { line: [[-350.5, 431], [-350.2, 431]], size: 1.4 }, { line: [[-340.6, 424.4], [-340.4, 424.4]], size: 1.2 }, { line: [[-237.6, 291], [-236.4, 302], [-234.4, 317]], size: .55 }, { line: [[-248, 296], [-235, 319]], size: .32, gap: 1.6 }],
    build: k => {
      // 학생회관 현관: 동쪽으로 갈수록 높아지는 검은 금속 차양
      const base = k.y(-262, 289), dark = '#505356', x0 = -277, x1 = -255.6, z0 = 285, z1 = 288.4, back = 281, b0 = base + 3.3, b1 = base + 3.9, t0 = base + 4.3, t1 = base + 8.6
      k.face([[x0, b0, z0], [x1, b1, z1], [x1, t1, z1], [x0, t0, z0]], dark); k.face([[x0, t0, z0], [x1, t1, z1], [x1, t1 - .4, back], [x0, t0, back]], '#5c6063'); k.face([[x0, b0, z0], [x1, b1, z1], [x1, b1, back], [x0, b0, back]], '#3b3d40'); k.face([[x0, base - 1, z0], [x0, t0, z0], [x0, t0, back], [x0, base - 1, back]], dark)
      k.face([[x1, base - 1.5, z1 + .3], [x1, t1, z1], [x1, t1 - .4, back - 3], [x1, base - 1.5, back - 3]], '#45484b'); k.face([[x1 - 3.2, base - .5, z1 - .2], [x1, base - .5, z1 + .3], [x1, t1, z1], [x1 - .9, b1, z1 - .1]], dark)
      for (let i = 1; i < 13; i++) { const f = i / 13, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f + .04, lo = b0 + (b1 - b0) * f, hi = t0 + (t1 - t0) * f; k.face([[x - .05, lo, z], [x + .05, lo, z], [x + .05 + (hi - lo) * .35, Math.min(hi, t1), z], [x - .05 + (hi - lo) * .35, Math.min(hi, t1), z]], '#3c3f41') }
      k.tiers(-265.6, 288, 15.6, 5, .42, .16, 0, '#c9c6bd', 5, base - .05); for (let i = 0; i < 7; i++) k.b.box(.12, 3, .12, -273 + i * 2.6, base + 2.2, 281.7, '#2c2f31'); k.b.box(17, 2.9, .1, -265.4, base + 2.2, 281.5, '#3d6167'); k.b.box(17, .3, .16, -265.4, base + 3.4, 281.6, '#2c2f31')
      k.blocks.push({ ring: [[x1 - .3, back], [x1 + .2, back], [x1 + .2, z1 + .3], [x1 - .3, z1 + .3]], top: t1, bottom: base - 2 })
      k.wall([[-283, 286.4], [-274, 286.2]], 1.15, '#f0f0ec', { cap: '#fbfbf8' }); k.box(-272.6, 287.6, .5, 1.2, .5, '#c5262b', 0, 0, true); k.box(-272.6, 287.6, .6, .2, .6, '#d93a3a', 0, 1.2)
      // 안내벽과 나무 단
      const up = k.y(-291, 295) + 1; k.wall([[-278, 293.9], [-291, 294.7]], 0, '#f1f1ee', { top: up, cap: '#d5d6d2', rail: '#aeb4b4', thick: .5 }); const m: Point = [-283.4, 294.55], turn = -.062; k.box(m[0], m[1], 5.6, 2.3, .06, '#dfeef4', turn, .9); k.box(m[0], m[1], 5, .45, .08, '#3f86b8', turn, 2.5); for (let i = 0; i < 3; i++) { k.box(m[0] - 1.1, m[1], 2.4, .3, .08, ['#f0c04a', '#5fae8b', '#e58a4f'][i], turn, 1.15 + i * .42); k.box(m[0] + 1.6, m[1], 1.4, .3, .08, '#ffffff', turn, 1.15 + i * .42) }
      for (let i = 0; i < 3; i++) k.box(-276.6 + i * .3, 290.9 + i * .62, 9.4 - i, .42 * (3 - i) * .55, .6, '#5a4236', -.05, 0, true); for (const [x, z] of [[-280, 291.2], [-277.4, 291.5], [-274.4, 291.2]]) k.slab(x, z, -.05, 1.5, '#e4e2da')
      k.lamp(-273.4, 296.8, .4); k.sign('2', -259.6, 280.3, 30, 2.6, 0, '#4f6fa8')
      // MCC 쪽 돌벽
      k.wall([[-262, 303.3], [-277, 303.6]], 2.1, '#cfc0a2', { cap: '#dcd2bb', rail: '#8d9595' }); k.wall([[-277, 303.6], [-291, 303.4]], .9, '#cfc0a2', { cap: '#dcd2bb' })
      // 종합관 현관: 파란 처마, 넓은 계단, 옆 경사로
      const e = Math.min(k.y(-346, 298.6), k.y(-352, 298.6), k.y(-340, 298.6)), hall = e + 1.15, w0 = -357, w1 = -336, zb = 291; k.tiers(-346.5, 298, 18, 7, .38, .165, 0, '#d4d0c5', 5.2, e)
      for (let i = 0; i < 14; i++) { const f = i / 14, g = (i + 1) / 14, h = (v: number) => hall + 3.5 + Math.pow(Math.abs(v - .35) / .65, 2) * .45, xa = w0 + (w1 - w0) * f, xb = w0 + (w1 - w0) * g; k.face([[xa, h(f), 296.6], [xb, h(g), 296.6], [xb, h(g) + 1.25, 296.9], [xa, h(f) + 1.25, 296.9]], i % 2 ? '#2f6596' : '#2b5f8f'); k.face([[xa, h(f) + 1.25, 296.9], [xb, h(g) + 1.25, 296.9], [xb, h(g) + 1.1, zb], [xa, h(f) + 1.1, zb]], '#3c74a6'); k.face([[xa, h(f), 296.6], [xb, h(g), 296.6], [xb, h(g), zb], [xa, h(f), zb]], '#1f4a72') }
      for (const x of [-354.6, -349, -343.5, -338.4]) { k.b.box(.75, 5, .75, x, hall + 1.7, 293.8, '#e6e2d6'); k.blocks.push({ ring: [[x - .4, 293.4], [x + .4, 293.4], [x + .4, 294.2], [x - .4, 294.2]], top: hall + 4, bottom: e - 1 }) } k.b.box(17, 3, .1, -346.5, hall + 1.5, zb + .2, '#3d6167'); for (let i = 0; i <= 8; i++) k.b.box(.1, 3, .16, -355 + i * 2.12, hall + 1.5, zb + .26, '#dfe3e2')
      k.wall([[-372, 296.6], [-356.4, 296.4]], 1.3, '#efefeb', { cap: '#fafaf7', rail: '#9aa3a4' }); k.wall([[-336.8, 296.2], [-332.4, 296]], 1.2, '#efefeb', { cap: '#fafaf7' })
      // 미래관 현관: 넓은 계단, 둥근 기둥 두 개에 얹은 하얀 차양, 아래층 붉은 벽돌
      const my = k.y(-421, 306.4), mt = my + 1.5; k.tiers(-421, 306, 8.4, 9, .29, .167, 0, '#d9d3c6', 1.6, my); for (const px of [-425.2, -416.8]) { k.b.add(new THREE.CylinderGeometry(.42, .42, 4.6, 18).translate(px, mt + .7, 304), '#dcdcd7'); k.blocks.push({ ring: [[px - .4, 303.6], [px + .4, 303.6], [px + .4, 304.4], [px - .4, 304.4]], top: mt + 3, bottom: my - 1 }) }
      k.b.box(11, .4, 3.6, -421, mt + 3.1, 303.2, '#eceeec'); k.b.box(11.4, .1, 1.2, -421, mt + 3.4, 304.8, '#cfe0de'); k.b.box(7.6, 2.9, .3, -421, mt + 1.45, 301.9, '#3d5a5f'); for (let i = 0; i <= 5; i++) k.b.box(.1, 2.9, .4, -424.8 + i * 1.52, mt + 1.45, 301.9, '#23282a')
      for (const px of [-425.6, -422.4, -419.6, -416.4]) { for (const up of [.55, 1]) k.b.add(new THREE.BoxGeometry(.06, .06, 3).rotateX(Math.atan2(1.5, 2.6)).translate(px, my + .8 + up - .25, 304.7), '#b7bdbd'); for (const f of [0, 1]) k.b.box(.06, 1.1, .06, px, my + f * 1.5 + .6, 306 - f * 2.6, '#b7bdbd') }
      for (const [xa, xb] of [[-459, -427], [-415, -405.6]]) for (let i = 0, n = Math.ceil((xb - xa) / 3); i < n; i++) { const px = xa + (xb - xa) * (i + .5) / n, pz = 304.2 - (px + 460) * .0545, low = k.y(px, pz + 1); k.b.box((xb - xa) / n + .02, 2.6, .3, px, low + .3, pz, '#6b3b33', .0545) } k.globe(-412.6, 304.6); k.globe(-430.5, 306.6)
      // 국제관: 서쪽 현관 계단과 하얀 옆벽, 남쪽 벽돌마당, 동쪽 화단
      const gy = k.y(-250.8, 246.4); k.tiers(-250.6, 246.4, 3.4, 8, .3, .16, -Math.PI / 2, '#cfcbc0', 1.6, gy); k.wall([[-250.8, 244.4], [-247.4, 244.4]], 0, '#f1f1ee', { top: gy + 1.9 }); k.wall([[-250.9, 226], [-250.9, 244.2]], .8, '#f1f1ee', { cap: '#fafaf7' }); k.b.box(.2, 2.7, 3, -247, gy + 2.65, 246.4, '#3d5a5f'); k.b.box(2.4, .25, 4.4, -248, gy + 4.3, 246.4, '#6e7477')
      k.fence([[-250, 262.8], [-243, 262.8]], 1.1, '#aeb6b6'); for (const [px, pz] of [[-246, 257.4], [-249, 257.4]]) k.slab(px, pz, 0, 1.8); k.wall([[-225, 188], [-225, 254]], .4, '#c9c5b9', { cap: '#d6d3c9', thick: .25 })
      // 생활관 갈림길의 낮은 돌담과 현수막
      k.wall([[-287, 247.4], [-279, 249.2], [-260, 249.2], [-256, 244.6], [-256, 202]], .55, '#a0968a', { cap: '#b3aa9d', thick: .45 }); for (const [f, tone] of [[0, '#d8523f'], [1, '#2f8f86'], [2, '#d8523f']] as const) { const px = -290.4 + f * 2.6, pz = 240 - f * 5.4; k.box(px, pz, 4.6, .9, .06, '#f4f4f0', 1.12, 1.1); k.box(px, pz, 3.6, .3, .09, tone, 1.12, 1.4) }
      // 행정동: 남동쪽 1층 기둥과 청록 간판
      for (let i = 0; i <= 5; i++) { const f = i / 5, px = -168.6 - 25.6 * f, pz = 284.6 + 24.6 * f; k.box(px, pz, .9, 4.2, .9, '#d9d9d4', .765, 0, true) } k.b.box(36, .8, .8, -181.4, k.y(-181.4, 297) + 4.4, 296.9, '#e3e3de', .765); k.b.box(7, .9, .2, -173, k.y(-173, 289.6) + 4.4, 289.5, '#2ba79b', .765)
      // MCC관 앞 정원: 하얀 글자, 깃발, 돌 의자. 동쪽 큰 계단은 2층 가게로 오른다
      const lx = -346.4, lz = 435.8, ly = k.y(lx, lz), la = .735; k.b.box(9.6, .5, 1, lx, ly + .2, lz, '#cfc09c', la); k.sign('명지대학교', lx + .1, lz + .1, 1.5, 2, la, '#ffffff'); k.sign('명지대학교', lx - .1, lz - .1, 1.5, 2, la + Math.PI, '#e8eae8'); k.sign('명지대학교', lx, lz, 1.5, 2, la, '#d5d8d6')
      for (const [x, z] of [[-366, 430], [-366, 436], [-329, 424.5]]) k.lamp(x, z, .7); for (const [x, z, t] of [[-356, 422, 0], [-349.5, 421.4, 0], [-333, 416.8, 0], [-372, 421.6, 0]]) k.slab(x, z, t, 2.2, '#d8cba9')
      const sy = k.y(-251, 341) - .1; k.tiers(-252, 340.5, 18.6, 20, .42, .17, Math.PI / 2, '#d0ccc1', 2.8, sy); for (const z of [336, 345]) for (let i = 0; i <= 5; i++) { k.b.box(.06, 1, .06, -252 - i * 1.68, sy + i * .68 + .6, z, '#aab1b1'); if (i < 5) k.b.add(new THREE.BoxGeometry(1.82, .06, .06).rotateZ(-Math.atan2(.68, 1.68)).translate(-252.84 - i * 1.68, sy + i * .68 + 1.42, z), '#aab1b1') }
      k.wall([[-264, 330.8], [-250, 330.8]], 0, '#efefeb', { top: sy + 4.4, cap: '#fafaf7', thick: .5 }); k.sign('ASHLEY QUEENS', -262.9, 344, 6.5, .6, Math.PI / 2, '#ffffff', undefined, sy); for (const z of [337, 341, 345]) k.b.box(.12, 2.7, 3.4, -262.9, sy + 4.8, z, '#3d6167')
      // 가로수길: 배수로, 돌턱, 야외 탁자, 소나무 화분
      k.strip([[-404, 303.1], [-371, 303]], .5, '#7f8281'); k.strip([[-354, 302.8], [-292, 302.3]], .5, '#7f8281'); k.strip([[-354, 303.5], [-292, 303]], .25, '#d5d2c8', .12); k.strip([[-404, 303.8], [-371, 303.7]], .25, '#d5d2c8', .12)
      for (const [x, z] of [[-335, 304.6], [-311, 304.4]]) k.planter(x, z, 2.8, 2.4)
      for (const [x, t] of [[-345, .2], [-340.4, 1], [-328, .5], [-323, 1.6], [-316, .3], [-303.5, 1.1]]) k.table(x, 304.7, t); for (const [x, y] of [[-396, 305], [-387, 305], [-378, 305]]) k.bench(x, y, Math.PI)
      k.bin(-306.5, 297.6, 0); k.bin(-376, 298.4, 0); for (const [x, z] of [[-331.4, 297.6], [-300.4, 296.6], [-374.6, 298.6], [-401, 299]]) k.lamp(x, z, .3)
      // 정문: 가운데 화단, 깃발 가로등, 안내판, 지하주차장 입구
      for (const f of [.12, .5, .88]) k.lamp(-250.4 + 15.4 * f, 291.8 + 27 * f, -1.05); k.rocks([[-236.4, 288], [-235.4, 302], [-233, 318]], .5, '#a3957f')
      const px = -230.4, pz = 305.4, py = k.y(px, pz), a = .78, c = Math.cos(a), s = Math.sin(a); for (const d of [-2.4, 2.4]) { k.b.box(.4, 6.6, .5, px + d * c, py + 3.3, pz - d * s, '#4a4f54', a); k.blocks.push({ ring: [[px + d * c - .3, pz - d * s - .3], [px + d * c + .3, pz - d * s - .3], [px + d * c + .3, pz - d * s + .3], [px + d * c - .3, pz - d * s + .3]], top: py + 6, bottom: py - 1 }) } k.b.box(5, 1.5, .4, px, py + 5.9, pz, '#5a5f64', a); k.sign('Your Future Begins Here!', px + s * .23, pz + c * .23, 5.9, .5, a, '#ffffff', undefined, py); k.b.box(4.3, 1.5, .1, px, py + 4, pz, '#2f7fc0', a); k.sign('명지대학교 인문캠퍼스', px + s * .1, pz + c * .1, 4, .42, a, '#ffffff', undefined, py)
      const qx = -225.4, qz = 297.5, qy = k.y(qx, qz + 3); k.b.box(7.4, .9, 1.2, qx, qy + 2.9, qz, '#eef0ee'); k.b.box(6, .55, .1, qx, qy + 2.95, qz + .66, '#2b6fb3'); k.sign('지하주차장 입구', qx, qz + .73, 2.95, .42, 0, '#ffffff', undefined, qy); k.b.box(6.2, 2.5, .2, qx, qy + 1.2, qz - .5, '#1b1d1f'); for (const d of [-3.4, 3.4]) { k.b.box(.5, 2.6, 1.4, qx + d, qy + 1.2, qz, '#eef0ee'); k.wall([[qx + d, qz + .6], [qx + d, qz + 9]], .9, '#eef0ee', { cap: '#e3b92f' }) } k.blocks.push({ ring: [[qx - 3.7, qz - .7], [qx + 3.7, qz - .7], [qx + 3.7, qz + .4], [qx - 3.7, qz + .4]], top: qy + 3.3, bottom: qy - 1 })
      k.box(-236.2, 322.4, 1.8, 2.3, 1.8, '#e9edec', .7, 0, true); k.box(-236.2, 322.4, 1.86, .9, 1.86, '#5f868c', .7, 1); k.box(-236.2, 322.4, 2.2, .5, 2.2, '#2f7fc0', .7, 2.3)
    },
  },
  nature: {
    floors: [
      { ring: [[41, -240.5], [36, -232], [-12, -201.5], [-17, -209.5]], look: 'asphalt' }, { ring: [[14, -190], [34, -190], [49, -199], [58, -184], [41, -172], [17, -178]], look: 'asphalt' }, { ring: [[243, -53], [270, -68.6], [268.4, -71.6], [241.4, -56]], look: 'stone' }, { ring: [[52, -345], [67, -345], [67, -337], [54, -337]], look: 'stone' },
      { ring: [[20, 50], [47, 37.5], [51, 41.5], [24, 55]], look: 'asphalt' },
      { ring: [[110, 46.6], [163, 13.4], [158, 5], [104, 38]], look: 'brick' }, { ring: [[104, 38], [110, 46.6], [93, 58], [86, 47]], look: 'brick' },
      { ring: [[204, 45.4], [226.6, 31], [231, 38], [208, 53]], look: 'check' }, { ring: [[208, 53], [231, 38], [247, 47], [250, 58], [222, 70]], look: 'brick' },
      { ring: [[203, -96], [213, -102], [226, -84], [214, -74]], look: 'pink' }, { ring: [[161, -97.6], [196, -119.6], [197, -116.4], [162, -94.4]], look: 'stone' },
    ],
    cross: [[121, -19, .86, -.5, 7, 4], [90.4, -208.4, .15, .99, 14, 4]], words: [[74.8, -309, -.16, -.99, '20', 2.2], [79.6, -288, -.13, -.99, '제한속도 20', 1.3]],
    clear: [[[44, -360], [104, -366], [108, -200], [68, -196], [60, -330], [44, -340]], [[44, -243], [38, -226], [-12, -199], [-20, -210]], [[10, -192], [50, -201], [60, -184], [42, -166], [0, -143], [-4, -150]], [[224, -64], [262, -88], [274, -68], [246, -48], [240, -20], [252, 4], [242, 6], [226, -22]], [[20, 50], [46, 34], [72, 24], [86, 48], [72, 66], [20, 72]], [[86, 40], [160, -4], [172, 14], [100, 62]], [[118, -22], [128, -20], [152, 20], [142, 26]], [[164, -44], [173, -44], [194, 0], [185, 4]], [[200, 46], [230, 26], [252, 46], [250, 62], [220, 74]], [[226, -112], [250, -112], [262, -86], [240, -78]], [[-6, -238], [14, -200], [2, -196], [-12, -232]]],
    trees: [
      ...row([80.6, -291], [90.6, -217], 13, 7, 1), ...row([82.8, -288], [92.6, -219], 12, 7, .95), [91.4, -213.8, 7, 1.1], ...row([70, -350], [73.6, -326], 5, 0, .75),
      ...row([70, -290], [81.6, -212], 13, 0, 1), ...row([93, -292], [103, -214], 13, 1, 1.05), ...row([77.6, -352], [86, -304], 8, 0, 1), ...row([58, -334], [68, -306], 5, 0, 1.05),
      ...row([36, -243], [-18, -211], 8, 3, .95), ...row([44, -245], [-14, -214], 6, 6, .9), ...row([4, -147.4], [36, -167.4], 5, 2, 1), ...row([12, -173], [34, -170], 3, 0, .6), [52, -201, 0, .8], [61, -190, 0, .8], [270, -84, 0, .8],
      ...row([229, -30], [240, -8], 3, 0, .8), ...row([77, 25], [97, 13.5], 6, 3, .95), ...row([81, 32], [101, 20], 5, 3, .9), ...row([88, 37], [104, 27], 4, 3, .9), [112.5, 27.5, 6, .75], [122, 20, 3, .9], [130, 9, 6, .8], [141, 6, 3, .9],
      ...row([133, -18], [160, -34], 7, 3, 1), ...row([138, -10], [164, -26], 6, 3, .95), ...row([144, -2], [168, -17], 5, 3, 1), ...row([152, 4], [174, -8], 4, 3, .9), ...row([180, -34], [196, -12], 5, 3, .9),
      ...row([205.4, -8], [229, 28], 6, 2, .85), ...row([234, 34], [254, 45], 4, 0, .9), ...row([252, 50], [226, 71], 5, 0, .95), [201, 50, 6, .85], [205, 57, 6, .8], [212, 63, 3, .9],
      ...row([153, -116], [177, -79], 6, 0, .85), [66.6, 58.6, 5, .9], [73, 44, 5, .9], [236, -112, 6, .5], [253, -98, 6, .5],
    ],
    hedges: [{ line: [[1, -146], [36, -168.4]], size: .65 }, { line: [[16, -176.6], [40, -170.6]], size: .55 }, { line: [[46, -170], [59, -183]], size: .7 }, { line: [[87, -350], [94, -304]], size: .7 }, { line: [[66.4, -290], [77.6, -212]], size: .8 }, { line: [[241.6, -50], [235.6, -24]], size: 1.05, gap: 3.6 }, { line: [[244, -57.6], [240, -55]], size: .9, gap: 2 }, { line: [[34, -245], [-18, -214]], size: .5 }, { line: [[130, -19.4], [163, -38.6]], size: .55 }, { line: [[105, -4.6], [116.6, -11.4]], size: .55 }, { line: [[207.6, -12], [233, 27.4]], size: .6 }, { line: [[236, 33], [251, 42.6]], size: .5 }],
    build: k => {
      // 정문: 둥근 돌기둥, 가운데 노란 빗금, 주차 부스와 파란 지붕
      for (const [px, pz] of [[62.4, -343], [56, -342], [73.4, -341.5], [83.6, -347], [86.6, -335], [89.6, -323]]) { const py = k.y(px, pz); k.b.add(new THREE.CylinderGeometry(.62, .62, 8.6, 20).translate(px, py + 4.3, pz), '#cbc4b8'); for (const h of [2.2, 4.4, 6.6]) k.b.add(new THREE.CylinderGeometry(.64, .64, .06, 20).translate(px, py + h, pz), '#a39c90'); k.blocks.push({ ring: [[px - .5, pz - .5], [px + .5, pz - .5], [px + .5, pz + .5], [px - .5, pz + .5]], top: py + 8.6, bottom: py - 1 }) }
      for (const s of [-1.5, 1.5]) k.strip([[69.4 + s, -353], [73.4 + s, -325]], .16, '#dcae2e', .03); for (let i = 0; i < 10; i++) { const f = (i + .5) / 10, px = 69.4 + 4 * f, pz = -353 + 28 * f; k.strip([[px - 1.5, pz + .8], [px + 1.5, pz - .8]], .14, '#dcae2e', .03) }
      const bx = 77.4, bz = -315, by = k.y(bx, bz); k.box(bx, bz, 1.8, 2.5, 3.6, '#d5d8d8', .15, 0, true); k.box(bx, bz, 1.86, 1, 3, '#3e5357', .15, 1.1); for (const [dx, dz] of [[-1.5, -3], [1.5, -3], [-1.5, 3], [1.5, 3]]) k.b.box(.14, 3.4, .14, bx + dx, by + 1.7, bz + dz, '#8f979a'); for (let i = 0; i < 6; i++) { const a0 = -1 + i / 3, a1 = a0 + 1 / 3, h = (v: number) => by + 4.4 - v * v * 1; k.face([[bx + a0 * 3.4, h(a0), bz - 3.6], [bx + a1 * 3.4, h(a1), bz - 3.6], [bx + a1 * 3.4, h(a1), bz + 3.6], [bx + a0 * 3.4, h(a0), bz + 3.6]], i % 2 ? '#3f8fd0' : '#4b9ada') }
      for (const [px, pz] of [[79.4, -298.4], [81.6, -298.6]]) k.box(px, pz, 1.1, 3, .3, '#1d86b8', .13, 0, true); for (const [px, pz] of [[83.4, -276], [86.4, -252], [89.4, -230]]) k.lamp(px, pz, .13)
      // 학생회관 앞마당과 뒷길
      k.bollards([[42, -171.6], [47, -175]], 1.6, '#e0b43a'); k.box(43.6, -174, 1.1, 2, .3, '#1d86b8', .6, 0, true); k.fence([[40, -242], [-17, -211.6]], 1.1, '#5f8f6a', 2.6); for (const [px, pz, t] of [[18, -174, .3], [25, -172.4, .3]]) k.bench(px, pz, t)
      // 체육관: 정면 유리문, 옆으로 오르는 긴 경사로
      for (const f of [.24, .5, .76]) { const px = 270.6 - 25 * f, pz = -66.2 + 15.1 * f, a = Math.atan2(.51, .86) ; k.box(px, pz, 5.4, 3.1, 1.6, '#23282a', a, 0, true); k.box(px - .51 * .5, pz - .86 * .5, 5, 2.5, .8, '#4d7f84', a, .2) }
      const ga = k.y(231.4, -19), up1: Point = [243.4, .2], up2: Point = [238.8, -11.6]; k.bridge([231.6, -18.4], up1, 2.8, ga + .04, ga + 3, '#cfc6ab', '#e0d7bd'); k.platform([[242, 1.4], [244.6, -.4], [247.6, 0], [246.4, 3]], ga + 3, 'stone', '#d9cfb3', 4); k.bridge([246.4, .2], up2, 2.2, ga + 3, ga + 5.6, '#cfc6ab', '#e0d7bd')
      // 방목학술정보관 앞 넓은 계단과 광장, 깃대, 산학협력관으로 건너는 다리
      const road = k.y(55, 35), top = road + 1.15, u: Point = [.87, -.493]; k.platform([[49.6, 43.4], [71.4, 31], [79.6, 46], [60.4, 57], [53, 43.6]], top, 'pink', '#cbbfb2')
      for (let i = 0; i < 7; i++) { const back = (6 - i) * .36, x = 60.5 - .493 * (back + .18), z = 37.2 - .87 * (back + .18), h = road + (top - road) * (i + 1) / 7 - .01; const w = 25; k.b.box(w, h - road + 2, .37, x, (h + road - 2) / 2, z, i % 2 ? '#c9b9a9' : '#d2c3b4', .515); k.b.box(w, .03, .05, x - .493 * .17, h + .004, z - .87 * .17, '#8d7f72', .515); const p = (a: number, e: number): Point => [x + u[0] * a + .493 * e, z + u[1] * a + .87 * e]; k.blocks.push({ ring: [p(-w / 2, -.18), p(w / 2, -.18), p(w / 2, .18), p(-w / 2, .18)], top: h, bottom: road - 2 }) }
      k.platform([[43.6, 42.4], [68.6, 28.2], [71, 31.4], [49.6, 43.6]], road + .02, 'stone', '#b8b4a8', 3)
      for (const f of [0, 1, 2]) k.pole(66.4 + f * 1.9, 36.4 - f * 1.08, 12.5); k.fence([[71, 31.8], [78.9, 45.9]], 1.05, '#c8cdcb'); k.fence([[73.4, 49], [61, 56.2]], 1.05, '#c8cdcb')
      k.bridge([76.6, 47.2], [81.4, 60], 4.6, top, top, '#cdbfb0'); k.wall([[72.6, 30], [83, 23.8]], .9, '#cfccc2', { cap: '#dcd9cf' }); for (const [x, z] of [[62, 51.6], [68.6, 47.8]]) k.slab(x, z, .515, 2, '#d8d5cb')
      // 함박관·차세대과학관으로 건너는 길
      const h0 = k.y(123.6, -16.6); k.bridge([124.4, -15.4], [148.6, 23.4], 6, h0 + .02, h0 + .3, '#7b7e80'); const s0 = k.y(168, -43.6); k.bridge([168.6, -42.4], [189.4, .4], 3.4, s0 + .02, s0 + 1.2, '#c8c4b8')
      k.bollards([[121.4, -15.6], [126.4, -18.4]], 1.6, '#e0b43a'); for (const [x, z] of [[117, -9.6], [129, -16.4]]) k.box(x, z, 1.2, 2.2, .25, '#2b6ba8', .515, 0, true)
      // 벽돌길과 마당
      k.wall([[103.4, 37.2], [157.6, 4.2]], .18, '#c9c5b9'); for (const [x, z] of [[114, 33.4], [128, 24.6], [142, 16], [207, 51.6], [216, 46], [225.6, 40.2], [236, 48], [240, 62]]) k.globe(x, z); for (const [x, z] of [[104, 47], [99, 50]]) k.bench(x, z, 2.6)
      k.bollards([[208.6, 53.2], [230.6, 38.8]], 4.4, '#8a6f55'); k.wall([[248, 47], [251, 58.4], [223, 71]], .45, '#c4b7a4', { cap: '#d6cdbd' }); for (const [x, z, t] of [[232, 64.6, -2.7], [240, 61, -2.7]]) k.bench(x, z, t)
      // 명진당 정류장 위 나무 시렁과 도서관 이름
      for (let i = 0; i <= 14; i++) { const f = i / 14, x = 141.8 + 27.5 * f, z = -108.4 + 42 * f; for (const o of [0, .33, .66]) k.b.box(1.5, .12, .12, x + 1.96 * o, k.y(x, z) + 3.5, z + 3 * o, '#6a4636', .58); if (i % 2 === 0) k.b.box(.14, .5, .14, x, k.y(x, z) + 3.2, z, '#6a4636', .58) }
      k.sign('LIBRARY', 163.6, -77.7, 2.1, .8, 2.14, '#eceae4')
      // 창조예술관 건너 잔디밭의 돌짐승
      const x = 240, z = -103, yaw = -.88, y = k.y(x, z), white = '#ece9e1', c = Math.cos(yaw + Math.PI / 2), s = Math.sin(yaw + Math.PI / 2), at = (a: number): Point => [x + c * a, z - s * a]; k.box(x, z, 8, 1.15, 5, '#a9aba8', yaw + Math.PI / 2, 0, true); k.box(x, z, 7.4, .08, 4.4, '#8fae66', yaw + Math.PI / 2, 1.15); k.box(x, z, 3.6, .7, 1.8, white, yaw + Math.PI / 2, 1.2)
      const b = y + 1.9, body = yaw + Math.PI / 2; k.ball(x, b + 1.35, z, .62, 1.9, .95, .85, body, white, .18); const ch = at(.95), hd = at(1.45), tl = at(-1.3); k.ball(ch[0], b + 1.75, ch[1], .62, 1, 1.25, .95, body, white); k.ball(hd[0], b + 2.65, hd[1], .5, 1.2, 1, .9, body, white); k.ball(...[at(1.95)[0], b + 2.5, at(1.95)[1]] as [number, number, number], .26, 1.2, .9, 1.1, body, white); k.ball(tl[0], b + 1.9, tl[1], .28, .9, 2.2, .8, body, white, .3)
      for (const [a, side] of [[.95, .32], [.95, -.32], [-.85, .34], [-.85, -.34]]) { const [px, pz] = at(a); k.b.add(new THREE.CylinderGeometry(.17, .2, 1.3, 8).translate(px + s * side, b + .6, pz + c * side), white) } k.b.add(new THREE.ConeGeometry(.1, .5, 6).translate(hd[0], b + 3.25, hd[1]), white)
      // 디자인조형센터 뒤 비탈의 바위
      for (const o of [0, 1.7]) k.rocks([[-166 - o * .5, 107 - o], [-146 - o * .5, 95 - o], [-120 - o * .5, 84 - o], [-101 - o * .5, 70 - o]], 1.25, '#75797b')
      // 학생회관 뒤 철골 다리
      const steel = '#6d655c', q = k.y(4, -218) + 5.2, p0: Point = [6, -203], p1: Point = [-2, -231], len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), turn = -Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), mid: Point = [2, -217]; k.b.box(len, .35, 6, mid[0], q, mid[1], '#8a847a', turn); for (let i = 0; i <= 6; i++) { const f = i / 6, px = p0[0] + (p1[0] - p0[0]) * f, pz = p0[1] + (p1[1] - p0[1]) * f; k.b.box(.22, .5, 6.2, px, q - .4, pz, steel, turn); for (const e of [-2.8, 2.8]) { const ex = px + Math.sin(turn) * e, ez = pz + Math.cos(turn) * e; if (i % 3 === 0) k.box(ex, ez, .32, q - k.y(ex, ez), .32, steel, turn, 0, true) } }
      for (const e of [-3, 3]) for (let i = 0; i < 6; i++) k.b.box(len, .06, .1, mid[0] + Math.sin(turn) * e, q + .35 + i * .28, mid[1] + Math.cos(turn) * e, '#8d9497', turn)
    },
  },
}
/** 광장 짓기. y는 계단과 옥상까지 따진 높이 */
export function furnishYards(campus: CampusId, y: Level, deck: (ring: Point[], at: Level) => void) {
  const kit = new Kit(y, deck); YARDS[campus].build(kit)
  const meshes = kit.b.finish(); [...meshes, ...kit.out].forEach(mesh => { mesh.castShadow = mesh.receiveShadow = true }); return { objects: [...kit.out, ...meshes] as THREE.Object3D[], blocks: kit.blocks }
}
