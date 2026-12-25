import type { Point } from './campus'
import { edgeDistance, inRing } from './geo'

/** 건물이 아닌 이름 있는 곳의 자리. 이름은 campus.ts의 spots, 소개는 about.ts, 보는 자리는 tour.ts.
 *  at: 이름표를 다는 점. ring: 그 안에 들면 바로 그곳인 바깥선. reach: 이름이 뜨기 시작하는 거리(m). lift: 이름표의 땅 위 높이.
 *  자리는 그곳을 지은 파일의 값이고, 셔틀버스 타는 곳은 채플관 앞 주차장 안에서 어림 */
export interface Site { at: Point; ring?: Point[]; reach: number; lift: number }
export const SITES: Record<string, Site> = {
  'h-gate': { at: [-229, 326], reach: 20, lift: 6 },
  'h-field': { at: [-309, 346], ring: [[-346, 322.4], [-275.4, 318.4], [-272, 369.6], [-342.6, 373.4]], reach: 8, lift: 4 },
  'h-court': { at: [-319.5, 382], ring: [[-343, 374], [-296, 374], [-296, 390], [-343, 390]], reach: 5, lift: 5 },
  'h-minju': { at: [-279.6, 289.4], ring: [[-284.9, 284], [-274, 283.4], [-274, 293], [-284.9, 293.4]], reach: 7, lift: 5.4 },
  'h-kang': { at: [-288.2, 398.8], reach: 10, lift: 2.8 },
  'h-pond': { at: [-148, 264], ring: [[-179, 260.4], [-141.6, 257.9], [-141.6, 271.6], [-179, 268.4]], reach: 7, lift: 3 },
  'h-stele': { at: [-270.5, 231.3], reach: 13, lift: 3.6 },
  'h-letters': { at: [-345, 434.3], ring: [[-376, 422], [-320, 420.6], [-334, 436], [-346, 449], [-360, 449], [-376, 434]], reach: 6, lift: 3 },

  'n-gate': { at: [70, -337], ring: [[46, -350], [58, -382], [86, -382], [88, -300], [102, -262], [79, -262], [70, -296], [48, -330]], reach: 10, lift: 12 },
  'n-garden': { at: [82, -150], ring: [[52, -162], [90, -187], [101, -186], [131, -135], [139, -119], [104, -84], [90, -92], [80, -106], [76, -122]], reach: 7, lift: 6 },
  'n-horse': { at: [244.6, -98.7], reach: 18, lift: 8 },
  'n-stadium': { at: [349, -212.7], ring: [[256, -245], [262, -266], [278, -280], [326, -290], [353, -280], [379.5, -243], [415, -186], [412, -154], [382, -115], [345, -116], [327, -128], [285, -184], [257, -227]], reach: 8, lift: 5 },
  'n-field': { at: [9, 192], ring: [[4.9, 140.7], [57.7, 170.2], [-2.4, 253.3], [-51, 218]], reach: 8, lift: 5 },
  'n-tennis2': { at: [-35, 254], ring: [[-64.2, 217.4], [-5.3, 263.6], [-26.5, 291], [-54, 326], [-85.4, 302], [-84.7, 243.8]], reach: 7, lift: 5 },
  'n-courts': { at: [175, -271.6], ring: [[156.6, -296.6], [205.6, -282.4], [194.8, -246.6], [144.8, -261.6]], reach: 10, lift: 5 },
  'n-jokgu': { at: [166.4, -244], ring: [[143.7, -259.3], [194, -243.9], [189.4, -228.7], [139.1, -244.1]], reach: 5, lift: 4 },
  'n-futsal': { at: [163.4, -221.8], ring: [[146, -240], [139, -216.4], [180, -203.8], [187.4, -227.4]], reach: 8, lift: 5 },
  'n-hoops': { at: [206.2, -242], ring: [[206.1, -275.7], [225.3, -269.9], [206.3, -208.3], [187.1, -214.1]], reach: 6, lift: 6 },
  'n-theatre': { at: [-186, 243], ring: [[-176, 226], [-184, 214], [-196, 197], [-213, 213], [-221, 236], [-221, 254], [-214, 274], [-195, 262], [-176, 256]], reach: 12, lift: 10 },
  'n-hanok': { at: [-210, -250], ring: [[-229, -262], [-222, -266], [-197, -266], [-190, -256], [-183, -246.4], [-167, -239.2], [-174.6, -223.8], [-192, -231], [-196, -237], [-227, -238]], reach: 20, lift: 9 },
  'n-pavilion': { at: [-117.6, 145], reach: 13, lift: 7 },
  'n-stop': { at: [137.8, -312], ring: [[113, -299], [113, -314], [150, -314], [150, -310], [125, -295]], reach: 7, lift: 4 },
  'n-shuttle': { at: [-20, -294], reach: 13, lift: 4 },
}

/** 그곳까지 남은 거리. 안에 들어섰으면 0 */
export const away = ({ at, ring }: Site, x: number, z: number) => ring ? inRing(x, z, ring) ? 0 : edgeDistance(x, z, ring) : Math.hypot(at[0] - x, at[1] - z)
/** 이름을 띄울 만큼 가까운지와 그 거리. 마주 보는 곳은 건물처럼 더 가깝게 친다. 멀면 null */
export function nearness(site: Site, x: number, z: number, yaw: number): number | null {
  const d = away(site, x, z); if (d > site.reach) return null
  if (!d) return 1
  const facing = [4, 8, 12, 16].some(ahead => { const p: Point = [x - Math.sin(yaw) * ahead, z - Math.cos(yaw) * ahead]; return site.ring ? inRing(...p, site.ring) : away(site, ...p) < 3.5 })
  return Math.max(1, d * (facing ? .4 : 1))
}
