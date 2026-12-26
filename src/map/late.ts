import * as THREE from 'three'

/** 가까이 가야 보이는 큰 조각은 다가갈 때 받는다. 멀리서만 둘러보는 사람은 받지 않는다 */
const NEAR = 320
/** 늦게 온 것이 자리에 놓이면 부른다: 화면과 그림자를 다시 그린다 */
const waiting = new Set<() => void>()
export const onArrival = (redraw: () => void) => { waiting.add(redraw); return () => { waiting.delete(redraw) } }
export function whenNear(lod: THREE.LOD, fetch: () => Promise<void>) {
  const update = lod.update; let asked = false
  lod.update = function (camera) {
    if (!asked && camera.position.distanceTo(lod.position) < NEAR) { asked = true; fetch().then(() => waiting.forEach(redraw => redraw())).catch(() => { /* 못 받으면 멀리서 보는 꼴 그대로 */ }) }
    update.call(this, camera)
  }
}
