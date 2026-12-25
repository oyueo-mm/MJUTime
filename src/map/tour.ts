import type { Point } from './campus'

/** 코스와 찾기에서 장소를 보여 주는 자리.
 *  look: 보는 점 x, z, 거리, 어느 쪽에서 보는지(0 남, 90 동, 180 북), 내려보는 각, 보는 점의 땅 위 높이. 문이 있는 앞쪽에서 낮게 본다
 *  stand: 걸어서 도는 코스가 멈춰 서는 자리. face: 거기서 바라보는 점과 그 높이 */
export interface View { look: [number, number, number, number, number, number]; stand: Point; face: [number, number, number] }
export const VIEWS: Record<string, View> = {
  'h-gate': { look: [-222, 300, 85, 0, 12, 8], stand: [-229, 326], face: [-232, 277, 9] },
  'h-admin': { look: [-200, 296, 95, 345, 14, 8], stand: [-214, 262], face: [-203, 286, 8] },
  'h-library': { look: [-185, 235, 85, 30, 24, 10], stand: [-207, 276], face: [-190, 240, 8] },
  'h-intl': { look: [-237, 215, 95, 75, 16, 14], stand: [-214.2, 228.5], face: [-235, 205, 14] },
  'h-student': { look: [-268, 270, 95, 8, 12, 18], stand: [-255, 304], face: [-268, 268, 16] },
  'h-main': { look: [-345, 280, 150, 5, 14, 16], stand: [-345, 312], face: [-345, 285, 12] },
  'h-mcc': { look: [-290, 350, 140, 80, 16, 6], stand: [-225, 335], face: [-262, 340, 6] },
  'n-gate': { look: [93, -262, 75, 195, 12, 5], stand: [93.6, -266], face: [100, -190, 3] },
  'n-chapel': { look: [-10, -268, 95, 125, 13, 8], stand: [22, -306], face: [-8, -272, 8] },
  'n-student': { look: [20, -205, 75, 30, 12, 8], stand: [38, -178], face: [18, -205, 9] },
  'n-garden': { look: [96, -138, 60, 200, 20, 2], stand: [100, -133], face: [80, -142, 2] },
  'n-myeongjin': { look: [128, -60, 62, 330, 12, 9], stand: [110.4, -18.5], face: [130, -50, 9] },
  'n-create': { look: [215, -135, 105, 250, 13, 10], stand: [183, -128], face: [220, -135, 10] },
  'n-stadium': { look: [330, -200, 190, 235, 20, 4], stand: [262, -216], face: [320, -210, 1] },
  'n-horse': { look: [244.6, -98.7, 20, 40, 8, 4], stand: [251, -92.6], face: [244.6, -98.7, 3.4] },
  'n-gym': { look: [280, -40, 120, 205, 16, 10], stand: [247.9, -88.8], face: [275, -45, 8] },
  'n-hambak': { look: [142, 32, 95, 205, 14, 9], stand: [130.4, -7.3], face: [145, 25, 9] },
  'n-design': { look: [-110, 115, 150, 45, 15, 8], stand: [-78, 122], face: [-100, 108, 6] },
  'n-eng3': { look: [-380, 255, 95, 60, 20, 10], stand: [-346.1, 253.6], face: [-385, 258, 12] },
}
