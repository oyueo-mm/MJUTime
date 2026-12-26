import * as THREE from 'three'
import { Builder } from './builder'
import type { Kit } from './yards'

/** 저녁이면 접는 파라솔의 천. 낮에는 펼친 것, 불이 켜지는 때부터는 접은 것만 그린다 */
export class Shades {
  readonly open = new Builder(); private readonly shut = new Builder()
  /** 기둥을 감싸고 늘어진 접힌 천. top은 꼭대기 높이 */
  fold(x: number, top: number, z: number, tone: string, long = 1.45) {
    const add = (r0: number, r1: number, y0: number, y1: number, sides = 8) => this.shut.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, sides).rotateY(x + z).translate(x, top + (y0 + y1) / 2, z), tone)
    add(.1, .035, -.34, 0); add(.15, .1, -long * .72, -.34); add(.2, .15, -long, -long * .72, 6); this.shut.add(new THREE.CylinderGeometry(.165, .165, .05, 8).translate(x, top - long * .6, z), '#55585c')
  }
  finish(k: Kit) {
    const show = (meshes: THREE.Mesh[], night: boolean) => { for (const mesh of meshes) { mesh.visible = !night; mesh.userData.lamp = (level: number) => { mesh.visible = level > 0 === night }; mesh.userData.whole = true; k.out.push(mesh) } }
    show(this.open.finish(), false); show(this.shut.finish(), true)
  }
}

/** 지붕 밑이나 북쪽 그늘의 것: 해 질 녘 빛이 회색을 누렇게 물들이므로 저녁에만 재질을 그만큼 차갑게 한다. 낮과 밤은 그대로 */
export function cooled(b: Builder, tint: [number, number, number] = [.86, .94, 1.04]) {
  return b.finish().map(mesh => { const { color } = mesh.material as THREE.MeshStandardMaterial; mesh.userData.lamp = (level: number) => { if (level > 0 && level < 1) color.setRGB(...tint); else color.set('#ffffff') }; return mesh })
}
