import * as THREE from 'three'
import { SOFT } from '../ink'
import type { Point } from '../campus'
import { grained } from '../grain'
import { crackle, laid } from '../paint'
import type { Kit, Yard } from '../yards'
import { concrete } from './concrete'
import { nearby } from './near'
import { side } from './side'
import { area, at, BED, HEAD, RISE, SIX } from './steps'

/** 콘크리트 큰 틀, 유리벽과 문, 세 번에 나눠 오르는 넓은 돌계단. 학교 드론 장면과 탐방 영상으로 잼 */
function build(k: Kit) {
  const { b } = k, base = k.y(...at(18, 6)), f = side(at(0, 0), at(0, 12.3), at(-5, 6), base), floor = SIX * 3, rough = '#c6c3b9', dark = '#3d454a', glass = '#5d7480', granite = '#8f8f8c', yaw = Math.atan2(.843, -.538)
  // 계단과 참. 맨 윗단은 참의 앞턱이 맡는다(단과 참의 윗면이 같은 높이로 포개지지 않게)
  const W0 = -1, W1 = BED, group = new THREE.Group(), { fine, close } = nearby(group, at(3, 6), base + 4, 140)
  const sheet = (ring: Point[], y: number, look: THREE.Material) => { const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0), u = g.getAttribute('uv'), p = g.getAttribute('position'); if (look === slabs) for (let i = 0; i < u.count; i++) { const x = p.getX(i) - 46.38, z = p.getZ(i) + 96.77; u.setXY(i, (x * .538 + z * .843) / 3.6, (x * .843 - z * .538) / 3.6) } const m = new THREE.Mesh(g, look); m.receiveShadow = true; k.out.push(m) }
  const stage = (ring: Point[], top: number, look: THREE.Material) => { b.volume(ring, top - 3, top - .02, '#a3a39f'); sheet(ring, top, look); k.deck(ring, () => top); k.blocks.push({ ring, top: top - .04, bottom: top - 3 }) }
  // 참의 화강석은 계단과 나란히, 한 줄씩 어긋나게 깔렸다
  const slabs = (() => { const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const p = c.getContext('2d', SOFT)!; let seed = 41; const r = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }; for (let j = 0; j < 6; j++) for (let i = -1; i < 4; i++) { const v = Math.round(166 + r() * 20), x = i * 128 + (j % 2 ? 64 : 0) + (j % 3) * 14, h = n / 6; p.fillStyle = `rgb(${v},${v + 3},${v + 3})`; p.fillRect(x, j * h, 128, h); p.fillStyle = '#7e817f'; p.fillRect(x, j * h, 2, h); p.fillRect(x, j * h, 128, 2) } p.fillStyle = '#7e817f'; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return grained(new THREE.MeshStandardMaterial({ map: t, roughness: .95 }), 'plain') })()
  const flags = new THREE.CanvasTexture(crackle(['#cfc5b6', '#dbd2c4', '#c4bbae', '#d3bcaa', '#c9c4ba'], '#8d8375', 8, 3)); flags.wrapS = flags.wrapT = THREE.RepeatWrapping; flags.repeat.set(1 / 3.6, 1 / 3.6); flags.colorSpace = THREE.SRGBColorSpace; flags.anisotropy = 4
  for (const [i, out] of [16.2, 9.2, 2.3].entries()) {
    k.tiers(...at(out, (W0 + W1) / 2), W1 - W0, 5, .33, RISE, yaw, granite, 0, base + SIX * i); const lip = out - 1.65, y = base + SIX * (i + 1), [x, z] = at(lip - .03, (W0 + W1) / 2); b.box(W1 - W0, .03, .05, x, y + .005, z, '#676765', yaw)
    if (i < 2) stage(area(i ? 2.29 : 9.19, lip, W0, W1), y, slabs)
  }
  stage(area(-.12, .65, W0, W1), base + floor, slabs); stage(area(-9, -.12, 0, 12.3), base + floor, grained(new THREE.MeshStandardMaterial({ map: flags, roughness: .95 }), 'plain'))
  // 참 왼쪽에 네모나게 파낸 풀밭
  for (const [o0, o1, m0, m1, y] of [[3.1, 5.9, 9.4, 11.4, SIX * 2], [10, 12.4, 9.2, 11.2, SIX]] as const) sheet(area(o0, o1, m0, m1), base + y + .025, laid('grass', '#86a457'))
  k.grow(...((): [number, number, number] => { const [x, z] = at(4.7, 10.5); return [x, base + SIX * 2, z] })(), 0, .7)
  // 틀
  for (const [m0, m1] of [[0, 1.1], [11.2, 12.3]] as const) { f.box(b, m0, m1, 0, HEAD, 0, 9, rough); k.blocks.push({ ring: f.quad(m0, m1, 0, 9), top: base + HEAD, bottom: base - 1 }) }
  f.box(b, 0, 12.3, 7.9, HEAD, 0, 9, rough); f.box(b, .35, 11.95, HEAD, HEAD + .05, .35, 8.8, '#d3c4a4'); f.box(b, 0, 12.3, 7.6, HEAD, -.03, .02, '#b7b4aa'); f.box(b, 1.1, 11.2, 7.86, 7.92, .3, 8.9, '#b9b7af')
  for (let m = 2.2; m < 11; m += 2.2) for (const d of [1.6, 4.2]) if (m < 6.6 || d < 3) { const [x, z] = f.at(m, d); fine.add(new THREE.CylinderGeometry(.12, .12, .24, 12).translate(x, base + 7.78, z), '#8f8d85') }
  concrete(f, fine, HEAD, 1.1, 12.3, 9, floor)
  // 안쪽: 왼쪽은 두 층 높이 유리, 오른쪽은 문 위로 내민 방
  f.box(b, 1.1, 11.2, floor, 7.9, 8.7, 9, '#4a4f52'); f.box(b, 1.1, 6.7, floor, 7.88, 5.9, 6, dark); for (let i = 0; i < 4; i++) for (const [h0, h1] of [[.12, 2.1], [2.2, 3.7], [3.8, 5.2]]) f.box(b, 1.2 + i * 1.38, 2.5 + i * 1.38, floor + h0, floor + h1, 5.84, 5.95, h0 > 3 ? 'glass#4c5a60' : 'glass' + glass)
  f.box(b, 6.7, 11.2, floor + 2.65, floor + 3.45, 3.4, 8.7, rough); f.box(b, 6.7, 11.2, floor + 3.45, 7.88, 3.45, 8.7, dark); for (let i = 0; i < 4; i++) { f.box(b, 6.8 + i * 1.1, 7.82 + i * 1.1, floor + 3.52, 7.84, 3.38, 3.5, 'glass#5d7480'); f.box(fine, 7.05 + i * 1.1, 7.55 + i * 1.1, floor + 5.02, floor + 5.07, 3.36, 3.38, '#f4f2e6') }
  f.box(b, 6.7, 11.2, floor, floor + 2.65, 5.6, 5.8, '#b3b0a7'); f.box(b, 7.15, 10.75, floor, floor + 2.4, 5.5, 5.65, '#dfe4e4'); for (let i = 0; i < 4; i++) f.box(b, 7.25 + i * .87, 8.02 + i * .87, floor + .08, floor + 2.05, 5.45, 5.6, i === 1 ? '#262d31' : 'glass#8ea3ab')
  k.blocks.push({ ring: f.quad(1.1, 6.7, 5.8, 9), top: base + 7.9, bottom: base - 1 }, { ring: f.quad(6.7, 11.2, 5.45, 9), top: base + 7.9, bottom: base - 1 }, { ring: f.quad(6.7, 11.2, 3.4, 5.45), top: base + 7.9, bottom: base + floor + 2.65 }, { ring: f.quad(0, 12.3, 0, 9), top: base + HEAD, bottom: base + 7.6 })
  // 문짝의 종이, 손잡이
  for (const [m, h, w, t] of [[7.6, 1.15, .4, .28], [9.4, 1.2, .34, .24], [10.2, .9, .3, .42]]) f.box(fine, m - w / 2, m + w / 2, floor + h, floor + h + t, 5.42, 5.45, '#e9e7df'); for (const m of [8.05, 8.95, 9.86]) f.box(fine, m - .02, m + .02, floor + .85, floor + 1.35, 5.38, 5.41, '#dfe2e2')
  // 풀밭 가의 둥근 낮은 등, 길가의 파란 쓰레기통 한 쌍
  for (const [o, m] of [[6.4, 12.3], [12.9, 12.3], [18.3, 12.2]]) { const [x, z] = at(o, m), y = k.y(x, z); b.add(new THREE.CylinderGeometry(.13, .14, .82, 12).translate(x, y + .4, z), '#5b6064'); b.add(new THREE.CylinderGeometry(.115, .115, .16, 12).translate(x, y + .88, z), '#e2e0d2'); b.add(new THREE.CylinderGeometry(.15, .15, .1, 12).translate(x, y + 1, z), '#5b6064'); k.solid(x, z, .26, .26, yaw, y + 1, y - .5); k.lights.push([x, z]) }
  for (const [o, m] of [[20.4, 12.6], [20.4, 13.35], [22, -2.6], [22, -3.35]]) { const [x, z] = at(o, m), y = k.y(x, z); k.box(x, z, .66, .82, .6, '#2b4a8c', yaw, 0, true); b.add(new THREE.CylinderGeometry(.3, .33, .66, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(yaw).translate(x, y + .82, z), '#5f8fd0'); fine.box(.4, .16, .02, x + Math.sin(yaw) * .305, y + .62, z + Math.cos(yaw) * .305, '#dfe6ee', yaw) }
  close(); k.out.push(group)
}
export const steps: Partial<Yard> = {
  floors: [{ ring: area(15.8, 26.6, -1.4, BED), look: 'granite' }, { ring: area(-.6, 19.8, BED, 16.6), look: 'grass' }, { ring: area(-10, 2.6, -7, -1), look: 'grass' }, { ring: area(17, 18.7, 9.5, 11), look: 'grass' }, { ring: area(19.6, 21.2, 8.2, 9.6), look: 'grass' }],
  // 참의 큰 나무, 길가의 어린 나무 둘, 벽 밑 떨기, 5공학관 쪽 잔디의 어린 나무들
  trees: [[...at(18, 10.2), 0, .5], [...at(20.4, 8.9), 0, .46], ...[[1.6, 14.4, .62], [3.4, 13.9, .7], [4.9, 14.8, .6], [8.2, 13.9, .5], [9.8, 14.3, .6], [11.6, 13.8, .5], [14.2, 14.4, .55], [16, 13.8, .5], [17.6, 14.6, .45], [2, -1.75, .42], [1.1, -2.1, .46], [.3, -1.8, .4]].map(([o, m, s]): [number, number, 4, number] => [...at(o, m), 4, s]),
    [...at(7.6, -4.4), 15, .62], [...at(4.4, -3.4), 15, .55], [...at(9.4, -7.4), 11, .5], [...at(16.8, -2.6), 15, .6], [...at(18.2, -3.2), 15, .5], [...at(20.6, -2.4), 0, .4]],
  build,
}
