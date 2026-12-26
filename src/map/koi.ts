import * as THREE from 'three'

/** 명지호수의 잉어. 연못 안을 저마다 돌아다니고, 물가에 사람이 서면 그쪽으로 모여든다.
 *  실제 연못에 몇 마리가 어떤 무늬로 있는지는 자료가 없어 수와 빛깔은 어림. 크기는 다 자란 비단잉어(30~48cm). */
export interface Pool { x0: number; x1: number; z0: number; z1: number; /** 물 높이 */ y: number }
interface Fish { x: number; z: number; /** 0이면 +z */ yaw: number; v: number; long: number; deep: number; swing: number; /** 다음에 마음을 바꿀 때까지(초) */ mood: number; turn: number; want: number; seed: number }
const NEAR = 5.5, SEEN = 80, turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** 한 연못의 움직임. 그림과 떼어 두어 시험할 수 있다 */
export class School {
  readonly fish: Fish[]
  constructor(readonly pool: Pool, count: number, private readonly random = Math.random) {
    const r = random; this.fish = Array.from({ length: count }, () => { const long = .3 + r() * .18; return { x: pool.x0 + .4 + r() * (pool.x1 - pool.x0 - .8), z: pool.z0 + .4 + r() * (pool.z1 - pool.z0 - .8), yaw: r() * 6.28, v: .15, long, deep: .07 + r() * .16, swing: r() * 6.28, mood: r() * 4, turn: 0, want: .15, seed: r() * 100 } })
  }
  /** guest: 물가에 선 사람 */
  step(dt: number, guest: { x: number; z: number } | null) {
    const { x0, x1, z0, z1 } = this.pool, near = guest && Math.hypot(guest.x - Math.max(x0, Math.min(x1, guest.x)), guest.z - Math.max(z0, Math.min(z1, guest.z))) < NEAR ? guest : null
    this.fish.forEach((f, i) => {
      if ((f.mood -= dt) < 0) { f.mood = 1.5 + this.random() * 4; f.turn = (this.random() - .5) * 1.1; f.want = this.random() < .18 ? .5 : .08 + this.random() * .2 }
      const m = f.long * .5 + .06; let ax = Math.sin(f.yaw + f.turn), az = Math.cos(f.yaw + f.turn), want = f.want, sharp = 1.1
      if (near) { // 사람 쪽 물가의 저마다 다른 자리로. 연못 턱에 가리지 않게 조금 안쪽
const inside = (v: number, low: number, high: number) => Math.max(low + Math.min(.95, (high - low) * .4), Math.min(high - Math.min(.95, (high - low) * .4), v)), gx = Math.max(x0 + m, Math.min(x1 - m, inside(near.x, x0, x1) + ((i * .618) % 1 - .5) * 1.8)), gz = Math.max(z0 + m, Math.min(z1 - m, inside(near.z, z0, z1) + ((i * .382 + .3) % 1 - .5) * 1.1)), dx = gx - f.x, dz = gz - f.z, d = Math.hypot(dx, dz)
        if (d > .16) { ax = dx / d; az = dz / d; want = Math.min(.55, .12 + d * .4) } else { ax = near.x - f.x; az = near.z - f.z; const k = Math.hypot(ax, az) || 1; ax /= k; az /= k; want = .035 } sharp = 2.4
      }
      for (const o of this.fish) { if (o === f) continue; const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz) || .01, room = (f.long + o.long) * .5; if (d < room) { const k = (room - d) / room * 1.6; ax += dx / d * k; az += dz / d * k } }
      // 벽에 가까우면 안쪽으로 돌린다
      const wall = (gap: number) => Math.max(0, 1 - gap / .55) ** 1.5 * 2.4, look = near ? .25 : 1; ax += (wall(f.x - x0 - m) - wall(x1 - m - f.x)) * look; az += (wall(f.z - z0 - m) - wall(z1 - m - f.z)) * look
      const off = turn(f.yaw, Math.atan2(ax, az)), most = sharp * dt * (1 + f.v * 2); f.yaw += Math.max(-most, Math.min(most, off * dt * 3)); f.v += (want * (Math.abs(off) > 1.6 ? .5 : 1) - f.v) * Math.min(1, dt * 1.8)
      f.x = Math.max(x0 + m, Math.min(x1 - m, f.x + Math.sin(f.yaw) * f.v * dt)); f.z = Math.max(z0 + m, Math.min(z1 - m, f.z + Math.cos(f.yaw) * f.v * dt)); f.swing += dt * (2.2 + f.v * 19)
    })
    return Boolean(near)
  }
}

/** 길이 1인 잉어. 머리가 +z */
function carp() {
  const at: number[] = [], index: number[] = [], rings = 13, sides = 10
  // 몸: 머리 쪽이 둥글고 꼬리로 갈수록 가늘다
  for (let i = 0; i <= rings; i++) { const t = i / rings, w = .118 * Math.sin(Math.min(1, t * 2.6 + .03) * Math.PI / 2) * (1 - Math.max(0, t - .3) ** 1.35 * 1.25), z = .5 - t * .8; for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2; at.push(Math.cos(a) * w, Math.sin(a) * w * 1.12, z) } }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; index.push(a, b, a + sides, b, b + sides, a + sides) }
  const fin = (...p: number[][]) => { const n = at.length / 3; p.forEach(q => at.push(...q)); for (let i = 2; i < p.length; i++) index.push(n, n + i - 1, n + i) }
  // 위에서 보이는 지느러미: 가슴 둘, 배 둘, 등, 비스듬히 누운 꼬리
  for (const s of [-1, 1]) { fin([s * .085, -.02, .25], [s * .16, -.03, .235], [s * .215, -.04, .18], [s * .225, -.045, .12], [s * .19, -.04, .1], [s * .09, -.02, .18]); fin([s * .07, -.05, -.02], [s * .13, -.06, -.06], [s * .14, -.06, -.11], [s * .07, -.05, -.08]); fin([0, .01, -.27], [s * .035, .05, -.4], [s * .1, .06, -.53], [s * .015, .02, -.42]); fin([0, .01, -.27], [s * .03, -.03, -.4], [s * .07, -.05, -.5], [0, 0, -.42]) }
  fin([0, .12, .14], [.012, .19, .08], [.014, .15, -.16], [0, .07, -.18])
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); return g
}

export class Koi {
  readonly group = new THREE.Group()
  private readonly schools: School[]; private readonly mesh: THREE.InstancedMesh; private readonly swing: THREE.InstancedBufferAttribute; private readonly ball = new THREE.Sphere(); private readonly dummy = new THREE.Object3D(); private woke = false
  constructor(pools: Pool[]) {
    this.schools = pools.map(p => new School(p, Math.round((p.x1 - p.x0) * (p.z1 - p.z0) * .85))); const all = this.schools.flatMap(s => s.fish), g = carp()
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(all.map(f => f.seed)), 1)); g.setAttribute('swing', this.swing = new THREE.InstancedBufferAttribute(new Float32Array(all.length), 1)); this.swing.setUsage(THREE.DynamicDrawUsage)
    const skin = new THREE.MeshStandardMaterial({ roughness: .45, side: THREE.DoubleSide })
    skin.onBeforeCompile = shader => { // 헤엄치는 몸짓과 무늬는 셰이더에서. 무늬: 붉은 얼룩, 주황, 검은 점이 든 것, 잿빛 잉어
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float seed,swing;varying vec3 vFish;varying float vSeed;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFish=position;vSeed=seed;float back=.5-position.z;transformed.x+=sin(swing-back*4.6)*(.012+.085*back*back);')
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vFish;varying float vSeed;float kh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float kn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kh(i),kh(i+vec2(1,0)),f.x),mix(kh(i+vec2(0,1)),kh(i+vec2(1,1)),f.x),f.y);}`).replace('#include <color_fragment>', `#include <color_fragment>
float kind=fract(vSeed*7.13),spot=kn(vec2(vFish.x*5.+vSeed,vFish.z*6.5+vSeed*3.)),dark=kn(vec2(vFish.x*11.+vSeed*2.,vFish.z*12.+vSeed));vec3 white=vec3(.93,.9,.83),red=vec3(.8,.13,.03),orange=vec3(.9,.36,.04);
vec3 koi=kind<.45?mix(white,red,smoothstep(.46,.54,spot)):kind<.72?mix(orange,orange*.8,spot):kind<.88?mix(mix(white,red,smoothstep(.52,.6,spot)),vec3(.03),smoothstep(.66,.72,dark)):vec3(.2,.19,.13)*(.75+.5*dark);
if(length(vec2(abs(vFish.x)-.062,vFish.z-.43))<.014)koi=vec3(.02);diffuseColor.rgb=koi;`)
    }
    this.mesh = new THREE.InstancedMesh(g, skin, all.length); this.mesh.frustumCulled = false; this.mesh.visible = false; this.group.add(this.mesh); this.place()
  }
  private place() {
    let i = 0; for (const { pool, fish } of this.schools) for (const f of fish) { this.dummy.position.set(f.x, pool.y - f.deep, f.z); this.dummy.rotation.set(0, f.yaw, 0); this.dummy.scale.setScalar(f.long); this.dummy.updateMatrix(); this.mesh.setMatrixAt(i, this.dummy.matrix); this.swing.setX(i++, f.swing) }
    this.mesh.instanceMatrix.needsUpdate = true; this.swing.needsUpdate = true
  }
  /** 보이는 잉어가 움직였으면 true */
  advance(dt: number, eye: THREE.Vector3, view: THREE.Frustum, guest: { x: number; z: number } | null, still: boolean) {
    const seen = this.schools.some(({ pool: p }) => { this.ball.center.set((p.x0 + p.x1) / 2, p.y, (p.z0 + p.z1) / 2); this.ball.radius = Math.hypot(p.x1 - p.x0, p.z1 - p.z0) / 2; return eye.distanceTo(this.ball.center) < SEEN && view.intersectsSphere(this.ball) }), was = this.woke
    this.woke = this.mesh.visible = seen; if (!seen || still) return seen !== was
    for (const s of this.schools) s.step(dt, guest); this.place(); return true
  }
}
