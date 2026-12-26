import * as THREE from 'three'

/** 캔버스로 그린 그림의 메모리. 올린 뒤에는 이쪽 사본을 버리고, 캠퍼스를 닫을 때 그래픽 장치에서도 지운다.
 *  그래서 한 번 만들어 두고 다시 쓰는 그림은 캠퍼스마다 새로 만들어야 한다: `kept`에 담거나 `fresh`에 비우는 법을 적는다. */
const resets: (() => void)[] = []
export const fresh = (reset: () => void) => { resets.push(reset) }
/** 지금 연 캠퍼스 동안만 다시 쓰는 것들 */
export function kept<K, V>() { const map = new Map<K, V>(); fresh(() => map.clear()); return map }

const drawn = (value: unknown): value is THREE.CanvasTexture => value instanceof THREE.CanvasTexture
function* pictures(scene: THREE.Object3D) {
  const seen = new Set<THREE.Texture>(), all: THREE.CanvasTexture[] = []
  scene.traverse(object => { const { material } = object as THREE.Mesh; if (material) for (const one of Array.isArray(material) ? material : [material]) for (const value of Object.values(one)) if (drawn(value) && !seen.has(value)) { seen.add(value); all.push(value) } })
  yield* all
}
/** 그래픽 장치에 올라간 그림부터 캔버스를 비운다. 한 캔버스를 여럿이 나눠 쓰면 마지막 것이 올라간 뒤에. skip은 스스로 버리는 것 */
export function release(scene: THREE.Object3D, skip: ReadonlySet<THREE.Texture>) {
  const groups = new Map<object, THREE.Texture[]>()
  for (const map of pictures(scene)) {
    if (skip.has(map)) continue
    const canvas = map.image as unknown, key = canvas instanceof HTMLCanvasElement ? canvas : map.source // 옆에서 칠하는 그림(`sketch.ts`)은 아직 빈 자리라 자리로 묶는다
    const group = groups.get(key); if (group) group.push(map); else groups.set(key, [map])
  }
  for (const group of groups.values()) { let left = group.length
    for (const map of group) map.onUpdate = () => { map.onUpdate = null; if (--left) return; const image = map.image as HTMLCanvasElement | ImageBitmap, { width, height } = image; for (const one of group) one.source.data = { width, height }; if (image instanceof HTMLCanvasElement) image.width = image.height = 0; else image.close?.() }
  }
}
/** 닫을 때: 장면의 그림을 모두 지우고, 다시 쓰려고 둔 것도 비운다 */
export function drop(scene: THREE.Object3D) { for (const map of pictures(scene)) map.dispose(); for (const reset of resets) reset() }
