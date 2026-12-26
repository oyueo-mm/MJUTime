import * as THREE from 'three'
import type { Builder } from './builder'
import type { Point } from './campus'
import { Sheets } from './library'
import { laid } from './paint'
import { plate } from './plate'
import { PLAZA, slab } from './works'
import { leaves } from './entry'
import { crest } from './dormdoor'
import { SOFT } from './ink'
import { kept } from './pictures'
import { Shades } from './shade'
import type { Kit } from './yards'

/** 행정동 앞길 높이. 큰길 보도보다 2.6m쯤 높다. 거리뷰 아홉 자리에서 같은 점을 재서 맞췄다(오차 10~30cm). 북쪽 마당은 탐방 영상과 항공사진을 보고 어림 */
export const adminLane = (y: (x: number, z: number) => number) => y(...PLAZA) - 4.58
/** 길 쪽 기둥의 바깥 면. 동쪽 끝부터 */
const COLS: Point[] = [[-168.2, 285.4], [-172, 288.5], [-175.6, 291.6], [-179, 294.6], [-182.4, 297.7], [-185.6, 300.5], [-189.3, 303.4], [-193, 306], [-197, 307.5], [-200.9, 308], [-205, 308.5], [-209, 308.9], [-213, 309.2], [-216.6, 309.5], [-219.8, 309.7]]
/** 바깥 윤곽. 0 북쪽, 1 모서리 민벽, 2 북동, 3 동쪽 민벽, 그 뒤로 남쪽, 마지막이 서쪽 */
export const ADMIN: Point[] = [[-221.2, 286.6], [-202.9, 285.6], [-195.3, 279.2], [-181.8, 267.9], ...COLS]
const WHITE = '#d3cfcc', PANEL = '#6c7e84', FRAME = '#4a5256', DARK = '#39474a', TEAL = '#00a896', STONE = '#8f8f8a', RAIL = '#2f3436'
/** 1층과 2층 바닥, 옥상 테라스, 지붕, 테두리 (앞길에서 잰 높이) */
const H = { beam: 3.4, second: 4.35, third: 7.6, terrace: 14.9, roof: 18.55, top: 19.15 }
const DEEP = 2.4, BACK = 3.8

/** 선을 바깥(+)이나 안(-)으로 옮긴다 */
const out = (line: Point[], d: number): Point[] => line.map((p, i) => { const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [p[0] + (c[1] - a[1]) / l * d, p[1] - (c[0] - a[0]) / l * d] })
const mix = (a: Point, c: Point, f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]
const span = (a: Point, c: Point) => Math.hypot(c[0] - a[0], c[1] - a[1])
const turn = (a: Point, c: Point) => -Math.atan2(c[1] - a[1], c[0] - a[0])
const rect = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
const band = (outer: Point[], inner: Point[]): Point[] => [...outer, ...[...inner].reverse()]
export const recess = out(COLS, -DEEP), terrace = out(COLS, -BACK)
/** 1·2층 몸통과 5층 몸통 */
export const adminLow: Point[] = [...ADMIN.slice(0, 4), ...recess], adminHigh: Point[] = [...ADMIN.slice(0, 4), ...terrace]
export const adminHeights = H

/** 건물 몸통에 붙는 것: 기둥, 보, 안으로 물러난 1·2층, 옥상 테라스 틀, 간판 */
export function adminFront(b: Builder, L: number) {
  const signs: THREE.Object3D[] = [], n = COLS.length, seg = (line: Point[], i: number, thick: number, y0: number, y1: number, tone: string, f0 = 0, f1 = 1) => { const a = mix(line[i], line[i + 1], f0), c = mix(line[i], line[i + 1], f1); b.add(slab(a, c, thick, [L + y0, L + y0], [L + y1, L + y1]), tone) }
  b.volume(band(COLS, recess), L - .6, L + .15, '#91806f'); { const g = new THREE.ShapeGeometry(new THREE.Shape(band(COLS, recess).map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, L + .156, 0); const floor = new THREE.Mesh(g, laid('slab', '#62584f')); floor.receiveShadow = true; signs.push(floor) } for (let i = 0; i < n - 1; i++) seg(out(COLS, .06), i, .22, -.4, .16, '#b8b4aa')
  b.volume(band(out(COLS, -.3), recess), L + H.second - .3, L + H.second, '#cdcbc7'); b.volume(band(out(COLS, -.1), recess), L + H.third - .25, L + H.third - .02, '#83979a')
  const beam = out(COLS, -.32), soffit = out(COLS, -1.4), inner = out(COLS, -DEEP + .08), glass = out(COLS, -DEEP + .13), bar = out(COLS, -DEEP + .2)
  for (let i = 0; i < n - 1; i++) {
    seg(beam, i, .64, H.beam, H.second, WHITE); seg(out(COLS, -DEEP + .02), i, .08, .1, H.third - .25, '#aca8a5') // 물러난 벽은 그늘져 더 짙다
    for (let k = 1; k < 16; k++) seg(soffit, i, 2, H.third - .27, H.third - .25, '#56686d', k / 16, k / 16 + .012) // 골 진 천장
    seg(beam, i, .64, H.third - .22, H.third + .02, WHITE)
    const m0 = .13, m1 = .87
    if (i === 9 || i === 10) { // 남쪽 현관: 유리문과 회색 쇠틀
      const f0 = i === 9 ? .1 : 0, f1 = i === 9 ? 1 : .9, front = out(COLS, -DEEP + 1.4), lit = out(COLS, -DEEP + 1.44), mat = out(COLS, -.5), tip = i === 9 ? f0 : f1 // 유리 상자가 벽에서 1.4m쯤 나온다. 깊이는 어림
      seg(inner, i, .12, .15, 3.05, DARK); seg(front, i, .06, .15, 3.05, '#34464a', f0, f1); { const a = mix(recess[i], recess[i + 1], tip), c = mix(front[i], front[i + 1], tip); b.add(slab(a, c, .06, [L + .15, L + .15], [L + 3.05, L + 3.05]), '#34464a'); for (const y of [.17, 2.2, 3.02]) b.add(slab(a, c, .1, [L + y - .04, L + y - .04], [L + y + .04, L + y + .04]), '#a6adae') }
      for (const f of [0, .25, .5, .75, 1]) { const g = f0 + (f1 - f0) * f; seg(lit, i, .1, .15, 3.07, '#a6adae', Math.max(0, g - .008), Math.min(1, g + .008)) } for (const y of [2.2, 3.02]) seg(lit, i, .1, y - .05, y + .05, '#a6adae', f0, f1); seg(mat, i, .9, .15, .17, '#666c74', .02, .98); for (let k = 0; k < 9; k++) seg(mat, i, .9, .17, .178, k % 4 ? '#7d8590' : '#8d5a5d', .04 + k * .115, .055 + k * .115)
      seg(out(COLS, -1.5), i, 1.7, 3.08, 3.3, '#6b7678', i === 9 ? .1 : 0, i === 9 ? 1 : .9); { const p = out(COLS, -DEEP + 1.5), a = mix(p[i], p[i + 1], .5); leaves(b, a, L + .16, turn(p[i], p[i + 1]) + Math.PI, { pairs: 1, w: i === 9 ? 1.1 : .95, h: 2.02 }) } const e = i === 9 ? .1 : .885; for (const d of [-2.1]) seg(out(COLS, d), i, .16, .15, 3.3, '#3a4143', e, e + .03)
    } else {
      seg(inner, i, .1, .15, 1.05, PANEL, m0 - .02, m1 + .02); seg(inner, i, .1, 1.05, 3, '#4b5a5a', m0, m1); seg(glass, i, .08, 1.45, 2.35, '#64756f', m0 + .02, m1 - .02)
      for (let y = 1.1; y < 3; y += .19) seg(bar, i, .03, y, y + .035, '#2f3537', m0, m1); for (let k = 0; k <= 3; k++) { const f = m0 + (m1 - m0) * k / 3; seg(bar, i, .06, 1.05, 3.02, FRAME, f - .006, f + .006) } for (const y of [1.05, 3]) seg(bar, i, .08, y - .04, y + .04, FRAME, m0, m1)
    }
    seg(inner, i, .1, 5.15, 6.6, '#435254', .12, .88); for (const f of [.12, .37, .63, .88]) seg(glass, i, .08, 5.15, 6.6, '#2c3335', f - .006, f + .006); for (const y of [5.15, 6.1, 6.6]) seg(glass, i, .08, y - .04, y + .04, '#2c3335', .12, .88)
    // 옥상 테라스: 하얀 틀과 유리 난간
    seg(beam, i, .64, H.top - 1.35, H.top, WHITE); if (i > 9) { seg(beam, i, .6, H.terrace - .1, H.top - 1.3, WHITE); seg(out(COLS, .02), i, .08, H.terrace + 1.55, H.terrace + 2.6, '#6e868a', .4, .8); for (const f of [.4, .6, .8]) seg(out(COLS, .05), i, .08, H.terrace + 1.55, H.terrace + 2.6, '#2f393c', f - .008, f + .008); for (const y of [1.55, 2.6]) seg(out(COLS, .05), i, .08, H.terrace + y - .04, H.terrace + y + .04, '#2f393c', .4, .8); const [p, q, r, s] = [COLS[i], COLS[i + 1], terrace[i + 1], terrace[i]]; b.volume([p, q, r, s], L + H.top - .5, L + H.top - .1, '#8fb596'); continue } seg(beam, i, .06, H.terrace + .05, H.terrace + 1.05, '#9cc4bd'); seg(beam, i, .1, H.terrace + 1.05, H.terrace + 1.12, '#dfe4e2')
  }
  COLS.forEach((_, i) => { // 기둥
    const a = COLS[Math.max(0, i - 1)], c = COLS[Math.min(n - 1, i + 1)], yaw = turn(a, c), q = beam[i], at = out(COLS, -.52)[i]; { const low = i === 10 ? H.beam : -.3; b.box(.86, H.third - low, 1.14, at[0], L + (H.third + low) / 2, at[1], WHITE, yaw) } b.box(.86, H.top - H.third, .8, out(COLS, -.36)[i][0], L + (H.top + H.third) / 2, out(COLS, -.36)[i][1], WHITE, yaw)
    const w = terrace[i]; b.add(slab(q, w, .5, [L + H.top - .8, L + H.top - .8], [L + H.top - .02, L + H.top - .02]), WHITE)
  })
  b.volume(band(COLS, terrace), L + H.terrace - .3, L + H.terrace + .05, '#c6c4bc')
  // 기둥에서 안쪽 벽으로 걸친 보, 서쪽 끝은 기둥과 벽 사이가 트이고 보만 지난다(2025년 거리뷰)
  COLS.forEach((_, i) => { if (i !== 10) b.add(slab(out(COLS, -1)[i], recess[i], .3, [L + H.beam - .15, L + H.beam - .15], [L + H.second - .28, L + H.second - .28]), '#b3b0ab') })
  { const p = out(COLS, -.05)[n - 1], q = recess[n - 1]; for (const [y0, y1] of [[H.beam, H.second], [H.third - .3, H.third + .02], [-5, .15]]) b.add(slab(p, q, .5, [L + y0, L + y0], [L + y1, L + y1]), WHITE) }
  // 현관 앞 덧댄 경사판, 초록 안내판, 자전거 거치대, 기둥의 붉은 안내. 크기는 어림
  { const at = (i: number, f: number, d: number) => mix(out(COLS, d)[i], out(COLS, d)[i + 1], f), put = (i: number, f: number, d: number, w: number, y0: number, y1: number, t: number, tone: string) => { const [x, z] = at(i, f, d); b.box(w, y1 - y0, t, x, L + (y0 + y1) / 2, z, tone, turn(COLS[i], COLS[i + 1])) }
    b.volume(band(out(COLS, .95).slice(11), COLS.slice(11)), L - .6, L + .08, '#a39b8f'); b.volume(band(out(COLS, 1.35).slice(12), out(COLS, .95).slice(12)), L - .6, L + .05, '#545b5c')
    b.add(slab(at(10, .55, .12), at(10, .55, 1.15), 1.5, [L - .3, L - .3], [L + .165, L + .05]), '#8d857a')
    put(11, .22, -.5, .62, .15, 1.75, .3, '#e4e7e6'); put(11, .22, -.42, .63, 1.15, 1.76, .3, '#1f9a86'); put(11, .22, -.42, .5, .45, 1, .31, '#8fd0c4')
    for (const y of [.28, .62]) put(12, .5, -1.1, 2.7, y - .025, y + .025, .05, '#25292b'); for (let k = 0; k <= 9; k++) put(12, .15 + k * .078, -1.1, .035, .15, .64, .5, '#25292b'); for (let k = 0; k < 6; k++) put(12, .2 + k * .12, -.98, .34, .68, .98, .05, k < 4 ? '#4f9a48' : '#b8324a')
    for (const y of [1.95, 1.7]) put(13, .93, .01, .42, y, y + .19, .03, y > 1.8 ? '#c4303a' : '#eceeed') }
  // 하나은행 간판
  { const a: Point = [-176.05, 292.3], c: Point = [-167.6, 285.15], d = span(a, c), yaw = turn(a, c), nx = -(c[1] - a[1]) / d, nz = (c[0] - a[0]) / d, put = (text: string, s: number, up: number, size: number) => { const m = plate(text, size, '#ffffff'); m.position.set(a[0] + (c[0] - a[0]) * s + nx * .17, L + up, a[1] + (c[1] - a[1]) * s + nz * .17); m.rotation.y = yaw; signs.push(m) }
    b.add(slab(a, c, .3, [L + 3.42, L + 3.42], [L + 4.4, L + 4.4]), TEAL); put('하나은행', .53, 3.92, .92); put('외환전문은행', .1, 4.08, .2); put('Hana Bank', .085, 3.8, .24); put('명지대인문캠퍼스', .92, 3.76, .2)
    const g: Point = [a[0] + (c[0] - a[0]) * .335 + nx * .2, a[1] + (c[1] - a[1]) * .335 + nz * .2]; b.add(new THREE.TorusGeometry(.2, .055, 8, 20, Math.PI * 1.5).rotateZ(4.71).rotateY(yaw).translate(g[0], L + 3.75, g[1]), '#ffffff'); b.box(.72, .08, .05, g[0], L + 4.08, g[1], '#ffffff', yaw); b.add(new THREE.SphereGeometry(.08, 10, 8).translate(g[0], L + 4.24, g[1]), '#ffffff') }
  return signs
}
export const adminColumns = (): Point[][] => COLS.map((_, i) => { const p = out(COLS, -.56)[i]; return rect(p[0] - .5, p[1] - .5, p[0] + .5, p[1] + .5) })
export const adminArcade: Point[] = band(COLS, recess)

/** 두 단 돌담. 아랫담은 보도 옆, 윗담은 앞길 옆 */
const LOWER: Point[] = [[-207.6, 329.6], [-205.4, 330.2], [-203.4, 328.6], [-202, 325.8], [-199, 321.6], [-194, 317.9], [-188, 313], [-181.6, 307.4], [-175, 301.7], [-165, 293], [-155, 284.2], [-145, 275.5], [-139.6, 270.8], [-137.6, 268.2], [-137, 264], [-137, 257.6]]
const UPPER: Point[] = [[-206.4, 328.9], [-204.2, 326.6], [-202.9, 324.6], [-200.3, 321.4], [-197.4, 318.8], [-193.4, 315.6], [-189.2, 312.4], [-183, 306.8], [-175.9, 300.7], [-165.8, 291.9], [-155.8, 283.1], [-145.8, 274.4], [-140.8, 270], [-139, 267.4], [-138.4, 264], [-138.4, 257.6]]

/** 앞길 바닥. 땅이 판보다 높은 데가 있어도 같은 아스팔트로 보이게 땅에도 칠한다 */
export const APRON: Point[] = [[-207, 311], [-206, 321.8], [-204.6, 326.2], ...UPPER.slice(1, 10), ...out(COLS, .4).slice(0, 12)]

const films = kept<string, THREE.CanvasTexture>()
/** 북쪽 현관 유리에 붙은 막: 아래는 뿌옇고, 남색 두 줄 사이에 학교 이름. 처마 밑은 좁은 판과 박힌 등. 2026년 12월에 안에서 찍은 사진 */
function adminGlass(k: Kit, y: number) {
  let map = films.get('north'); if (!map) { const c = document.createElement('canvas'), p = c.getContext('2d', SOFT)!; c.width = 1536; c.height = 256; const g = p.createLinearGradient(0, 110, 0, 256); g.addColorStop(0, 'rgba(214,220,226,.5)'); g.addColorStop(1, 'rgba(214,220,226,.8)'); p.fillStyle = g; p.fillRect(0, 110, 1536, 146); p.fillStyle = 'rgba(214,220,226,.92)'; p.fillRect(0, 0, 1536, 110); p.fillStyle = '#2c3270'; for (const top of [68, 104]) p.fillRect(0, top, 1536, 7); p.textAlign = 'center'; p.textBaseline = 'middle'; const font = '"Malgun Gothic","Apple SD Gothic Neo",sans-serif'; for (let i = 0; i < 6; i++) { const x = 128 + i * 256; crest(p, x, 25, 20, '#2c3270'); p.font = `700 17px ${font}`; p.fillText('MYONGJI UNIVERSITY', x, 57); p.font = `700 20px ${font}`; p.fillText('사랑 · 진리 · 봉사', x, 90) } map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; films.set('north', map) }
  const film = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.2).rotateY(Math.PI + .0546).translate(-209, y + .72, 285.58), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .5, depthWrite: false })); film.userData.whole = true; film.renderOrder = 2; k.out.push(film)
  for (let i = 0; i < 12; i++) k.b.box(9.3, .02, .03, -208.3 - .0546 * (i * .19 - 1.05), y + 2.745, 284.15 + i * .19, '#9b9994', .0546); for (const x of [-211.6, -209, -206.4]) k.lens(new THREE.CylinderGeometry(.11, .11, .02, 16), x, y + 2.735, 285 - (x + 208.3) * .0546); k.lights.push([-209, 284.6])
}

/** 행정동 둘레: 앞길, 돌담, 동쪽 계단과 쉼터, 북쪽 마당의 카페와 데크 */
export function humanAdmin(k: Kit) {
  const b = k.b, L = adminLane(k.y), P = L + .64, sheets = new Sheets(), walk = k.y
  const rail = (line: Point[], y: (p: Point) => number, up = 1, tone = RAIL, rows = 3, gap = 1.9) => { for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], d = span(a, c), m = Math.max(1, Math.round(d / gap)), yaw = turn(a, c); for (let j = 0; j <= m; j++) { const p = mix(a, c, j / m); b.box(.07, up, .07, p[0], y(p) + up / 2, p[1], tone) } for (let r = 1; r <= rows; r++) { const h = up * r / rows - .03; b.add(slab(a, c, .05, [y(a) + h - .025, y(c) + h - .025], [y(a) + h + .025, y(c) + h + .025]), tone) } k.solid((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, d, .16, yaw, Math.max(y(a), y(c)) + up, Math.min(y(a), y(c)) - 1) } }

  // 앞길 바닥. 땅은 두 미터 칸이라 담 옆이 처져서 판을 덮는다
  const edge = out(COLS, 6.35).slice(0, 7).concat(out(COLS, 6.75).slice(7, 12)), lane = band(out(COLS, .1).slice(0, 12), edge); const end: Point[] = [[-168.2, 285.3], [-164.1, 290.3], [-160.4, 287.1], [-159.5, 285.3]]; b.volume(end, L - 1.2, L + .025, '#76716a'); k.deck(end, () => L + .03); b.volume(lane, L - 1.2, L + .03, '#76716a'); k.deck(lane, () => L + .03)
  for (const [d, w] of [[.42, .22], [5.85, .13]]) { const line = out(COLS, d).slice(0, d < 1 ? 10 : 12); for (let i = 1; i < line.length; i++) b.add(slab(line[i - 1], line[i], w, [L + .03, L + .03], [L + .042, L + .042]), '#d9a93a') }

  // 돌담 높이. 서쪽 끝은 소나무 화단 담으로 이어지고, 그 앞에 둥근 낮은 단이 나온다
  const shelf = (p: Point) => Math.min(walk(...p) + (p[0] < -200 ? 1.1 : 1.3), L + .1), crest = (p: Point) => p[0] < -170 ? L + .14 : p[0] > -160 ? P + .3 : L + .12 + (P + .18 - L) * (p[0] + 170) / 10
  sheets.band(LOWER, p => walk(...p) - 1, shelf, 'granite'); sheets.band(UPPER, () => L - 3.4, crest, 'granite')
  const near = (p: Point) => LOWER.reduce((best, q) => span(p, q) < span(p, best) ? q : best, LOWER[0])
  for (let i = 1; i < LOWER.length; i++) b.add(slab(LOWER[i - 1], LOWER[i], .4, [shelf(LOWER[i - 1]) - .02, shelf(LOWER[i]) - .02], [shelf(LOWER[i - 1]) + .04, shelf(LOWER[i]) + .04]), STONE)
  for (let i = 1; i < UPPER.length; i++) {
    const a = UPPER[i - 1], c = UPPER[i]; b.add(slab(a, c, .5, [crest(a) - .02, crest(c) - .02], [crest(a) + .05, crest(c) + .05]), '#a3a29c'); k.solid((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, span(a, c), .5, turn(a, c), Math.max(crest(a), crest(c)), L - 4)
    // 두 담 사이 흙
    const p = LOWER[i - 1], q = LOWER[i], y = (v: Point) => shelf(near(v)) - .06; k.face([[p[0], y(p), p[1]], [q[0], y(q), q[1]], [c[0], y(c), c[1]], [a[0], y(a), a[1]]], '#5f6440'); k.deck([p, q, c, a], () => (y(p) + y(q)) / 2)
  }
  for (let i = 1; i < LOWER.length; i++) { const a = LOWER[i - 1], c = LOWER[i]; k.solid((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, span(a, c), .4, turn(a, c), Math.max(shelf(a), shelf(c)), L - 6) }
  // 앞길은 윗담 난간까지 아스팔트다. 넓어진 데에 장애인 주차 한 칸(2025년 거리뷰)
  { const wide: Point[] = [[-207.6, 317], [-205.6, 321.6], [-204.6, 326.2], ...UPPER.slice(1, 10), ...out(COLS, 5).slice(0, 11)]; b.volume(wide, L - 2, L + .026, '#76716a'); k.deck(wide, () => L + .028)
    const o: Point = [-204.6, 318], u: Point = [.504, .864], v: Point = [.864, -.504], at = (p: number, q: number): Point => [o[0] + u[0] * p + v[0] * q, o[1] + u[1] * p + v[1] * q], line = (p: Point, q: Point, w = .12) => b.add(slab(p, q, w, [L + .024, L + .024], [L + .036, L + .036]), '#e6e6e0')
    const box: Point[] = [at(-.3, -1.8), at(3.1, -1.8), at(3.1, 2.4), at(-.3, 2.4)]; box.forEach((p, i) => line(p, box[(i + 1) % 4])); b.volume([at(.6, -.9), at(2.2, -.9), at(2.2, .7), at(.6, .7)], L, L + .032, '#3f73b5')
    for (const [p, q, r, s] of [[1, -.5, 1.4, -.1], [1.4, -.1, 1.4, .35], [1.4, -.1, 1.9, -.1], [1.9, -.1, 2, .4]]) line(at(p, q), at(r, s), .12) }
  // 담 위 짙은 갈색 난간
  rail(UPPER.slice(1, 10), p => crest(p) + .04, .9, '#3a3330', 4)
  const back: Point[] = [[-158.6, 285.55], ...UPPER.slice(10)], bed = band(out(back, .2), out(back, 2.7)); { const dirt: Point[] = [[-172.2, 296.9], [-165.8, 291.4], [-158.4, 285], [-159.2, 284.9], [-160.4, 286.9], [-165.4, 290.2], [-171.6, 295.4]]; b.volume(dirt, L - 1.2, L + .045, '#b09a74'); k.deck(dirt, () => L + .045) } b.volume(bed, L - 1, P + .12, '#76804c'); k.deck(bed, () => P + .12); rail(out(UPPER.slice(9), .5), () => P + .12, 1.05)

  // 앞길 끝의 낮은 네 단. 단 폭이 넓다
  const face = (z: number) => -168.35 - (285.5 - z) * .795
  ;[285.5, 283.2, 281.7, 280.3].forEach((z, i) => { const ring: Point[] = [[face(z), z], [-159.4, z], [-159.4, 276.4], [face(276.4), 276.4]], y = L + .16 * (i + 1); b.volume(ring, L - 1, y, i ? '#b9b0a0' : '#aaa79e'); b.box(-159.4 - face(z), .16, .3, (-159.4 + face(z)) / 2, y - .07, z - .14, '#c5c1b6'); k.deck(ring, () => y) })
  { const line: Point[] = [[-160.4, 286.7], [-159.4, 285.6], [-159.4, 279.6]]; for (let i = 1; i < 3; i++) { b.add(slab(line[i - 1], line[i], .35, [L - 1, L - 1], [P + .4, P + .4]), '#bdbbb3'); k.solid((line[i][0] + line[i - 1][0]) / 2, (line[i][1] + line[i - 1][1]) / 2, span(line[i - 1], line[i]), .35, turn(line[i - 1], line[i]), P + .4, L - 1) } }
  // 나무 살 쉼터, 나무 탁자
  { const x0 = -163.4, x1 = -160.4, z0 = 275.4, z1 = 278, y = walk(-162, 276.6); for (let x = x0; x <= x1 + .01; x += .2) b.box(.09, 2.2, .05, x, y + 1.15, z0, '#6b4a39'); for (const x of [x0, x1]) for (let z = z0; z <= z1 + .01; z += .2) if (x === x0 || z < 276.6) b.box(.05, 2.2, .09, x, y + 1.15, z, '#6b4a39')
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) b.box(.12, 2.4, .12, x, y + 1.2, z, '#4a4f52'); for (const z of [z0, z1]) b.box(3.1, .12, .12, -161.9, y + 2.36, z, '#4a4f52'); for (const x of [x0, -161.9, x1]) b.box(.1, .1, 2.6, x, y + 2.36, 276.7, '#4a4f52'); b.box(2.6, .08, .45, -161.9, y + .46, 275.8, '#8a6148'); k.solid(-161.9, z0, 3.1, .2, 0, y + 2.3, y - 1); k.solid(x0, 276.7, .2, 2.6, 0, y + 2.3, y - 1) }
  for (const [x, z, t] of [[-168.4, 275.4, .5], [-165.6, 273.8, .2], [-160.6, 273.6, -.3]]) { const y = walk(x, z), c = Math.cos(t), s = Math.sin(t); b.box(1.8, .07, .75, x, y + .74, z, '#6f5038', t); for (const d of [-.68, .68]) b.box(1.8, .06, .3, x + s * d, y + .44, z + c * d, '#7c5a40', t); for (const e of [-.65, .65]) b.box(.08, .72, 1.3, x + c * e, y + .36, z - s * e, '#5a4030', t); k.solid(x, z, 1.8, 1.6, t, y + .75, y - 1) }

  // 북쪽 마당: 유리 카페, 빨간 창구, 나무 데크
  const G = walk(-213.4, 274), D = G + .32, C = '#25292c', deck: Point[] = [[-221.2, 269], [-217.3, 269], [-213.9, 272.4], [-213.9, 275.8], [-221.2, 275.8]]
  k.platform(deck, D, 'wood', '#3a322d', 1.4); b.volume(rect(-221.2, 275.8, -214, 286.4), G - 1.4, D + .05, '#34383a'); k.blocks.push({ ring: rect(-221.2, 275.8, -214, 286.4), top: D + 3.4, bottom: G - 1 })
  b.box(7, 2.9, 10.4, -217.6, D + 1.45, 281.1, '#53686a'); for (const x of [-221.1, -219, -217.6, -215.8, -214.1]) b.box(.1, 2.9, .1, x, D + 1.45, 275.86, C); for (const y of [.1, 2.25, 2.88]) b.box(7.1, .1, .1, -217.6, D + y, 275.84, C); for (let z = 277.8; z < 286; z += 2) b.box(.1, 2.9, .1, -214.06, D + 1.45, z, C); for (const y of [.1, 2.25]) b.box(.1, .1, 10.4, -214.06, D + y, 281.1, C)
  b.volume([[-221.7, 274.9], [-213.3, 274.9], [-213.3, 286.4], [-221.7, 286.4]], D + 2.92, D + 3.42, '#2b2f32'); b.box(7.6, .1, 10.6, -217.5, D + 3.46, 281.1, '#c4c9c9'); for (let x = -221; x < -213.8; x += .8) b.box(.06, .08, 10.6, x, D + 3.53, 281.1, '#a9afb0')
  b.box(2.2, 2.35, .7, -219.8, D + 1.18, 275.6, '#b5152d'); b.box(1.05, .95, .06, -220.2, D + 1.55, 275.23, '#5c1a22'); for (let i = 0; i < 6; i++) b.box(1, .03, .07, -220.2, D + 1.17 + i * .15, 275.2, '#c9283f'); b.box(.7, 2, .06, -219.15, D + 1.02, 275.23, '#8c1022'); b.box(1.2, .06, .3, -220.2, D + 1.05, 275.14, '#d8354b'); b.box(.35, 2.9, .5, -221.1, D + 1.45, 275.7, '#eceae5'); b.box(1.7, 2.15, .05, -216.7, D + 1.1, 275.8, '#6f8789')
  rail([[-217.4, 269.1], [-214, 272.5]], () => D, .95, '#33302e', 4); rail([[-221, 269.1], [-218.9, 269.1]], () => D, .95, '#33302e', 4); rail([[-214, 272.5], [-214, 274]], () => D, .95, '#33302e', 4)
  for (const [x, z] of [[-218.8, 269.1], [-217.4, 269.1], [-214, 272.5], [-214, 274.1]]) { b.box(.2, 1.1, .2, x, D + .55, z, '#2c2927'); b.box(.24, .16, .24, x, D + 1.16, z, '#f0dfae') }
  b.box(.5, .12, 6.2, -220.75, D + .44, 272.5, '#3a312c'); b.box(.45, .42, 6.2, -220.85, D + .21, 272.5, '#2c2622'); b.box(.1, .95, 6.2, -221.05, D + .7, 272.5, '#3a312c'); k.solid(-220.8, 272.5, .5, 6.2, 0, D + .48, D - 1); for (const z of [269.5, 275.2]) b.box(.18, 2.75, .18, -220.9, D + 1.38, z, '#262422'); b.box(.42, .24, 6.8, -220.9, D + 2.78, 272.3, '#262422'); for (const z of [270.2, 272.4, 274.4]) b.add(new THREE.CylinderGeometry(.07, .07, .2, 10).translate(-220.8, D + 2.58, z), '#17191a')
  // 편의점 간판, 은색 탁자와 의자, 옆문 경사판
  { const sx = -216.4, z = 274.84, y = D + 3.17; k.sign('7-ELEVEN', sx, z, 0, .4, Math.PI, '#ffffff', undefined, y); for (const e of [-1.35, 1.35]) for (const [d, tone] of [[.13, '#f08a24'], [0, '#1f9d57'], [-.13, '#d8322f']] as const) b.box(.52, .09, .05, sx + e, y + d, z, tone) }
  for (const [x, z] of [[-219, 270.8], [-216.2, 272.4], [-219, 273.6]]) { b.add(new THREE.CylinderGeometry(.34, .34, .03, 18).translate(x, D + .72, z), '#c9cdce'); b.box(.06, .7, .06, x, D + .36, z, '#a9aeb0'); b.add(new THREE.CylinderGeometry(.24, .26, .03, 12).translate(x, D + .03, z), '#a9aeb0'); k.solid(x, z, .5, .5, 0, D + .74, D - 1); for (const a of [.7, 3.6]) { const px = x + Math.sin(a) * .62, pz = z + Math.cos(a) * .62; b.box(.4, .04, .4, px, D + .44, pz, '#bfc4c6', a); b.box(.4, .36, .04, px + Math.sin(a) * .2, D + .66, pz + Math.cos(a) * .2, '#bfc4c6', a); for (const e of [-.16, .16]) b.box(.03, .44, .03, px + e, D + .22, pz, '#a9aeb0', a) } }
  leaves(b, [-213.52, 277.4], D, Math.PI / 2, { w: .78, h: 2.1, frame: '#3a3f42', mat: false })
  b.add(slab([-213.9, 277.4], [-212.5, 277.4], 1.6, [G - .3, G - .3], [D, G + .03]), '#4a4038'); k.deck(rect(-213.9, 276.6, -212.5, 278.2), x => D + (G + .03 - D) * (x + 213.9) / 1.4)
  // 화강석 화단
  { const ring: Point[] = [[-223.9, 266.4], [-221.4, 266], [-221.4, 283], [-227.2, 283], [-225.3, 271]], y = Math.max(...ring.map(p => walk(...p))) + .62; b.volume(ring, y - 3, y, '#d3cfc4'); b.volume([[-223.6, 266.8], [-221.75, 266.45], [-221.75, 282.6], [-226.8, 282.6], [-224.95, 271]], y, y + .05, '#5f5138'); for (let i = 0; i < ring.length; i++) b.add(slab(ring[i], ring[(i + 1) % ring.length], .4, [y, y], [y + .08, y + .08]), '#dedacf'); k.blocks.push({ ring, top: y + .05, bottom: y - 3 }); k.deck(ring, () => y + .05) }
  // 파라솔: 흰 것과 남색. 저녁에는 접는다(2026년 12월 사진)
  const shades = new Shades(); for (const [x, z, tone] of [[-195.7, 269.7, '#eef0f1'], [-199.2, 273.5, '#eef0f1'], [-196, 273.4, '#eef0f1'], [-195.9, 276.7, '#eef0f1'], [-199, 279.7, '#eef0f1'], [-199.7, 270.2, '#2b3a98'], [-192.8, 269.5, '#2b3a98'], [-190, 269.6, '#2b3a98'], [-193, 273.2, '#2b3a98'], [-199.4, 276.6, '#2b3a98']] as const) {
    const y = walk(x, z); b.box(.06, 2.7, .06, x, y + 1.35, z, '#2c3033'); shades.open.add(new THREE.ConeGeometry(1.4, .42, 8).translate(x, y + 2.5, z), tone); shades.open.add(new THREE.ConeGeometry(.62, .22, 8).translate(x, y + 2.76, z), tone); shades.fold(x, y + 2.72, z, tone); if (z % 1 > .55) b.box(.86, .04, .86, x, y + .72, z, '#33373a', x); else b.add(new THREE.CylinderGeometry(.5, .5, .04, 18).translate(x, y + .72, z), '#33373a'); b.add(new THREE.CylinderGeometry(.3, .32, .08, 14).translate(x, y + .04, z), '#2c3033'); k.solid(x, z, .8, .8, 0, y + .74, y - 1)
    for (let i = 0; i < 3; i++) { const a = x + i * 2.1, px = x + Math.sin(a) * .95, pz = z + Math.cos(a) * .95; b.box(.4, .05, .4, px, y + .45, pz, '#3b3f42', a); b.box(.4, .4, .05, px + Math.sin(a) * .2, y + .68, pz + Math.cos(a) * .2, '#3b3f42', a); for (const e of [-.16, .16]) b.box(.04, .45, .04, px + e, y + .22, pz, '#2c3033', a) }
  }
  shades.finish(k)
  // 북쪽 현관: 하얀 차양 아래 유리문
  { const y = walk(-208.6, 284.6); b.box(9.4, .5, 2.4, -208.3, y + 3, 285.2, '#efeeea', .0546); b.box(7.4, 2.75, .14, -209, y + 1.38, 285.88, '#5a7170', .0546); for (let i = 0; i <= 6; i++) b.box(.08, 2.75, .1, -212.6 + i * 1.2, y + 1.38, 285.99 - i * .0656, '#dfe3e2', .0546); b.box(7.4, .08, .1, -209, y + 2.2, 285.8, '#dfe3e2', .0546); leaves(b, [-209.08, 285.72], y, Math.PI + .0546, { pairs: 2, w: 1.1, h: 2.12, gap: .2 }); adminGlass(k, y); b.box(.55, 1.7, .06, -205, y + .9, 284.4, '#f1f3f5', .1); b.box(.35, .35, .07, -205, y + 1.35, 284.4, '#2c4a86', .1) }
  k.wall([[-197.2, 279.4], [-191.2, 274.3]], .5, '#cfcbc0', { cap: '#dedacf', thick: .7 })
  // 찻길 막는 검은 기둥
  for (const p of [[-213.5, 257.6], [-213.5, 259.4], [-213.5, 261.2], [-213.5, 263], [-213.5, 264.8], [-215.6, 265.9], [-217.5, 265.9], [-219.4, 265.8]] as Point[]) { const y = walk(...p); b.box(.48, .46, .48, p[0], y + .23, p[1], '#26282a'); k.solid(...p, .48, .48, 0, y + .46, y - 1) }
  k.lantern(-190.6, 265.6); k.lantern(-207, 265.4)
  k.out.push(...sheets.finish())
}
