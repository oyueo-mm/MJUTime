import { SOFT } from './ink'
import * as THREE from 'three'
import { fresh } from './pictures'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Kit } from './yards'

/** 가로등 배너. 글과 짜임은 2025년 6월(인문)과 7월(자연) 거리뷰에서 읽고 새로 그렸다. 2010·2015·2017·2018년 거리뷰의 인문 정문에는 없다. 크기 60×183cm는 옆 사람 키로 어림 */
export const BANNER = { w: .6, h: 1.83 }
const NAVY = '#1f2d52', INK = '#f1f3f7', LATIN = '"Myriad Pro","Segoe UI","Noto Sans","Helvetica Neue",Arial,sans-serif', HANGUL = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif'
/** 잎 스물둘의 두 끝. 나무 그림 폭 655, 높이 675 */
const LEAVES: [number, number, number, number][] = [[230, 0, 258, 115], [350, 2, 342, 120], [462, 54, 392, 154], [551, 141, 441, 186], [129, 108, 234, 163], [298, 113, 320, 230], [88, 157, 119, 271], [170, 211, 285, 237], [338, 235, 454, 220], [515, 226, 493, 342], [601, 180, 568, 292], [0, 281, 105, 333], [164, 259, 167, 377], [293, 288, 214, 377], [362, 284, 454, 362], [538, 338, 655, 338], [105, 365, 17, 449], [541, 394, 640, 461], [129, 429, 96, 541], [188, 445, 206, 562], [437, 445, 415, 561], [488, 429, 542, 536]]
export function tree(p: CanvasRenderingContext2D, x: number, y: number, size: number) {
  p.save(); p.translate(x, y); p.scale(size / 675, size / 675); p.translate(-327, -337)
  for (const [ax, ay, bx, by] of LEAVES) { const l = Math.hypot(bx - ax, by - ay) / 2; p.save(); p.translate((ax + bx) / 2, (ay + by) / 2); p.rotate(Math.atan2(by - ay, bx - ax)); p.beginPath(); p.moveTo(-l, 0); p.bezierCurveTo(-l * .5, -46, l * .5, -46, l, 0); p.bezierCurveTo(l * .5, 46, -l * .5, 46, -l, 0); p.fill(); p.restore() }
  // 줄기와 두 가지
  p.beginPath(); p.moveTo(309, 262); p.quadraticCurveTo(320, 240, 331, 262); p.lineTo(334, 385); p.quadraticCurveTo(335, 401, 350, 401); p.quadraticCurveTo(440, 394, 508, 370); p.quadraticCurveTo(522, 374, 515, 388); p.quadraticCurveTo(425, 430, 337, 444)
  p.lineTo(345, 655); p.quadraticCurveTo(346, 668, 354, 675); p.lineTo(282, 675); p.quadraticCurveTo(290, 668, 291, 655); p.lineTo(303, 444); p.quadraticCurveTo(215, 432, 145, 408); p.quadraticCurveTo(133, 396, 145, 391); p.quadraticCurveTo(215, 408, 292, 405); p.quadraticCurveTo(305, 403, 306, 385); p.closePath(); p.fill(); p.restore()
}
/** 글자 폭을 재서 정한 너비에 맞춘다 */
function line(p: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, font: (px: number) => string, px: number) { p.font = font(px); const s = width / p.measureText(text).width; p.save(); p.translate(x, y); p.scale(s, 1); p.fillText(text, 0, 0); p.restore() }
function drawing() {
  const c = document.createElement('canvas'), p = c.getContext('2d', SOFT)!; c.width = 504; c.height = 1536; p.scale(1.2, 1536 / 1281)
  p.fillStyle = NAVY; p.fillRect(0, 0, 420, 1281); p.fillStyle = INK; p.textAlign = 'center'; p.textBaseline = 'alphabetic'
  tree(p, 210, 312, 172)
  const arc = (text: string, from: number, to: number, r: number, font: string, flip: boolean) => { p.font = font; const wide = [...text].map(ch => ch === ' ' ? 9 : p.measureText(ch).width + 5), all = wide.reduce((a, b) => a + b, 0); let run = 0; [...text].forEach((ch, i) => { const a = (from + (to - from) * (run + wide[i] / 2) / all) * Math.PI / 180; run += wide[i]; p.save(); p.translate(210 + Math.cos(a) * r, 312 - Math.sin(a) * r); p.rotate(flip ? -a - Math.PI / 2 : Math.PI / 2 - a); p.fillText(ch, 0, 0); p.restore() }) }
  arc('MYONGJI UNIVERSITY', 187, -7, 113, `600 23px ${LATIN}`, false); arc('명지대학교', 219, 321, 129, `700 23px ${HANGUL}`, true)
  for (const a of [203, 337]) { const t = a * Math.PI / 180; p.beginPath(); p.arc(210 + Math.cos(t) * 121, 312 - Math.sin(t) * 121, 3.6, 0, 7); p.fill() }
  line(p, '명지대학교', 210, 547, 372, px => `700 ${px}px ${HANGUL}`, 80); line(p, 'MYONGJI UNIVERSITY', 210, 596, 366, px => `600 ${px}px ${LATIN}`, 36)
  line(p, 'Your future', 202, 995, 308, px => `italic 600 ${px}px ${LATIN}`, 64); line(p, 'Begins Here!', 210, 1080, 360, px => `italic 600 ${px}px ${LATIN}`, 64)
  // 천: 봉을 끼운 위아래 주머니와 바느질, 옆 단, 옅은 세로 결
  for (let i = 0; i < 7; i++) { const x = 30 + i * 61, g = p.createLinearGradient(x - 26, 0, x + 26, 4); g.addColorStop(0, 'rgba(8,12,28,0)'); g.addColorStop(.4, 'rgba(8,12,28,.16)'); g.addColorStop(.62, 'rgba(150,175,225,.10)'); g.addColorStop(1, 'rgba(150,175,225,0)'); p.fillStyle = g; p.fillRect(x - 26, 0, 52, 1281) }
  for (const y of [0, 1281 - 34]) { const g = p.createLinearGradient(0, y, 0, y + 34); g.addColorStop(0, 'rgba(8,12,28,.3)'); g.addColorStop(.45, 'rgba(160,182,228,.2)'); g.addColorStop(1, 'rgba(8,12,28,.34)'); p.fillStyle = g; p.fillRect(0, y, 420, 34) }
  p.fillStyle = 'rgba(8,12,28,.2)'; p.fillRect(0, 0, 9, 1281); p.fillRect(411, 0, 9, 1281); p.strokeStyle = 'rgba(190,205,238,.42)'; p.lineWidth = 1.4; p.setLineDash([7, 4]); p.beginPath(); for (const y of [37, 41, 1240, 1244]) { p.moveTo(4, y); p.lineTo(416, y) } for (const x of [11, 409]) { p.moveTo(x, 41); p.lineTo(x, 1240) } p.stroke(); p.setLineDash([])
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; return map
}
/** 밤에는 위의 등이 천을 비춘다. 세기는 world.ts의 setLights가 바꾼다 */
const lit = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: .62, emissive: '#ffe0b0', emissiveMap: map, emissiveIntensity: 0 })
let look: THREE.MeshStandardMaterial | undefined
fresh(() => { look = undefined })
/** 배너 한 장의 두 얼굴. 바람을 조금 받아 배가 부르고 세로로 옅은 결이 진다 */
export function cloth(x: number, y: number, z: number, yaw: number, bow = .03): THREE.BufferGeometry[] {
  const seed = x * 2.1 + z * 1.3, out = (a: number, t: number) => (bow + .011 * Math.sin(a * 13 + t * 3 + seed) + .006 * Math.sin(a * 23 - t * 7 + seed)) * Math.sin(t * Math.PI) + .008 * Math.sin(a * 15 + seed) * Math.min(1, t * 9) * Math.min(1, (1 - t) * 9)
  return [0, 1].map(back => { const g = new THREE.PlaneGeometry(BANNER.w, BANNER.h, 6, 12), at = g.getAttribute('position'), way = back ? -1 : 1; for (let i = 0; i < at.count; i++) at.setZ(i, way * out(at.getX(i) * way, at.getY(i) / BANNER.h + .5) + .004); g.computeVertexNormals(); return g.rotateY(yaw + back * Math.PI).translate(x, y, z) })
}
/** 온 캠퍼스의 배너를 한 덩이로 */
export function banners(parts: THREE.BufferGeometry[]): THREE.Mesh[] {
  if (!parts.length) return []
  look ??= lit(drawing()); const mesh = new THREE.Mesh(mergeGeometries(parts), look); mesh.userData.lamplit = 1.15; parts.forEach(g => g.dispose()); return [mesh]
}

/** 정문 안 게시판: 하늘빛 틀, 하얀 문 셋, 초록 바탕에 종이 한 장. 머리글 첫 글자는 흐려서 '총'으로 읽음. 뒷면은 못 봄 */
export function noticeBoard(k: Kit) {
  const x = -245.3, z = 291.9, yaw = -1.47, y = k.y(x, z), c = Math.cos(yaw), s = Math.sin(yaw), frame = '#7f9fb3', white = '#eef1f0'
  const at = (w: number, h: number, d: number, a: number, up: number, out: number, tone: string) => k.b.box(w, h, d, x + c * a + s * out, y + up, z - s * a + c * out, tone, yaw)
  for (const a of [-1.24, 1.24]) at(.09, 2.3, .14, a, 1.05, 0, frame)
  at(2.57, .17, .14, 0, 2.12, 0, frame); at(2.4, .13, .1, 0, .52, 0, frame); at(2.24, 1.32, .1, 0, 1.28, 0, white)
  for (const a of [-.735, 0, .735]) { at(.62, 1.1, .02, a, 1.29, .052, '#23934a'); for (const e of [-.352, .352]) at(.025, 1.24, .04, a + e, 1.28, .06, '#fafbfa'); for (const e of [-.6, .6]) at(.7, .04, .04, a, 1.28 + e, .06, '#fafbfa') }
  at(.24, .17, .01, 0, 1.26, .066, '#f4f5f1'); at(.015, .015, .01, 0, 1.325, .074, '#b9423a')
  k.sign('총학생회게시판', x + s * .075, z + c * .075, 2.12, .15, yaw, '#f5f8fa', undefined, y); k.solid(x, z, 2.6, .3, yaw, y + 2.2, y - .5)
}
