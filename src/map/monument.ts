import * as THREE from 'three'
import { fresh } from './pictures'
import type { Point } from './campus'
import { plate } from './plate'
import type { Survey } from './works'
import type { Kit } from './yards'

/** 인문캠에서 바로 앞에 서서 보는 셋: 강경대 열사 동상, 양호거사비, 민주광장 돌망태 벽.
 *  조각(동상, 비석 머릿돌과 받침)은 scripts/map/monument.py가 monument.bin으로 뽑아 둔 것을 읽는다. 글은 공개 사진에서 읽히는 것만 적는다 */
type Cast = 'figure' | 'figureFar' | 'crown' | 'foot'
const NAMES: Cast[] = ['figure', 'figureFar', 'crown', 'foot']
let casts: Promise<Record<Cast, THREE.BufferGeometry>> | undefined
function unpack(raw: ArrayBuffer, at: number): THREE.BufferGeometry {
  const [n, tag] = new Uint32Array(raw, at, 2), m = tag & 0x7fffffff, ways = tag !== m ? new Int8Array(raw, at + 32 + n * 7, n * 2) : null, box = new Float32Array(raw, at + 8, 6), q = new Uint16Array(raw, at + 32, n * 3), dim = new Uint8Array(raw, at + 32 + n * 6, n), t = new Uint16Array(raw, at + ((32 + n * (ways ? 9 : 7) + 3) & ~3), m * 3), p = new Float32Array(n * 3), c = new Float32Array(n * 3)
  for (let i = 0; i < n * 3; i++) { p[i] = box[i % 3] + q[i] / 65535 * box[3 + i % 3]; const v = dim[Math.floor(i / 3)] / 255; c[i] = ways ? v ** [1, 1.18, 1.45][i % 3] : v } // 청동은 움푹할수록 붉게 어두워진다
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(t, 1)); if (!ways) { g.computeVertexNormals(); return g }
  const normal = new Float32Array(n * 3), v = new THREE.Vector3() // 팔면체로 편 방향
  for (let i = 0; i < n; i++) { const a = ways[i * 2] / 127, b = ways[i * 2 + 1] / 127, z = 1 - Math.abs(a) - Math.abs(b); if (z < 0) v.set((1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1), z); else v.set(a, b, z); v.normalize().toArray(normal, i * 3) }
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); return g
}
const load = () => casts ??= fetch(new URL('./monument.bin', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))).then(raw => {
  const head = new Uint32Array(raw, 0, 1 + NAMES.length); let at = head.byteLength; return Object.fromEntries(NAMES.map((name, i) => { const g = unpack(raw, at); at += head[i + 1]; return [name, g] })) as Record<Cast, THREE.BufferGeometry>
})
/** 받기 전의 빈 모양 */
function blank() { const g = new THREE.BufferGeometry(); for (const name of ['position', 'normal', 'color']) g.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(9), 3)); return g }
/** 가까이서만 그리는 조각. far를 주면 멀리서는 그것, 안 주면 아무것도 안 그린다 */
function cast(k: Kit, name: Cast, material: THREE.Material, at: [number, number, number], yaw: number, reach: number, far?: Cast) {
  const mesh = (): THREE.Mesh => { const m = new THREE.Mesh(blank(), material); m.castShadow = m.receiveShadow = true; if (name === 'figure') m.onBeforeRender = dim; return m }, near = mesh(), lod = new THREE.LOD(), away = far ? mesh() : new THREE.Object3D()
  lod.addLevel(near, 0); lod.addLevel(away, reach, .08); if (far) lod.addLevel(new THREE.Object3D(), 170, .08); lod.position.set(...at); lod.rotation.y = yaw; k.out.push(lod)
  if (typeof window !== 'undefined') void load().then(all => { near.geometry = all[name]; if (far) (away as THREE.Mesh).geometry = all[far] }).catch(() => { /* 못 받으면 받침만 보인다 */ })
}
const noise = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) }
function sheet(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; draw(canvas.getContext('2d')!); const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map }

/** 바닥 놋쇠 띠의 글. 동상 앞에서부터 여섯 줄, 왼쪽과 오른쪽을 번갈아 간다. 2024년 공개 사진에서 읽은 그대로 */
const LIFE = ['1972년 2월 4일 출생', '1989년 휘문고 재학 중 전국교직원노동조합 지지 활동', '1991년 명지대학교 입학, 민중 노래패 활동', '1991년 3월 22일 시위 도중 직격 최루탄에 안면 부상', '1991년 4월 26일 강경대 열사 산화', '2021년 국민훈장 모란장 수훈']
const granite = () => { const map = sheet(512, 512, c => { c.fillStyle = '#c3c2be'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 15000; i++) { const v = noise(i, 11); c.fillStyle = v > .62 ? 'rgba(236,235,230,.55)' : v > .2 ? 'rgba(112,112,112,.34)' : 'rgba(52,53,56,.5)'; c.fillRect(noise(i, 12) * 512, noise(i, 13) * 512, 1 + noise(i, 14) * 3, 1 + noise(i, 15) * 3) } }); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1.6, 1.6); return map }
const BRASS = 64
const brass = () => sheet(1536, BRASS * 6, c => LIFE.forEach((text, i) => {
  const y = i * BRASS; c.fillStyle = '#b39148'; c.fillRect(0, y, 1536, BRASS); for (let j = 0; j < 2600; j++) { c.fillStyle = noise(i * 9000 + j, 21) > .5 ? 'rgba(228,199,124,.3)' : 'rgba(96,70,26,.26)'; c.fillRect(noise(i * 9000 + j, 22) * 1536, y + noise(i * 9000 + j, 23) * BRASS, 3, 2) }
  c.font = '800 40px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif'; c.textBaseline = 'middle'; c.fillStyle = '#4d3911'; c.fillText(text, 21.5, y + 35.5); c.fillStyle = '#8a6a28'; c.fillText(text, 20, y + 34)
  const w = c.measureText(text).width + 40; LONG[i] = w; c.strokeStyle = '#7c5e24'; c.lineWidth = 5; c.strokeRect(2.5, y + 2.5, w - 5, BRASS - 5); c.strokeStyle = '#dcbd74'; c.lineWidth = 1.5; c.strokeRect(6, y + 6, w - 12, BRASS - 12)
}))
const LONG: number[] = []

/** 금빛 겉에 비치는 둘레. 하늘만 비치면 얼굴이 밋밋해져서 밝은 하늘과 길, 어두운 가게와 처마를 그려 준다. 가운데가 동상의 앞(북동쪽) */
const around = () => sheet(256, 128, c => {
  const g = c.createLinearGradient(0, 0, 0, 128); for (const [at, tone] of [[0, '#c4c2be'], [.2, '#f8f5ef'], [.36, '#ffffff'], [.46, '#cfc4b2'], [.5, '#85786a'], [.62, '#4f4436'], [1, '#241b13']] as const) g.addColorStop(at, tone); c.fillStyle = g; c.fillRect(0, 0, 256, 128)
  c.filter = 'blur(3px)'; for (const [x, y, w, h, tone] of [[2, 22, 54, 48, '#2b2826'], [138, 44, 50, 20, '#6d665d'], [196, 40, 44, 24, '#5d5750']] as const) { c.fillStyle = tone; c.fillRect(x, y, w, h) } // 가게와 처마, 길 건너 상가, 뒤쪽 건물
})
/** 금빛 칠을 한 청동. 둘레 그림은 낮 빛이라 밤낮에 맞춰 세기를 바꾼다 */
function gold() {
  const m = new THREE.MeshStandardMaterial({ color: '#e8b562', vertexColors: true, roughness: .29, metalness: .76 })
  if (typeof document !== 'undefined') { const map = around(); map.mapping = THREE.EquirectangularReflectionMapping; m.envMap = map }
  return m
}
const DAY = new THREE.Color('#dcebf3'), light = (c: THREE.Color) => c.r * .3 + c.g * .6 + c.b * .1
/** 그 시각 하늘 밝기만큼만 비친다 */
const dim: THREE.Object3D['onBeforeRender'] = (_, scene, __, ___, material) => { const fog = scene.fog as THREE.Fog | null; (material as THREE.MeshStandardMaterial).envMapIntensity = scene.environmentIntensity * GLOW * (fog ? light(fog.color) / light(DAY) : 1) }
const GLOW = 2.9

/** 강경대 열사 동상 자리: 마주 보는 화강암 의자 둘과 그 사이 바닥. 찻길 쪽 의자에 앉아 길을 따라 북동쪽을 본다.
 *  (x, z)는 동상이 앉은 의자의 가운데, 안에서 x는 동상의 앞, z는 동상의 오른쪽(찻길 쪽). 크기는 사진 다섯 장의 비율로 어림 */
export function kangSeat(k: Kit, x: number, z: number, y: number, yaw: number) {
  const L = 1.4, H = .47, far = 3.2, at = (a: number, c: number): Point => [x + a * Math.cos(yaw) + c * Math.sin(yaw), z - a * Math.sin(yaw) + c * Math.cos(yaw)]
  const [sx, sz] = at(.04, .142); cast(k, 'figure', gold(), [sx, y + H + .004, sz], yaw, 34, 'figureFar'); k.solid(sx, sz, .75, .8, yaw, y + H + 1.2, y)
  for (const a of [0, far]) { const [px, pz] = at(a, 0); k.solid(px, pz, .55, L, yaw, y + H, y - .3) }
  if (typeof document === 'undefined') return
  const near = new THREE.Group(), stone = new THREE.MeshStandardMaterial({ map: granite(), color: '#fff4e6', roughness: .78 }), add = (g: THREE.BufferGeometry, m: THREE.Material, px = 0, py = 0, pz = 0) => { const mesh = new THREE.Mesh(g, m); mesh.position.set(px, py, pz); mesh.castShadow = mesh.receiveShadow = true; near.add(mesh); return mesh }
  // 의자: 모서리를 둥글린 돌, 바닥에서 살짝 벌어진다. 위에는 나무 판 셋
  const side = new THREE.Shape(), w = .242; side.moveTo(-w - .035, -.27); side.lineTo(-w - .035, .012); side.quadraticCurveTo(-w, .015, -w, .06); side.lineTo(-w, H - .06); side.quadraticCurveTo(-w, H - .03, -w + .03, H - .03); side.lineTo(w - .03, H - .03); side.quadraticCurveTo(w, H - .03, w, H - .06); side.lineTo(w, .06); side.quadraticCurveTo(w, .015, w + .035, .012); side.lineTo(w + .035, -.27)
  const block = new THREE.ExtrudeGeometry(side, { depth: L - .06, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 4, curveSegments: 6 }).translate(0, 0, -L / 2 + .03), woods = ['#94694f', '#8a6149', '#9b7056'].map(color => new THREE.MeshStandardMaterial({ color, roughness: .72 }))
  for (const a of [0, far]) { add(block, stone, a); for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(.141, .02, L - .12), woods[(i + (a ? 1 : 0)) % 3], a + (i - 1) * .146, H - .007) }
  // 바닥: 줄마다 끊은 화강암 판과 둘레 돌
  const floor = (a0: number, a1: number, c0: number, c1: number, m = stone) => { const g = new THREE.BoxGeometry(a1 - a0, .7, c1 - c0), p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) if (n.getY(i) > .5) uv.setXY(i, p.getX(i) + (a0 + a1) / 2, p.getZ(i) + (c0 + c1) / 2); add(g, m, (a0 + a1) / 2, -.338, (c0 + c1) / 2) }
  const rows = LIFE.map((_, i) => .83 + i * .38), cuts = [-.42, ...rows, far + .42]; for (let i = 0; i < cuts.length - 1; i++) floor(cuts[i] + .003, cuts[i + 1] - .003, -L / 2, L / 2)
  const rim = new THREE.MeshStandardMaterial({ map: stone.map, color: '#c9c8c4', roughness: .85 }); for (const s of [-1, 1]) floor(-.42, far + .42, s > 0 ? L / 2 + .005 : -L / 2 - .2, s > 0 ? L / 2 + .2 : -L / 2 - .005, rim)
  // 놋쇠 글자 띠와 이어지는 가는 줄. 글은 동상을 바라보고 읽는다
  const map = brass(), metal = new THREE.MeshStandardMaterial({ map, roughness: .5, metalness: .25 }), line = new THREE.MeshStandardMaterial({ color: '#94733a', roughness: .5, metalness: .3 })
  rows.forEach((a, i) => { const long = LONG[i] / BRASS * .066, s = i % 2 ? 1 : -1, g = new THREE.PlaneGeometry(long, .066).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), uv = g.getAttribute('uv'); for (let j = 0; j < 4; j++) uv.setXY(j, uv.getX(j) * LONG[i] / 1536, 1 - (i + 1 - uv.getY(j)) / 6)
    add(g, metal, a, .0155, s * (L / 2 - long / 2)); add(new THREE.BoxGeometry(.012, .006, L - long), line, a, .0125, -s * long / 2) })
  // 구두가 판에 닿은 자리의 짙은 그늘. 없으면 발이 뜬 것처럼 보인다
  const shade = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, map: sheet(128, 80, c => { c.scale(1, .625); const g = c.createRadialGradient(64, 64, 26, 64, 64, 63); for (const [at, a] of [[0, .72], [.3, .42], [.65, .12], [1, 0]]) g.addColorStop(at, `rgba(16,17,20,${a})`); c.fillStyle = g; c.fillRect(0, 0, 128, 128) }) })
  for (const [a, c, turn] of [[.466, .391, -.315], [.393, .067, -.02]]) { const g = new THREE.PlaneGeometry(.56, .35).rotateX(-Math.PI / 2).rotateY(turn); add(g, shade, a, .0142, c).castShadow = false }
  // 의자 앞면의 이름. 동상의 왼쪽
  const name = (color: string, out: number, slip: number) => { const m = plate('민주열사 강경대', .074, color); (m.material as THREE.MeshStandardMaterial).metalness = .3; m.position.set(.272 + out, H - .125 - slip, -.405 - slip); m.rotation.y = Math.PI / 2; near.add(m) }; name('#5d451a', .002, .003); name('#c79c46', .008, 0)
  const lod = new THREE.LOD(); lod.addLevel(near, 0); lod.addLevel(new THREE.Object3D(), 150, .08); lod.position.set(x, y, z); lod.rotation.y = yaw; k.out.push(lod)
}

/** 비석 앞면. 위에 제목, 아래에 본문이 오른쪽부터 세로로 내려온다. 사진으로 못 읽는 글자(□)는 닳은 자국으로 남긴다 */
const TITLE = ['欽差經', '理朝', '鮮都', '御史', '楊公', '去思', '碑'], TEXT = ['楊公名鎬號□嶼河南人庚辰進士', '萬曆二十五年奉', '命經理朝鮮秋倭賊陷□□三道兵已迫', '城公自平壤單車□□□諸□□却', '保全東國冬又親冒矢石□□□□', '□國再□□□無□□□□□□', '民□□□留□□□□']
const inscription = () => sheet(1024, 2628, c => {
  c.fillStyle = '#6f7370'; c.fillRect(0, 0, 1024, 2628)
  for (let i = 0; i < 9000; i++) { c.fillStyle = noise(i, 1) > .5 ? 'rgba(150,154,148,.16)' : 'rgba(52,56,55,.16)'; c.fillRect(noise(i, 2) * 1024, noise(i, 3) * 2628, 2 + noise(i, 4) * 5, 2 + noise(i, 5) * 9) }
  for (let i = 0; i < 26; i++) { const x = noise(i, 6) * 1024, g = c.createLinearGradient(0, 0, 0, 2628); g.addColorStop(0, 'rgba(48,52,52,.22)'); g.addColorStop(noise(i, 7) * .6 + .3, 'rgba(48,52,52,0)'); c.fillStyle = g; c.fillRect(x, 0, 14 + noise(i, 8) * 60, 2628) }
  c.textAlign = 'center'; c.textBaseline = 'middle'; const cut = (text: string, x: number, y: number, size: number) => {
    if (text === '□') { c.strokeStyle = 'rgba(48,51,50,.5)'; c.lineWidth = size * .07; for (let i = 0; i < 6; i++) { const a = noise(x + i, y) * 3.1, u = (noise(x, y + i) - .5) * size * .6, v = (noise(x + i * 3, y + i) - .5) * size * .7; c.beginPath(); c.moveTo(x + u - Math.cos(a) * size * .16, y + v - Math.sin(a) * size * .16); c.lineTo(x + u + Math.cos(a) * size * .16, y + v + Math.sin(a) * size * .16); c.stroke() } return }
    c.font = `600 ${size}px Batang,"AppleMyungjo","Noto Serif KR","Noto Serif CJK KR",serif`; c.fillStyle = 'rgba(178,182,176,.5)'; c.fillText(text, x + 2.5, y + 3); c.fillStyle = 'rgba(38,41,41,.92)'; c.fillText(text, x, y) }
  const column = (i: number) => 1024 - 98 - i * 138
  TITLE.forEach((line, i) => [...line].forEach((one, j) => cut(one, column(i), (i ? 390 : 270) + j * 122, 92)))
  TEXT.forEach((line, i) => [...line].forEach((one, j) => cut(one, column(i), (i === 2 ? 850 : 968) + j * 116, 78)))
})

/** 비석 바닥은 앞마당 높이로 평평하다 */
export const stelePads: Survey[] = [{ ring: [[-272.4, 229.1], [-268.3, 229.1], [-268.3, 233.6], [-272.4, 233.6]], from: [-268.4, 231.3], soft: 1.1, spots: [[-270.4, 231.3, 0]] }]
/** 양호거사비 둘레를 비워 두는 자리: 비석 앞 흙바닥과 주차장으로 나가는 길 */
export const STELE: Point = [-270.5, 231.3], STELE_YARD: Point[] = [[-272.7, 228.6], [-266, 227.8], [-262.4, 231], [-259.6, 236], [-259.4, 240.4], [-262.6, 240.6], [-264.4, 236.6], [-268.4, 234.8], [-271, 236.6], [-273, 235.6]]
/** 비석은 동쪽을 본다. 뒤(서쪽)와 북쪽은 비탈을 받친 붉은 벽돌담. 크기는 백과사전, 둘레는 2019~2024년 사진, 자리는 거리뷰에 보이는 안내판과 카카오맵 표시로 맞춤(오차 1~2m) */
export function stele(k: Kit) {
  const b = k.b, [x, z] = STELE, t = Math.PI / 2, y = Math.min(k.y(x, z), k.y(x + 1.8, z) + .06) + .04, at = (a: number, d: number): Point => [x + d, z - a] // a: 바라볼 때 오른쪽(북), d: 앞(동)
  k.platform([at(-1.9, 1.75), at(1.9, 1.75), at(1.9, -1.35), at(-1.9, -1.35)].reverse(), y, 'slab', '#98948a', 1.4); k.ways.push({ ring: STELE_YARD, at: k.y })
  const stone = new THREE.MeshStandardMaterial({ color: '#7e837d', vertexColors: true, roughness: .92 }), foot = y + .1, body = y + .29
  b.box(.98, .18, .64, x, y + .08, z, '#7b7d75', t); cast(k, 'foot', new THREE.MeshStandardMaterial({ color: '#8b8c82', vertexColors: true, roughness: .94 }), [x, foot, z], t, 40)
  b.box(.67, 1.74, .22, x, body + .86, z, '#6a6e6b', t); b.box(.72, .5, .2, x, body + 1.98, z, '#72766f', t); cast(k, 'crown', stone, [x, body + 1.72, z], t, 55); k.solid(x, z, 1.1, .8, t, y + 2.5, y - .5)
  if (typeof document !== 'undefined') { const map = inscription(), face = new THREE.Mesh(new THREE.PlaneGeometry(.66, 1.7), new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .9 })); face.position.set(x + .1115, body + .86, z); face.rotation.y = t; k.out.push(face) }
  // 쇠기둥 여섯과 사슬
  const posts = [[-.95, 1.45], [.95, 1.45], [1.7, .2], [1.2, -1.05], [-1.2, -1.05], [-1.7, .2]].map(([a, d]) => at(a, d)), steel = '#878e90'
  for (const [px, pz] of posts) { b.add(new THREE.CylinderGeometry(.036, .036, 1, 12).translate(px, y + .5, pz), steel); b.add(new THREE.CylinderGeometry(.085, .085, .02, 14).translate(px, y + .01, pz), steel); b.add(new THREE.CylinderGeometry(.045, .045, .03, 12).translate(px, y + 1, pz), '#8f9697'); k.ball(px, y + 1.07, pz, .07, 1, 1, 1, 0, '#bcc3c5'); k.solid(px, pz, .1, .1, 0, y + 1.1, y - .3) }
  posts.forEach((p, i) => { const q = posts[(i + 1) % 6], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .065), turn = -Math.atan2(q[1] - p[1], q[0] - p[0]); for (let j = 0; j < n; j++) { const f = (j + .5) / n; b.add(new THREE.TorusGeometry(.024, .0065, 4, 8).scale(1.5, 1, 1).rotateX(j % 2 ? 0 : Math.PI / 2).rotateY(turn).translate(p[0] + (q[0] - p[0]) * f, y + .82 - .24 * 4 * f * (1 - f), p[1] + (q[1] - p[1]) * f), '#5a5d5d') } })
  // 붉은 벽돌담: 뒤는 비탈에 묻힌 낮은 담, 북쪽은 앞으로 오면서 한 켜씩 낮아지다 기둥으로 끝난다
  { const RED = ['#91493a', '#9c5142', '#863f33', '#a05a49'], h = .072, line = (p: Point, q: Point, top: (f: number) => number) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(d / .21), turn = -Math.atan2(q[1] - p[1], q[0] - p[0]), low = Math.min(k.y(...p), k.y(...q), y) - .3
      const steps = 8; for (let i = 0; i < steps; i++) { const f = (i + .5) / steps, tall = Math.round(top(f) / h) * h; b.box(d / steps + .002, y + tall - low, .19, p[0] + (q[0] - p[0]) * f, (y + tall + low) / 2, p[1] + (q[1] - p[1]) * f, '#b5a99c', turn) }
      for (let r = 0; r < 16; r++) for (let i = 0; i < n + 1; i++) { const f = (i + (r % 2 ? .5 : 0)) / n; if (f > 1.001) continue; const m = Math.min(steps - 1, Math.floor(f * steps)), tall = Math.round(top((m + .5) / steps) / h) * h; if ((r + 1) * h > tall + .001) continue; b.box(.2, h - .01, .206, p[0] + (q[0] - p[0]) * f, y + (r + .5) * h, p[1] + (q[1] - p[1]) * f, RED[Math.floor(noise(i, r) * 4)], turn) }
      k.solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d, .2, turn, y + Math.max(top(0), top(1)), y - .5) }
    line(at(-2.05, -1.6), at(2.1, -1.6), f => .86 + .14 * f); line(at(2.1, -1.6), at(2.25, 1.5), f => 1 - .72 * Math.max(0, f - .12)); const [px, pz] = at(2.25, 1.66); b.box(.34, .5, .34, px, y + .2, pz, '#94493b', t); for (let r = 0; r < 6; r++) b.box(.346, .01, .346, px, y + .02 + r * h, pz, '#b5a99c', t); b.box(.37, .06, .37, px, y + .47, pz, '#a5574a', t); k.solid(px, pz, .36, .36, t, y + .5, y - .4) }
  // 검은 안내판. 제목만 읽히게 두고 본문은 줄로만
  { const [px, pz] = [-271.3, 235], h = k.y(px, pz); b.box(.62, 2.3, .07, px, h + .8, pz, '#1f2325', t); b.box(.56, 1.84, .08, px, h + .97, pz, '#2b2a28', t); k.solid(px, pz, .62, .12, t, h + 1.95, h - .4)
    k.sign('양호거사비', px + .045, pz + .08, 1.62, .085, t, '#c9c8c2', undefined, h); for (let i = 0; i < 12; i++) b.box(i % 5 === 4 ? .28 : .46, .012, .004, px + .042, h + 1.36 - i * .05, pz, '#8a8983', t) }
  // 앞마당 마른 솔잎과 옆의 자연석
  for (const [px, pz, r] of [[-268.9, 236.3, .42], [-269.7, 236.9, .3]] as const) k.rock(px, pz, r, '#8d8f8c')
}

let stones: THREE.MeshStandardMaterial | undefined
fresh(() => { stones = undefined })
/** 철망에 담은 흰 돌. 한 장이 1.6m */
function gabion() {
  if (stones) return stones; if (typeof document === 'undefined') return stones = new THREE.MeshStandardMaterial({ color: '#dcdcd7' })
  const S = 512, NX = 11, NY = 19, data = new Uint8ClampedArray(S * S * 4), deep = new Uint8ClampedArray(S * S * 4), wrap = (v: number, n: number) => (v % n + n) % n, of = (put: (p: number, q: number) => number) => Float64Array.from({ length: NX * NY }, (_, k) => put(k % NX, Math.floor(k / NX)))
  const east = of((p, q) => .5 + (noise(p, q + 40) - .5) * .8), south = of((p, q) => .5 + (noise(p + 60, q) - .5) * .75), lean = of((p, q) => (noise(p, q) - .5) * .5), sink = of((p, q) => (noise(p + 9, q) - .1) * .42), pale = of((p, q) => .86 + .14 * noise(p, q + 7)), bulge = of((p, q) => .6 + .4 * noise(p + 3, q)) // 돌마다 한 번만 센다
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = i / S * NX, v = j / S * NY, cu = Math.floor(u), cv = Math.floor(v); let one = 81, two = 81, id = 0, du = 0, dv = 0
    for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) { const k = wrap(cv + e, NY) * NX + wrap(cu + a, NX), x = cu + a + east[k] - u, y = cv + e + south[k] - v, d = x * x + y * y; if (d < one) { two = one; one = d; id = k; du = x; dv = y } else if (d < two) two = d }
    const gap = Math.min(1, Math.max(0, (Math.sqrt(two) - Math.sqrt(one) - .03) / .17)), tilt = lean[id] * du + sink[id] * dv, tone = (pale[id] + tilt + (noise(i, j) - .5) * .05) * (.46 + .54 * gap ** .7), wire = i % 32 < 2 || j % 32 < 2 ? .84 : 1, o = (j * S + i) * 4
    data[o] = data[o + 1] = 238 * tone * wire; data[o + 2] = 233 * tone * wire; const h = 255 * Math.min(1, gap * bulge[id] + tilt * .3); deep[o] = deep[o + 1] = deep[o + 2] = h; data[o + 3] = deep[o + 3] = 255
  }
  const map = sheet(S, S, c => c.putImageData(new ImageData(data, S, S), 0, 0)), bump = sheet(S, S, c => c.putImageData(new ImageData(deep, S, S), 0, 0)); for (const one of [map, bump]) { one.wrapS = one.wrapT = THREE.RepeatWrapping } bump.colorSpace = THREE.NoColorSpace
  return stones = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 3, roughness: .95 })
}
/** 돌망태 상자. 무늬는 어느 면에서나 같은 크기 */
function cage(k: Kit, x: number, z: number, w: number, h: number, d: number, low: number, yaw: number) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.getAttribute('uv'), p = g.getAttribute('position'), n = g.getAttribute('normal')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (Math.abs(n.getX(i)) > .5 ? p.getZ(i) : p.getX(i)) / 1.6 + x, (Math.abs(n.getY(i)) > .5 ? p.getZ(i) : p.getY(i)) / 1.6)
  const m = new THREE.Mesh(g.rotateY(yaw).translate(x, low + h / 2, z), gabion()); k.out.push(m)
}
/** 강경대민주광장의 돌망태 벽, 동판과 검은 돌판, 의자. h: 광장에서 잰 높이. 2021년 명대신문 사진과 2025년 거리뷰 */
export function memorial(k: Kit, h: (v: number) => number) {
  const a: Point = [-283.9, 284.6], c: Point = [-276, 283.6], long = Math.hypot(c[0] - a[0], c[1] - a[1]), turn = -Math.atan2(c[1] - a[1], c[0] - a[0]), at = (m: number, d: number): Point => [a[0] + Math.cos(turn) * m + Math.sin(turn) * d, a[1] - Math.sin(turn) * m + Math.cos(turn) * d], low = h(1), top = h(4.4)
  { const [x, z] = at(long / 2, 0); cage(k, x, z, long, top - low, .5, low, turn); k.solid(x, z, long, .5, turn, top, low - 1) }
  // 철망 테두리
  for (let m = 0; m <= 8; m++) { const [x, z] = at(long * m / 8, .258); k.b.box(.014, top - low, .014, x, (top + low) / 2, z, '#9da2a2', turn) }
  // 동판(윗변이 울퉁불퉁한 돋을새김)과 검은 돌판 셋. 글은 옮기지 않고 세로줄로만
  const plaque = (m: number, w: number, tall: number, y: number, kind: 'relief' | 'poem' | 'note') => {
    const [x, z] = at(m, .29); if (typeof document === 'undefined') return
    const map = sheet(512, Math.round(512 * tall / w), q => { const W = q.canvas.width, H = q.canvas.height; q.fillStyle = kind === 'relief' ? '#6b6054' : '#2a2c2d'; q.fillRect(0, 0, W, H)
      if (kind === 'relief') { for (let i = 0; i < 420; i++) { const u = noise(i, 1) * W, v = noise(i, 2) * H, r = 8 + noise(i, 3) * 34, g = q.createRadialGradient(u - r * .3, v - r * .4, 0, u, v, r); g.addColorStop(0, noise(i, 4) > .5 ? 'rgba(158,144,122,.4)' : 'rgba(28,24,20,.36)'); g.addColorStop(1, 'rgba(60,52,44,0)'); q.fillStyle = g; q.fillRect(u - r, v - r, r * 2, r * 2) }
        q.strokeStyle = 'rgba(150,134,110,.4)'; for (let i = 0; i < 30; i++) { q.lineWidth = 2 + noise(i, 5) * 4; const v = H * (.35 + noise(i, 6) * .55), u = W * (i < 15 ? .28 : .72) + (noise(i, 7) - .5) * W * .3; q.beginPath(); q.moveTo(u, v); q.quadraticCurveTo(u + 40 * (noise(i, 8) - .5), v - 40, u + 90 * (noise(i, 9) - .5), v - 70 * noise(i, 3)); q.stroke() } }
      else { q.fillStyle = 'rgba(206,208,204,.75)'; const n = kind === 'poem' ? 17 : 0; for (let i = 0; i < n; i++) if (i !== 11) for (let j = 0, m = 6 + Math.floor(noise(i, 1) * 9); j < m; j++) { const u = W * (.92 - i * .052), v = H * (.1 + j * .05); q.fillRect(u, v, 11, 2.5); q.fillRect(u + 7, v, 2.5, 11); q.fillRect(u + noise(i, j) * 4, v + 6, 8, 2) } if (!n) for (let i = 0; i < 4; i++) q.fillRect(W * .1, H * (.22 + i * .17), W * (i === 3 ? .4 : .78), H * .05) } })
    const mat = new THREE.MeshStandardMaterial({ map, bumpMap: kind === 'relief' ? map : null, bumpScale: 6, roughness: kind === 'relief' ? .5 : .38, metalness: kind === 'relief' ? .25 : 0 }), g = new THREE.PlaneGeometry(w, tall, kind === 'relief' ? 24 : 1, 1)
    if (kind === 'relief') { const p = g.getAttribute('position'); for (let i = 0; i <= 24; i++) p.setY(i, tall / 2 - .05 + .025 * Math.sin(i * .9) + .02 * Math.sin(i * 2.3) + (i === 20 ? .1 : i === 19 || i === 21 ? .05 : 0)) }
    const face = new THREE.Mesh(g, mat); face.position.set(x + Math.sin(turn) * .032, y, z + Math.cos(turn) * .032); face.rotation.y = turn; k.out.push(face); k.b.box(w, tall - (kind === 'relief' ? .08 : 0), .06, x, y - (kind === 'relief' ? .04 : 0), z, '#33302b', turn)
  }
  plaque(5.75, 2.1, 1.12, h(3.35), 'relief'); plaque(3.3, .92, .8, h(2.98), 'poem'); plaque(2.3, .5, .28, h(2.94), 'note'); plaque(1.2, .62, .54, h(2.92), 'note')
  { const [x, z] = at(5.7, .75); k.b.box(1.05, .44, .42, x, h(1.52) + .22, z, '#26292a', turn); k.b.box(1.07, .03, .44, x, h(1.52) + .45, z, '#4a4e50', turn); k.solid(x, z, 1.05, .42, turn, h(1.52) + .46, h(1)) }
}
/** 돌망태 의자: 위에 긴 나무 널 넷. yaw 0이면 동서로 길다 */
export function cageSeat(k: Kit, x: number, z: number, w: number, y: number, yaw: number) {
  cage(k, x, z, w - .06, .4, .46, y, yaw); const c = Math.cos(yaw), s = Math.sin(yaw); for (let i = 0; i < 4; i++) { const d = -.195 + i * .13; k.b.box(w + .04, .045, .118, x + s * d, y + .425, z + c * d, ['#a5683f', '#9a5f39', '#ad7046', '#9f643c'][i], yaw) }
  k.solid(x, z, w, .5, yaw, y + .45, y - 1)
}
