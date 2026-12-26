import * as THREE from 'three'
import { lighten } from './lighten'
import { thin } from './thin'
import { low, type Stand, type Way } from './ways'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { campuses, placesOf, type CampusId, type Point } from './campus'
import { Builder, toShape } from './builder'
import { Buses } from './bus'
import { buildPlace, walls, type Deck, type Model } from './buildings'
import far from './far.json'
import { area, edgeDistance, Ground, inRing, middle, outside, type MapData } from './geo'
import { setBloom } from './flowers'
import { dropGrains, GRAIN_HEAD, grained, GRAINS, grains, grainUniforms } from './grain'
import { Painter } from './paint'
import { drop, release } from './pictures'
import { entryOf, otherFronts } from './doors'
import { furnish, lampMeshes, lampSpots, parkCars } from './props'
import { Paths, type Path, type Target } from './route'
import { gables } from './park'
import { VIEWS } from './tour'
import { clearSteps } from './ipark'
import { hipped, rooftop } from './rooftops'
import { buildRows, ROW_HOUSES } from './rows'
import { buildShops, SHOP_LOTS } from './shops'
import { lamp, skin, SKINS } from './skin'
import { sketched } from './sketch'
import { readStreet } from './street'
import { Trees, type Season } from './trees'
import { Tufts } from './tuft'
import { HILLS_TURN, Litter, LITTER, snow, snowHead, tinted } from './weather'
import { groundwork } from './works'
import { Birds } from './birds'
import { Drift } from './drift'
import { Cats } from './cats'
import { Koi, type Pool } from './koi'
import { furnishYards, YARDS } from './yards'

export type { Model }
/** 땅 위 한 점. low면 다리나 처마 아래 */
export interface Spot { at: Point; low?: number }
export interface World {
  /** 심은 나무와 떨기 모두 */
  plants: readonly Stand[]
  /** 나무와 떨기를 비워 둔 다리, 계단, 문 앞 */
  ways: readonly Way[]
  /** 정문 앞 큰길의 7734·7612 버스. 인문에만 있다 */
  buses: Buses
  /** 캠퍼스에 사는 고양이와 명지호수의 잉어 */
  cats: Cats; koi: Koi | null
  /** 까치와 비둘기 */
  birds: Birds; /** 흩날리는 꽃잎, 잎, 눈 */ drift: Drift
  scene: THREE.Group; blocks: Block[]; decks: (Deck & { box: number[]; model?: Model })[]; ground: Ground; land: THREE.Group; models: Map<string, Model>; box: number[]
  /** 작은 지도에 쓰는 그림 */
  plan: HTMLCanvasElement
  /** 발 디딜 높이. from을 주면 거기서 한 걸음에 오를 수 있는 바닥 */
  floor: (x: number, z: number, from?: number) => number
  /** 벽과 나무 밖으로 밀어낸 자리 */
  push: (x: number, z: number, r: number, level: number) => Point
  blocked: (x: number, z: number, level?: number) => boolean
  roof: (x: number, z: number) => number | null
  /** 날다 내려앉을 자리. 건물·담·나무·떨기에 겹치지 않는 가장 가까운 곳. path는 거기까지 가는 동안의 자리와 높이 */
  perch: (at: Point, level: number, path: (to: Point, y: number) => [number, number, number][]) => { at: Point; level: number } | null
  /** 걷는 중 이름표가 다른 건물 뒤에 가리는지 */
  covered: (eye: THREE.Vector3, target: { center: Point; top: number }, /** 그 이름표의 건물이나 밑에 깔린 건물 */ own?: Model) => boolean
  /** 보는 곳을 자세히 그린다 */
  /** 나무가 모양을 바꾸는 중이면 참 */
  grow: (now: number) => boolean
  focus: (x: number, z: number, size: number, walking: boolean) => void
  /** 눈에서 먼 것을 가볍게 바꾸고, 화면(view)과 그림자(sun)에 안 드는 것을 뺀다. 그리기 직전에 부른다 */
  thin: (eye: THREE.Vector3, view?: THREE.Frustum, sun?: THREE.Frustum) => void
  /** 자세한 땅 그림을 조금씩 그린다. 다 되면 true */
  /** 다 연 뒤에 한 번: 이제 안 쓰는 그림 사본을 버린다 */
  settle: (renderer: THREE.WebGLRenderer) => void
  busy: () => boolean; advance: (renderer: THREE.WebGLRenderer, count: number) => boolean
  /** 건물이나 장소 id, 또는 서 있는 자리에서 */
  route: (from: string | Spot, to: string | Spot) => Path | null
  /** 건물 앞에 서는 자리와 바라볼 문 */
  entry: (id: string) => { at: Point; level: number; look: Point } | null
  setLights: (level: number) => void; setSeason: (season: Season) => void; dispose: () => void
}
/** 두 건물이 한 윤곽으로 묶인 원본. 건물마다 직접 나눠 넣었다. */
const SPLIT = ['778045609', '778045620'], STEP = 1.1
/** 이보다 낮은 턱은 그냥 올라선다. 높으면 벽이다 */
const LEDGE = .7
interface Block { ring: Point[]; box: number[]; top: number; bottom: number; model?: Model }
const boxOf = (ring: Point[]) => [Math.min(...ring.map(p => p[0])), Math.min(...ring.map(p => p[1])), Math.max(...ring.map(p => p[0])), Math.max(...ring.map(p => p[1]))]
const within = (x: number, z: number, b: number[], m = 0) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m

/** 가장자리가 흐트러지는 바닥 */
const SOFT = `\n#define SOFT(k) (${['grass', 'loose', 'ivy', 'litter'].map(name => `(k)==${GRAINS.indexOf(name as 'grass')}`).join('||')})\n`
/** pause는 화면에 틈을 준다: 다 지을 때까지 붙잡고 있으면 휴대폰에서는 몇 초씩 굳는다. 그만둘 때는 pause가 던진다 */
export async function buildWorld(campus: CampusId, data: MapData, light: boolean, rest: () => Promise<void>, calm = false, /** 새로 놓은 것의 셰이더를 미리 맡긴다 */ warm: (roots: THREE.Object3D[]) => void = () => undefined): Promise<World> {
  const sheets = grains(light)
  let warmed = 0; const pause = () => { warm(scene.children.slice(warmed)); warmed = scene.children.length; return rest() }
  const scene = new THREE.Group(), ground = new Ground(data), models = new Map<string, Model>(), named = new Set<string>(campus === 'nature' ? SPLIT : []), blocks: Block[] = [], decks: (Deck & { box: number[]; model?: Model })[] = [], outlines: Point[][] = [], street = readStreet(campus, data)
  const works = groundwork(campus, ground, street, data.buildings.map(q => q.p)) // 축대와 바깥 계단. 땅을 먼저 고른다
  for (const w of works.blocks) blocks.push({ ...w, box: boxOf(w.ring) })
  for (const d of works.decks) decks.push({ ...d, box: boxOf(d.ring) })
  scene.add(...works.build()); await pause()
  for (const place of placesOf(campus)) {
    const model = buildPlace(place, data, ground); if (!model) continue
    models.set(place.id, model); scene.add(model.group); outlines.push(...model.rings); place.osm?.forEach(id => named.add(id))
    for (const s of model.solids) blocks.push({ ring: s.ring, box: boxOf(s.ring), top: s.top, bottom: s.bottom ?? -1e9, model })
    for (const d of model.decks) decks.push({ ...d, box: boxOf(d.ring), model })
    await pause()
  }
  // 계단과 옥상 아래 땅은 바닥 위로 솟지 않게 낮춘다
  for (const d of decks) ground.around(d.ring, 0, (k, [x, z]) => { if (within(x, z, d.box) && inRing(x, z, d.ring)) ground.heights[k] = Math.min(ground.heights[k], d.at(x, z) - .6) })

  const around = town(campus, data, ground, named, street.lanes.filter(l => l.w >= 9 && !l.campus).map(l => l.p), (ring, top) => { blocks.push({ ring, box: boxOf(ring), top, bottom: -1e9 }); outlines.push(ring) }); for (const mesh of around) mesh.userData.whole = true; scene.add(...around); await pause()

  // 땅
  const boxes = outlines.map(boxOf), built = (x: number, z: number) => outlines.some((ring, i) => within(x, z, boxes[i]) && inRing(x, z, ring))
  const onRoad = (x: number, z: number) => street.lanes.some(l => l.w >= 5 && within(x, z, l.box) && l.p.some((p, i) => { if (!i) return false; const q = l.p[i - 1], dx = p[0] - q[0], dz = p[1] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - q[0] - dx * t, z - q[1] - dz * t) < l.w / 2 + .3 }))
  const n = ground.cols, span = data.box[2] - data.box[0]
  // 빛은 촘촘한 땅에서 재고, 그물은 눈에 안 띄는 만큼만 성기게 한다: 캠퍼스 안은 높이 3cm, 기울기 .05까지
  const slopes = new Float32Array(n * n * 3), shade = (h: Float32Array) => {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, l = i ? 1 : 0, r = i < n - 1 ? 1 : 0, u = j ? n : 0, d = j < n - 1 ? n : 0
      const nx = (h[k - l] - h[k + r]) / ((l + r) * ground.step), nz = (h[k - u] - h[k + d]) / ((u + d) / n * ground.step), s = 1 / Math.hypot(nx, 1, nz)
      slopes[k * 3] = nx * s; slopes[k * 3 + 1] = s; slopes[k * 3 + 2] = nz * s
    }
  }
  const strict = Float32Array.from({ length: n * n }, (_, k) => ground.fine(k % n, Math.floor(k / n)) ? 1 : .25), miss = (h: Float32Array) => (k: number, a: number, b: number) => strict[k] * Math.max(Math.abs(h[k] - (h[a] + h[b]) / 2) / .03,
    Math.abs(slopes[k * 3] - (slopes[a * 3] + slopes[b * 3]) / 2) / .05, Math.abs(slopes[k * 3 + 2] - (slopes[a * 3 + 2] + slopes[b * 3 + 2]) / 2) / .05)
  /** 땅 그물을 구역으로 나눠 land에 담는다. 그물이 쓰는 점만 남긴다 */
  const land = new THREE.Group(), lay = (h: Float32Array) => {
    shade(h); const index = thin(n, miss(h)), cells = new Map<number, number[]>(), wide = Math.ceil(220 / ground.step)
    for (const [x0, x1, z0, z1] of yard.lids) ground.around([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], .2, k => slopes.set([0, 1, 0], k * 3)) // 판 자리의 비탈 그늘이 둘레로 번지지 않게
    for (let t = 0; t < index.length; t += 3) { let i = 0, j = 0; for (let c = 0; c < 3; c++) { i += index[t + c] % n; j += Math.floor(index[t + c] / n) } const key = Math.floor(j / 3 / wide) * 64 + Math.floor(i / 3 / wide), cell = cells.get(key); if (cell) cell.push(t); else cells.set(key, [t]) }
    for (const tile of land.children.splice(0) as THREE.Mesh[]) tile.geometry.dispose()
    // 꺼진 자리에 걸친 면은 그 모양대로 오려 따로 담는다
    const spare: number[] = [], pits = ground.pits.map(p => ({ ...p, box: boxOf(p.ring) }))
    for (const [key, cell] of cells) cells.set(key, cell.filter(t => { if (!pits.length) return true
      const tri = [0, 1, 2].map((c): Point => { const k = index[t + c]; return ground.point(k % n, Math.floor(k / n)) }), xs = tri.map(p => p[0]), zs = tri.map(p => p[1]), near = pits.filter(({ box }) => Math.max(...xs) > box[0] && Math.min(...xs) < box[2] && Math.max(...zs) > box[1] && Math.min(...zs) < box[3]); if (!near.length) return true
      const parts = near.reduce<Point[][]>((list, pit) => list.flatMap(part => outside(part, pit.ring)), [tri]); if (parts.length === 1 && parts[0].length === 3 && Math.abs(Math.abs(area(parts[0])) - Math.abs(area(tri))) < 1e-3) return true
      const [a, b, c] = tri, whole = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), put = ([x, z]: Point) => { const v = ((b[0] - a[0]) * (z - a[1]) - (x - a[0]) * (b[1] - a[1])) / whole, u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (z - a[1])) / whole, of = (list: Float32Array, o = 0, w = 1) => [1 - u - v, u, v].reduce((sum, f, i) => sum + f * list[index[t + i] * w + o], 0); spare.push(x, of(h), z, (x - data.box[0]) / span, (z - data.box[1]) / span, of(slopes, 0, 3), of(slopes, 1, 3), of(slopes, 2, 3)) }
      for (const part of parts) for (let i = 2; i < part.length; i++) { put(part[0]); put(part[i - 1]); put(part[i]) }
      return false }))
    if (spare.length) { const g = new THREE.BufferGeometry(), pick = (from: number, size: number) => new THREE.Float32BufferAttribute(spare.filter((_, i) => i % 8 >= from && i % 8 < from + size), size); g.setAttribute('position', pick(0, 3)); g.setAttribute('uv', pick(3, 2)); g.setAttribute('normal', pick(5, 3)); g.setIndex(Array.from({ length: spare.length / 8 }, (_, i) => i)); const tile = new THREE.Mesh(g, landMaterial); tile.receiveShadow = true; tile.userData.ground = true; land.add(tile) }
    const mine = new Int32Array(n * n)
    for (const cell of cells.values()) {
      const used: number[] = [], order = cell.flatMap(t => [0, 1, 2].map(c => { const k = index[t + c]; if (!mine[k]) { used.push(k); mine[k] = used.length } return mine[k] - 1 })), position = new Float32Array(used.length * 3), uv = new Float32Array(used.length * 2), normal = new Float32Array(used.length * 3)
      used.forEach((k, i) => { const [x, z] = ground.point(k % n, Math.floor(k / n)); position.set([x, h[k], z], i * 3); uv.set([(x - data.box[0]) / span, (z - data.box[1]) / span], i * 2); normal.set(slopes.subarray(k * 3, k * 3 + 3), i * 3); mine[k] = 0 })
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setIndex(order)
      const tile = new THREE.Mesh(g, landMaterial); tile.receiveShadow = true; tile.userData.ground = true; land.add(tile)
    }
  }
  const lamps = lampSpots(data, street, (x, z) => built(x, z) || onRoad(x, z) || YARDS[campus].clear.some(ring => inRing(x, z, ring))), dugRings = decks.map(d => d.ring), painter = new Painter(campus, data, street, dugRings, outlines, lamps, light ? 2048 : 3072, light ? 2048 : 2560); await pause()
  const grass = { value: new THREE.Vector4(1, 1, 1, 0) }, litter = new Litter(data.box, light)
  const landMaterial = new THREE.MeshStandardMaterial({ map: painter.map, emissiveMap: painter.glow, emissive: '#ffcf94', emissiveIntensity: 0, roughness: 1 })
  landMaterial.onBeforeCompile = shader => { // 보는 곳은 촘촘한 그림으로 바꾸고, 가까이서도 밋밋하지 않게 잔 얼룩을 넣는다
    shader.uniforms.kNear = painter.near; shader.uniforms.kSpot = { value: painter.spot }; shader.uniforms.kScale = painter.scale; shader.uniforms.kGrass = grass; Object.assign(shader.uniforms, grainUniforms(), { kLitter: { value: litter.map }, kFall: litter.on, kSnow: snow })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;varying float vUp;varying vec3 vSide;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot=position.xz;vUp=normal.y;vSide=vec3(normal.x,position.y,normal.z);')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + GRAIN_HEAD + SOFT + 'uniform sampler2D kNear;uniform float kScale;uniform vec4 kSpot,kGrass;varying vec2 vSpot;varying float vUp;varying vec3 vSide;float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}'
      + snowHead('ns') + '\nuniform sampler2D kLitter;uniform float kFall;float leafy(vec2 p,float c){float a=ns(p*1.3)*.5+ns(p*4.1+7.)*.5,fine=(ns(p*vec2(15.,13.)+3.)*.6+ns(p*31.)*.4-.5)*(1.-smoothstep(.03,.16,c));return .42+.95*a+1.15*fine;}')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=diffuseColor.rgb*2.8;') // 등불도 바닥 결을 따라 비친다
      .replace('#include <map_fragment>', `#include <map_fragment>
vec4 kc=texture2D(kNear,vSpot*kScale);vec2 ke=min(vSpot-kSpot.xy,kSpot.zw-vSpot)*kScale,kdx=dFdx(vSpot),kdy=dFdy(vSpot);float inside=smoothstep(0.,.06,min(ke.x,ke.y)),coarse=max(length(kdx),length(kdy));int kind=0;ivec2 whole=textureSize(kNear,0);
if(inside>0.){ // 풀과 흙은 가장자리가 들쭉날쭉하게 넘어온다
#define KIND(p) int(texelFetch(kNear,ivec2(fract((p)*kScale)*vec2(whole)),0).a*17.+.5)
kind=KIND(vSpot);if(coarse<.03){vec2 off=vec2(ns(vSpot*19.)-.5,ns(vSpot*19.+47.)-.5)*.13;int k2=KIND(vSpot+off);if(k2!=kind&&(SOFT(k2)||SOFT(kind))){kind=k2;kc=textureLod(kNear,(vSpot+off)*kScale,0.);}}
diffuseColor.rgb=mix(diffuseColor.rgb,kc.rgb,inside);if(kind==1){ // 닳은 차선과 실금
float road=ns(vSpot*2.1),paint=smoothstep(.3,.55,max(diffuseColor.r,diffuseColor.g))*smoothstep(.52,.8,ns(vSpot*vec2(13.,11.))*.6+road*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.245,.235),paint*.42*inside);
if(coarse<.04)diffuseColor.rgb*=1.-.34*(1.-smoothstep(.002,.012+coarse*.25,abs(ns(vSpot*.42+road*.3)-.5)))*smoothstep(.5,.66,ns(vSpot*.075+30.))*(1.-coarse*25.)*inside;}
diffuseColor.rgb*=mix(vec3(1.),kgrain(vSpot,kind,kdx,kdy),inside);}
float green=smoothstep(.0,.12,diffuseColor.g-max(diffuseColor.r,diffuseColor.b)),near=kind==0||green>.5?smoothstep(60.,4.,vFogDepth)*(kind==0?1.:.25):0.;diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),kGrass.w)*kGrass.rgb,green);
diffuseColor.rgb*=1.+(ns(vSpot*.07)-.5)*.2*green+(ns(vSpot*.9)-.5)*(.05+.14*green)+(near>0.?((ns(vSpot*5.)-.5)*(.05+.18*green)+(ns(vSpot*vec2(23.,17.))-.5)*(.06+.2*green))*near:0.);
float steep=smoothstep(.78,.6,vUp);if(steep>0.){ // 비탈은 덩굴이 덮었다. 위에서 본 무늬는 늘어지니 옆에서 본 무늬를 섞는다
vec3 face=vec3(vSide.x,vUp,vSide.z);face*=face;face/=face.x+face.y+face.z;float far=max(coarse,fwidth(vSide.y));
float leaf=leafy(vec2(vSpot.y,vSide.y),far)*face.x+leafy(vSpot,far)*face.y+leafy(vec2(vSpot.x,vSide.y),far)*face.z;
diffuseColor.rgb=mix(diffuseColor.rgb,${campus === 'nature' ? 'vec3(.17,.23,.1)' : 'vec3(.27,.31,.17)'}*max(leaf,.12),steep*.96);}
${LITTER}
#define SNOWY(k) (SOFT(k)?1.:(k)==1?.34:(k)==11?.9:(k)==0?bare:.58)
if(kSnow>0.){float gray=dot(diffuseColor.rgb,vec3(.3,.6,.1)),dull=1.-smoothstep(.02,.07,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));float bare=dull>.5&&gray<.2||gray>.6||diffuseColor.r-diffuseColor.b>.3?.34:.58,cover=SNOWY(kind);
if(inside>0.&&coarse<.03){vec2 g=(vSpot+vec2(ns(vSpot*19.)-.5,ns(vSpot*19.+47.)-.5)*.13)*kScale*vec2(whole)-.5,f=smoothstep(0.,1.,fract(g));g=floor(g)+.5; // 바닥이 바뀌는 자리를 칸 사이로 고르게 잇는다. 안 그러면 톱니가 보인다
#define AT(x,y) SNOWY(KIND((g+vec2(x,y))/(kScale*vec2(whole))))
cover=mix(mix(AT(0,0),AT(1,0),f.x),mix(AT(0,1),AT(1,1),f.x),f.y);}
diffuseColor.rgb=snowed(diffuseColor.rgb,vSpot,mix(cover,1.,smoothstep(.2,.4,green)),coarse);}`) // 눈: 풀밭은 다 덮고, 쓸어 낸 보도와 찻길에는 얼룩으로
  }
  scene.add(land, rim(data, ground, painter.land, campus))
  for (const a of data.areas) if (a.k === 'water') {
    const y = Math.max(...a.p.map(p => ground.at(...p))) + .12
    const water = new THREE.Mesh(new THREE.ShapeGeometry(toShape(a.p)).rotateX(-Math.PI / 2).translate(0, y, 0), new THREE.MeshStandardMaterial({ color: campus === 'nature' ? '#2f4f40' : '#4f8ea6', roughness: .12, metalness: .55 })); water.receiveShadow = true; scene.add(water)
  }

  const level = (x: number, z: number) => { let best = ground.at(x, z); for (const d of decks) if (within(x, z, d.box) && inRing(x, z, d.ring)) best = Math.max(best, d.at(x, z)); return best }
  const yard = await furnishYards(campus, level, (ring, at) => { decks.push({ ring, at, box: boxOf(ring) }) }, (x, z) => ground.at(x, z), pause); scene.add(...yard.objects); for (const b of yard.blocks) blocks.push({ ...b, box: boxOf(b.ring) })
  painter.shine(yard.lights); await pause()
  if (yard.lids.length) { // 판 땅을 덮는 판: 땅과 같은 그림
    const at: number[] = [], paint: number[] = []; for (const [x0, x1, z0, z1, y0, y1] of yard.lids) for (const [x, z, y] of [[x0, z0, y0], [x0, z1, y1], [x1, z1, y1], [x0, z0, y0], [x1, z1, y1], [x1, z0, y0]]) { at.push(x, y, z); paint.push((x - data.box[0]) / span, (z - data.box[1]) / span) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(paint, 2)); g.computeVertexNormals(); const lid = new THREE.Mesh(g, landMaterial); lid.receiveShadow = true; lid.userData.ground = true; scene.add(lid)
  }
  lay(ground.heights); await pause()
  // 문 앞 한 걸음 폭도 비운다
  const doorways: Way[] = placesOf(campus).flatMap(({ id }) => { const e = entryOf(id); if (!e) return []; const dx = e.front[0] - e.door[0], dz = e.front[1] - e.door[1], d = Math.hypot(dx, dz) || 1, u: Point = [dx / d, dz / d], long = d + e.back, at = (s: number, o: number): Point => [e.door[0] + u[0] * s - u[1] * o, e.door[1] + u[1] * s + u[0] * o]; return [{ ring: [at(0, -.7), at(long, -.7), at(long, .7), at(0, .7)], at: e.low ? (x: number, z: number) => ground.at(x, z) : level }] })
  const ways = [...yard.ways, ...works.decks, ...doorways], trees = new Trees(campus, data, street, ground, outlines, built, light, level, yard.plants, ways, { map: painter.glow, box: new THREE.Vector3(data.box[0], data.box[1], span) }), { bulbs, poles } = lampMeshes(lamps, ground)
  const cars = parkCars(campus, data, ground, built, (x, z) => campus === 'nature' && YARDS.nature.clear.some(ring => inRing(x, z, ring)), lamp); if (cars) { scene.add(cars.group)
    for (const { x, y, z, yaw } of cars.spots) { const c = Math.cos(yaw), s = Math.sin(yaw), ring = [[-.88, -2.15], [.88, -2.15], [.88, 2.15], [-.88, 2.15]].map(([a, d]): Point => [x + a * c + d * s, z - a * s + d * c]); blocks.push({ ring, box: boxOf(ring), top: y + 1.45, bottom: y - .5 }) } } // 세운 차는 뚫고 지나가지 않는다
  await pause()
  trees.group.name = 'trees'; scene.add(trees.group, bulbs, poles, ...furnish(campus, data, street, ground, (x, z) => built(x, z) || YARDS[campus].clear.some(ring => inRing(x, z, ring))))

  release(scene, new Set([painter.map, painter.glow])); await pause()
  const pools = yard.objects.flatMap(o => o.userData.pool ? [o.userData.pool as Pool] : []) // lighten 뒤에는 목록이 비워진다
  const skim = lighten(scene, new Set([land, ...[...models.values()].map(m => m.group)]))
  yard.objects.length = around.length = 0 // 나누기 전의 큰 덩어리(30MB쯤)를 붙들지 않게
  await pause()
  const buses = new Buses(campus, data, street, ground, light, calm); scene.add(buses.group) // 움직이므로 합치기(lighten) 뒤에 넣는다
  const koi = pools.length ? new Koi(pools) : null; if (koi) scene.add(koi.group)
  let close = false, afoot = false, regrow = false

  const alive = (model?: Model) => !model || model.group.visible
  // 가까운 것만 본다: 8m 칸마다 걸리는 벽과 바닥을 적어 둔다
  const shelf = <T extends { box: number[] }>(all: T[]) => { const cells = new Map<number, T[]>(), key = (i: number, j: number) => i * 4096 + j; for (const one of all) for (let i = Math.floor((one.box[0] - 2) / 8); i <= Math.floor((one.box[2] + 2) / 8); i++) for (let j = Math.floor((one.box[1] - 2) / 8); j <= Math.floor((one.box[3] + 2) / 8); j++) { const k = key(i, j), list = cells.get(k); if (list) list.push(one); else cells.set(k, [one]) } const none: T[] = []; return (x: number, z: number) => cells.get(key(Math.floor(x / 8), Math.floor(z / 8))) ?? none }
  const decksAt = shelf(decks), blocksAt = shelf(blocks)
  const floor = (x: number, z: number, from = Infinity) => {
    let best = ground.at(x, z)
    for (const d of decksAt(x, z)) if (alive(d.model) && within(x, z, d.box) && inRing(x, z, d.ring)) { const y = d.at(x, z); if (y > best && y <= from + STEP) best = y }
    if (from < 1e8) for (const b of blocksAt(x, z)) if (b.top > best && b.top <= from + LEDGE && b.bottom < b.top && within(x, z, b.box) && alive(b.model) && inRing(x, z, b.ring)) best = b.top // 디딤돌, 관람석, 지붕
    return best
  }
  const [bx0, bz0, bx1, bz1] = [data.box[0] + 6, data.box[1] + 6, data.box[2] - 6, data.box[3] - 6]
  const hits = (b: Block, level: number) => alive(b.model) && b.top > level + LEDGE && b.bottom < level + 1.8
  const push = (x: number, z: number, r: number, level: number): Point => {
    for (let pass = 0; pass < 3; pass++) {
      let moved = false
      for (const b of blocksAt(x, z)) {
        if (!within(x, z, b.box, r) || !hits(b, level)) continue
        const inside = inRing(x, z, b.ring); let best = Infinity, px = 0, pz = 0
        for (let i = 0; i < b.ring.length; i++) { const [ax, az] = b.ring[i], [cx, cz] = b.ring[(i + 1) % b.ring.length], dx = cx - ax, dz = cz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(x - qx, z - qz); if (d < best) { best = d; px = qx; pz = qz } }
        if (!inside && best >= r) continue
        const d = best || 1e-3, k = (inside ? -1 : 1) * (r + .001) / d; x = px + (x - px) * k; z = pz + (z - pz) * k; moved = true
      }
      const off = level > ground.at(x, z) + 9 ? null : trees.trunk(x, z, r * .6); if (off) { [x, z] = off; moved = true }
      if (!moved) break
    }
    return [Math.max(bx0, Math.min(bx1, x)), Math.max(bz0, Math.min(bz1, z))]
  }
  const clear = (x: number, z: number, r: number, level: number) => x > bx0 && x < bx1 && z > bz0 && z < bz1 && !blocksAt(x, z).some(b => within(x, z, b.box, r) && hits(b, level) && (inRing(x, z, b.ring) || edgeDistance(x, z, b.ring) < r)) && !(level < ground.at(x, z) + 9 && trees.stands(x, z, r * .6))
  const blocked = (x: number, z: number, level = floor(x, z)) => x < bx0 || x > bx1 || z < bz0 || z > bz1 || blocksAt(x, z).some(b => within(x, z, b.box) && hits(b, level) && inRing(x, z, b.ring))
  const roof = (x: number, z: number) => { let best: number | null = null; for (const b of blocksAt(x, z)) if (within(x, z, b.box, 1) && alive(b.model) && (best === null || b.top > best) && inRing(x, z, b.ring)) best = b.top; return best }
  const down = new THREE.Raycaster(), below = new THREE.Vector3(0, -1, 0)
  const perch = (from: Point, level: number, path: (to: Point, y: number) => [number, number, number][]) => {
    let spare: { at: Point; level: number } | null = null
    for (let r = 0; r <= 24; r += r < 4 ? 1 : 2) for (let i = 0, n = r ? Math.max(6, Math.round(r * 2.5)) : 1; i < n; i++) {
      const a = i / n * Math.PI * 2 + r, x = from[0] + Math.cos(a) * r, z = from[1] + Math.sin(a) * r, y = floor(x, z, level)
      if (!clear(x, z, .6, y) || trees.stands(x, z, .6)) continue
      if (path([x, z], y).some(([px, pz, py]) => blocked(px, pz, py))) continue // 가는 길에 건물이 걸린다
      spare ??= { at: [x, z], level: y }
      if (trees.bushy(x, z, y) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => Math.abs(floor(x + dx * .6, z + dz * .6, y) - y) > .75)) continue
      const roofs = [...models.values()].filter(m => alive(m) && m.rings.some(ring => inRing(x, z, ring))).map(m => m.group)
      if (roofs.length) { down.set(new THREE.Vector3(x, y + 60, z), below); down.far = 59.6; if (down.intersectObjects(roofs, true).some(h => h.point.y < y + 2.2)) continue } // 지붕 위 물건 속
      return { at: [x, z] as Point, level: y }
    }
    return spare
  }
  const shades = [...models.values()].flatMap(model => model.rings.map(ring => ({ model, ring, box: boxOf(ring) })))
  const covered = (eye: THREE.Vector3, target: { center: Point; top: number }, own?: Model) => {
    const dx = target.center[0] - eye.x, dz = target.center[1] - eye.z, dy = target.top + 5 - eye.y, steps = Math.ceil(Math.hypot(dx, dz) / 4)
    for (let i = 1; i < steps; i++) { const t = i / steps, x = eye.x + dx * t, z = eye.z + dz * t; if (shades.some(s => s.model !== own && s.model.top > eye.y + dy * t && within(x, z, s.box) && s.model.group.visible && inRing(x, z, s.ring))) return true }
    return false
  }

  const tufts = light ? null : new Tufts(campus === 'human' ? '#95b06f' : '#83a04f', grass, { map: painter.glow, box: new THREE.Vector3(data.box[0], data.box[1], span), land: landMaterial }, (x, z) => painter.green(x, z), (x, z) => ground.at(x, z), (x, z) => floor(x, z)); if (tufts) scene.add(tufts.mesh)

  await Promise.all([sheets.ready, sketched(), pause()])
  let paths: Paths | null = null
  const target = (id: string | Spot): Target => { if (typeof id !== 'string') return id; if (!models.has(id) && VIEWS[id]) return { at: VIEWS[id].stand }; const entry = entryOf(id), rings = models.get(id)?.rings; return entry ? { at: entry.front, low: entry.low ?? undefined, rings } : { at: rings ? models.get(id)!.center : campuses[campus].gate.at, rings } }
  /** 문이 여럿이면 문마다 */
  const targets = (id: string | Spot): Target[] => [target(id), ...typeof id === 'string' ? otherFronts(id).map((at): Target => ({ at, rings: models.get(id)?.rings })) : []]
  /** 1m 칸마다 걷기 좋은 정도: 포장 1, 큰찻길과 풀밭은 더 크게 */
  const footing = () => {
    const [x0, z0, x1] = data.box, n = Math.ceil(x1 - x0), out = Float32Array.from(painter.lawn(n), v => v ? 4 : 1), bed = new Float32Array(n * n).fill(-1e9), sheet = document.createElement('canvas'); sheet.width = sheet.height = n; const c = sheet.getContext('2d', { willReadFrequently: true })!
    // 찻길은 비싸게, 횡단보도는 싸게 쳐서 보도로 다니다 건널 곳에서 건넌다
    c.fillStyle = '#000'; c.fillRect(0, 0, n, n); c.translate(-x0, -z0); const stroke = (p: Point[], w: number, tone: string) => { c.lineWidth = w; c.strokeStyle = tone; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.stroke() }
    for (const l of street.lanes) if (l.w >= 5.5) stroke(l.p, l.w - .6, l.campus ? '#00f' : '#f00'); for (const { x, z, u, w, depth } of street.crossings) stroke([[x + u[1] * (w / 2 + 1), z - u[0] * (w / 2 + 1)], [x - u[1] * (w / 2 + 1), z + u[0] * (w / 2 + 1)]], depth, '#0f0')
    for (const { p: [a, b, more], w, tone } of YARDS[campus].lines ?? []) if (!more && tone && /^#(?!e2deca)[ef].[ef].[def]/.test(tone) && w > .4 && w < .6 && Math.hypot(b[0] - a[0], b[1] - a[1]) < 5.5) stroke([a, b], 1.6, '#0f0') // 손으로 그린 횡단보도
    const road = c.getImageData(0, 0, n, n).data; for (let i = 0; i < out.length; i++) { const [r, g, b] = road.subarray(i * 4); if (g > 120) out[i] = 1; else if (r > 120) out[i] = 3; else if (b > 120) out[i] = 1.7 }
    // 떨기가 우거진 화단은 막혀 있지 않아도 돌아간다
    for (const t of trees.list) if (low(t.kind)) { const r = t.s + .4; for (let z = Math.floor(t.z - r); z <= t.z + r; z++) for (let x = Math.floor(t.x - r); x <= t.x + r; x++) { const i = Math.floor(z - z0) * n + Math.floor(x - x0); if (Math.hypot(x + .5 - t.x, z + .5 - t.z) < r) { out[i] = 12; bed[i] = Math.max(bed[i], t.y) } } }
    return (x: number, z: number, level?: number) => { const i = Math.floor(z - z0) * n + Math.floor(x - x0); return level === undefined ? out[i] ?? 4 : Math.abs(bed[i] - level) < 1.2 ? 12 : 1 } // 단 위의 화단도 돌아간다
  }
  const cats = new Cats(campus, { floor, blocked }); scene.add(cats.group)
  const birds = new Birds(campus, { floor, blocked, roof, plants: trees.list }, light); scene.add(birds.group)
  const drift = new Drift(trees.list, floor, light); scene.add(drift.mesh)
  return {
    plants: trees.list, ways, buses, cats, koi, birds, drift, scene, ground, land, models, blocks, decks, floor, push, blocked, roof, perch, covered, box: data.box, plan: painter.plan,
    settle: renderer => painter.release(renderer, Math.ceil(data.box[2] - data.box[0])),
    busy: () => painter.busy, advance(renderer, count) { const done = painter.advance(renderer, count); if (done) regrow = true; return done },
    thin(eye, view, sun) { if (view && tufts) { tufts.move(eye.x, eye.z, eye.y, afoot && eye.y - floor(eye.x, eye.z) < 4, regrow); regrow = false } skim(view ? eye : null); trees.thin(eye); trees.cull(view ?? null, sun ?? null); cars?.cull(eye, close, view ?? null, sun ?? null) },
    grow: now => trees.tick(now),
    focus(x, z, size, walking) { painter.focus(x, z, size); afoot = walking; close = walking || size < 400; trees.focus(x, z, close) },
    route(from, to) {
      paths ??= new Paths({ box: data.box, floor, soil: (x, z) => ground.at(x, z), push, clear, cost: footing() }); let best: Path | null = null
      for (const a of targets(from)) for (const b of targets(to)) { const path = paths.find(a, b); if (path && (!best || path.meters / 75 + path.climb / 10 < best.meters / 75 + best.climb / 10)) best = path }
      return best
    },
    entry(id) { // 문에서 바깥으로, 막히지 않는 데까지 열 걸음쯤 물러선다
      const e = entryOf(id), view = VIEWS[id]; if (!e) return view ? { at: view.stand, level: floor(...view.stand), look: [view.face[0], view.face[1]] } : null
      const dx = e.front[0] - e.door[0], dz = e.front[1] - e.door[1], d = Math.hypot(dx, dz); let at = e.front, level = floor(...at, e.low === null ? undefined : ground.at(...at) + e.low)
      for (let m = 1; m <= e.back; m++) { const p: Point = [e.front[0] + dx / d * m, e.front[1] + dz / d * m], y = floor(...p, level), q = push(...p, .6, y); if (Math.abs(y - level) > .75 || Math.hypot(q[0] - p[0], q[1] - p[1]) > .02) break; at = p; level = y }
      return { at: push(...at, .6, level), level, look: e.door }
    },
    setSeason(season) { trees.setSeason(season); setBloom(season); drift.setSeason(season); litter.set(season, trees.list); snow.value = season === 'winter' ? 1 : 0; tinted.value = season === 'autumn' ? 1 : 0; const [r, g, b, dry] = ({ spring: [1.2, 1.1, .86, .3], summer: [1, .97, 1, .08], autumn: [1.18, 1, .78, .25], winter: [1.3, 1.1, .8, .8] })[season]; grass.value.set(r, g, b, dry) },
    setLights(level) {
      lamp.value = level; trees.setLights(level); buses.setLights(level); birds.setNight(level > .5); drift.setLights(level); landMaterial.emissiveIntensity = level * .95; bulbs.material.color.set(level ? '#ffe2ad' : '#dfe3e4')
      scene.traverse(object => { if (object instanceof THREE.Mesh && (object.userData.glass || object.userData.lamplit)) (object.material as THREE.MeshStandardMaterial).emissiveIntensity = level * (object.userData.lamplit ?? .3); object.userData.lamp?.(level) })
    },
    dispose() {
      painter.dispose(); litter.dispose(); dropGrains(sheets.map); buses.dispose(); cats.dispose(); drop(scene)
      scene.traverse(object => { if (object instanceof THREE.Mesh || object instanceof THREE.Points) { object.geometry.dispose(); (object.material as THREE.Material).dispose(); if (object instanceof THREE.InstancedMesh) object.dispose() } })
    },
  }
}

/** 거리뷰에서 본 높이와 벽 색: x, z, 높이, 색. 지붕은 낮은 모임지붕 */
const LOW: [number, number, number, string][] = [[55, -279, 2.2, '#a8705c']]
/** 주변 건물. 하나로 합쳐 그린다. 벽 색과 간판은 장식. */
function town(campus: CampusId, data: MapData, ground: Ground, named: Set<string>, roads: Point[][], each: (ring: Point[], top: number) => void) {
  const towers: THREE.BufferGeometry[] = [], sides: THREE.BufferGeometry[] = [], roofs: THREE.BufferGeometry[] = [], tint = new THREE.Color(), b = new Builder(), foot = (p: Point) => ground.at(...p)
  const streetSide = (a: Point, c: Point) => { const x = (a[0] + c[0]) / 2, z = (a[1] + c[1]) / 2; if (Math.hypot(c[0] - a[0], c[1] - a[1]) < 3) return false; const nx = -(c[1] - a[1]), nz = c[0] - a[0]; return roads.some(line => line.some((p, i) => { if (!i) return false; const q = line[i - 1], dx = p[0] - q[0], dz = p[1] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz || 1))), vx = q[0] + dx * t - x, vz = q[1] + dz * t - z; return Math.hypot(vx, vz) < 15 && vx * nx + vz * nz > 0 })) }
  const paint = (g: THREE.BufferGeometry, color: string) => { tint.set(color); const count = g.getAttribute('position').count, values = new Float32Array(count * 3); for (let i = 0; i < count; i++) values.set([tint.r, tint.g, tint.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(values, 3)); return g }
  const lots = (campus === 'human' ? SHOP_LOTS : []).map(lot => ({ lot, box: boxOf(lot) })), taken = (ring: Point[]) => { const [x0, z0, x1, z1] = boxOf(ring); return lots.some(({ lot, box }) => x1 >= box[0] && x0 <= box[2] && z1 >= box[1] && z0 <= box[3] && (inRing(...middle(ring), lot) || inRing(...middle(lot), ring) || ring.some(p => inRing(...p, lot)))) } // 정문 건너편은 shops.ts
  const human = campus === 'human'
  data.buildings.forEach((source, i) => {
    const front = human ? ROW_HOUSES[source.id] : undefined, building = front ? { ...source, p: front.p ?? source.p, h: front.h, wall: front.wall, roof: front.roof } : human ? { ...source, p: clearSteps(source.p) } : source
    if (taken(building.p)) return
    if (named.has(building.id) || campus === 'nature' && Math.hypot(building.p[0][0] - 55, building.p[0][1] + 358) < 9) return // 정문 안내소는 yards.ts
    const levels = building.p.map(foot), base = levels.reduce((s, v) => s + v, 0) / levels.length, size = Math.abs(area(building.p)), close = inRing(...building.p[0], data.site) || edgeDistance(...building.p[0], data.site) < 150, low = campus === 'nature' ? LOW.find(([x, z]) => inRing(x, z, building.p)) : undefined, height = low?.[2] ?? building.h ?? (size < 40 ? 3.8 : 7.6 + i * 7 % 3 * 3.4), top = base + height, tall = height > 26
    if (building.own) { each(building.p, top); return }
    const wall = building.wall ?? (low ? low[3] : tall ? (campus === 'human' ? ['#e9dfcc', '#d9a273', '#e6e1d6', '#b98d74'] : ['#e8e6df', '#e3e4e2', '#e9e2d4', '#e8e6df'])[i % 4] : campus === 'human' ? ['#8f675b', '#cfc9bd', '#a07a6b', '#d9d5cb', '#b9a48f', '#bdbbb6', '#7f5c53', '#c9c5bd', '#d6cbb4', '#a8a6a3', '#94705f'][i * 5 % 11] : ['#d9d3c5', '#c8c7c1', '#c9b194', '#d5d6d3'][i % 4]), roof = building.roof ?? (tall ? '#b9bab4' : campus === 'human' ? ['#5b8a68', '#74453f', '#a3a39d', '#5a5d5f', '#4f7c5c', '#b4b0a6', '#7d4f47', '#8b8c88', '#69917a', '#4a4d50', '#a9a69c', '#9a9d9a', '#4c86b0'][i * 5 % 13] : ['#a9aaa3', '#7f9f8b', '#b8b2a6'][i % 3])
    const park = tall && campus === 'human' && building.p[0][0] < -380 // 길 건너 아파트 단지
    if (park) gables(b, building.p, base, top)
    if (park) towers.push(paint(walls([building.p], { base, top, bay: SKINS.tower.bay, foot, down: true, id: i % 97 }), '#ffffff'))
    else sides.push(paint(walls([building.p], { base, top, bay: SKINS.around.bay, foot, down: true, id: i % 97 + (building.id === '1147326647' ? 1000 : human ? 2000 : 0), shop: height > 5 && !front ? streetSide : undefined }), wall))
    const flat = new THREE.ShapeGeometry(toShape(building.p)).rotateX(-Math.PI / 2).translate(0, top - .35, 0).toNonIndexed(); flat.deleteAttribute('uv'); roofs.push(paint(flat, roof))
    if (low) { // 처마를 내민 모임지붕
      const c = middle(building.p), at = (p: Point, f: number, y: number) => [c[0] + (p[0] - c[0]) * f, y, c[1] + (p[1] - c[1]) * f], v: number[] = []
      building.p.forEach((p, k) => { const q = building.p[(k + 1) % building.p.length], e = [at(p, 1.08, top - .2), at(q, 1.08, top - .2), at(q, .3, top + 1.5), at(p, .3, top + 1.5)], up = (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]) < 0; for (const n of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) v.push(...e[n]) })
      const hip = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), cap = flat.clone(); cap.deleteAttribute('color'); cap.translate(-c[0], 0, -c[1]).scale(.3, 1, .3).translate(c[0], 1.84, c[1]); hip.computeVertexNormals(); roofs.push(paint(hip, '#7a6a62'), paint(cap, '#7a6a62')); each(building.p, top); return
    }
    if (!close && !tall) { each(building.p, top); return } // 캠퍼스에서 먼 집은 난간과 옥탑 없이
    building.p.forEach((p, k) => { const q = building.p[(k + 1) % building.p.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > 1) b.box(d + .2, .7, .22, (p[0] + q[0]) / 2, top - .1, (p[1] + q[1]) / 2, tall ? '#dcdad3' : wall, -Math.atan2(q[1] - p[1], q[0] - p[0])) })
    if (human && !tall) { if (!front && height < 11.5 && building.p.length === 4 && i % 9 === 4) hipped(b, building.p, top, i); else rooftop(b, building.p, top, i, wall, !!front || edgeDistance(...building.p[0], data.site) < 80); each(building.p, top); return }
    const m = middle(building.p); if (size > 75 && inRing(...m, building.p)) { const a = -Math.atan2(building.p[1][1] - building.p[0][1], building.p[1][0] - building.p[0][0]), k = tall ? 1.7 : 1; b.box(3.4 * k, 2.5 * k, 3 * k, m[0], top + 1.1 * k, m[1], park ? '#dfe1e2' : wall, a); if (!tall && i % 2) b.add(new THREE.CylinderGeometry(.75, .8, 1.3, 9).translate(m[0] + 2.6, top + .4, m[1] + 1), ['#e0c14c', '#5d8fc0'][i % 4 >> 1]) }
    each(building.p, top)
  })
  const rows = human ? buildRows(b, foot, id => data.buildings.find(q => q.id === id)?.p) : []
  const meshes = [new THREE.Mesh(mergeGeometries(sides), skin('around')), ...(towers.length ? [new THREE.Mesh(mergeGeometries(towers), skin('tower'))] : []), new THREE.Mesh(mergeGeometries(roofs), grained(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }))), ...b.finish()], row = human ? [...buildShops(foot, each), ...rows] : []
  ;[...sides, ...towers, ...roofs].forEach(g => g.dispose()); meshes.forEach(mesh => { mesh.castShadow = mesh.receiveShadow = true }); return [...meshes, ...row as THREE.Mesh[]]
}

/** 지도 바깥: 둘레 들판과 먼 산. 2.8km 밖은 보이는 각도 그대로 당겨 놓는다 */
function rim(data: MapData, ground: Ground, color: string, campus: CampusId) {
  const n = ground.cols, line: number[] = [], [cx, cz] = [(data.box[0] + data.box[2]) / 2, (data.box[1] + data.box[3]) / 2], mean = ground.heights.reduce((s, v) => s + v, 0) / ground.heights.length
  for (let i = 0; i < n - 1; i++) line.push(i); for (let j = 0; j < n - 1; j++) line.push(j * n + n - 1); for (let i = n - 1; i > 0; i--) line.push((n - 1) * n + i); for (let j = n - 1; j > 0; j--) line.push(j * n)
  const rows = far[campus], turns = rows[0].length, spots: number[] = [], tones: number[] = [], haze: number[] = [], index: number[] = [], tone = new THREE.Color(), plain = new THREE.Color(color), low = new THREE.Color(campus === 'human' ? '#b4b3a8' : '#8fa673'), wood = new THREE.Color(campus === 'human' ? '#3c5a33' : '#2f4d2a')
  const put = (x: number, y: number, z: number, away: number, wooded: number, seam: number) => { spots.push(x, y, z); tone.copy(plain).lerp(low, 1 - seam).lerp(wood, wooded).toArray(tones, tones.length); haze.push(.04 + .84 * (1 - Math.exp(-away / 11500)), seam, wooded); return spots.length / 3 - 1 }
  const ring = rows.map((row, i) => row.map((y, t) => {
    const r = far.rings[i], at = r > 2800 ? 2800 + (r - 2800) * .08 : r, a = t / turns * Math.PI * 2, floor = Math.min(...[-9, -6, -3, 0, 3, 6, 9].map(d => row[(t + d + turns) % turns]))
    return put(cx + Math.sin(a) * at, mean + (y - mean) * at / r, cz - Math.cos(a) * at, r, Math.min(1, Math.max(0, (y - floor - (campus === 'human' ? 12 : 5)) / (campus === 'human' ? 35 : 20))), Math.max(0, 1 - (r - 1100) / 700))
  }))
  const edge = line.map(k => put(ground.point(k % n, 0)[0], ground.heights[k] - .3, ground.point(0, Math.floor(k / n))[1], 0, 0, 1)), near = (k: number) => { const a = Math.atan2(spots[edge[k] * 3] - cx, cz - spots[edge[k] * 3 + 2]); return Math.round(a / Math.PI / 2 * turns + turns) % turns }
  edge.forEach((k, i) => { const next = (i + 1) % edge.length, a = near(i), c = near(next); index.push(k, ring[0][a], edge[next]); if (a !== c) index.push(ring[0][a], ring[0][c], edge[next]) })
  for (let i = 0; i < ring.length - 1; i++) for (let t = 0; t < turns; t++) { const m = (t + 1) % turns; index.push(ring[i][t], ring[i + 1][t], ring[i][m], ring[i][m], ring[i + 1][t], ring[i + 1][m]) }
  const shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)); shape.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3)); shape.setAttribute('haze', new THREE.Float32BufferAttribute(haze, 3)); shape.setIndex(index); shape.computeVertexNormals()
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })
  material.onBeforeCompile = shader => { // 안개 대신 거리마다 옅어진다. 지도와 닿는 곳은 지도와 같은 안개
    shader.uniforms.kTurn = tinted; shader.uniforms.kSnow = snow
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 haze;varying vec3 vHaze;varying vec2 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHaze=haze;vSpot=position.xz;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float kTurn,kSnow;varying vec3 vHaze;varying vec2 vSpot;float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.72+.36*ns(vSpot*.011)+.2*ns(vSpot*.06);\n{vec2 at=vSpot;float wood=vHaze.z;' + HILLS_TURN + '}').replace('#include <fog_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,max(vHaze.x,vHaze.y*smoothstep(fogNear,fogFar,vFogDepth)));')
  }
  return new THREE.Mesh(shape, material)
}
