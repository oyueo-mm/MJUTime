import * as THREE from 'three'
import type { Point } from './campus'
import { edgeDistance, inRing } from './geo'
import { Walker } from './walker'
import type { World } from './world'

/**
 * 보이는 계단을 모두 찾아 걸어 본다. 시험에서만 부른다.
 * 위에서 내려다본 높이 그림에서 단이 세 번 넘게 이어지는 곳을 계단으로 본다. 그래서 새로 지은 계단도 따로 적지 않아도 걸린다.
 */
export interface Fail { at: Point; to: Point; rise: number; gait: string; way: string; stop: Point; gap: number }
const CELL = .1, TILE = 44, PAD = 7, GRID = 1, LAYERS = 3, NONE = -1e5
const GAITS: [string, number, number][] = [['빠른 화면 걷기', 4.6, 1 / 240], ['걷기', 4.6, 1 / 60], ['달리기', 11, 1 / 60], ['느린 화면 걷기', 4.6, 1 / 20], ['느린 화면 달리기', 11, 1 / 20], ['뛰면서 걷기', 4.6, 1 / 60], ['뛰면서 달리기', 11, 1 / 60]]

/** 정문에서 걸어서 갈 수 있는 자리. 1m 칸으로 번져 나간다 */
export function wander(world: World, start: Point, site: Point[]) {
  const seen = new Map<string, number>(), key = (x: number, z: number, y: number) => `${Math.round(x)},${Math.round(z)},${Math.round(y / 1.5)}`, first: [number, number, number] = [Math.round(start[0]), Math.round(start[1]), world.floor(...start)], line = [first]; seen.set(key(...first), first[2])
  for (let i = 0; i < line.length; i++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let [x, z, y] = line[i], open = true; for (let k = 0; k < 4 && open; k++) { x += dx / 4; z += dz / 4; const next = world.floor(x, z, y); if (next - y > 1.1 || y - next > 1.5 || world.blocked(x, z, next)) open = false; y = next }
    x = Math.round(x); z = Math.round(z); if (!open || seen.has(key(x, z, y)) || !inRing(x, z, site) && edgeDistance(x, z, site) > 30) continue; seen.set(key(x, z, y), y); line.push([x, z, y])
  }
  return (p: Point, y: number) => { for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (const dy of [-1.5, 0, 1.5]) { const at = seen.get(key(p[0] + dx, p[1] + dz, y + dy)); if (at !== undefined && Math.abs(at - y) < .6) return true } return false }
}

export function climbAll(world: World, renderer: THREE.WebGLRenderer, site: Point[], hide: THREE.Object3D[], start: Point) {
  const reach = wander(world, start, site)
  const n = Math.round((TILE + PAD * 2) / CELL), target = new THREE.WebGLRenderTarget(n, n, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), above = new THREE.DataTexture(new Float32Array(n * n * 4), n, n, THREE.RGBAFormat, THREE.FloatType)
  const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { above: { value: above }, peel: { value: 0 }, size: { value: n } }, vertexShader: 'varying float y;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;y=p.y;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'uniform sampler2D above;uniform float peel,size;varying float y;void main(){if(peel>.5&&y>texelFetch(above,ivec2(gl_FragCoord.xy),0).r-1.9)discard;gl_FragColor=vec4(y,0.,0.,1.);}' })
  const scene = new THREE.Scene(), home = world.scene.parent, seen = hide.map(o => o.visible), clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(); hide.forEach(o => { o.visible = false }); scene.add(world.scene); scene.overrideMaterial = paint; scene.background = null; renderer.setClearColor(new THREE.Color(0, 0, 0), 0)
  const xs = site.map(p => p[0]), zs = site.map(p => p[1]), [x0, x1, z0, z1] = [Math.min(...xs) - 30, Math.max(...xs) + 30, Math.min(...zs) - 30, Math.max(...zs) + 30], camera = new THREE.OrthographicCamera(-n * CELL / 2, n * CELL / 2, n * CELL / 2, -n * CELL / 2, 1, 1200), near = (p: Point) => inRing(...p, site) || edgeDistance(...p, site) < 30
  const flights: { at: Point; to: Point; low: number; high: number }[] = [], tried = new Set<string>()
  for (let tx = x0; tx < x1; tx += TILE) for (let tz = z0; tz < z1; tz += TILE) {
    const mid: Point = [tx + TILE / 2, tz + TILE / 2]; if (!near(mid) && edgeDistance(...mid, site) > 62) continue
    camera.position.set(mid[0], 900, mid[1]); camera.up.set(0, 0, -1); camera.lookAt(mid[0], 0, mid[1]); camera.updateMatrixWorld()
    const layers: Float32Array[] = []; for (let l = 0; l < LAYERS; l++) { paint.uniforms.peel.value = l; const out = new Float32Array(n * n * 4); renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(target, 0, 0, n, n, out); for (let i = 0; i < out.length; i += 4) if (!out[i + 3]) out[i] = NONE; layers.push(out); (above.image.data as Float32Array).set(out); above.needsUpdate = true }
    const ox = mid[0] - n * CELL / 2, oz = mid[1] + n * CELL / 2
    /** 그 자리에서 h에 가장 가까운 면 */
    const top = (x: number, z: number, h: number) => { const i = Math.floor((x - ox) / CELL), j = Math.floor((oz - z) / CELL); if (i < 0 || j < 0 || i >= n || j >= n) return NONE; let best = NONE; for (const layer of layers) { const y = layer[(j * n + i) * 4]; if (Math.abs(y - h) < Math.abs(best - h)) best = y } return best }
    for (let x = tx; x < tx + TILE; x += GRID) for (let z = tz; z < tz + TILE; z += GRID) for (const layer of layers) {
      if (!near([x, z])) continue
      const h = layer[(Math.floor((oz - z) / CELL) * n + Math.floor((x - ox) / CELL)) * 4]; if (h === NONE) continue
      // 둘레 높이를 뭉뚱그린 기울기가 오르는 쪽
      let gx = 0, gz = 0, m = 0; for (let a = -8; a <= 8; a += 2) for (let c = -8; c <= 8; c += 2) { const y = top(x + a * CELL, z + c * CELL, h); if (Math.abs(y - h) < 1) { gx += a * (y - h); gz += c * (y - h); m += a * a } }
      if (m < 1200) continue; const slope = Math.hypot(gx, gz) / (m * CELL); if (slope < .12 || slope > 1.1) continue
      const d = Math.hypot(gx, gz), ux = gx / d, uz = gz / d
      const run = (off: number) => { // 단: 5~45cm 오르고, 그 위는 평평하다
        let y = h, flat = 0, steps = 0, last = 0, bottom = h, first = -1; for (let t = 0; t <= 4; t += .05) { const v = top(x + ux * t - uz * off, z + uz * t + ux * off, y), rise = v - y; if (rise > .45 || rise < -.2) break; if (rise > .05) { if (flat >= .15 || !steps) { steps++; last = t; if (first < 0) first = t } else if (flat < .1) break; flat = 0; y = v } else if (Math.abs(rise) < .02) flat += .05; else { flat = 0; y = v } if (!steps) bottom = y }
        return { steps, last, y, bottom, first }
      }
      const one = run(0); if (one.steps < 3 || one.y - one.bottom < .3 || one.last - one.first > one.steps * 1.3) continue
      if ([-.45, .45].some(off => { const o = run(off); return o.steps < one.steps - 1 || Math.abs(o.y - one.y) > .4 })) continue
      const at: Point = [x + ux * (one.first - .5), z + uz * (one.first - .5)], to: Point = [x + ux * (one.last + .3), z + uz * (one.last + .3)], key = `${Math.round(at[0] / 2)},${Math.round(at[1] / 2)},${Math.round(one.y / 2)}`; if (tried.has(key)) continue
      tried.add(key); const foot = top(...at, one.bottom); if (Math.abs(foot - one.bottom) > .6 || !reach(at, foot)) continue // 지붕처럼 걸어서는 못 가는 곳
      if (!inRing(x, z, site) && (world.roof(...to) ?? -1e9) > one.y + 2 && Array.from({ length: 9 }, (_, i) => one.first + (one.last - one.first) * i / 8).every(t => { const p: Point = [x + ux * t, z + uz * t]; return Math.abs(top(...p, one.bottom + (one.y - one.bottom) * t / one.last) - world.ground.at(...p)) < .13 })) continue // 집 밑으로 들어간 맨땅이 계단 모양으로 보인 곳. 학교 밖 땅 그물은 12cm까지 성기다
      flights.push({ at, to, low: top(...at, one.bottom), high: one.y })
    }
  }
  renderer.setRenderTarget(null); renderer.setClearColor(clear, alpha); home?.add(world.scene); hide.forEach((o, i) => { o.visible = seen[i] }); target.dispose(); above.dispose(); paint.dispose()
  const fails: Fail[] = []
  const go = (walker: Walker, c: Point, yc: number, speed: number, dt: number, hop: boolean) => { // 끝까지 못 가면 멈춘 자리와 모자란 거리
    const d = Math.hypot(c[0] - walker.x, c[1] - walker.z); walker.face(Math.atan2(-(c[0] - walker.x), -(c[1] - walker.z)), 0)
    let gap = Infinity, stop: Point = [walker.x, walker.z], level = walker.level; for (let t = 0; t < d / speed * 1.8 + 1 && gap > .3; t += dt) { if (hop && !walker.air) walker.jump(); walker.step(dt, 0, 1, speed, world); const left = Math.hypot(c[0] - walker.x, c[1] - walker.z) + (hop ? 0 : Math.max(0, Math.abs(yc - walker.level) - .1)); if (left < gap) { gap = left; stop = [walker.x, walker.z]; level = walker.level } }
    if (hop) { for (let t = 0; t < 2; t += dt) walker.step(dt, 0, 0, 0, world); gap += Math.max(0, world.floor(walker.x, walker.z, Math.max(yc, level) + .1) - walker.level - .1) } // 단 속으로 꺼지지 않았나
    else { walker.x = stop[0]; walker.z = stop[1]; walker.level = level }
    return { gap, stop }
  }
  const free = (p: Point, y: number): Point => { const q = world.push(...p, .56, y); return Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.2 ? q : p }, open = (a: Point, c: Point, y: number) => Array.from({ length: 31 }, (_, i): Point => [a[0] + (c[0] - a[0]) * i / 30, a[1] + (c[1] - a[1]) * i / 30]).every(p => !world.blocked(...p, y))
  // 건물 속에 묻힌 비탈과 지붕은 계단이 아니다
  const roofed = ([x, z]: Point, y: number) => world.blocks.some(b => (b.model || b.bottom < -1e8) && inRing(x, z, b.ring) && (b.top > y + 2 && b.bottom < y + .5 || world.floor(x, z) < y - 1.2))
  const bare = ({ at, to, low, high }: typeof flights[number]) => Array.from({ length: 11 }, (_, i) => i / 10).every(f => { const y = world.ground.at(at[0] + (to[0] - at[0]) * f, at[1] + (to[1] - at[1]) * f); return y > low - .3 && y < high + .3 && Math.abs(y - low - (high - low) * f) < .25 && world.floor(at[0] + (to[0] - at[0]) * f, at[1] + (to[1] - at[1]) * f, high) === y }) // 단이 없는 맨 비탈
  const climb = (at: Point, to: Point, low: number, high: number, speed: number, dt: number, hop: boolean): [string, { gap: number; stop: Point }] | null => { // 올라갔다가 그 자리에서 되돌아 내려온다
    const d = Math.hypot(to[0] - at[0], to[1] - at[1]), back = (m: number): Point => [at[0] - (to[0] - at[0]) / d * m, at[1] - (to[1] - at[1]) / d * m], limit = .8 + speed * dt
    const from = [2.5, 1.5, .8, 0].map(back).find(p => { const y = world.floor(...p, low + .1); return Math.abs(y - low) < .35 && open(p, at, y) }); if (!from) return ['설 자리 없음', { gap: 9, stop: at }]
    const walker = new Walker(true); walker.x = from[0]; walker.z = from[1]; walker.level = world.floor(...from, low + .1); walker.eye = walker.level + 1.68
    const up = go(walker, to, high, speed, dt, hop); if (up.gap > limit) return ['오르기', up]
    const down = go(walker, from, walker.level + low - high, speed, dt, hop); return down.gap > limit ? ['내려가기', down] : null
  }
  const real = flights.filter(f => !roofed(f.at, f.low) && !bare(f))
  for (const { at: foot, to: head, low, high } of real) for (const [name, speed, dt] of GAITS) {
    const d = Math.hypot(head[0] - foot[0], head[1] - foot[1]), ux = (head[0] - foot[0]) / d, uz = (head[1] - foot[1]) / d
    const tries = [0, .6, -.6, 1.2, -1.2].map(s => { const at = free([foot[0] - uz * s, foot[1] + ux * s], low), to = free([head[0] - uz * s, head[1] + ux * s], high); return climb(at, to, low, high, speed, dt, name.startsWith('뛰')) }) // 나무나 난간이 앞에 있으면 한 걸음 옆으로
    if (tries.every(Boolean)) fails.push({ at: foot, to: head, rise: high - low, gait: name, way: `${name} ${tries[0]![0]}`, ...tries[0]![1] })
  }
  // 나무를 비껴 오르는 줄은 바로 옆 줄이 같은 걸음으로 오르면 넘어간다
  const bad = new Set(fails.map(f => `${f.at} ${f.gait}`)), low = new Map(real.map(f => [f.at, f.low]))
  return { flights: real, fails: fails.filter(f => !real.some(o => !bad.has(`${o.at} ${f.gait}`) && Math.hypot(o.at[0] - f.at[0], o.at[1] - f.at[1]) < 3.5 && Math.abs(o.low - low.get(f.at)!) < 1.2)) }
}
