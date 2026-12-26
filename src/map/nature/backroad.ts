import type { Point } from '../campus'
import type { Shape } from '../works'

/** 5동과 복지동 뒷길 바깥 축대의 선. off(d)는 거기서 길 쪽으로 d만큼 들어온 선 */
export const BACK: Point[] = [[-354, -284.3], [-342, -283.6], [-330, -282.9], [-316, -279.7], [-302, -276.5], [-285, -274.3], [-268, -272.7]], off = (d: number) => BACK.map(([x, z]): Point => [x, z + d])
/** 5동과 복지동 뒤 찻길과 보도: 가로로 평평하고 서쪽으로 고르게 오른다. 원래 땅은 턱 밖에서 바로 꺼지고 보도가 물결친다. [x, 높이]는 그 길 가운데를 쟀다 */
const CLIMB = [[-354, 1.8], [-342, 1.64], [-330, 1.4], [-316, .82], [-302, -.02], [-285, -1.4], [-268, -2.9], [-256, -3.6]]
const climb = (x: number) => { const i = Math.max(1, CLIMB.findIndex(([at]) => at >= x)), [a, h] = CLIMB[i - 1], [c, g] = CLIMB[i]; return h - .58 + (g - h) * Math.min(1, Math.max(0, (x - a) / (c - a))) }
/** 풀밭 쪽은 부드럽게 잇고, 축대 쪽은 딱 끊어 땅이 축대 앞으로 새지 않게 한다 */
export const backRoad: Shape[] = [{ ring: [...off(6), [-258, -266.4], [-258, -263.2], ...off(9).reverse()], from: [-312, -273.8], soft: 1.6, shape: climb }, { ring: [...off(2.3), [-258, -268.7], [-258, -264], ...off(7).reverse()], from: [-312, -273.8], soft: 0, shape: climb }]
