import * as THREE from 'three'
import type { Point } from '../campus'
import type { Yard } from '../yards'
import { curb } from './curb'
import { bars, grove, hump, kerb, line, WHITE, YELLOW, type Tree } from './draw'

/** 정문 앞 회전교차로 가운데 섬: 가운데 자리와 반지름 */
const O: Point = [69.8, -385.6], R = 3.6
const round = (r: number, n = 24): Point[] => Array.from({ length: n + 1 }, (_, i) => [O[0] + Math.cos(i / n * Math.PI * 2) * r, O[1] + Math.sin(i / n * Math.PI * 2) * r])
/** 찻길 동쪽과 서쪽 가장자리 */
const EAST: Point[] = [[81.4, -409], [80.3, -398], [80.2, -386], [79.4, -376], [78.4, -371.6]], WEST: Point[] = [[71, -415], [67, -404.4], [63.6, -395.8], [60, -394.2]]
const off = (p: Point[], d: number): Point[] => p.map(([x, z]) => [x + d, z])
const strip = (p: Point[], a: number, c: number): Point[] => [...off(p, a), ...off(p, c).reverse()]
const mix = (a: Point, c: Point, f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]
/** 두 변 사이를 메운 노란 빗금 */
const wedge = (tip: Point, a: Point, c: Point, n: number) => [line([a, tip, c], .2, YELLOW), ...Array.from({ length: n }, (_, i) => line([mix(a, tip, i / (n + 1)), mix(c, tip, (i + .7) / (n + 1))], .16, YELLOW))]

/** 정문 앞 회전교차로와 못가 나무길. 자리는 항공사진, 생김새는 거리 사진 */
export const circle: Partial<Yard> = {
  floors: [
    { ring: [...WEST, [57.6, -393.4], [56.4, -385], [57.4, -379], [58.4, -370.6], [63, -371.6], ...[...EAST].reverse()], look: 'asphalt' },
    { ring: strip(EAST, 0, .9), look: 'grass' }, { ring: strip(EAST, .9, 4), look: 'brick' }, { ring: strip(EAST, 4, 16), look: 'shade' },
    { ring: strip(WEST.slice(0, 3), -1, 0), look: 'grass' }, { ring: strip(WEST.slice(0, 3), -3.8, -1), look: 'brick' }, { ring: round(R), look: 'grass' },
  ],
  lines: [
    kerb(...EAST), kerb(...WEST), line(round(R + .5), .22, YELLOW),
    ...hump([69.6, -409], [80.4, -406.6], [-.7, 3], 9), ...bars([58.1, -393.4], [58.1, -375.6], [2.6, 0], 21, .46),
    ...wedge([75.8, -405.6], [71, -393.8], [74.2, -393], 7), ...wedge([50.6, -372.4], [57, -378.6], [57.4, -375.2], 5), ...hump([37, -361.6], [43.2, -356.8], [2.6, -2.2], 6),
    line([[63.6, -395.8], [70.6, -394]], .4), line([[52.4, -371.2], [54.6, -368]], .4), line([[70.2, -392.6], [71.4, -396]], .14), line([[76.8, -404], [76.2, -399]], .14),
  ],
  words: [[70.6, -400.6, .3, -.95, '↑', 2.4, WHITE, 1.4], [77.6, -398, 0, 1, '↑', 2.4, WHITE, 1.4]],
  clear: [[...strip(EAST, -20, 18)]],
  trees: [
    // 못가 길의 아름드리 나무와 그 뒤 숲, 난간 안 작은 소나무
    ...[-408, -402.4, -395.6, -389.4, -383.6, -377.4].map((z, i): Tree => [86 + Math.sin(i * 2.3) * .7, z, i % 3 === 1 ? 9 : 0, 1.65 + i % 2 * .15]),
    ...grove([[88.6, -412], [96, -408], [96.6, -398], [97, -384], [97.6, -371], [88, -371]], 5.4, [0, 8, 0], 1.3),
    ...[-404.6, -399.4, -392.6, -386.4].map((z): Tree => [81.4, z, 4, .75]),
    // 주차장 쪽 은행나무 줄
    ...([[68.6, -415], [66.4, -409.6], [64, -404.4], [61.9, -399.6], [59.4, -396]] as Point[]).map(([x, z], i): Tree => [x - 1.6, z, 9, 1.5 - i % 2 * .2]),
  ],
  build: k => {
    curb(k, round(R), [])
    const post = (x: number, z: number, h: number, r = .05) => { const y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(r * .8, r, h, 10).translate(x, y + h / 2, z), '#a3aaab'); k.solid(x, z, .2, .2, 0, y + h, y - 1); return y }
    // 섬의 가로등과 회전 표지 셋
    { const y = post(O[0] + .6, O[1] + .4, 9.4, .13); k.b.add(new THREE.CylinderGeometry(.62, .45, .16, 18).translate(O[0] + .6, y + 9.4, O[1] + .4), '#c3c8c8') }
    for (const a of [-1.3, .9, 2.9]) {
      const x = O[0] + Math.cos(a) * 2.7, z = O[1] + Math.sin(a) * 2.7, yaw = Math.PI / 2 - a, y = post(x, z, 1.9), at = (g: THREE.BufferGeometry, o: number, h: number, tone: string) => k.b.add(g.rotateY(yaw).translate(x + Math.sin(yaw) * o, y + h, z + Math.cos(yaw) * o), tone)
      at(new THREE.CylinderGeometry(.42, .42, .03, 24).rotateX(Math.PI / 2), .06, 1.75, '#1f4f9e'); for (let i = 0; i < 3; i++) at(new THREE.TorusGeometry(.23, .045, 6, 8, 1.5).rotateZ(i * 2.094), .08, 1.75, '#f1f3f2')
      at(new THREE.BoxGeometry(.9, .24, .03), .06, 1.14, '#f1f3f2'); k.sign('회전차량우선', x + Math.sin(yaw) * .085, z + Math.cos(yaw) * .085, 1.14, .14, yaw, '#22282b')
    }
    // 못가 쪽 두 줄 쇠 난간, 주차장 쪽 난간
    k.fence(off(EAST, .5), 1, '#a9b0b1', 1.9); k.fence(off(EAST, 4.2).slice(0, 4), 1, '#a9b0b1', 2.2); k.fence(off(WEST.slice(0, 3), -.5), 1, '#a9b0b1', 1.9)
    // 길 이름 표지판
    { const x = 54.8, z = -384.8, y = post(x, z, 6.4, .14), yaw = Math.PI / 2 - .3, s = Math.sin(yaw), c = Math.cos(yaw), px = x - c * 2.2, pz = z + s * 2.2; k.b.box(2.6, .1, .1, x - c * 1.3, y + 5.6, z + s * 1.3, '#a3aaab', yaw); k.b.box(3.2, 1.7, .08, px, y + 5.5, pz, '#1d5fae', yaw); k.b.box(.12, 1.1, .02, px + s * .05, y + 5.3, pz + c * .05, '#f1f3f2', yaw); k.b.box(1.7, .12, .02, px + s * .05, y + 5.15, pz + c * .05, '#f1f3f2', yaw); k.sign('명지로116번길', px + s * .07, pz + c * .07, 6, .34, yaw) }
  },
}
