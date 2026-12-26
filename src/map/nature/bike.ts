import * as THREE from 'three'
import type { Builder } from '../builder'

export const BIKES = ['#2b2d2f', '#c8cccd', '#9b2f2a', '#2f3d57', '#e3e4e0', '#3a3d3f']
/** 세워 둔 오토바이. 앞은 yaw 방향, 길이 1.8m. 두 바퀴가 온전히 보이게 몸통은 바퀴 위에 얹는다 */
export function bike(b: Builder, y: number, x: number, z: number, yaw: number, tone: string, crate = true) {
  const s = Math.sin(yaw), c = Math.cos(yaw), dark = '#26292b', metal = '#9ea5a8'
  /** q는 앞뒤, h는 높이, tip은 앞으로 숙인 각 */
  const put = (q: number, h: number, w: number, high: number, d: number, t: string, tip = 0, o = 0) => b.add(new THREE.BoxGeometry(w, high, d).rotateX(tip).rotateY(yaw).translate(x + s * q + c * o, y + h, z + c * q - s * o), t)
  for (const q of [-.6, .62]) { const at = [x + s * q, y + .285, z + c * q] as const; b.add(new THREE.TorusGeometry(.225, .058, 7, 18).rotateY(yaw + Math.PI / 2).translate(...at), '#1b1d1e'); b.add(new THREE.CylinderGeometry(.165, .165, .05, 14).rotateZ(Math.PI / 2).rotateY(yaw).translate(...at), metal); b.add(new THREE.CylinderGeometry(.05, .05, .13, 8).rotateZ(Math.PI / 2).rotateY(yaw).translate(...at), dark) }
  // 앞바퀴 덮개와 두 갈래 버팀대, 앞가리개와 등
  put(.62, .6, .13, .03, .34, tone); put(.44, .56, .13, .03, .16, tone, .6); for (const o of [-.085, .085]) put(.53, .6, .035, .68, .045, metal, -.27, o)
  put(.38, .68, .36, .54, .06, tone, -.24); put(.44, 1, .24, .2, .17, tone, -.2); put(.53, 1.01, .15, .11, .03, '#f1f0e4', -.2); put(.38, 1.1, .64, .035, .035, dark); for (const o of [-.3, .3]) { put(.4, 1.1, .1, .045, .05, '#17191a', 0, o); put(.42, 1.2, .015, .2, .015, dark, 0, o * .8); put(.42, 1.32, .11, .07, .02, dark, 0, o * .9) }
  // 발판, 엔진, 뒷몸통, 안장, 꽁무니
  put(.1, .34, .28, .07, .56, dark); put(-.22, .38, .22, .24, .36, '#55595b'); put(-.4, .68, .29, .2, .78, tone, .05); put(-.14, .54, .27, .3, .1, tone, .2); put(-.36, .82, .27, .09, .72, '#202223', .04); put(-.81, .7, .16, .07, .04, '#b3262a'); put(-.84, .52, .13, .2, .02, '#dfe3e2', .2); put(-.52, .33, .07, .08, .56, metal, -.12, .19)
  for (const o of [-.13, .13]) put(-.1, .17, .03, .34, .03, dark, 0, o); if (crate) { put(-.72, 1.02, .4, .34, .36, '#33373a'); put(-.72, 1.2, .42, .03, .38, '#1f2224') }
}
