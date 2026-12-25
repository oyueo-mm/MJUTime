import * as THREE from 'three'
import type { CampusId, Point } from './campus'
import { clays, shape, SIZE, type Dress, type Pose } from './cat'

/** 캠퍼스 곳곳에 숨은 띵냥이. 생김새는 cat.ts.
 *  자연캠퍼스 다섯은 단과대 열쇠고리의 차림으로 그 단과대 건물 앞에, 연구원은 명지공방이 부스를 열었던 명진당 앞에 있다. 나머지 자리는 우리가 정했다.
 *  yaw: 보는 쪽(도, 0 남쪽, 90 동쪽). say: 만날 때마다 돌아가며 하는 말 */
export interface Nook { id: string; at: Point; yaw: number; pose: Pose; dress: Dress; say: string[] }
export const NOOKS: Record<CampusId, Nook[]> = {
  human: [
    { id: 'h-koi', at: [-146.3, 261.9], yaw: 0, pose: 'sit', dress: 'plain', say: ['잉어 구경 중이다냥. 먹으려는 거 아니다냥.', '물가에 서 있으면 잉어들이 모여든다냥!'] },
    { id: 'h-stroll', at: [-196.8, 271.6], yaw: -124, pose: 'walk', dress: 'plain', say: ['오늘은 또 누구랑 놀까냥?', '파라솔 밑이 제일 시원하다냥.'] },
    { id: 'h-book', at: [-205.6, 257.6], yaw: -15, pose: 'sit', dress: 'book', say: ['쉿, 시험 기간이다냥.', '같은 쪽만 세 번째 읽고 있다냥….'] },
    { id: 'h-varsity', at: [-343.6, 303.4], yaw: 10, pose: 'lie', dress: 'varsity', say: ['공강엔 역시 드러눕기다냥.', '무슨 고민 있냥? 들어 주겠다냥.'] },
    { id: 'h-trench', at: [-216.2, 325.7], yaw: -10, pose: 'stand', dress: 'trench', say: ['명지대에 온 걸 환영한다냥!', '오늘 옷 좀 신경 썼다냥.'] },
    { id: 'h-nap', at: [-320.2, 206.6], yaw: 70, pose: 'sleep', dress: 'plain', say: ['음냐… 5분만 더….', '쿨쿨… 1교시는 없다냥….'] },
    { id: 'h-bat', at: [-283.5, 333.5], yaw: 60, pose: 'stand', dress: 'baseball', say: ['공 던져 줘라냥! 홈런 칠 거다냥!', '4번 타자 띵냥이다냥!'] },
  ],
  nature: [
    { id: 'n-lab', at: [119.2, -38.6], yaw: -97, pose: 'stand', dress: 'research', say: ['자연캠에 온 걸 환영한다냥!', '이 초록 물약은… 비밀이다냥.'] },
    { id: 'n-chip', at: [-373.6, 250.4], yaw: 63, pose: 'sit', dress: 'chip', say: ['회로가 또 안 돌아간다냥….', '납땜은 앞발로도 할 수 있다냥.'] },
    { id: 'n-robot', at: [53.8, -107], yaw: 118, pose: 'sit', dress: 'robot', say: ['내가 만든 로봇이다냥! 이름은 띵봇이다냥.', '띵봇, 츄르 가져와라냥!'] },
    { id: 'n-sport', at: [264, -69.5], yaw: -148, pose: 'stand', dress: 'sport', say: ['한 게임 하고 가라냥!', '몸풀기 끝! 덤벼라냥.'] },
    { id: 'n-draft', at: [-86.5, 111], yaw: 39, pose: 'sit', dress: 'draft', say: ['도면 마감이 내일이다냥….', '내 꿈은 캣타워 설계다냥.'] },
    { id: 'n-chem', at: [225, 44.6], yaw: 33, pose: 'stand', dress: 'chem', say: ['이거 섞으면 어떻게 될까냥?', '실험복은 꼭 입어야 한다냥!'] },
    { id: 'n-nap', at: [-112.5, 150], yaw: 45, pose: 'sleep', dress: 'plain', say: ['여기가 자연캠 낮잠 명당이다냥… 쿨쿨.', '음냐… 바람 좋다냥….'] },
  ],
}
/** 보이는 거리, 움직이는 거리, 고개를 돌리는 거리, 찾았다고 치는 거리(m) */
const SEEN = 130, ALIVE = 45, LOOK = 8, MEET = 2.8, HOP = .7
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

interface Cat { nook: Nook; group: THREE.Group; made: boolean; head?: THREE.Mesh; eyes?: THREE.Mesh; tail?: THREE.Mesh; arm?: THREE.Mesh; body?: THREE.Mesh; top: number; /** 뛰어오른 뒤 지난 시간 */ hop: number; clock: number; blink: number; seen: boolean; met: boolean; said: number }
export interface Guest { x: number; z: number; yaw: number; level: number }
/** 말을 거는 띵냥이 */
export interface Hello { id: string; say: string; at: THREE.Vector3 }

export class Cats {
  readonly group = new THREE.Group()
  private readonly cats: Cat[]; private readonly skins = clays(); private readonly shade: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private readonly ball = new THREE.Sphere()
  constructor(campus: CampusId, floor: (x: number, z: number) => number) {
    // 발밑 그늘. 해 그림자는 드문드문 다시 만들어 작은 것에는 맞지 않는다
    const n = 20, at = [0, 0, 0], tone = [0, 0, 0, .34], index: number[] = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; at.push(Math.sin(a), 0, Math.cos(a)); tone.push(0, 0, 0, 0); if (i) index.push(0, i, i + 1) }
    const disc = new THREE.BufferGeometry(); disc.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); disc.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4)); disc.setIndex(index); this.shade = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
    this.cats = NOOKS[campus].map((nook, i) => { const group = new THREE.Group(); group.position.set(nook.at[0], floor(...nook.at), nook.at[1]); group.rotation.y = nook.yaw * Math.PI / 180; group.visible = false; group.userData.cat = nook.id; this.group.add(group); return { nook, group, made: false, top: 1, hop: 9, clock: i * 1.7, blink: 2 + i % 3, seen: false, met: false, said: 0 } })
  }
  /** 가까이 갔을 때 처음 빚는다 */
  private make(cat: Cat) {
    const s = shape(cat.nook.pose, cat.nook.dress), add = (g: THREE.BufferGeometry, at: [number, number, number], parent: THREE.Object3D = cat.group) => { const mesh = new THREE.Mesh(g, this.skins); mesh.position.set(...at); mesh.receiveShadow = true; parent.add(mesh); return mesh }
    cat.body = add(s.body, [0, 0, 0]); cat.head = add(s.head, s.neck); cat.eyes = add(s.eyes, [0, (.5 - .24) * SIZE, 0], cat.head); cat.tail = add(s.tail, s.rump); if (s.arm) cat.arm = add(s.arm, s.shoulder); cat.top = s.top; cat.made = true
    const shade = this.shade.clone(), wide = { stand: 1.3, sit: 1.5, walk: 1.2, sleep: 1.9, lie: 2.3 }[cat.nook.pose] * SIZE; shade.scale.set(wide, 1, cat.nook.pose === 'walk' ? wide * 1.5 : wide * .85); shade.position.set(...({ sleep: [.4 * SIZE, .012, -.1], lie: [.7 * SIZE, .012, 0], walk: [0, .012, -.16] } as Partial<Record<Pose, [number, number, number]>>)[cat.nook.pose] ?? [0, .012, 0]); cat.group.add(shade)
  }
  /** 보이는 띵냥이가 움직였으면 moved. 새로 다가간 띵냥이가 있으면 hello */
  advance(dt: number, eye: THREE.Vector3, view: THREE.Frustum, guest: Guest | null, still: boolean): { moved: boolean; hello: Hello | null } {
    let moved = false, hello: Hello | null = null
    for (const cat of this.cats) {
      const { group, nook } = cat, p = group.position, far = eye.distanceTo(p), was = cat.seen; this.ball.center.set(p.x, p.y + .35, p.z); this.ball.radius = .8
      cat.seen = group.visible = far < SEEN && view.intersectsSphere(this.ball); if (cat.seen !== was) moved = true
      const away = guest && Math.abs(guest.level - p.y) < 2.2 ? Math.hypot(guest.x - p.x, guest.z - p.z) : Infinity; if (away > LOOK) cat.met = false
      if (!cat.seen) continue; if (!cat.made) this.make(cat)
      if (away < MEET && !cat.met) hello = this.greet(cat)
      if (far > ALIVE || still) continue
      moved = true; cat.clock += dt; cat.hop += dt; const t = cat.clock, asleep = nook.pose === 'sleep', near = away < LOOK && !asleep, ease = Math.min(1, dt * 5)
      group.position.y = p.y; const h = cat.hop < HOP && !asleep ? Math.sin(cat.hop / HOP * Math.PI) * .16 : 0; for (const part of group.children) if (part !== group.children.at(-1)) part.userData.y ??= part.position.y
      const breath = 1 + Math.sin(t * (asleep ? 1.5 : 2.3)) * (asleep ? .022 : .009); cat.body!.scale.set(1, breath, 1); for (const part of [cat.body, cat.head, cat.tail, cat.arm]) if (part) part.position.y = part.userData.y + h
      cat.head!.position.y += (breath - 1) * cat.head!.userData.y * .8
      const face = near ? Math.max(-.9, Math.min(.9, turn(group.rotation.y, Math.atan2(guest!.x - p.x, guest!.z - p.z)))) : asleep ? 0 : Math.sin(t * .37) * .22, up = near ? -Math.min(.42, 1.1 / Math.max(1.4, away)) : 0
      cat.head!.rotation.y += (face - cat.head!.rotation.y) * ease; cat.head!.rotation.x += (up - cat.head!.rotation.x) * ease; cat.head!.rotation.z += ((near ? Math.sin(t * 1.4) * .07 : 0) - cat.head!.rotation.z) * ease
      cat.tail!.rotation.set(0, Math.sin(t * (near ? 3.2 : 1.3)) * (asleep ? .03 : .16), asleep ? 0 : Math.sin(t * 1.9 + 1) * .06)
      if (cat.arm) cat.arm.rotation.z = near || cat.hop < 2.5 ? Math.sin(t * 9) * .3 : Math.sin(t * 1.1) * .05
      if ((cat.blink -= dt) < 0) cat.blink = 2.2 + (Math.sin(t * 91) + 1) * 1.6; cat.eyes!.scale.y = !asleep && cat.blink < .13 ? .12 : 1
    }
    return { moved, hello }
  }
  private greet(cat: Cat): Hello { cat.met = true; cat.hop = 0; return { id: cat.nook.id, say: cat.nook.say[cat.said++ % cat.nook.say.length], at: cat.group.position.clone().setY(cat.group.position.y + cat.top) } }
  /** 눌러서 만나기. wall은 앞을 가린 것까지의 거리로, 띵냥이에 걸렸을 때만 잰다 */
  poke(ray: THREE.Raycaster, wall: () => number): Hello | null {
    let best: Cat | null = null, near = Infinity; const hit = new THREE.Vector3()
    for (const cat of this.cats) { if (!cat.seen) continue; const p = cat.group.position; this.ball.center.set(p.x, p.y + cat.top * .45, p.z); this.ball.radius = .42; if (ray.ray.intersectSphere(this.ball, hit) && ray.ray.origin.distanceTo(hit) < near) { best = cat; near = ray.ray.origin.distanceTo(hit) } }
    return best && near < wall() + .5 ? this.greet(best) : null
  }
  /** 화면에 든 띵냥이의 가운데 */
  where() { return this.cats.filter(c => c.seen).map(c => ({ id: c.nook.id, at: c.group.position.clone().setY(c.group.position.y + c.top * .45) })) }
  dispose() { this.group.removeFromParent(); this.group.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose() }); this.skins.forEach(m => m.dispose()); this.shade.geometry.dispose(); this.shade.material.dispose() }
}
