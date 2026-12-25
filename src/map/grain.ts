import * as THREE from 'three'

/**
 * 바닥 결. 색은 땅 그림(paint.ts)이 정하고, 여기서는 가까이서 보이는 줄눈·모서리·잔돌·풀잎을 2.7m 한 장에 담아 곱한다.
 * 결은 평균이 1이라 멀어지면 저절로 땅 그림의 색만 남는다. 무엇을 곱할지는 땅 그림의 투명도 칸에 적힌 번호로 안다.
 */
export const SPAN = 2.7
export const GRAINS = ['plain', 'asphalt', 'grass', 'square', 'brick', 'paver', 'long', 'slab', 'wood', 'check', 'clay', 'turf', 'loose', 'ivy', 'litter', 'dots'] as const
export type Grain = typeof GRAINS[number]
/** 한 장에 드는 칸 수(가로, 세로), 다음 줄이 밀리는 만큼, 칸마다 다른 밝기 */
const CELLS: Partial<Record<Grain, [number, number, number, number]>> = {
  square: [8, 8, .5, .12], brick: [12, 24, .5, .2], paver: [12, 24, .5, .14], long: [8, 16, .5, .15], slab: [4, 8, .5, .1], wood: [2, 16, .5, .2], check: [4, 4, 0, .06], turf: [8, 8, 0, .08], dots: [9, 9, 0, .05],
}
const roll = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647
/** 이어 붙여도 티가 안 나는 얼룩. n은 가장 큰 얼룩의 칸 수 */
function clouds(N: number, n: number, octaves: number, seed: number) {
  const out = new Float32Array(N * N), random = roll(seed); let weight = 1, total = 0
  for (let o = 0; o < octaves; o++, n *= 2, weight *= .55) {
    const spots = Float32Array.from({ length: n * n }, random), at = Array.from({ length: N }, (_, x) => { const v = x / N * n, i = Math.floor(v), f = v - i; return [i, (i + 1) % n, f * f * (3 - 2 * f)] }); total += weight
    for (let y = 0; y < N; y++) { const [j0, j1, g] = at[y]; for (let x = 0; x < N; x++) { const [i0, i1, f] = at[x], a = spots[j0 * n + i0], b = spots[j1 * n + i0]; out[y * N + x] += weight * ((a + (spots[j0 * n + i1] - a) * f) * (1 - g) + (b + (spots[j1 * n + i1] - b) * f) * g) } }
  }
  for (let i = 0; i < out.length; i++) out[i] = out[i] / total - .5
  return out
}
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 })
/** 붓으로 그리는 결: 풀, 덩굴, 낙엽 */
function drawn(N: number, name: 'grass' | 'ivy' | 'litter') {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = N; const c = canvas.getContext('2d', { willReadFrequently: true })!, r = roll(name.length * 77 + 5), k = N / 512
  const wrapped = (x: number, y: number, m: number, draw: (x: number, y: number) => void) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) if (x + dx > -m && x + dx < N + m && y + dy > -m && y + dy < N + m) draw(x + dx, y + dy) }
  const pick = (tones: string[]) => tones[Math.floor(r() * tones.length)]
  if (name === 'grass') { // 눌리고 엇갈린 잎. 밑은 어둡고 위로 갈수록 밝다
    c.fillStyle = '#70854c'; c.fillRect(0, 0, N, N); c.lineCap = 'round'
    for (let i = 0; i < 16000; i++) { const up = i / 16000, x = r() * N, y = r() * N, turn = r() * 6.283, long = (3 + r() * 6) * k, bend = (r() - .5) * 1.4 * k; c.strokeStyle = up < .4 ? pick(['#748a4e', '#7a9054', '#70864c', '#7f8a56']) : pick(['#829a57', '#889f5b', '#7e9553', '#8da25f', '#929c64', '#809756']); c.lineWidth = (.8 + r() * .5) * k
      wrapped(x, y, 18 * k, (x, y) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(turn) * long * .5 - Math.sin(turn) * bend, y + Math.sin(turn) * long * .5 + Math.cos(turn) * bend, x + Math.cos(turn) * long, y + Math.sin(turn) * long); c.stroke() }) }
  } else { // 겹친 잎
    c.fillStyle = name === 'ivy' ? '#4a6433' : '#5f5a40'; c.fillRect(0, 0, N, N); const tones = name === 'ivy' ? ['#5f8839', '#6d9942', '#7aa84c', '#587c36', '#84ae57'] : ['#737148', '#7b764e', '#837a54', '#6e7046', '#897f5a', '#686c44']
    for (let i = 0; i < (name === 'ivy' ? 1500 : 4600); i++) { const x = r() * N, y = r() * N, w = (name === 'ivy' ? 6 + r() * 7 : 2 + r() * 3.6) * k, turn = r() * 6.283, tone = pick(tones)
      wrapped(x, y, 16 * k, (x, y) => { c.fillStyle = '#1c241038'; c.beginPath(); c.ellipse(x + 1.6 * k, y + 1.8 * k, w, w * .62, turn, 0, 7); c.fill(); c.fillStyle = tone; c.beginPath(); c.ellipse(x, y, w, w * .62, turn, 0, 7); c.fill(); c.strokeStyle = '#ffffff20'; c.lineWidth = .8 * k; c.beginPath(); c.moveTo(x - Math.cos(turn) * w, y - Math.sin(turn) * w); c.lineTo(x + Math.cos(turn) * w, y + Math.sin(turn) * w); c.stroke() }) }
  }
  const { data } = c.getImageData(0, 0, N, N); canvas.width = 0; return data
}
/** 갈라진 돌바닥: 가장 가까운 점과 그다음 점의 거리 차이로 줄눈을 낸다 */
function cracked(N: number, n: number, seed: number) {
  const r = roll(seed), w = N / n, spots = Array.from({ length: n * n }, (_, i) => [(i % n + .1 + r() * .8) * w, (Math.floor(i / n) + .1 + r() * .8) * w, r()]), gap = new Float32Array(N * N), tone = new Float32Array(N * N)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const cx = Math.floor(x / w), cy = Math.floor(y / w); let a = 1e9, b = 1e9, own = 0
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const gx = cx + i, gy = cy + j, s = spots[(gy + n) % n * n + (gx + n) % n], ex = s[0] + Math.floor(gx / n) * N - x, ey = s[1] + Math.floor(gy / n) * N - y, d = ex * ex + ey * ey; if (d < a) { b = a; a = d; own = s[2] } else if (d < b) b = d }
    gap[y * N + x] = (Math.sqrt(b) - Math.sqrt(a)) / N * SPAN; tone[y * N + x] = own }
  return { gap, tone }
}
const clamp = (v: number) => v < 0 ? 0 : v > 1 ? 1 : v
/** 그래픽 장치에 올린 뒤에는 이쪽 사본을 버린다. 만들 때 쓴 배열을 붙들지 않게 따로 둔다 */
function forget(map: THREE.DataArrayTexture, N: number) { map.onUpdate = () => { map.source.data = { width: N, height: N, depth: GRAINS.length }; map.onUpdate = null } }
let sheets: { map: THREE.DataArrayTexture; small: boolean } | null = null
/** 결 열여섯 장. 휴대폰은 반으로 줄인 것 */
export function grains(small: boolean) {
  if (sheets?.small === small) return sheets.map; sheets?.map.dispose()
  const N = small ? 256 : 512, data = new Uint8Array(N * N * 4 * GRAINS.length), px = SPAN / N, fine = clouds(N, N / 4, 2, 11), mid = clouds(N, 24, 3, 23), wide = clouds(N, 4, 4, 37), dust = roll(7), speck = Float32Array.from({ length: N * N }, () => dust() - .5)
  const rgb = new Float32Array(N * N * 3)
  GRAINS.forEach((name, layer) => {
    const cell = CELLS[name]
    if (name === 'grass' || name === 'ivy' || name === 'litter') { const source = drawn(N, name); for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = LINEAR[source[i * 4 + c]] }
    else {
      const slab = name === 'clay' ? cracked(N, 8, 776) : null
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = y * N + x; let r = 1 + wide[i] * .1 + speck[i] * .05, warm = 0, green = 0
        if (name === 'plain') r += mid[i] * .1 + fine[i] * .14 - Math.max(0, fine[i] - .3) * 1.1
        else if (name === 'asphalt') { const stone = fine[i] + speck[i] * .5; r += mid[i] * .1 + stone * .36 + Math.max(0, stone - .42) * 1.5; warm = fine[(i * 7) % (N * N)] * .06 }
        else if (name === 'loose') { r += mid[i] * .26 + fine[i] * .34 + speck[i] * .3 + Math.max(0, fine[i] - .28) * 1.6; warm = mid[i] * .08 }
        else if (slab) { const g = slab.gap[i]; r += (slab.tone[i] - .5) * .16 + mid[i] * .14 + fine[i] * .16; r *= 1 - .42 * (1 - clamp((g - .006) / .014)) }
        else if (cell) {
          const [nx, ny, shift] = cell, w = SPAN / nx, h = SPAN / ny, row = Math.floor((y + .5) / N * ny), u = ((x + .5) / N * nx + row * shift) % 1, v = (y + .5) / N * ny - row, left = u * w, up = v * h, right = w - left, down = h - up, edge = Math.min(left, up, right, down), col = Math.floor((x + .5) / N * nx + row * shift)
          if (name === 'dots') { const a = (u * 6 % 1 - .5) * w / 6, b = (v * 6 % 1 - .5) * h / 6, d = Math.hypot(a, b); r += d < .016 ? .16 + (a + b < 0 ? .1 : -.06) : d < .022 && a + b > 0 ? -.24 : -.04 }
          if (name === 'wood') { r += (clouds1(up * 90 + col * 13, left * 1.6 + row * 7) - .5) * .3 + mid[i] * .08; warm = .04 }
          else r += mid[i] * .12 + fine[i] * .2 + speck[i] * .06
          if (name === 'check') { const dark = (row + col) % 2; r *= dark ? .72 : 1.24; warm = dark ? .13 : -.03 }
          if (name === 'paver') { const pale = (Math.floor(x / N * nx / 3) + Math.floor(row / 6)) % 2; r *= pale ? 1.12 : .9; warm = pale ? -.05 : .06 }
          const joint = name === 'turf' ? .035 : name === 'slab' ? .004 : .003, soft = Math.max(px * .9, .004)
          if (name === 'turf') { const hole = clamp((edge - joint) / .012); green = hole * .2; r *= 1 - hole * .32 + hole * fine[i] * .7; warm = hole * .03 }
          else { // 둥근 모서리: 해를 보는 쪽은 밝고 등진 쪽은 어둡다. 줄눈에는 모래가 찼다
            const bevel = 1 - clamp((edge - joint) / .009); r *= 1 + bevel * (edge === left || edge === up ? .1 : -.14); r *= 1 - (name === 'wood' ? .7 : .5) * (1 - clamp((edge - joint * .4) / soft))
          }
        }
        rgb[i * 3] = r * (1 + warm - green * .5); rgb[i * 3 + 1] = r * (1 + green * .6); rgb[i * 3 + 2] = r * (1 - warm * 1.2 - green * 1.2)
      }
    }
    const mean = [0, 0, 0]; for (let i = 0; i < N * N * 3; i++) mean[i % 3] += rgb[i] / (N * N)
    for (let i = 0; i < N * N; i++) { const k = (layer * N * N + i) * 4; for (let c = 0; c < 3; c++) data[k + c] = Math.max(0, Math.min(255, rgb[i * 3 + c] / mean[c] * 128 + speck[(i + c) % (N * N)])); data[k + 3] = 255 }
  })
  const map = new THREE.DataArrayTexture(data, N, N, GRAINS.length); map.format = THREE.RGBAFormat; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.generateMipmaps = true; map.anisotropy = small ? 4 : 8; map.needsUpdate = true
  forget(map, N)
  sheets = { map, small }; shared.value = map; return map
}
export function dropGrains() { sheets?.map.dispose(); sheets = null }
const clouds1 = (x: number, y: number) => { const h = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) }, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = h(i, j), b = h(i, j + 1); return (a + (h(i + 1, j) - a) * f) * (1 - g) + (b + (h(i + 1, j + 1) - b) * f) * g }

const shared: { value: THREE.Texture | null } = { value: null }
export const grainUniforms = () => ({ kGrain: shared, kCell: { value: GRAINS.map(name => new THREE.Vector4(...CELLS[name] ?? [0, 0, 0, 0])) } })
/** kgrain(자리(m), 번호): 곱할 결. 칸마다 다른 밝기는 여기서 섞어 같은 무늬가 되풀이돼 보이지 않게 한다 */
export const GRAIN_HEAD = `uniform sampler2DArray kGrain;uniform vec4 kCell[${GRAINS.length}];
float gh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 kgrain(vec2 p,int id,vec2 dx,vec2 dy){vec3 g=texture(kGrain,vec3(p/${SPAN},float(id))).rgb*1.992;float small=min(length(dx),length(dy)),gone=smoothstep(.05,.09,small);if(gone>=1.)return vec3(1.); // 멀어서 결이 안 보이면 건너뛴다
vec4 cell=kCell[id];
if(cell.w>0.){vec2 b=p/${SPAN}*cell.xy;b.x+=floor(mod(floor(b.y),2.))*cell.z;vec2 at=floor(b);float wide=max(length(dx),length(dy)),shown=1.-smoothstep(.25,1.1,wide*min(cell.x,cell.y)/${SPAN});g*=1.+((gh(at+3.)-.5)*2.*cell.w+vec3(.022,0.,-.026)*(gh(at.yx+71.)-.5)*2.)*shown;}
return mix(g,vec3(1.),gone);}`

/** 재질에 결을 입힌다. 이름을 주면 바닥에 깐 것(위에서 본 자리), 안 주면 아무 쪽이나 보는 시멘트·돌 덩어리 */
export function grained<T extends THREE.MeshStandardMaterial>(material: T, name?: Grain): T {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, grainUniforms())
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;varying vec3 vOut;').replace('#include <begin_vertex>', `#include <begin_vertex>
mat4 kPlace=modelMatrix;
#ifdef USE_INSTANCING
kPlace=modelMatrix*instanceMatrix;
#endif
vAt=(kPlace*vec4(position,1.)).xyz;vOut=mat3(kPlace)*normal;`)
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;varying vec3 vOut;${GRAIN_HEAD}\nfloat gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${name ? `diffuseColor.rgb*=kgrain(vAt.xz,${GRAINS.indexOf(name)},dFdx(vAt.xz),dFdy(vAt.xz))*(1.+(gn(vAt.xz*.8)-.5)*.1);` : `{
vec3 n=normalize(vOut);float up=step(.6,abs(n.y));vec2 t=normalize(vec2(-n.z,n.x)+1e-5);vec2 p=up>.5?vAt.xz:vec2(dot(vAt.xz,t),vAt.y),dx=up>.5?dFdx(vAt.xz):vec2(dot(dFdx(vAt.xz),t),dFdx(vAt.y)),dy=up>.5?dFdy(vAt.xz):vec2(dot(dFdy(vAt.xz),t),dFdy(vAt.y));
float light=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b),pale=smoothstep(.06,.3,light)*(1.-smoothstep(.25,.6,(light-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b))/max(light,.01))); // 칠한 것과 검은 쇠에는 옅게
float stain=max(length(dx),length(dy))>.2?0.:up>.5?(gn(p*.9)-.5)*.14+(gn(p*3.7)-.5)*.07:(gn(p*vec2(1.9,.22))-.5)*.13+(gn(p*vec2(7.,.6)+9.)-.5)*.07;
float wide=max(length(dx),length(dy)),seam=up>.5?0.:(1.-smoothstep(.004,.009+wide,abs(fract(p.x/1.2)-.5)*1.2))*smoothstep(.1,.2,light)*(1.-smoothstep(.62,.78,light))*(1.-smoothstep(.02,.07,wide)); // 돌과 시멘트는 1.2m마다 이음
diffuseColor.rgb*=mix(vec3(1.),kgrain(p,0,dx,dy)*(1.+stain)*(1.-.22*seam),.25+.75*pale);
}`}`)
  }
  material.customProgramCacheKey = () => `grain-${name ?? 'any'}`; return material
}
