import * as THREE from 'three'

/** 셰이더를 미리 옮긴다. 그래픽 장치가 옆에서 옮기는 동안 여기서는 캠퍼스를 짓는다.
 *  재질만 보면 정해지니 모양이 다 되기 전에 맡겨도 된다. 한 재질을 여러 쪽으로 쓰는 것은 `userData.looks`에 적어 둔다. */
type Renderer = Pick<THREE.WebGLRenderer, 'compile' | 'getRenderTarget' | 'setRenderTarget'>
/** three가 그림자를 만들 때 고르는 면(WebGLShadowMap의 shadowSide) */
const FACE = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide }
/** compile이 훑을 수 있게 재질만 바꿔 끼운 것 */
const dressed = (object: THREE.Mesh, material: THREE.Material): THREE.Mesh => Object.create(object, { material: { value: material } })
const crowd = (list: THREE.Mesh[]) => ({ traverse: (visit: (o: THREE.Object3D) => void) => list.forEach(visit), traverseVisible: () => undefined }) as unknown as THREE.Object3D

export class Warmer {
  private done = new WeakMap<THREE.Material, Set<string>>()
  private readonly target = new THREE.WebGLRenderTarget(4, 4)
  /** 그림자 재질. 여기서 쥐고 있어야 옮긴 것이 지워지지 않는다 */
  private readonly depths: THREE.MeshDepthMaterial[] = []
  /** 그림자를 만들 때 three가 쓰는 빈 장면. 빛만 같다 */
  private readonly dark = { isScene: true, fog: null, environment: null, background: null, overrideMaterial: null, traverseVisible: (visit: (o: THREE.Object3D) => void) => this.scene.traverseVisible(visit) } as unknown as THREE.Scene
  constructor(private readonly renderer: Renderer, private readonly camera: THREE.Camera, private readonly scene: THREE.Scene) {}
  private readonly plain = new Set<string>()
  private closed = false
  /** 처음 보는 재질만 맡긴다. again이면 맡긴 뒤에 달라진 것까지 모두 다시 본다(같으면 새로 옮기지 않는다) */
  add(roots: THREE.Object3D[], again = false) {
    if (this.closed) return; if (again) this.done = new WeakMap()
    const looks: THREE.Mesh[] = [], shades: THREE.Mesh[] = []
    for (const root of roots) root.traverse(object => {
      const mesh = object as THREE.Mesh; if (!mesh.isMesh && !(object as THREE.Points).isPoints && !(object as THREE.Line).isLine) return
      const { color, uv1, tangent } = mesh.geometry.attributes, crowd = mesh as THREE.InstancedMesh, shape = [crowd.isInstancedMesh, !!crowd.instanceColor, color?.itemSize, !!uv1, !!tangent].join()
      const fresh = (material: THREE.Material, key: string) => { let have = this.done.get(material); if (!have) this.done.set(material, have = new Set()); return !have.has(key) && !!have.add(key) }
      const own = Array.isArray(mesh.material) ? mesh.material : [mesh.material], { looks: more = [], shades: dark = [] } = mesh.userData as { looks?: THREE.Material[]; shades?: THREE.Material[] }
      for (const material of [...own, ...more]) {
        if (fresh(material, shape)) looks.push(dressed(mesh, material))
        if (!mesh.castShadow || !mesh.isMesh || mesh.customDepthMaterial || !fresh(material, `shade,${shape}`)) continue
        const { map, alphaMap, alphaTest } = material as THREE.MeshStandardMaterial, cut = alphaTest > 0 && !!(map || alphaMap); if (!cut && this.plain.has(shape)) continue // 오려 내지 않는 것은 모두 하나를 같이 쓴다
        const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: material.shadowSide ?? FACE[material.side], ...cut && { map, alphaMap, alphaTest } }); if (!cut) this.plain.add(shape)
        this.depths.push(depth); shades.push(dressed(mesh, depth))
      }
      if (mesh.castShadow) for (const depth of [mesh.customDepthMaterial, ...dark]) if (depth && fresh(depth, shape)) shades.push(dressed(mesh, depth))
    })
    if (looks.length) this.renderer.compile(crowd(looks), this.camera, this.scene)
    if (!shades.length) return
    const was = this.renderer.getRenderTarget(); this.renderer.setRenderTarget(this.target); this.renderer.compile(crowd(shades), this.camera, this.dark); this.renderer.setRenderTarget(was)
  }
  dispose() { this.closed = true; this.target.dispose(); for (const depth of this.depths) depth.dispose() }
}
