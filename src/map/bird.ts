import * as THREE from 'three'

/** 새 한 마리의 모양. 앉은 몸(position)과 나는 몸(air)을 같은 그물로 지어 셰이더가 둘 사이를 잇는다.
 *  날갯짓, 고개, 다리는 셰이더가 움직이므로 떼 하나가 한 번에 그려진다. 움직임은 birds.ts.
 *  단위는 미터. 앞은 +z, 발밑이 원점 */
type V = [number, number, number]
export type BirdKind = 'magpie' | 'pigeon'
/** 등뼈의 한 마디: 앞뒤, 높이, 반너비, 반높이 */
type Rib = [number, number, number, number]
interface Look {
  stand: Rib[]; fly: Rib[]
  /** 접은 날개의 앞 끝과 뒤 끝(앞뒤, 높이), 반높이 */ fold: [number, number, number, number, number]
  /** 편 날개: 손목과 손끝의 자리(옆, 앞뒤), 안쪽 깃과 바깥 깃의 길이 */ span: [number, number, number, number, number, number]
  /** 꼬리: 가운데 깃과 바깥 깃의 길이, 앉았을 때와 날 때 벌린 각(도), 깃의 반너비 */ tail: [number, number, number, number, number]
  hip: number; body: (rib: number, up: number, side: number) => string; feather: (part: 'cover' | 'inner' | 'outer' | 'tail', at: number, along: number, edge: number) => string; leg: string; eye: string; ball: number
}
const BLACK = '#0d0f13', WHITE = '#eef0ee', BLUE = '#173a5e', TEAL = '#14473f'
const LOOKS: Record<BirdKind, Look> = {
  // 까치: 45cm의 절반이 꼬리. 어깨와 배가 희고, 날면 날개 끝이 희게 펼쳐진다
  magpie: {
    stand: [[-.1, .13, .01, .009], [-.066, .142, .03, .028], [-.018, .158, .045, .045], [.03, .18, .046, .048], [.056, .212, .034, .034], [.072, .24, .0275, .0275], [.094, .246, .0195, .02], [.108, .245, .0095, .011], [.124, .243, .0065, .0075], [.146, .237, .0008, .001]],
    fly: [[-.115, .158, .01, .009], [-.078, .158, .03, .026], [-.026, .158, .045, .041], [.026, .16, .046, .043], [.062, .166, .033, .033], [.088, .172, .027, .027], [.11, .172, .0195, .02], [.124, .17, .0095, .011], [.14, .168, .0065, .0075], [.162, .163, .0008, .001]],
    fold: [.052, .187, -.125, .135, .031], span: [.118, .058, .172, .046, .112, .142], tail: [.245, .13, 2.2, 15, .0125], hip: .128, leg: '#17171a', eye: '#1a0f0a', ball: .0052,
    body: (rib, up) => rib > 7 ? '#141416' : rib < 2.85 + up * .3 && up < .1 && rib > .5 ? WHITE : BLACK,
    feather: (part, at, along, edge) => part === 'cover' ? at < .42 ? WHITE : BLACK : part === 'outer' ? along > .12 && along < .86 && Math.abs(edge) < .5 ? WHITE : '#10151d' : part === 'inner' ? BLUE : along > .8 ? '#241a3c' : TEAL,
  },
  // 집비둘기: 잿빛 몸에 목이 풀빛과 자줏빛, 날개에 검은 띠 둘, 다리는 붉다
  pigeon: {
    stand: [[-.1, .108, .016, .011], [-.07, .118, .036, .03], [-.02, .132, .054, .05], [.032, .152, .053, .053], [.064, .19, .034, .035], [.076, .23, .0225, .0235], [.093, .243, .0195, .02], [.107, .241, .0085, .009], [.118, .238, .0055, .006], [.129, .233, .0008, .001]],
    fly: [[-.115, .148, .016, .011], [-.082, .148, .036, .029], [-.028, .147, .054, .046], [.03, .149, .052, .047], [.07, .157, .033, .034], [.096, .166, .0225, .0235], [.114, .169, .0195, .02], [.127, .166, .0085, .009], [.138, .163, .0055, .006], [.149, .158, .0008, .001]],
    fold: [.052, .158, -.135, .104, .035], span: [.112, .062, .17, .056, .108, .17], tail: [.112, .108, 3, 20, .014], hip: .1, leg: '#b8433c', eye: '#c8541c', ball: .005,
    body: (rib, up) => rib > 7.15 ? '#3a3a3e' : rib > 6.75 ? '#d9d6d0' : rib > 4.9 ? '#59626f' : rib > 4.2 ? up > .2 ? '#4a6b66' : '#3f6b5e' : rib > 3.45 ? up > .3 ? '#6f7a86' : '#6b5a72' : rib < 1 && up > 0 ? '#c3c7cb' : up > 0 ? '#8f979f' : '#7d858e',
    feather: (part, _, along) => part === 'cover' ? along > .78 && along < .95 ? '#2a2c31' : '#a5acb3' : part === 'outer' ? along > .55 ? '#43484f' : '#7f868e' : part === 'inner' ? along > .62 && along < .85 ? '#26282d' : '#9ba2a9' : along > .72 && along < .92 ? '#26282d' : '#868d95',
  },
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** 마디 사이를 매끈하게 잇는다 */
function rib(all: Rib[], t: number): Rib {
  const n = all.length - 1, i = Math.min(n - 1, Math.floor(t)), f = t - i, p = [all[Math.max(0, i - 1)], all[i], all[i + 1], all[Math.min(n, i + 2)]]
  return [0, 1, 2, 3].map(k => { const [a, b, c, d] = p.map(q => q[k]); const v = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); return k > 1 ? Math.max(.0007, v) : v }) as Rib
}
const SIDES = 14, RINGS = 34, SEG = 4

/** move: 고개를 따라 움직이는 정도, 다리(왼 1, 오른 -1), 날개(0~1, 끝으로 갈수록 크게) */
export function birdShape(kind: BirdKind) {
  const look = LOOKS[kind], sit: number[] = [], air: number[] = [], tone: number[] = [], move: number[] = [], index: number[] = [], c = new THREE.Color()
  const put = (a: V, b: V, color: string, m: V = [0, 0, 0]) => { sit.push(...a); air.push(...b); c.set(color); tone.push(c.r, c.g, c.b); move.push(...m); return sit.length / 3 - 1 }
  const grid = (rows: number, cols: number, wrap: boolean, at: (i: number, j: number) => number, flip = false) => { const id = Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => at(i, j))); for (let i = 0; i + 1 < rows; i++) for (let j = 0; j < (wrap ? cols : cols - 1); j++) { const k = (j + 1) % cols, [p, q, r, s] = [id[i][j], id[i][k], id[i + 1][k], id[i + 1][j]]; if (flip) index.push(p, r, q, p, s, r); else index.push(p, q, r, p, r, s) } }
  const n = look.stand.length - 1, headed = (t: number) => Math.max(0, Math.min(1, (t - 3.4) / 1.5)), ring = (all: Rib[], t: number, a: number, grow = 0): V => { const [z, y, w, h] = rib(all, t), q = rib(all, Math.min(n, t + .05)), o = rib(all, Math.max(0, t - .05)), dz = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dz, dy) || 1, up = Math.sin(a) * (h + grow); return [Math.cos(a) * (w + grow), y + up * dz / d, z - up * dy / d] }
  // 몸통과 머리와 부리. 부리 쪽은 촘촘히
  const ts = Array.from({ length: RINGS }, (_, i) => n * i / (RINGS - 1))
  grid(RINGS, SIDES, true, (i, j) => { const a = j / SIDES * Math.PI * 2, t = ts[i]; return put(ring(look.stand, t, a), ring(look.fly, t, a), look.body(t, Math.sin(a), Math.cos(a)), [headed(t), 0, 0]) }, true)
  // 눈
  for (const s of [-1, 1]) { const mid = [look.stand, look.fly].map(all => ring(all, 5.75, s > 0 ? .32 : Math.PI - .32, -.0008)); grid(5, 8, true, (i, j) => { const e = i / 4 * Math.PI, a = j / 8 * Math.PI * 2, o: V = [Math.sin(e) * Math.cos(a) * look.ball * .6, Math.cos(e) * look.ball, Math.sin(e) * Math.sin(a) * look.ball]; return put(mid[0].map((v, k) => v + o[k]) as V, mid[1].map((v, k) => v + o[k]) as V, Math.abs(o[0]) > look.ball * .38 ? '#050505' : look.eye, [1, 0, 0]) }) }

  // 접은 날개는 몸 옆에 붙는다: 몸 겉에서 그 높이의 너비를 찾아 살짝 띄운다
  const skin = Array.from({ length: 41 }, (_, i) => Array.from({ length: 25 }, (_, j) => ring(look.stand, i / 40 * 5, -Math.PI / 2 + j / 24 * Math.PI))).flat()
  const hug = (z: number, y: number) => { let sum = 0, all = 0; for (const p of skin) { const d = (p[2] - z) ** 2 + (p[1] - y) ** 2, w = 1 / (d * d + 1e-12); sum += w; all += w * p[0] } return all / sum }
  const [z0, y0, z1, y1, tall] = look.fold, long = Math.hypot(z1 - z0, y1 - y0), ax = [(z1 - z0) / long, (y1 - y0) / long], half = (l: number) => tall * (l < .3 ? .62 + .38 * Math.sin(l / .3 * Math.PI / 2) : 1 - ((l - .3) / .7) ** 1.5 * .8)
  const tucked = (l: number, v: number, off: number, s: number): V => { const h = v * half(l), z = z0 + ax[0] * long * l - ax[1] * h * -1, y = y0 + ax[1] * long * l - ax[0] * h, behind = Math.max(0, l - .62); return [s * (Math.max(.012, hug(z, y)) * (1 - behind * .5) + .0035 + off), y, z] }
  const [wx, wz, hx, hz, inner, outer] = look.span, root: V = [.026, look.fly[3][1] + .018, .03], lead = (s: number): V => s < .6 ? [lerp(root[0], wx, s / .6), root[1] + .006 * Math.sin(s / .6 * Math.PI), lerp(root[2], wz, s / .6)] : [lerp(wx, hx, (s - .6) / .4), root[1], lerp(wz, hz, (s - .6) / .4)]
  const beat = (x: number) => Math.max(0, (x - root[0]) / (hx + outer - root[0]))
  for (const s of [-1, 1]) {
    // 깃: 안쪽 아홉, 바깥 열. 접으면 위에서 아래로 포개진다
    for (let i = 0; i < 19; i++) {
      const far = i > 8, j = far ? i - 9 : i, r = i / 18, from = lead(far ? .6 + j / 9 * .4 : (j + .4) / 9 * .6), turn = (far ? 14 + j * 7.2 : -5 + j * 2) * Math.PI / 180, size = far ? outer * (1 - .22 * ((j - 6) / 6) ** 2) : inner, w = far ? .0125 - j * .0003 : .0125, part = far ? 'outer' : 'inner'
      grid(SEG + 1, 3, false, (k, e) => { const t = k / SEG, side = e - 1, wide = w * [.75, 1, 1, .86, .3][k], d: V = [Math.sin(turn), 0, -Math.cos(turn)], x = from[0] + d[0] * size * t + Math.cos(turn) * side * wide, fly: V = [s * x, from[1] - .004 - i * .0005 - (far ? t * t * .006 : t * .004) + (side ? 0 : .0012), from[2] + d[2] * size * t + Math.sin(turn) * side * wide], l0 = .1 + .22 * r, l1 = .66 + .34 * r
        return put(tucked(lerp(l0, l1, t), Math.max(-1, Math.min(1, lerp(.62, -.72, r) * (1 - t * .35) + side * .3 * [.75, 1, 1, .86, .3][k])), (18 - i) * .00022, s), fly, look.feather(part, r, t, side), [0, 0, beat(x)]) }, s < 0)
    }
    // 덮깃: 위와 아래
    for (const top of [1, 0]) grid(11, 6, false, (i, j) => { const u = i / 10, v = j / 5, p = lead(u), deep = lerp(.07, .034, u) * v, turn = u < .6 ? u * .25 : .15 + (u - .6) * 2.2, x = p[0] + Math.sin(turn) * deep, fly: V = [s * x, p[1] + (top ? .0085 * Math.sin(Math.min(1, v * 1.5 + .12) * Math.PI) * (1.15 - u * .6) : -.0045 * Math.sin(v * Math.PI)) - v * .004, p[2] + (v ? 0 : .003) - Math.cos(turn) * deep]
      return put(tucked(lerp(0, .52, v) * (1 - u * .12) + .02, lerp(.95, -.95, u) * (.55 + .45 * Math.sqrt(Math.max(.05, v))), top ? .0052 * Math.sin(Math.min(1, v * 1.35 + .1) * Math.PI) + .0045 : .0002, s), fly, look.feather('cover', u, v, 0), [0, 0, beat(x)]) }, (s < 0) === Boolean(top))
  }
  // 꼬리 깃 열
  const [mid, edge, shut, wide, w] = look.tail
  for (let i = 0; i < 10; i++) { const o = i - 4.5, k = Math.abs(o) / 4.5, size = lerp(mid, edge, k ** 1.25), lay = (all: Rib[], fan: number, drop: number) => { const [z, y] = rib(all, .35), a = o / 4.5 * fan * Math.PI / 180; return (t: number, side: number, half: number): V => [Math.sin(a) * size * t + o * .0011 + Math.cos(a) * side * half, y + .003 - k * .004 - drop * size * t - Math.abs(o) * .0002, z - Math.cos(a) * size * t + Math.sin(a) * side * half] }, sat = lay(look.stand, shut, kind === 'magpie' ? .16 : .2), flown = lay(look.fly, wide, .02)
    grid(SEG + 1, 3, false, (r, e) => { const t = r / SEG, half = w * [.55, .9, 1, .95, .4][r]; return put(sat(t, e - 1, half), flown(t, e - 1, half), look.feather('tail', k, t, e - 1)) }) }
  // 다리: 허벅지 깃, 정강이, 발가락 넷
  for (const s of [-1, 1]) {
    const x = .02 * s, high = look.hip, tube = (a: V, b: V, r0: number, r1: number, color: string) => grid(2, 5, true, (i, j) => { const p = i ? b : a, r = i ? r1 : r0, q = j / 5 * Math.PI * 2, along = Math.abs(b[1] - a[1]) > Math.abs(b[2] - a[2]) + Math.abs(b[0] - a[0]), at: V = along ? [p[0] + Math.cos(q) * r, p[1], p[2] + Math.sin(q) * r] : [p[0] + Math.cos(q) * r * .8, p[1] + Math.sin(q) * r * .7, p[2]]; const f = 1 - at[1] / high; return put(at, [at[0] * .8, look.fly[2][1] - .036 + at[2] * .12, -.012 - f * .062 + at[2] * .3], color, [0, s, 0]) }, along(a, b))
    const along = (a: V, b: V) => b[1] > a[1]
    tube([x, high, -.004], [x, high * .52, -.014], .015, .0055, look.body(2, 1, 0)); tube([x, high * .56, -.014], [x, .006, .002], .0036, .0032, look.leg)
    for (const [dx, dz] of [[-.009, .027], [0, .033], [.009, .027], [0, -.02]]) tube([x, .005, .002], [x + dx, .003, .002 + dz], .0032, .0016, look.leg)
  }
  const g = new THREE.BufferGeometry(), normals = (at: number[]) => { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); t.setIndex(index); t.computeVertexNormals(); return t.getAttribute('normal').array as Float32Array }, small = (v: Float32Array) => new THREE.BufferAttribute(Int8Array.from(v, q => q * 127), 3, true)
  g.setAttribute('position', new THREE.Float32BufferAttribute(sit, 3)); g.setAttribute('normal', small(normals(sit))); g.setAttribute('air', new THREE.Float32BufferAttribute(air, 3)); g.setAttribute('airNormal', small(normals(air))); g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); g.setAttribute('move', new THREE.Float32BufferAttribute(move, 3)); g.setIndex(index); return g
}

/** act: 날개 폄 0~1, 날갯짓 각, 쪼기 0~1, 걸음 위상(0이면 섬). gaze: 고개 돌림, 고개 앞뒤 */
export function plumage(kind: BirdKind) {
  const look = LOOKS[kind], [nz, ny] = look.stand[4], hip = look.hip, sy = (look.fly[3][1] + .012).toFixed(4), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide })
  m.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 air,airNormal,move;attribute vec4 act;attribute vec2 gaze;
void tip(inout vec2 p,float a){float s=sin(a),c=cos(a);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
void bird(inout vec3 p,inout vec3 n){
 vec3 a=air,b=airNormal;float s=sign(a.x),f=act.y*(.62+.75*move.z)*step(.0001,move.z);
 a.xy-=vec2(s*.026,${sy});tip(a.xy,s*f);a.xy+=vec2(s*.026,${sy});tip(b.xy,s*f);
 if(move.y!=0.){float w=sin(act.w+(move.y>0.?0.:3.1416))*.55*step(.001,act.w);p.yz-=vec2(${hip.toFixed(3)},-.004);tip(p.yz,-w);p.yz+=vec2(${hip.toFixed(3)},-.004);}
 else{
  vec3 k=vec3(0.,${ny.toFixed(4)},${nz.toFixed(4)});p-=k;tip(p.yz,act.z*1.15*move.x);tip(n.yz,act.z*1.15*move.x);tip(p.zx,gaze.x*move.x);tip(n.zx,gaze.x*move.x);p+=k;p.z+=gaze.y*move.x;
  p.y-=${hip.toFixed(3)};tip(p.yz,act.z*.72);tip(n.yz,act.z*.72);p.y+=${hip.toFixed(3)};}
 p=mix(p,a,act.x);n=normalize(mix(n,b,act.x));}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal,birdAt=position;bird(birdAt,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=birdAt;')
  }
  return m
}
