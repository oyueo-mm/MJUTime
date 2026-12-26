import { SOFT } from './ink'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// 나무와 떨기의 모양, 잎 그림, 재질. 어디에 심는지는 trees.ts
/** 나무 종류: 잎나무, 벚나무, 은행나무, 소나무, 낮은 덤불, 향나무, 옆으로 퍼진 소나무, 메타세쿼이아, 성긴 길가 나무, 좁고 높은 은행나무, 버즘나무, 붉은 단풍나무, 층층이 뾰족한 대왕참나무, 좁고 뾰족한 푸른 향나무 …, 16은 줄기가 곧고 높은 소나무, 18은 줄기가 흰 자작나무 */
export type Kind = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18
export const KINDS: Kind[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]
/** 종류마다 쓰는 잎 그림 칸: 0 넓은 잎, 1 갈라진 잎, 2 솔잎, 3 잔잎, 4 은행잎, 5 깃꼴 잎, 6 향나무, 7 겨울 잔가지 */
const CELLS = [0, 0, 4, 2, 3, 6, 2, 5, 0, 4, 1, 1, 1, 6, 6, 0, 2, 3, 3]
const pick = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('tree')
/** 재어 보고 고르는 설정(주소의 ?tree=): 없으면 650m 밖의 나무를 오려 내지 않는 판으로 그리고, 나무를 땅과 건물보다 먼저 그린다. 'cut'이면 먼 나무도 오려 내고, 'late'면 나무를 나중에 그린다 */
export const SOLID = pick !== 'cut', EARLY = pick !== 'late'
/** 겨울에도 잎이 지지 않는 나무의 그림자 */
export const EVER = { value: 0 }
/** 모양을 바꿔 그리는 나무는 이만큼(초)에 걸쳐 점점이 섞어 바꾼다. 때는 인스턴스 행렬의 빈 칸 [0][3]에 적는다: 0은 늘 있는 나무, 양수는 그때부터 나타나고 음수는 그때부터 사라진다. 시계 하나만 움직이므로 바뀌는 동안 다시 올릴 것이 없다 */
export const SPAN = .7, CLOCK = { value: 0 }
const FADE = `float born=instanceMatrix[0][3];vFade=0.;if(born!=0.){float f=clamp((kNow-abs(born))/${SPAN.toFixed(2)},0.,1.);vFade=born>0.?f<1.?max(f,.004):0.:-max(f,.004);if(vFade<=-1.)gl_Position=vec4(2.,2.,2.,1.);}`
/** 들고 나는 두 모양이 서로 다른 점을 맡아 빈틈이 없다 */
const SIFT = 'if(vFade!=0.){float d=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(vFade>0.?d>=vFade:d<-vFade)discard;}\n'

/** 잎은 흰색으로 두고 나무마다 색을 곱한다. leaf의 앞 값은 줄기 0, 어두운 속 1, 잎 다발은 2에 그림 칸을 더한 것. 뒤 값은 밝기나 껍질 빛 */
export function shape(name: Kind, detail: boolean, rough = false, full = 1, round = false, corners = 0): THREE.BufferGeometry {
  const plane = name === 10, kind = plane ? 0 : name === 11 || name === 15 ? 1 : name === 18 ? 8 : name, bark = plane ? 3 : 1 // 버즘나무: 넓은잎나무에 희끗한 굵은 줄기. 11은 여름에도 붉은 단풍나무, 15는 벚꽃이 피지 않는 넓게 벌어진 느티나무
  const mark = (g: THREE.BufferGeometry, leaf: number, tone: number) => { const flat = g, n = flat.getAttribute('position').count, v = new Float32Array(n * 2); for (let i = 0; i < n; i++) { v[i * 2] = leaf; v[i * 2 + 1] = tone } flat.setAttribute('leaf', new THREE.BufferAttribute(v, 2)); flat.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); flat.setAttribute('card', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); if (!flat.index) flat.setIndex([...Array(n).keys()]); return flat }
  let seed = 7 + kind * 31; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  /** 잎 덩어리 자리. 다듬은 떨기와 향나무만 가까이서 어두운 속을 둔다 */
  const lumps: number[][] = [], blob = (r: number, x: number, y: number, z: number, tone: number, flat = 1): THREE.BufferGeometry[] => {
    lumps.push([r, x, y, z, tone, flat]); if (!detail || ![4, 5, 13, 14].includes(kind)) return []
    return [mark(new THREE.IcosahedronGeometry(r * .74, 0).scale(1, flat, 1).rotateY(x * 2 + y).translate(x, y, z), 1, tone * .5)]
  }
  /** 잎이 성긴 나무는 다발을 덜 꽂는다 */
  const airy = kind === 2 || kind === 9 ? .72 : kind === 16 ? .85 : kind < 2 ? .8 : kind === 4 ? .95 : 1
  /** 잎 다발: 늘 보는 쪽을 향하는 판. 자리는 가운데 점 하나이고, 모서리로 벌리는 일은 그래픽 장치가 한다 */
  const size = [1.15, 1.1, .95, 1.1, .62, .6, 1, .95, .8, .78, 1, 1, .66, .27, .36, 1.1, 1.05, .3][kind], cell = CELLS[name], sprays = () => {
    const at: number[] = [], order: number[] = [], normal: number[] = [], uv: number[] = [], leaf: number[] = [], card: number[] = [], low = Math.min(...lumps.map(l => l[2] - l[0] * l[5])), high = Math.max(...lumps.map(l => l[2] + l[0] * l[5])), mid = lumps.reduce((m, l) => m + l[2] / lumps.length, 0), wide = Math.max(...lumps.map(l => Math.hypot(l[1], l[3]) + l[0]))
    for (const [r, x, y, z, tone, flat] of lumps) for (let i = 0, count = detail ? Math.max(1, Math.round(full * airy * (kind >= 8 && kind !== 17 ? 13 : 21) * r * r * (.4 + .6 * flat) / size / size)) : rough ? kind === 4 ? 2 : 5 : kind === 4 ? 4 : 5; i < count; i++) {
      const up = 1 - 2 * (i + .5) / count, a = i * 2.39996 + random(), d = Math.sqrt(1 - up * up), out = new THREE.Vector3(Math.cos(a) * d, up, Math.sin(a) * d), k = r * (detail ? kind < 3 ? .5 + random() * .6 : .66 + random() * .38 : .5), c = new THREE.Vector3(x + out.x * k, y + out.y * k * flat, z + out.z * k)
      if (detail && lumps.some(l => l[1] !== x && ((c.x - l[1]) ** 2 + ((c.y - l[2]) / l[5]) ** 2 + (c.z - l[3]) ** 2) < (l[0] * .62) ** 2)) continue
      const half = detail ? size * (.5 + random() * .26) * (full < 1 ? 1.62 : 1) : r * (kind === 4 ? .82 : rough ? .64 : .67) * (.85 + random() * .3), roll = (random() - .5) * (cell === 2 ? .5 : 1.5), squat = cell === 2 ? .66 : .78 + random() * .3, flip = random() < .5 ? -1 : 1, n = new THREE.Vector3(c.x, (c.y - mid) * 1.1 + .7, c.z).normalize().lerp(out, .45).normalize()
      const deep = Math.min(1, Math.hypot(c.x / wide, (c.y - mid) / (high - low) * 2)), shade = tone * (.56 + .52 * (c.y - low) / (high - low)) * (.4 + .66 * deep) * (.76 + random() * .48) * (detail ? 1 : 1.14)
      const gone = detail && i % (full < 1 ? 3 : 4) ? .25 : 0 // 겨울에 비우는 다발
      const first = at.length / 3, rim = corners && SOLID ? jagged(random, corners) : hulls()[detail ? 1 : 0][cell]
      for (const [s, t] of rim) { at.push(c.x, c.y, c.z); normal.push(n.x, n.y, n.z); uv.push((s * flip + 1) / 2, (t + 1) / 2); leaf.push(2 + cell + gone, shade); card.push((s * Math.cos(roll) - t * squat * Math.sin(roll)) * half, (s * Math.sin(roll) + t * squat * Math.cos(roll)) * half) }
      for (let j = 2; j < rim.length; j++) order.push(first, first + j - 1, first + j)
    }
    const g = new THREE.BufferGeometry(); for (const [key, values, n] of [['position', at, 3], ['normal', normal, 3], ['uv', uv, 2], ['leaf', leaf, 2], ['card', card, 2]] as const) g.setAttribute(key, new THREE.Float32BufferAttribute(values, n)); g.setIndex(order); return [g]
  }
  const join = (parts: (THREE.BufferGeometry | THREE.BufferGeometry[])[]) => { const g = mergeGeometries([...parts.flat(), ...sprays()]), card = g.getAttribute('card'); let far = 0; for (let i = 0; i < card.count; i++) far = Math.max(far, Math.hypot(card.getX(i), card.getY(i))); g.computeBoundingSphere(); g.boundingSphere!.radius += far; return g }
  const trunk = (r: number, h: number) => mark(new THREE.CylinderGeometry(r * .6, r, h, detail ? 8 : 4, 1, true).translate(0, h / 2, 0), 0, 1), limb = (x: number, y: number, z: number, len: number, lean: number, turn: number, thick = .09) => mark(new THREE.CylinderGeometry(thick * .22, thick, len, 5, 1, true).translate(0, len / 2, 0).rotateZ(lean).rotateY(turn).translate(x, y, z), 0, .9)
  /** 두 번 굽은 줄기. 갈라지는 가지가 잎 사이로 보인다 */
  const bent = (w: number, h: number, bend: number, tone = 1, tip = .55) => { const g = new THREE.CylinderGeometry(w * tip, w, h, 7, 4, true).translate(0, h / 2, 0), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const f = p.getY(i) / h; p.setX(i, p.getX(i) + Math.sin(f * 2.6) * bend); p.setZ(i, p.getZ(i) + Math.sin(f * 4.4) * bend * .5) } return mark(g, 0, tone) }
  const fork = (y: number, len: number, angle: number, w: number, n: number) => Array.from({ length: n }, (_, i) => i).flatMap(i => { const place = (g: THREE.BufferGeometry) => mark(g.rotateZ(angle * (.8 + (i % 3) * .2)).rotateY(i * 6.283 / n + .5).translate(0, y + (i % 2) * .25, 0), 0, bark); return [place(new THREE.CylinderGeometry(w * .3, w, len, 5, 1, true).translate(0, len / 2, 0)), ...[[.38, .55, 0], [.55, -.6, 2], [.75, .5, 4]].map(([at, tilt, turn]) => place(new THREE.CylinderGeometry(w * .08, w * .42, len * .55, 3, 1, true).translate(0, len * .275, 0).rotateZ(tilt).rotateY(turn + i).translate(0, len * at, 0)))] })
  /** 흩어진 잎 덩어리로 된 우듬지: 줄기 둘레를 돌아 오르며 놓고, 사이로 하늘과 가지가 보이게 띄운다. [개수, 아래, 위, 덩어리 반지름(아래, 위), 납작한 정도], out은 높이(0~1)마다 줄기에서 떨어진 거리 */
  const crown = (n: number, low: number, high: number, [r0, r1]: [number, number], flat: number, out: (f: number) => number, arms = 0) => Array.from({ length: n }, (_, i) => {
    const f = (i + .5) / n, a = i * 2.39996 + random() * .7, d = out(f) * (.72 + random() * .5), y = low + (high - low) * f + (random() - .5) * .5, r = (r0 + (r1 - r0) * f) * (.82 + random() * .36), x = Math.cos(a) * d, z = Math.sin(a) * d
    return [blob(r, x, y, z, .84 + f * .22, flat * (.85 + random() * .3)), i % 2 && arms && d > .5 ? [limb(0, y - .25 - d * .35, 0, d * 1.12, 1.24, -a, arms)] : []].flat()
  }).flat()
  const twigs = detail ? [0, 1, 2, 3, 4].map(i => limb(0, 2.5 + i * .3, 0, 1.7, .6, i * 1.26)) : []
  if (rough) return join([kind === 4 ? blob(1.1, 0, .75, 0, 1) : kind === 3 ? blob(2.1, .1, 6.6, 0, .95, 1) : blob(2.7, .3, 4.6, 0, .95, 1.05)])
  if (round) return join([blob(.86, 0, .78, 0, 1, .95)])
  if (kind === 17) { const spots = [-.36, 0, .36].flatMap(x => [-.36, 0, .36].map(z => [x, z])); return join(detail // 네모반듯하게 깎은 산울타리 한 칸: 한 변이 1인 정육면체
    ? [mark(new THREE.BoxGeometry(.94, .9, .92).translate(0, .45, 0).toNonIndexed(), 1, .5), ...spots.flatMap(([x, z]) => [blob(.17, x, .84, z, 1.12, .5), ...(x || z ? [blob(.17, x, .5, z, .86), blob(.17, x, .2, z, .66)] : [])])]
    : [-.24, .24].map(x => blob(.5, x, .52, 0, 1))) }
  if (kind === 4) return join(detail ? [blob(.95, 0, .75, 0, 1, .95), blob(.6, .5, .6, .4, .92), blob(.6, -.5, .55, -.35, .9)] : [blob(1, 0, .75, 0, 1)])
  if (kind === 13) return join([trunk(.07, .5), blob(.48, 0, .85, 0, .88, 1.4), blob(.44, 0, 1.6, 0, .96, 1.5), blob(.32, 0, 2.35, 0, 1.03, 1.7), blob(.16, 0, 3.05, 0, 1.1, 2.2)])
  if (kind === 14) return join([bent(.13, 3.5, .14), ...(detail ? [limb(0, 1.4, 0, 1.1, 1.05, 0), limb(0, 1.5, 0, 1.1, 1, 3.4), limb(0, 2.1, 0, 1.1, 1, 1.6), limb(0, 2.3, 0, 1.1, .95, 4.6)] : []), // 층층이 다듬은 향나무
    blob(1.02, .1, 3.75, 0, 1.04, .62), blob(.72, .85, 3, .3, .97, .5), blob(.7, -.8, 2.85, -.3, .95, .5), blob(.64, .1, 2.55, -.85, .9, .5), blob(.62, -.15, 2.3, .85, .88, .5), blob(.55, .8, 1.95, -.4, .84, .48), blob(.5, -.8, 1.75, .35, .82, .48)])
  if (kind === 5 && detail) { for (let i = 0; i < 11; i++) lumps.push([.86 - i * .068, 0, .75 + i * .4, 0, .86 + i * .022, .62]); return join([trunk(.12, .8), mark(new THREE.ConeGeometry(.66, 4.5, 9, 1, true).translate(0, 2.55, 0), 1, .45)]) } // 매끈한 원뿔
  if (kind === 16) return join(detail // 큰 소나무: 곧고 가는 붉은 줄기, 위쪽 절반에만 성긴 잎
    ? [bent(.19, 13, .22, 2, .4), ...[7.2, 8.3, 9.4, 10.6].flatMap((h, i) => [limb(0, h, 0, 1.7 - i * .2, 1.2, i * 2.4, .05), limb(0, h + .4, 0, 1.6 - i * .2, 1.15, i * 2.4 + 2.8, .05)]), ...crown(15, 7.4, 13.2, [.72, .8], .42, f => 1.45 * (1 - f * f * .75))]
    : [mark(new THREE.CylinderGeometry(.1, .19, 9.5, 4, 1, true).translate(0, 4.75, 0), 0, 2), blob(1.35, .1, 8.5, 0, .9, .75), blob(1.4, -.1, 10.4, 0, .97, .7), blob(1.15, 0, 12.4, 0, 1.04, .75)])
  if (kind === 5) return join([trunk(.12, .8), ...[[.9, 1.05], [.8, 1.75], [.67, 2.45], [.53, 3.1], [.38, 3.75], [.22, 4.4]].map(([r, y], i) => blob(r, 0, y, 0, .88 + i * .04, .9))])
  if (kind === 7) return join(detail // 메타세쿼이아: 곧은 줄기에 아래가 넓은 뾰족한 원뿔
    ? [bent(.17, 12, .03), ...[3.4, 4.2, 5.1, 6, 7, 8].flatMap((h, i) => [limb(0, h, 0, 1.9 - i * .22, 1.2, i * 2.4), limb(0, h + .3, 0, 1.8 - i * .22, 1.15, i * 2.4 + 2.7)]), ...[0, 1, 2].map(i => blob(.98, Math.cos(i * 2.1) * .72, 4.7 + i * .25, Math.sin(i * 2.1) * .72, .84, .95)), ...[0, 1, 2].map(i => blob(.95, Math.cos(i * 2.1 + 1) * .62, 6 + i * .25, Math.sin(i * 2.1 + 1) * .62, .9, 1.05)), ...[0, 1].map(i => blob(.95, Math.cos(i * 3.1) * .5, 7.2 + i * .4, Math.sin(i * 3.1) * .5, .96, 1.05)), blob(1, 0, 8.7, 0, 1, 1.15), blob(.76, 0, 9.9, 0, 1.03, 1.3), blob(.52, 0, 11, 0, 1.07, 1.5), blob(.28, 0, 12, 0, 1.1, 1.8)]
    : [mark(new THREE.CylinderGeometry(.08, .17, 6, 4, 1, true).translate(0, 3, 0), 0, 1), blob(1.5, 0, 5.1, 0, .84), blob(1.35, 0, 6.5, 0, .9), blob(1.15, 0, 8.2, 0, .97, 1.1), blob(.75, 0, 10, 0, 1.03, 1.3), blob(.4, 0, 11.6, 0, 1.08, 1.6)])
  if (kind === 6) return join([...(detail ? [bent(.19, 4, .26, 2, .3), limb(.23, 1.7, .12, 2.2, 1, 0), limb(.24, 1.9, .11, 2.1, .95, 2.1), limb(.25, 2.1, .09, 2, .9, 4.2)] : [mark(new THREE.CylinderGeometry(.12, .2, 3.4, 3, 1, true).translate(.12, 1.7, 0), 0, 2)]), blob(1.6, 0, 3.6, 0, 1, .42), blob(1.45, 2, 2.9, .3, .92, .36), blob(1.35, -1.2, 3, 1.7, .9, .38), blob(1.35, -1, 2.8, -1.8, .9, .38), blob(1, .9, 4.2, -.4, 1.05, .45)])
  if (kind === 3) { // 소나무: 붉은 줄기, 위쪽에 모인 잎
    if (detail) return join([bent(.15, 7.9, .3, 1, .35), ...crown(13, 3.9, 8.5, [1.15, .8], .3, f => 2.1 * (1 - f * f * .85), .045)])
    return join([mark(new THREE.CylinderGeometry(.1, .17, 5.4, 3, 1, true).translate(0, 2.7, 0), 0, 2), blob(2.1, .2, 7.2, 0, 1, .6), blob(1.7, -.4, 5.5, .3, .85, .5)])
  }
  // 가늘고 성긴 길가 나무
  if (name === 18) return join(detail // 자작나무: 희고 가는 줄기, 위로 좁고 성긴 잎
    ? [bent(.1, 9, .16, 4, .3), ...[3.4, 4.3, 5.2, 6.2, 7.1].flatMap((h, i) => [limb(0, h, 0, 1.4 - i * .16, .75, i * 2.4, .035), limb(0, h + .4, 0, 1.3 - i * .16, .7, i * 2.4 + 2.8, .035)]), blob(.85, .6, 3.7, .3, .86, .9), blob(.8, -.6, 4.2, -.4, .9, .95), blob(.95, .1, 5.1, .4, .95, 1), blob(.85, .5, 6, -.4, .98, 1), blob(.8, -.4, 6.8, .2, 1.02, 1.05), blob(.65, .1, 7.9, 0, 1.06, 1.15), blob(.4, 0, 8.9, 0, 1.1, 1.3)]
    : [mark(new THREE.CylinderGeometry(.06, .1, 5, 4, 1, true).translate(0, 2.5, 0), 0, 4), blob(1.2, 0, 4.4, 0, .92, 1), blob(1.1, 0, 6.2, 0, .99, 1.1), blob(.7, 0, 8, 0, 1.06, 1.3)])
  if (kind === 8) return join(detail ? [trunk(.13, 5.6), ...twigs, limb(0, 3.9, 0, 1.5, .5, 1), limb(0, 4.3, 0, 1.4, .5, 3.4), blob(1.15, .3, 4, .2, .9, .9), blob(1.05, -.6, 4.9, -.4, .95, .9), blob(1, .6, 5.6, -.3, 1, .95), blob(.8, -.1, 6.7, .2, 1.05, 1.1), blob(.75, -.8, 3.6, .7, .88, .8), blob(.7, .9, 4.6, .8, .95, .8)] : [trunk(.15, 4), blob(1.15, 0, 4.4, 0, .95, 1.2), blob(.8, .1, 6.1, 0, 1.03, 1.3)])
  // 대왕참나무: 곧은 줄기에 옆으로 뻗은 가지가 층층이, 위로 갈수록 좁다
  if (kind === 12) { const tiers = [[1.45, 2.3], [1.5, 2.95], [1.32, 3.6], [1.12, 4.25], [.92, 4.9], [.7, 5.5], [.48, 6.1], [.3, 6.6]] // 대왕참나무: 납작한 가지가 층층이, 사이가 비친다
    return join(detail ? [trunk(.1, 6.9), ...tiers.slice(0, 7).flatMap(([r, y], i) => [0, 1, 2, 3].map(j => limb(0, y - .1, 0, r * .9, 1.42, i * .9 + j * 1.571, .035))), ...tiers.flatMap(([r, y], i) => i > 5 ? [blob(r * 1.1, 0, y + .1, 0, 1.06, .9)] : [0, 1, 2, 3].map(j => { const a = i * .9 + j * 1.571; return blob(r * .52, Math.cos(a) * r * .66, y + (j % 2) * .16, -Math.sin(a) * r * .66, .9 + i * .03, .34) }))] : [trunk(.12, 4), blob(1.4, 0, 2.9, 0, .92, .7), blob(1.15, 0, 4.2, 0, .98, .8), blob(.75, 0, 5.7, 0, 1.04, 1.2)]) }
  if (kind === 9) return join(detail ? [bent(.15, 10, .14, 1, .2), ...crown(17, 2.9, 10.1, [.84, .46], 1.05, f => 1.25 * (1 - f) ** .8 + .1, .05)] : [trunk(.18, 4), blob(1.6, 0, 4.4, 0, .9, 1.05), blob(1.25, .1, 6.7, 0, 1, 1.25), blob(.7, 0, 9, 0, 1.06, 1.6)])
  if (kind === 2) return join(detail ? [bent(.19, 7.4, .1, 1, .25), ...crown(17, 2.9, 8.2, [1.16, .7], .95, f => 2.1 * (1 - f) ** .7 + .1, .07)] : [trunk(.22, 3), blob(2, 0, 4.4, 0, .9, 1.1), blob(1.4, .1, 6.7, 0, 1.03, 1.3)])
  if (kind === 1) return join(detail // 벚나무: 낮게 갈라져 옆으로 벌어진다
    ? [bent(.17, 2.3, .16), ...fork(1.8, 3.3, .72, .1, 5), ...crown(17, 3.7, 6.5, [.98, 1.05], .5, f => 3 * Math.sqrt(1 - f * f * .9))]
    : [mark(new THREE.CylinderGeometry(.1, .17, 3.2, 4, 1, true).translate(0, 1.6, 0), 0, 1), blob(2.5, 0, 5.2, 0, 1, .72), blob(1.8, 1.7, 4.7, .8, .92, .66), blob(1.8, -1.6, 4.6, -.9, .88, .66)])
  return join(detail
    ? [bent(plane ? .23 : .15, 5.2, .22, bark), ...fork(2.6, 2.9, .6, plane ? .1 : .07, 5), ...crown(16, 3.7, 8, [1.08, .95], .72, f => 2.45 * Math.sqrt(1 - (f - .25) ** 2 * 1.5))]
    : [mark(new THREE.CylinderGeometry(plane ? .15 : .1, plane ? .26 : .18, 3.4, 3, 1, true).translate(0, 1.7, 0), 0, bark), blob(2.15, 0, 5.3, 0, .98, 1), blob(1.6, 1.3, 4.6, .7, .9, .85), blob(1.55, -.7, 6.6, -.7, 1.05, .95)])
}
/** 동그랗게 다듬은 떨기를 한 묶음으로. [x, y, z, 반지름] */
export function clippedGlobes(spots: [number, number, number, number][]) {
  const mesh = new THREE.InstancedMesh(shape(4, true, false, 1.5, true), leaves(), spots.length), color = new THREE.Color()
  spots.forEach(([x, y, z, r], i) => { mesh.setMatrixAt(i, new THREE.Matrix4().makeRotationY(i * 2.4).scale(new THREE.Vector3(r, r, r)).setPosition(x, y, z)); mesh.setColorAt(i, color.setHSL(.262 + i % 3 * .01, .4, .235 + i * .618 % 1 * .04)) })
  mesh.customDepthMaterial = shadow(EVER); mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); return mesh
}
/** 먼 나무의 잎 다발: 오려 낼 것 없이 가장자리가 고르지 않은 판. 모서리가 넷이나 다섯 */
function jagged(random: () => number, corners: number) {
  const from = random() * 6.283; return Array.from({ length: corners }, (_, i): [number, number] => { const a = from + (i + (random() - .5) * .6) * 6.283 / corners, d = i % 2 ? (corners > 4 ? .66 : .84) + random() * .2 : .9 + random() * .22; return [Math.cos(a) * d, Math.sin(a) * d] })
}
/** 칸마다 잎이 있는 데까지만 두른 테두리. 빈 구석을 칠하지 않는다. 첫째는 작게 보이는 나무에 쓰는 네모, 둘째는 모서리까지 친 것 */
let rims: [number, number][][][] | null = null
function hulls() {
  if (rims) return rims; const { data } = sprig().image as { data: Uint8Array }, N = 256
  return rims = [2, 1].map(step => Array.from({ length: 8 }, (_, cell) => {
    const ways = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]), far = ways.map(() => 0)
    for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) if (data[((Math.floor(cell / 4) * N + y) * N * 4 + cell % 4 * N + x) * 4 + 3] > 90) ways.forEach(([a, b], i) => { far[i] = Math.max(far[i], (x / 128 - 1) * a - (y / 128 - 1) * b) })
    let ring: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    ways.forEach(([a, b], i) => { if (i % step) return; const edge = far[i] + .03, side = ([x, y]: [number, number]) => x * a + y * b - edge; ring = ring.flatMap((p, j) => { const q = ring[(j + 1) % ring.length], u = side(p), v = side(q), cut: [number, number] = [p[0] + (q[0] - p[0]) * u / (u - v), p[1] + (q[1] - p[1]) * u / (u - v)]; return [...(u <= 0 ? [p] : []), ...(u < 0 && v > 0 || u > 0 && v < 0 ? [cut] : [])] }) })
    return ring
  }))
}
/** 잎 다발 그림 여덟 칸. 위쪽 잎일수록 밝다 */
let spray: THREE.DataTexture | null = null
function sprig() {
  if (spray) return spray; const N = 256, paper = document.createElement('canvas'); paper.width = N * 4; paper.height = N * 2; const c = paper.getContext('2d', SOFT)!; let seed = 11; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  /** 먼저 그린 잎은 어둡게 깔고 나중 잎을 밝게 얹어, 잎 사이 그늘이 보이게 한다 */
  let over = .5
  const gray = (y: number, lift = 0) => { const v = Math.max(34, Math.min(255, Math.round(186 - y * .2 + (over - .55) * 130 + (random() - .5) * 74 + lift))); return `rgb(${v},${v},${Math.round(v * .94)})` }
  const inside = (x: number, y: number, r: number) => Math.hypot(x - 128, y - 128) < 126 - r
  const cell = (i: number, draw: () => void) => { c.save(); c.beginPath(); c.rect(i % 4 * N, Math.floor(i / 4) * N, N, N); c.clip(); c.translate(i % 4 * N, Math.floor(i / 4) * N); c.lineCap = 'round'; draw(); c.restore() }
  /** 가운데에서 뻗은 잔가지를 따라 점을 놓는다. 먼 끝부터 그려 안쪽이 위에 오지 않게 섞는다 */
  const along = (twigs: number, gap: number, put: (x: number, y: number, turn: number, f: number) => void, rise = 0) => {
    const spots: [number, number, number, number][] = []
    for (let i = 0; i < twigs; i++) { let turn = i / twigs * 6.283 + random() * .7, x = 128 + (random() - .5) * 50, y = 132 + (random() - .5) * 50; const len = 48 + random() * 76, bend = (random() - .5) * .02
      c.strokeStyle = '#6b6459'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y)
      for (let d = 0; d < len; d += gap) { turn += bend * gap - Math.cos(turn) * rise * gap * Math.sign(Math.cos(turn) || 1) * (Math.sin(turn) < 0 ? 1 : -1) * .01; x += Math.cos(turn) * gap; y += Math.sin(turn) * gap; c.lineTo(x, y); if (inside(x, y, 14)) spots.push([x, y, turn, d / len]) } c.stroke() }
    spots.sort(() => random() - .5).sort((a, b) => (b[1] - a[1]) * .2 + (random() - .5) * 160); spots.forEach((s, i) => { over = i / spots.length; put(...s) }); over = .5
  }
  const leaf = (x: number, y: number, turn: number, len: number, wide: number, tone: string) => { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = tone; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * .4, -wide, len, 0); c.quadraticCurveTo(len * .4, wide, 0, 0); c.fill(); c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = .8; c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.stroke(); c.restore() }
  // 넓은 잎: 잔가지 양옆으로 어긋나게
  cell(0, () => along(17, 5.4, (x, y, turn) => { for (const side of [-1, 1]) leaf(x, y, turn + side * (.6 + random() * .6), 11.5 + random() * 6, 4.4 + random() * 1.5, gray(y)) }))
  // 갈라진 잎: 버즘나무, 단풍나무, 대왕참나무
  cell(1, () => along(15, 11, (x, y, turn) => { const r = 11 + random() * 6, t = turn + (random() - .5) * 2.2; c.fillStyle = gray(y); c.beginPath(); for (let j = 0; j <= 10; j++) { const a = t - 2.4 + j * .48, d = j % 2 ? r * (1 - Math.abs(j - 5) * .06) : r * .52; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) } c.closePath(); c.fill() }))
  // 솔잎: 가지 끝마다 부챗살로 뻗은 바늘
  cell(2, () => { const tufts: [number, number, number][] = []
    for (let i = 0; i < 19; i++) { const turn = i / 19 * 6.283 + random() * .5, long = 40 + random() * 62; for (let d = 14; d < long; d += 15) { const x = 128 + Math.cos(turn) * d * 1.08, y = 146 + Math.sin(turn) * d * .92 - d * .14; c.strokeStyle = '#4d463c'; c.lineWidth = 2; c.beginPath(); c.moveTo(128, 146); c.lineTo(x, y); c.stroke(); tufts.push([x, y, turn]) } }
    tufts.sort((a, b) => (b[1] - a[1]) * .4 + (random() - .5) * 90); tufts.forEach(([x, y, turn], i) => { over = i / tufts.length; const up = Math.atan2(Math.sin(turn) - 1.1, Math.cos(turn)); for (let j = 0; j < 20; j++) { const t = up + (random() - .5) * 3.4, len = 15 + random() * 21; if (!inside(x, y, len)) continue; c.strokeStyle = gray(y); c.lineWidth = 1.15 + random() * .6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(t) * len, y + Math.sin(t) * len); c.stroke() } }); over = .5 })
  // 잔잎: 깎은 산울타리와 떨기나무
  cell(3, () => { for (let i = 0; i < 900; i++) { const a = random() * 6.283, d = Math.sqrt(random()) * (92 + 20 * Math.sin(a * 5) + 10 * Math.sin(a * 9 + 1)), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; if (inside(x, y, 14)) leaf(x, y, random() * 6.283, 11 + random() * 5, 4.6 + random() * 1.6, gray(y, i / 900 * 60 - 40)) } })
  // 은행잎: 짧은 가지마다 모여 달린 부채
  cell(4, () => along(24, 7, (x, y, turn) => { for (let j = 0; j < 3; j++) { const t = turn + (random() - .5) * 3, r = 5.5 + random() * 3, a = x + Math.cos(t) * 4, b = y + Math.sin(t) * 4; if (!inside(a, b, r)) continue; c.fillStyle = gray(y); c.beginPath(); c.moveTo(a, b); c.arc(a, b, r, t - .85, t - .06); c.lineTo(a + Math.cos(t) * r * .7, b + Math.sin(t) * r * .7); c.arc(a, b, r, t + .06, t + .85); c.fill() } }))
  // 깃꼴 잎: 메타세쿼이아. 늘어진 잔가지 양옆의 가는 잎
  cell(5, () => { for (let i = 0; i < 40; i++) { const a = random() * 6.283, d = Math.sqrt(random()) * 74; let x = 128 + Math.cos(a) * d, y = 108 + Math.sin(a) * d * .9, turn = Math.PI / 2 + (x - 128) * -.012 + (random() - .5) * .9; const len = 48 + random() * 26, lift = i - 20; for (let e = 0; e < len; e += 3) { x += Math.cos(turn) * 3; y += Math.sin(turn) * 3; const w = 11 * Math.sin(Math.min(1, e / len + .12) * Math.PI) + 2; if (!inside(x, y, w)) break; c.strokeStyle = gray(y, lift); c.lineWidth = 1.7; for (const side of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(turn + side * 1.05) * w, y + Math.sin(turn + side * 1.05) * w); c.stroke() } } } })
  // 향나무: 위로 타오르는 듯한 비늘잎 다발
  cell(6, () => { for (let i = 0; i < 230; i++) { const a = random() * 6.283, d = Math.sqrt(random()) * 100, x = 128 + Math.cos(a) * d, y = 140 + Math.sin(a) * d * .92, turn = -Math.PI / 2 + (x - 128) * .006 + (random() - .5) * .9; for (let j = 0; j < 9; j++) { const len = 9 + random() * 13, t = turn + (random() - .5) * 1.1, m = x + (random() - .5) * 12, n = y + (random() - .5) * 10; if (!inside(m, n, len)) continue; c.strokeStyle = gray(n, i * .2 - 30); c.lineWidth = 2.2 + random() * 1.4; c.beginPath(); c.moveTo(m, n); c.lineTo(m + Math.cos(t) * len, n + Math.sin(t) * len); c.stroke() } } })
  // 겨울 잔가지
  cell(7, () => { const grow = (x: number, y: number, turn: number, len: number, w: number, left: number) => { if (!left) return; const a = x + Math.cos(turn) * len, b = y + Math.sin(turn) * len; if (!inside(a, b, 2)) return; c.strokeStyle = gray(y, 70); c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + a) / 2 + (random() - .5) * 7, (y + b) / 2 + (random() - .5) * 7, a, b); c.stroke(); const thin = Math.max(1.3, w * .7); grow(a, b, turn + (random() - .5) * .5, len * (.72 + random() * .2), thin, left - 1); grow(a, b, turn + (random() < .5 ? -1 : 1) * (.45 + random() * .5), len * (.55 + random() * .35), thin, left - 1); if (random() < .45) grow(a, b, turn + (random() - .5) * 1.9, len * .6, 1.3, Math.min(3, left - 1)) }; for (const [turn, len] of [[-2.4, 34], [-1.95, 44], [-1.57, 50], [-1.2, 45], [-.75, 35]]) grow(128, 238, turn, len, 2.4, 6) })
  // 빈 곳도 잎 빛깔로 채워 두어야 흐려질 때 잎 가장자리에 검거나 흰 테가 안 생긴다
  const { data } = c.getImageData(0, 0, N * 4, N * 2), pixels = new Uint8Array(data.buffer); for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] < 128) pixels[i] = pixels[i + 1] = pixels[i + 2] = 180 - (Math.floor(i / N / 16) % N) * .38
  spray = new THREE.DataTexture(pixels, N * 4, N * 2); spray.flipY = true; spray.generateMipmaps = true; spray.minFilter = THREE.LinearMipmapLinearFilter; spray.magFilter = THREE.LinearFilter; spray.colorSpace = THREE.SRGBColorSpace; spray.needsUpdate = true; return spray
}
/** 잎 다발 판을 보는 쪽으로 돌려세운다. 해가 볼 때는 해 쪽으로 세우고 조금 뒤로 물려 제 그림자에 얼룩지지 않게 한다. 눈앞에 닿는 다발과 속은 작게 접는다 */
const SPREAD = `vec4 spot=modelMatrix*vec4((instanceMatrix*vec4(transformed,1.)).xyz,1.);
if(leaf.x>1.5){bool flat_=projectionMatrix[3][3]>.5;vec3 eye=-(viewMatrix[3].xyz*mat3(viewMatrix)),toEye=flat_?vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):eye-spot.xyz;float away=length(toEye);toEye/=away;
vec3 side=normalize(cross(vec3(.001,1.,.002),toEye)),top=cross(toEye,side);float wide=length(instanceMatrix[0].xyz)*(flat_?1.:smoothstep(.25,1.3,away))*(vLeaf.x>8.5&&fract(leaf.x)>.1?0.:1.);spot.xyz+=(side*card.x+top*card.y)*wide-(flat_?toEye*length(card)*wide*.75:vec3(0.));}
else if(leaf.x>.5&&projectionMatrix[3][3]<.5){vec3 eye=-(viewMatrix[3].xyz*mat3(viewMatrix));spot.xyz=mix(instanceMatrix[3].xyz,spot.xyz,smoothstep(.7,2.2,distance(eye,spot.xyz)));}
vec4 mvPosition=viewMatrix*spot;gl_Position=projectionMatrix*mvPosition;`
/** 그림 칸에서 잎을 오려 낸다. 멀어서 흐려진 그림은 문턱을 낮춰 성글어지지 않게 하고, 겨울 잔가지는 흩뿌려 비치게 한다 */
const CUT = `float kind=floor(vLeaf.x+.5)-2.;vec2 cell=(vec2(mod(kind,4.),1.-floor(kind/4.))+clamp(vMapUv,.004,.996))/vec2(4.,2.);vec2 step_=fwidth(vMapUv)*256.;vec4 cutout=texture2D(map,cell);
float blur=clamp(log2(max(step_.x,step_.y))/4.,0.,1.),sift=fract(sin(dot(floor(vMapUv*72.),vec2(12.9898,78.233)))*43758.5453);
if(kind>-.5&&cutout.a<(kind>6.5?mix(.4,.2,min(blur*2.5,1.))+sift*.45*smoothstep(.45,.8,blur):mix(.42,.27,blur)))discard;`
/** 오려 내지 않는 먼 잎. 그림에서는 얼룩만 가져온다. 버리는 점이 없어 뒤에 가린 잎을 그래픽 장치가 미리 건너뛴다 */
const WHOLE = 'float kind=floor(vLeaf.x+.5)-2.;vec4 cutout=texture2D(map,(vec2(mod(kind,4.),1.-floor(kind/4.))+clamp(vMapUv,.004,.996))/vec2(4.,2.));'
/** 아주 거친 겉이라 반짝임을 따로 셈하지 않는다: 해, 하늘빛, 보조 빛에 겉빛을 곱하고 반짝임은 조금 더하는 것으로 어림한다. 잎은 빛이 비쳐 그늘 쪽도 노란 초록으로 밝다 */
const LIGHT = `vec3 around=vec3(0.),direct=vec3(0.);
#ifdef USE_ENVMAP
around+=getIBLIrradiance(normal);
#endif
#if NUM_HEMI_LIGHTS>0
around+=getHemisphereLightIrradiance(hemisphereLights[0],normal);
#endif
around+=ambientLightColor;
#if NUM_DIR_LIGHTS>0
float lit=saturate(dot(normal,directionalLights[0].direction));
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
if(receiveShadow&&lit>0.)lit*=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
#endif
vec3 toSun=directionalLights[0].direction;if(vLeaf.x>.5)lit+=pow(saturate(dot(-normalize(vViewPosition),toSun)),4.)*.34*saturate(.6+dot(normal,toSun)); // 해를 마주 보면 잎이 비쳐 빛난다
direct=directionalLights[0].color*lit;
#endif
float white=0.;if(thin>.5){float up=dot(normal,viewMatrix[1].xyz),bump=vLeaf.x>1.5?cutout.r-.55:tn(vP*7.)-.5; // 눈이 위쪽에 앉는다
float s=vLeaf.x>8.5?.3+.45*smoothstep(-.5,.6,up):smoothstep(.28,.85,up+bump*.8);white=s*(vLeaf.x>.5?.88:.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.74,.8),white);}
vec3 through=vec3(1.),warm=vec3(1.);if(vLeaf.x>.5){float green=smoothstep(1.,1.25,vColor.g/max(vColor.r,vColor.b));through=mix(1.05+vColor*1.5,vec3(1.3,1.45,1.),green*(1.-white));warm=mix(warm,vec3(1.02,1.08,.88),green*(1.-white));through=mix(through,vec3(1.),white);}
reflectedLight.indirectDiffuse=RECIPROCAL_PI*around*(diffuseColor.rgb*through+.018)+vNight*(diffuseColor.rgb+.02);reflectedLight.directDiffuse=RECIPROCAL_PI*direct*(diffuseColor.rgb*warm+.015);`
const HEAD = '#include <common>\nattribute vec2 leaf;attribute vec2 card;uniform float thin;varying vec2 vLeaf;varying vec3 vP;'
/** 밤에 나무를 비추는 길가 등: 땅에 번진 등불 그림을 잎이 선 자리에서 읽는다. 높이 올라가면 약해진다 */
export interface Lamps { map: THREE.Texture; box: THREE.Vector3; level: { value: number } }
const LANTERN = '\nvNight=vec3(0.);if(kLit>0.)vNight=texture2D(kGlow,(spot.xz-kBox.xy)/kBox.z).rgb*vec3(1.,.74,.44)*kLit*smoothstep(8.5,2.5,spot.y-instanceMatrix[3].y);'
/** 그림자. 겨울에는 잔가지만 남는다 */
export function shadow(thin: { value: number }, solid = false) {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: sprig() })
  material.onBeforeCompile = shader => {
    shader.uniforms.thin = thin
    shader.vertexShader = shader.vertexShader.replace('#include <common>', HEAD).replace('#include <project_vertex>', `vLeaf=leaf;if(leaf.x>1.5&&thin>.5)vLeaf.x=9.;\n${SPREAD}if(instanceMatrix[0][3]<0.)gl_Position=vec4(2.,2.,2.,1.);`) // 사라지는 모양은 그림자를 만들지 않는다
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLeaf;').replace('#include <map_fragment>', solid ? '' : CUT)
  }
  material.customProgramCacheKey = () => solid ? 'shade-solid' : 'shade'; return material
}
/** 잎: 그림을 오려 쓰고 나무마다 얼룩을 준다. 잎이 지는 나무는 겨울에 잔가지 그림으로, 벚꽃은 잔잎 그림으로 바꾼다 */
export function leaves(tier: 'near' | 'mid' | 'far' = 'near', thin = { value: 0 }, lamps?: Lamps) {
  const material = new THREE.MeshStandardMaterial({ roughness: 1, map: sprig(), shadowSide: THREE.FrontSide }); material.userData.thin = thin // 잎 다발은 해를 마주 보게 서므로 앞면으로 그림자를 만든다. 정하지 않으면 뒷면만 써서 줄기 그림자만 남는다
  const hash = 'float th(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float tn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(th(i),th(i+vec3(1,0,0)),f.x),mix(th(i+vec3(0,1,0)),th(i+vec3(1,1,0)),f.x),f.y),mix(mix(th(i+vec3(0,0,1)),th(i+vec3(1,0,1)),f.x),mix(th(i+vec3(0,1,1)),th(i+vec3(1,1,1)),f.x),f.y),f.z);}'
  material.onBeforeCompile = shader => {
    shader.uniforms.thin = thin; shader.uniforms.kNow = CLOCK; Object.assign(shader.uniforms, { kGlow: { value: lamps?.map ?? null }, kBox: { value: lamps?.box ?? new THREE.Vector3(0, 0, 1) }, kLit: lamps?.level ?? { value: 0 } })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', HEAD + '\nuniform sampler2D kGlow;uniform vec3 kBox;uniform float kLit,kNow;varying float vFade;varying vec3 vNight;' + hash)
      .replace('#include <color_vertex>', '#include <color_vertex>\nvP=position+vec3(instanceMatrix[3].xz*.37,0.);vLeaf=leaf;if(leaf.x>1.5){if(thin>.5&&vColor.g<max(vColor.r,vColor.b)*1.1)vLeaf.x=9.;else if(vColor.b>vColor.g&&vColor.g>.5)vLeaf.x=5.;}\nvColor=mix(leaf.y>3.5?vec3(.74,.725,.68):leaf.y>2.5?vec3(.5,.45,.385):leaf.y>1.5?vec3(.15,.108,.082):vec3(.15,.124,.1),vColor*(vColor.b>vColor.g&&vColor.g>.5?mix(leaf.y,1.25,.65):leaf.y),min(leaf.x,1.));if(leaf.x>.5)vColor*=.78+tn(vP*1.3)*.44;')
      .replace('#include <project_vertex>', SPREAD + FADE + LANTERN).replace('#include <worldpos_vertex>', 'vec4 worldPosition=spot;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform float thin;varying vec2 vLeaf;varying vec3 vP;varying vec3 vNight;varying float vFade;${hash}`).replace('#include <map_fragment>', tier === 'far' ? WHOLE : SIFT + CUT)
      .replace('#include <color_fragment>', '#include <color_fragment>\nif(vLeaf.x<.5){float q=tn(vP*vec3(9.,4.5,9.));if(vLeaf.y>3.5)diffuseColor.rgb*=mix(.3,1.,smoothstep(.2,.36,tn(vP*vec3(3.,15.,3.))));else if(vLeaf.y>2.5)diffuseColor.rgb*=mix(vec3(.5,.52,.48),vec3(1.12),smoothstep(.34,.52,q));else diffuseColor.rgb*=.62+.5*tn(vP*vec3(22.,2.6,22.));}\nelse{if(kind>-.5)diffuseColor.rgb*=cutout.rgb*1.25;else{vec4 t=texture2D(map,(vec2(3.,1.)+.22+fract(vec2(vP.x+vP.z*.7,vP.y+vP.z*.3)*1.15)*.56)/vec2(4.,2.));diffuseColor.rgb*=mix(.35,1.15*t.r,t.a);}}')
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      // 잎은 빛이 비쳐 그늘 쪽도 노란 초록으로 밝다
      .replace('#include <lights_physical_fragment>', '').replace('#include <lights_fragment_begin>', '').replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', LIGHT)
    if (tier !== 'near') shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', '#undef SHADOWMAP_TYPE_PCF_SOFT\n#include <shadowmap_pars_fragment>')
  }
  material.customProgramCacheKey = () => `leaf-${tier}`; return material
}
