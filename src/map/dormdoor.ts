import * as THREE from 'three'
import { toShape, Builder } from './builder'
import type { Point } from './campus'
import { dormFront, LOOK } from './dorm'
import { cooled } from './shade'
import { grained } from './grain'
import { SOFT } from './ink'
import { kept } from './pictures'
import { slab } from './works'
import type { Kit } from './yards'

/** 생활관 정문: 두꺼운 차양, 휴게실 큰 창, 유리문, 배달 선반, 색색의 돌바닥.
 *  2026년 12월 저녁에 찍은 사진 두 장과 견줌. 어림: 창과 문의 너비(20cm), 차양 깊이, 문 오른쪽 끝, 사진에 안 보이는 방 안쪽 */
const GRANITE = '#96979a', IRON = '#2f3133', STEEL = '#a4aaab', YELLOW = '#e0a526'
/** 차양의 왼쪽과 오른쪽 끝 */
const HOOD = [.95, 11.75] as const
const turn = (a: Point, c: Point) => -Math.atan2(c[1] - a[1], c[0] - a[0])
/** 정면 벽을 따라 s, 앞으로 out 나간 자리에 벽과 나란한 상자를 놓는다 */
const setter = (b: Builder, T: number) => (s: number, out: number, wide: number, y0: number, y1: number, deep: number, tone: string, spin = 0) => { const [x, z] = dormFront(s, out); b.box(wide, y1 - y0, deep, x, T + (y0 + y1) / 2, z, tone, turn(dormFront(s - .3), dormFront(s + .3)) + spin) }

/** 바깥으로 보이는 나무: 학교 상징. 자리는 -1~1 */
export function crest(p: CanvasRenderingContext2D, x: number, y: number, r: number, tone: string) {
  p.fillStyle = p.strokeStyle = tone; p.lineWidth = r * .09; for (const [u, v] of [[0, -.5], [-.42, -.18], [.42, -.18], [-.3, .16], [.3, .16]]) { p.beginPath(); p.moveTo(x, y + r * .42); p.quadraticCurveTo(x + u * r * .2, y, x + u * r, y + v * r); p.stroke() }
  p.beginPath(); p.moveTo(x - r * .2, y + r); p.quadraticCurveTo(x - r * .04, y + r * .7, x - r * .05, y); p.lineTo(x + r * .05, y); p.quadraticCurveTo(x + r * .04, y + r * .7, x + r * .2, y + r); p.fill()
  for (const [n, k] of [[12, .88], [9, .58], [4, .27]]) for (let i = 0; i < n; i++) { const a = -Math.PI * 1.2 + Math.PI * 1.4 * i / (n - 1); p.save(); p.translate(x + Math.cos(a) * r * k, y - r * .05 + Math.sin(a) * r * k * .92); p.rotate(a); p.beginPath(); p.ellipse(0, 0, r * .15, r * .085, 0, 0, 7); p.fill(); p.restore() }
}
const FONT = '"Malgun Gothic","Apple SD Gothic Neo",sans-serif'
const sheets = kept<string, THREE.CanvasTexture>()
function sheet(name: string, w: number, h: number, draw: (p: CanvasRenderingContext2D) => void) {
  let map = sheets.get(name); if (map) return map
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', SOFT)!); map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; sheets.set(name, map); return map
}
/** 한 바퀴 5.4m인 돌판: 한 줄 45cm, 길이는 제각각, 켜켜이 떨어져 나간 겉 */
const slate = () => { const map = sheet('slate', 1024, 1024, p => {
  let seed = 41; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }, N = 1024, H = N / 12; p.fillStyle = '#85817a'; p.fillRect(0, 0, N, N)
  const tones = ['#a5a4a1', '#9a9b99', '#919692', '#a59d9c', '#aba7a0', '#838483', '#9d9e99', '#afaca5', '#9b9290', '#9a9a9a', '#aba59b', '#919696']
  for (let j = 0; j < 12; j++) { const cuts = [0]; while (cuts[cuts.length - 1] < N - 170) cuts.push(cuts[cuts.length - 1] + 105 + r() * 62); cuts[cuts.length - 1] = Math.min(cuts[cuts.length - 1], N - 100); const shift = r() * N
    cuts.forEach((x0, i) => { const w = (cuts[i + 1] ?? N) - x0, tone = tones[Math.floor(r() * tones.length)], lean = (r() - .5) * 2.6, flat = r() < .3, clefts = Array.from({ length: flat ? 8 : 70 }, () => [r(), r(), r(), r(), r()]), stains = Array.from({ length: 5 }, () => [r(), r(), r(), r()])
      for (const back of [0, N]) { const x = x0 + shift - back; p.save(); p.beginPath(); p.rect(x + 2, j * H + 2, w - 4, H - 4); p.clip(); p.fillStyle = tone; p.fill()
        for (const [a, b, c, d] of stains) { const cx = x + a * w, cy = (j + b) * H, R = 22 + c * 44, g = p.createRadialGradient(cx, cy, 0, cx, cy, R), rgb = d > .66 ? '226,222,212' : d > .33 ? '92,84,82' : '150,128,118'; g.addColorStop(0, `rgba(${rgb},.3)`); g.addColorStop(1, `rgba(${rgb},0)`); p.fillStyle = g; p.fillRect(cx - R, cy - R, R * 2, R * 2) }
        // 돌이 켜켜이 떨어져 나간 자국: 짧은 턱, 밝은 면과 그늘이 붙어 있다
        for (const [a, b, c, d, e] of clefts) { const cx = x + a * w, cy = (j + b) * H, L = 2 + c * c * 9, t = lean + (d - .5) * 1.9, dx = Math.cos(t) * L, dy = Math.sin(t) * L, bow = (e - .5) * L * .9; for (const [off, ink] of [[0, 'rgba(48,46,45,.11)'], [1.7, 'rgba(244,241,232,.1)']] as const) { p.strokeStyle = ink; p.lineWidth = 1 + e * 1.6; p.beginPath(); p.moveTo(cx - dx, cy - dy + off); p.quadraticCurveTo(cx - Math.sin(t) * bow, cy + Math.cos(t) * bow + off, cx + dx, cy + dy + off); p.stroke() } } p.restore() } }) } }); map.wrapS = map.wrapT = THREE.RepeatWrapping; return map }
/** 유리문 한 짝: 위는 맑고 아래는 뿌연 막 */
const leaf = () => sheet('dormleaf', 384, 672, p => { const g = p.createLinearGradient(0, 330, 0, 672); g.addColorStop(0, 'rgba(236,244,238,.95)'); g.addColorStop(1, 'rgba(214,228,220,.95)'); p.fillStyle = 'rgba(190,212,208,.12)'; p.fillRect(0, 0, 384, 330); p.fillStyle = g; p.fillRect(0, 346, 384, 326); p.fillStyle = 'rgba(236,244,238,.9)'; p.fillRect(0, 302, 384, 30)
  p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillStyle = '#4d5a58'; p.font = `700 19px ${FONT}`; p.fillText('명지대학교 인문생활관', 204, 318); crest(p, 86, 316, 12, '#4d5a58'); crest(p, 192, 384, 30, '#8c9994'); p.fillStyle = '#7f8c87'; p.font = `600 17px ${FONT}`; p.fillText('MYONGJI UNIVERSITY', 192, 434); p.fillRect(60, 449, 264, 2); p.font = `700 22px ${FONT}`; p.fillText('사랑 · 진리 · 봉사', 192, 469); p.fillRect(60, 486, 264, 2) })
/** 벽에 붙은 것을 모은 한 장: 배달 ZONE 다섯, 그 위 안내, 금연, 통의 종이 */
const notes = () => sheet('dormnotes', 1024, 256, p => {
  p.textAlign = 'center'; p.textBaseline = 'middle'; for (let i = 0; i < 5; i++) { p.fillStyle = '#26282a'; p.fillRect(i * 205 + 24, 8, 156, 62); p.fillStyle = '#eceae4'; p.font = `800 32px ${FONT}`; p.fillText('배달 ZONE', i * 205 + 102, 40) }
  p.fillStyle = '#e9e2cf'; p.fillRect(0, 80, 230, 170); p.fillStyle = '#7d2b28'; p.fillRect(12, 92, 206, 96); p.fillStyle = '#fff'; p.font = `800 27px ${FONT}`; p.fillText('배달 음식은', 115, 122); p.fillText('선반 위에', 115, 158); p.fillStyle = '#4a4540'; p.font = `600 20px ${FONT}`; p.fillText('생활관 휴게실 앞', 115, 218)
  p.fillStyle = '#efefec'; p.fillRect(250, 80, 130, 170); p.strokeStyle = '#c23a32'; p.lineWidth = 9; p.beginPath(); p.arc(315, 172, 36, 0, 7); p.moveTo(290, 147); p.lineTo(340, 197); p.stroke(); p.fillStyle = '#34383a'; p.fillRect(293, 168, 44, 8); p.font = `800 26px ${FONT}`; p.fillText('금 연', 315, 108)
  p.fillStyle = '#f1efe9'; p.fillRect(400, 80, 170, 170); for (const [x, y, r, c] of [[440, 130, 20, '#c98a3c'], [486, 122, 16, '#a4552f'], [528, 140, 18, '#d9a552'], [462, 172, 18, '#8f4a2c'], [510, 180, 20, '#c77b39']] as const) { p.fillStyle = c; p.beginPath(); p.arc(x, y, r, 0, 7); p.fill() } p.fillStyle = '#4b4b4b'; p.font = `700 18px ${FONT}`; p.fillText('다 쓴 그릇은 이곳에', 485, 228)
  p.fillStyle = '#f6f3ee'; p.fillRect(590, 80, 170, 170); p.fillStyle = '#d2436a'; p.font = `800 34px ${FONT}`; p.fillText('도시락', 675, 116); for (let i = 0; i < 6; i++) { p.fillStyle = ['#b5562f', '#e2b04a', '#6f9a46', '#9c3f2b', '#efd9a8', '#cf7a3a'][i]; p.beginPath(); p.arc(630 + i % 3 * 45, 162 + Math.floor(i / 3) * 44, 19, 0, 7); p.fill() }
  p.fillStyle = '#e8748b'; p.fillRect(780, 80, 244, 80); p.fillStyle = '#fff'; p.font = `900 52px ${FONT}`; p.fillText('간식 가게', 902, 122); p.fillStyle = '#fbf6e2'; p.fillRect(780, 160, 244, 96); for (let i = 0; i < 12; i++) { p.fillStyle = ['#e65d4f', '#f3b53c', '#79b75b', '#5b9bd0', '#c56bb0', '#f08a3c'][i * 5 % 6]; p.fillRect(792 + i % 6 * 39, 170 + Math.floor(i / 6) * 44, 27, 32) } })
/** 그림 한 장의 한 토막을 붙인 판. uv는 왼쪽 위에서 [x0, y0, x1, y1] */
const cut = (w: number, h: number, [x0, y0, x1, y1]: number[]) => { const g = new THREE.PlaneGeometry(w, h), uv = g.getAttribute('uv'); uv.setXY(0, x0, 1 - y0); uv.setXY(1, x1, 1 - y0); uv.setXY(2, x0, 1 - y1); uv.setXY(3, x1, 1 - y1); return g }
/** 유리 안쪽은 스스로 밝다: 낮에는 어둑하고 저녁부터 불이 켜진다 */
const lit = <M extends THREE.MeshBasicMaterial>(mesh: THREE.Mesh<THREE.BufferGeometry, M>, day: number, night: number) => { const set = (level: number) => { mesh.material.color.setScalar(level ? night : day) }; set(0); mesh.userData.lamp = set; return mesh }

export function dormDoor(k: Kit, T: number) {
  const b = new Builder(), under = new Builder(), put = setter(b, T), [W0, W1, G0, G1] = LOOK, yawAt = (s: number) => turn(dormFront(s - .3), dormFront(s + .3))
  const print = (map: THREE.Texture, s: number, out: number, up: number, w: number, h: number, part: number[]) => { const [x, z] = dormFront(s, out), mesh = new THREE.Mesh(cut(w, h, part).rotateY(yawAt(s)).translate(x, T + up, z), new THREE.MeshStandardMaterial({ map, roughness: .7, alphaTest: .5 })); k.out.push(mesh) }

  // 차양: 곧은 이마 아래로 비스듬히 접혀 들어간 두꺼운 테, 밑면은 짙은 금속판
  { const [s0, s1] = HOOD, marks = [s0, 2.24, 4.6, 6.96, 9.3, s1], prof = [[-.02, 3.72, 0], [2.95, 3.72, 0], [2.95, 3.4, 0], [2.42, 2.98, .5], [-.02, 2.98, .5]] as const
    const at = (i: number, [out, y, tuck]: readonly [number, number, number]): number[] => { const [x, z] = dormFront(i === 0 ? s0 + tuck : i === marks.length - 1 ? s1 - tuck : marks[i], out); return [x, T + y, z] }
    const quad = (a: number[], c: number[], d: number[], e: number[], tone: string, to = b) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a, c, d, a, d, e].flat(), 3)); g.computeVertexNormals(); to.add(g, tone) }
    for (let i = 1; i < marks.length; i++) for (let j = 0; j < 4; j++) { const p = prof[j], q = prof[j + 1]; quad(at(i - 1, p), at(i - 1, q), at(i, q), at(i, p), j === 3 ? '#5c5f63' : j === 2 ? '#86888c' : GRANITE, j > 1 ? under : b) }
    for (const i of [0, marks.length - 1]) { const e = prof.map(p => at(i, p)), w = (a: number[], c: number[], d: number[], f: number[], tone: string, to: Builder) => i ? quad(a, c, d, f, tone, to) : quad(f, d, c, a, tone, to); w(e[0], e[1], e[2], [e[0][0], T + 3.4, e[0][2]], GRANITE, under); w([e[0][0], T + 3.4, e[0][2]], e[2], e[3], e[4], '#86888c', under) }
    for (const s of marks.slice(1, -1)) { const p = dormFront(s, .02), q = dormFront(s, 2.42), e = dormFront(s, 2.965); b.add(slab(p, q, .03, [T + 2.972, T + 2.972], [T + 2.982, T + 2.982]), '#26241f'); b.box(.025, .33, .025, e[0], T + 3.56, e[1], '#77746d') }
    for (let i = 1; i < marks.length; i++) { const from = i === 1 ? s0 + .5 : marks[i - 1], to = i === marks.length - 1 ? s1 - .5 : marks[i]; b.add(slab(dormFront(from, 1.22), dormFront(to, 1.22), .03, [T + 2.972, T + 2.972], [T + 2.982, T + 2.982]), '#26241f') }
    // 밑에 박힌 둥근 등 두 줄
    const lamps = new Builder(); for (const out of [.62, 1.85]) for (const s of [2.1, 3.5, 5.6, 7.3, 8.8, 10.3]) { const [x, z] = dormFront(s, out); b.add(new THREE.CylinderGeometry(.115, .115, .02, 18).translate(x, T + 2.972, z), '#c9c6bd'); lamps.add(new THREE.CylinderGeometry(.09, .09, .02, 18).translate(x, T + 2.966, z), '#ffffff') }
    const glow = new THREE.MeshBasicMaterial({ color: '#d6d3ca' }), bulb = new THREE.Mesh(lamps.finish()[0].geometry, glow); bulb.userData.lamp = (level: number) => glow.color.set(level ? '#fff0cf' : '#d6d3ca'); k.out.push(bulb) }

  // 창과 문의 돌 테두리. 벽이 두꺼워 유리가 물러나 있다
  const reveal = (s: number, out: number, y0: number, y1: number) => b.add(slab(dormFront(s, .02), dormFront(s, out), .06, [T + y0, T + y0], [T + y1, T + y1]), '#97989a')
  const run = (s0: number, s1: number, out: number, y0: number, y1: number, thick: number, tone: string) => { const cuts = [s0, ...[2.24, 6.96].filter(s => s > s0 + .01 && s < s1 - .01), s1]; for (let i = 1; i < cuts.length; i++) b.add(slab(dormFront(cuts[i - 1], out), dormFront(cuts[i], out), thick, [T + y0, T + y0], [T + y1, T + y1]), tone) }
  run(W0, W1, -.16, -.02, .34, .36, '#97989a'); for (const s of [W0, W1]) reveal(s, -.36, .3, 2.75); for (const s of [G0, G1]) reveal(s, -.62, 0, 2.75)
  for (const [y0, y1] of [[.34, .42], [2.67, 2.75]]) run(W0, W1, -.2, y0, y1, .12, IRON); for (const s of [W0 + .05, W1 - .05]) put(s, -.2, .1, .34, 2.75, .12, IRON)
  // 유리 위쪽 돌림과 문턱 바닥
  for (const [s0, s1, deep] of [[W0, W1, .42], [G0, G1, .7]]) { const line = [s0, ...(s0 < 6.9 ? [] : [(s0 + s1) / 2]), s1], ring = [...line.map(s => dormFront(s, .02)), ...line.reverse().map(s => dormFront(s, -deep))]; b.volume(ring, T + 2.74, T + 2.9, '#97989a'); if (s0 > 6.9) b.volume(ring, T - .2, T + .004, '#87888a') }
  const pane = (s0: number, s1: number, out: number, y0: number, y1: number, map: THREE.Texture | null, part = [0, 0, 1, 1]) => { const a = dormFront(s0, out), c = dormFront(s1, out), mesh = new THREE.Mesh(cut(Math.hypot(c[0] - a[0], c[1] - a[1]), y1 - y0, part).rotateY(turn(a, c)).translate((a[0] + c[0]) / 2, T + (y0 + y1) / 2, (a[1] + c[1]) / 2), new THREE.MeshBasicMaterial(map ? { map, transparent: true, depthWrite: false } : { color: '#b9d0d8', transparent: true, opacity: .13, depthWrite: false })); mesh.userData.whole = true; mesh.renderOrder = 2; k.out.push(mesh); return mesh }
  pane(W0 + .1, W1 - .1, -.2, .42, 2.67, null)

  // 유리문: 위 상자, 세로 틀, 뿌연 막에 학교 이름을 넣은 세 짝
  { const n = 3, out = -.46, w = (G1 - G0 - .16) / n; run(G0, G1, out, 2.3, 2.75, .2, STEEL); run(G0, G1, out + .02, 2.24, 2.32, .24, '#8b9293'); run(G0, G1, out, 0, .05, .2, '#7d8384'); put((G0 + G1) / 2 - w, out + .13, .3, 2.4, 2.47, .05, '#5d6364')
    for (let i = 0; i <= n; i++) put(G0 + .08 + i * w, out, .07, .04, 2.26, .14, STEEL); for (let i = 0; i < n; i++) lit(pane(G0 + .12 + i * w, G0 + .04 + (i + 1) * w, out, .05, 2.24, leaf()), .82, 1.02)
    put(G0 + .1 + w, out + .1, .05, 1.02, 1.16, .05, '#26282a'); put(G0 + .5 + w, out + .03, .2, 1.72, 1.98, .012, '#dfe9ee'); put(G0 + .78 + w, out + .03, .26, 1.72, 1.98, .012, '#2f8a58')
    // 문턱의 노란 점자 띠와 검은 깔판 둘
    for (let i = 0; i < 11; i++) put(G0 + .4 + i * .3, -.12, .28, .002, .02, .28, i % 2 ? '#a89f7c' : '#b3aa86'); put(G0 + 1.5, 1.05, 2.5, .005, .028, 1.15, '#3a3c3d'); for (let i = 0; i < 7; i++) put(G0 + 1.5, .55 + i * .165, 2.4, .02, .036, .05, '#2a2c2d'); put(G0 + 2.7, .62, 1.7, .003, .02, .8, '#46494a') }

  // 안쪽: 왼쪽은 창가 휴게실, 오른쪽은 현관. 칸막이 하나로 나뉜다
  { const inside = new Builder(), on = setter(inside, T), DEEP = -4.4, BACK = -2.95, WALL = '#d6bd96', corner = (s: number, out: number) => dormFront(s, out), ring = [corner(W0 - 1.8, -.4), corner(4.6, -.4), corner(6.96, -.64), corner(G1 + .1, -.64), corner(G1 + .1, DEEP), corner(6.96, DEEP), corner(4.6, DEEP), corner(W0 - 1.8, DEEP)]
    inside.volume(ring, T - .3, T + .012, '#8d8b86'); inside.volume(ring, T + 2.76, T + 2.8, '#ece6d8'); const side = (s: number, o0: number, o1: number, tone: string) => inside.add(slab(corner(s, o0), corner(s, o1), .1, [T, T], [T + 2.78, T + 2.78]), tone), rear = (s0: number, s1: number, o: number, tone: string) => { for (let s = s0; s < s1 - .01; s += .6) { const e = Math.min(s1, s + .6); inside.add(slab(corner(s, o), corner(e, o), .08, [T, T], [T + 2.78, T + 2.78]), tone); inside.add(slab(corner(s, o + .045), corner(s + .02, o + .045), .02, [T, T], [T + 2.78, T + 2.78]), '#a88f6b') } }
    side(W0 - 1.75, -.36, DEEP, WALL); inside.add(slab(corner(W0 - 1.8, -.3), corner(W0 - .02, -.3), .12, [T, T], [T + 2.78, T + 2.78]), '#d9d2c2'); rear(W0 - 1.8, 6.1, BACK, WALL); side(6.1, -1.6, DEEP, WALL); rear(6.1, G1 + .1, DEEP + .1, '#b4beb6'); side(G1 + .02, -.6, DEEP, '#a9b4ab'); inside.add(slab(corner(W1 + .02, -.3), corner(G0 - .02, -.3), .12, [T, T], [T + 2.78, T + 2.78]), '#d9d2c2')
    // 분홍 간식 자판기, 물과 전자레인지를 둔 찬장, 벽 전화, 냉장고 문
    { const m = 2.2, o = -1.36; on(m, o - .44, 1.15, .02, 2.12, .85, '#e06a80'); on(m, o, 1.1, 1.8, 2.1, .02, '#e8748b'); on(m + .27, o, .5, .35, 1.72, .03, '#fff2c4'); on(m - .33, o, .36, 1.05, 1.62, .03, '#f6ead9'); on(m - .33, o + .02, .16, .78, .98, .06, '#3c4a63'); on(m, o, 1.05, .08, .24, .03, '#b74a62') }
    on(3.2, BACK + .2, .75, .02, 2.1, .3, '#c3c9c6'); on(3.2, BACK + .37, .06, .7, 1.4, .05, '#6d7473'); on(4.55, BACK + .33, 1.2, .02, .92, .55, '#c9a878'); on(4.55, BACK + .33, 1.24, .92, .97, .6, '#6b655c'); on(4.3, BACK + .33, .4, .97, 1.5, .36, '#566066'); on(4.85, BACK + .33, .3, .97, 1.3, .3, '#3f8f7d'); on(3.76, BACK + .1, .26, 1.25, 1.72, .12, '#4a5560'); on(3.76, BACK + .17, .16, 1.5, 1.64, .02, '#7fb7e6')
    // 창가의 긴 탁자와 등받이 없는 의자
    on(3.45, -.72, 2.15, .86, .92, .42, '#c79c66'); for (const s of [3.1, 3.7, 4.3]) { const [x, z] = corner(s, -1.2); inside.add(new THREE.CylinderGeometry(.17, .17, .05, 16).translate(x, T + .64, z), '#4b4642'); inside.add(new THREE.CylinderGeometry(.02, .02, .62, 8).translate(x, T + .32, z), '#b9bdbd'); inside.add(new THREE.CylinderGeometry(.17, .19, .02, 16).translate(x, T + .03, z), '#b9bdbd') } for (const s of [2.5, 4.4]) on(s, -.72, .05, .02, .86, .3, '#8d9293')
    { const [x, z] = corner(5.3, -2.6); inside.add(new THREE.CylinderGeometry(.3, .3, .04, 20).translate(x, T + .74, z), '#e3dccb'); inside.add(new THREE.CylinderGeometry(.03, .03, .72, 8).translate(x, T + .37, z), '#55585a') }
    // 현관: 안내 창구, 게시판, 안쪽 문
    on(9.2, -4.1, 1.9, 1, 1.95, .1, '#dfe9e6'); on(9.2, -4.05, 2.1, .9, 1, .3, '#8d7a5e'); on(7.4, -4.22, 1, .02, 2.15, .06, '#7d8a88'); on(7.4, -4.17, .8, .3, 2.05, .02, '#c6d6d2'); on(10.6, -2.6, .05, 1.1, 1.95, 1.1, '#8f6b48'); for (let i = 0; i < 6; i++) on(10.56, -2.25 - i % 3 * .33, .03, i < 3 ? 1.55 : 1.18, i < 3 ? 1.88 : 1.48, .24, ['#4d7fc0', '#efe9d8', '#d8b24a', '#e4e8ea', '#3f7fbf', '#c9584a'][i])
    // 천장 등: 둥근 갓 하나와 박힌 등
    const [mesh, ...rest] = inside.finish(), g = mesh.geometry, tone = g.getAttribute('color'), out = g.getAttribute('normal'); for (const other of rest) k.out.push(other)
    for (let i = 0; i < tone.count; i++) { const y = out.getY(i), f = y > .6 ? .9 : y < -.6 ? 1 : .78 + .14 * Math.abs(out.getX(i)); tone.setXYZ(i, tone.getX(i) * f, tone.getY(i) * f * .985, tone.getZ(i) * f * .93) }
    k.out.push(lit(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })), .5, 1.05))
    const stick = (s: number, o: number, up: number, w: number, h: number, part: number[]) => { const [x, z] = corner(s, o); k.out.push(lit(new THREE.Mesh(cut(w, h, part).rotateY(yawAt(s)).translate(x, T + up, z), new THREE.MeshBasicMaterial({ map: notes() })), .6, 1.05)) }; stick(2.2, -1.34, 1.95, 1.05, .28, [.7617, .3125, 1, .625]); stick(2.47, -1.335, 1.03, .46, 1.3, [.7617, .64, 1, 1]); stick(4.55, -2.88, 1.95, .7, .7, [.576, .3125, .742, .98])
    const lamps = new Builder(), glow = (s: number, o: number, geometry: THREE.BufferGeometry, y: number) => { const [x, z] = corner(s, o); lamps.add(geometry.translate(x, T + y, z), '#ffffff') }; for (const [s, o] of [[3.2, -1.3], [5, -1.8], [4.2, -2.4], [2.2, -.9], [7.6, -1.6], [8.9, -1.6], [10.1, -1.6], [7.6, -3.1], [8.9, -3.1], [10.1, -3.1]]) glow(s, o, new THREE.CylinderGeometry(.1, .1, .02, 14), 2.75); glow(5.3, -2.6, new THREE.SphereGeometry(.17, 16, 12), 2.15); glow(6.7, -2, new THREE.SphereGeometry(.17, 16, 12), 2.2)
    const [bulbs] = lamps.finish(); k.out.push(lit(new THREE.Mesh(bulbs.geometry, new THREE.MeshBasicMaterial({ color: '#ffffff' })), .92, 1.15)) }

  // 차양 밑 벽: 회색 화강석 판과 가는 줄눈
  for (const [s0, s1] of [[.98, W0], [W1, G0], [G1, 11.85]]) { run(s0, s1, .012, 0, 2.98, .03, '#8d8e90'); for (const y of [.28, 1.18, 2.08]) run(s0, s1, .016, y, y + .014, .03, '#68696b'); const n = Math.max(1, Math.round((s1 - s0) / 1.2)); for (let i = 1; i < n; i++) put(s0 + (s1 - s0) * i / n, .017, .014, 0, 2.98, .03, '#68696b') }
  run(W0, W1, .012, 2.9, 2.98, .03, '#8d8e90'); run(W0, W1, .012, 0, .34, .03, '#8d8e90'); run(G0, G1, .012, 2.9, 2.98, .03, '#8d8e90')

  // 배달 선반과 그 위 안내, 회색 그릇 통 셋
  { const mid = 5.4, wide = 1.95, out = .42; put(mid, out, wide, .98, 1.03, .42, '#a19d97'); put(mid, out, wide, .94, .98, .4, '#d6d8d6'); for (const e of [-1, 1]) for (const d of [-.17, .17]) put(mid + e * (wide / 2 - .05), out + d, .05, 0, .95, .05, '#c3c8c9'); for (const e of [-1, 1]) put(mid + e * (wide / 2 - .05), out, .04, .2, .24, .34, '#c3c8c9'); put(mid, out - .17, wide - .1, .2, .24, .04, '#c3c8c9'); k.solid(...dormFront(mid, out), wide, .42, yawAt(mid), T + 1.03, T - .5)
    print(notes(), 5.65, .035, 1.52, 2.1, .15, [0, 0, 1, .29]); print(notes(), 5.9, .03, 1.92, .36, .266, [0, .3125, .2246, .977])
    for (const [i, s] of [2.95, 3.5, 4.05].entries()) { const [x, z] = dormFront(s, .44), yaw = yawAt(s) + (i - 1) * .06, c = Math.cos(yaw), n = Math.sin(yaw), side = (a: number, d: number, w: number, deep: number, y0: number, y1: number, tone: string) => b.box(w, y1 - y0, deep, x + a * c + d * n, T + (y0 + y1) / 2, z - a * n + d * c, tone, yaw); side(0, 0, .46, .56, 0, .06, '#4d5053'); for (const e of [-1, 1]) { side(e * .23, 0, .025, .6, 0, .46, '#565a5d'); side(0, e * .29, .48, .025, 0, .46, '#5b5f62'); side(e * .24, 0, .05, .66, .42, .47, '#676b6e'); side(0, e * .31, .52, .05, .42, .47, '#676b6e') } side(0, 0, .42, .54, .06, .1, '#2c2e30')
      if (i < 2) print(notes(), s - .03, .775, .3, .26, .27, [.39, .3125, .5566, .977]); k.solid(x, z, .5, .62, yaw, T + .47, T - .5) } }

  // 노란 짐수레와 그 뒤 회색 짐수레, 안에 쌓인 파란 상자
  { const o = dormFront(1.62, .78), yaw = yawAt(1.62) + .12, c = Math.cos(yaw), n = Math.sin(yaw), side = (a: number, d: number, w: number, deep: number, y0: number, y1: number, tone: string) => b.box(w, y1 - y0, deep, o[0] + a * c + d * n, T + (y0 + y1) / 2, o[1] - a * n + d * c, tone, yaw)
    const cage = (d: number, tone: string, deep: number) => { side(0, d, .74, deep, .16, .2, '#6d6f70'); for (const a of [-.36, .36]) { for (const e of [-deep / 2, deep / 2]) { side(a, d + e, .035, .035, .14, 1.72, tone); const [x, z] = [o[0] + a * c + (d + e) * n, o[1] - a * n + (d + e) * c]; b.add(new THREE.CylinderGeometry(.06, .06, .04, 12).rotateX(Math.PI / 2).rotateY(yaw).translate(x, T + .07, z), '#2f2f30') } for (const y of [.2, .66, 1.14, 1.7]) side(a, d, .03, deep, y, y + .03, tone); for (let i = 1; i < 5; i++) side(a, d - deep / 2 + deep * i / 5, .014, .014, .2, 1.7, tone) } for (const y of [.2, .66, 1.14, 1.7]) side(0, d - deep / 2, .74, .03, y, y + .03, tone); for (let i = 1; i < 6; i++) side(-.36 + .72 * i / 6, d - deep / 2, .014, .014, .2, 1.7, tone) }
    cage(.14, YELLOW, .62); cage(-.42, '#9ba1a3', .3); for (let i = 0; i < 6; i++) side(0, -.4, .6, .26, .22 + i * .23, .43 + i * .23, i % 2 ? '#2e4a8c' : '#35549c'); k.solid(...o, .8, 1.3, yaw, T + 1.72, T - .5)
    print(notes(), 1.2, .03, 1.95, .3, .39, [.2441, .3125, .3711, .977]); { const [x, z] = dormFront(2.02, .1); b.add(new THREE.CylinderGeometry(.035, .035, 2.95, 10).translate(x, T + 1.48, z), '#c9cccb') } }

  // 창과 문에서 새어 나와 바닥에 깔리는 빛
  { const c = document.createElement('canvas'), p = c.getContext('2d', SOFT)!; c.width = c.height = 64; const g = p.createRadialGradient(32, 26, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); p.fillStyle = g; p.fillRect(0, 0, 64, 64); const map = new THREE.CanvasTexture(c)
    for (const [s, wide, deep, tone] of [[3.5, 5, 4.4, '#ffd9a0'], [8.8, 6.4, 5.4, '#e2f2dc']] as const) { const [x, z] = dormFront(s, deep / 2 - .5), mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2).rotateY(yawAt(s)).translate(x, T + .035, z), new THREE.MeshBasicMaterial({ map, color: tone, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); mesh.visible = false; mesh.raycast = () => {}; mesh.userData = { whole: true, lamp: (level: number) => { mesh.visible = level > 0; mesh.material.opacity = level * .34 } }; k.out.push(mesh) } }
  k.out.push(...cooled(b), ...cooled(under, [.76, .92, 1.28]))
}

/** 앞마당 돌바닥: 색이 제각각인 돌판과, 벽에서 곧게 뻗은 검은 돌띠 둘. 띠가 시작하는 문 왼쪽과 돌계단 앞은 사진에서 */
export function dormSlate(k: Kit, T: number, ring: Point[]) {
  const g = new THREE.ShapeGeometry(toShape(ring)).rotateX(-Math.PI / 2).translate(0, T + .006, 0), at = g.getAttribute('position'), uv = g.getAttribute('uv'), yaw = turn(dormFront(5), dormFront(8)) , c = Math.cos(yaw), s = Math.sin(yaw)
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) * c - at.getZ(i) * s) / 5.4, (at.getX(i) * s + at.getZ(i) * c) / 5.4)
  const map = slate(); k.out.push(new THREE.Mesh(g, grained(new THREE.MeshStandardMaterial({ map, roughness: .8 }), 'plain')))
  for (const [from, to] of [[dormFront(7, .02), dormFront(7, 6.3)], [dormFront(12.1, 2.8), dormFront(12.1, 6.6)]]) k.b.add(slab(from, to, .42, [T, T], [T + .014, T + .014]), '#6a6967')
}
