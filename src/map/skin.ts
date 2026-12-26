import * as THREE from 'three'
import type { SkinId } from './campus'
import { MIRROR, smoke } from './glass'

export const FLOOR = 3.6
export type Surface = 'plain' | 'brick' | 'tile' | 'slate' | 'rib' | 'panel' | 'louver' | 'stack' | 'board' | 'tower' | 'lace' | 'rubble' | 'ashlar'
const SURFACES: Surface[] = ['plain', 'brick', 'tile', 'slate', 'rib', 'panel', 'louver', 'stack', 'board', 'tower', 'lace', 'rubble', 'ashlar']
interface Look {
  wall: string; band: string; glass: string; roof: string; surface: Surface
  /** 창 한 칸: 칸 너비, 창이 차지하는 비율(0이면 창 없음), 창턱 높이, 창 높이(m) */
  bay: number; wide: number; sill: number; tall: number
  /** 창이 벽 안으로 들어간 깊이, 세로 기둥 너비, 층 사이 띠 높이(m) */
  deep: number; pier?: number; slab?: number
  /** 창 아래 벽 색, 창살 수, 창틀 색 */
  spandrel?: string; split?: [number, number]; frame?: string
  /** 층 높이. 없으면 FLOOR */
  floor?: number
}
const punch = { bay: 3.6, wide: .56, sill: .95, tall: 1.75, deep: .22, split: [2, 1] as [number, number] }, strip = { bay: 3.2, wide: 1, sill: 1, tall: 1.7, deep: .28, split: [2, 1] as [number, number] }
const sky = '#6f8ea1'
/** 건물마다 다른 벽. 색과 창 비율은 공개 사진을 보고 어림. */
export const SKINS: Record<SkinId | 'around' | 'tower', Look> = {
  'h-main': { ...strip, wall: '#dfd3b8', band: '#dfd3b8', glass: '#94a5a0', roof: '#b9b8b0', surface: 'plain', bay: 5.33, wide: .67, sill: 1, tall: 1.76, deep: .3, split: [4, 2], floor: 3.3, frame: '#c3c5bf' },
  'h-student': { ...punch, wall: '#efeee8', band: '#f6f5f0', glass: '#6fa5a2', roof: '#7fa886', surface: 'plain', bay: 2.55, wide: .53, sill: 1.08, tall: 1.5, deep: .28, pier: .3, slab: .3, floor: 3.42, frame: '#8d8a84' },
  studentblank: { ...punch, wall: '#efeee8', band: '#f6f5f0', glass: '#efeee8', roof: '#7fa886', surface: 'plain', bay: 2.55, wide: .012, sill: 1.08, tall: .01, deep: .28, pier: .3, slab: .3, floor: 3.42, frame: '#8d8a84' },
  studentgrey: { ...punch, wall: '#a09d99', band: '#aaa7a3', glass: '#6fa5a2', roof: '#7fa886', surface: 'plain', bay: 2.55, wide: .53, sill: 1.08, tall: 1.5, deep: .28, pier: .3, slab: .3, floor: 3.42, frame: '#8d8a84' },
  studentgreyblank: { ...punch, wall: '#a09d99', band: '#aaa7a3', glass: '#a09d99', roof: '#7fa886', surface: 'plain', bay: 2.55, wide: .012, sill: 1.08, tall: .01, deep: .28, pier: .3, slab: .3, floor: 3.42, frame: '#8d8a84' },
  clayface: { ...punch, wall: '#a09d99', band: '#aaa7a3', glass: '#6fa5a2', roof: '#a09d99', surface: 'plain', bay: 2.55, wide: .53, sill: 1.08, tall: 1.5, deep: .28, pier: .3, slab: .3, floor: 3.42, frame: '#8d8a84' },
  mainend: { ...punch, wall: '#cdc8bc', band: '#d6d1c6', glass: sky, roof: '#d9dad8', surface: 'panel', wide: 0 },
  mainwhite: { ...strip, wall: '#e9e7e2', band: '#e9e7e2', glass: '#9aa8a4', roof: '#b9b8b0', surface: 'plain', bay: 5.33, wide: .67, sill: 1, tall: 1.76, deep: .25, split: [4, 2], floor: 3.3, frame: '#c3c5bf' },
  mccbrick: { ...strip, wall: '#3b3938', band: '#666d72', glass: '#6d8f9c', roof: '#c9c6bb', surface: 'lace', bay: 2.9, wide: .46, sill: .12, tall: 3.4, deep: .22, pier: .16, split: [1, 3], frame: '#5b6368', floor: 4.05 },
  mccslit: { ...strip, wall: '#42403f', band: '#d9d6cb', glass: '#567f95', roof: '#c9c6bb', surface: 'lace', bay: 2.8, wide: .62, sill: .3, tall: 2.6, deep: .3, split: [2, 1] },
  mccdeck: { ...strip, wall: '#6f7477', band: '#c9c5ba', glass: '#5d8087', roof: '#c9c6bb', surface: 'plain', bay: 2.6, wide: .8, sill: .35, tall: 2.35, deep: .3, split: [2, 1], frame: '#aab3b4', floor: 4.55 },
  mccshop: { ...strip, wall: '#3b3938', band: '#666d72', glass: '#4f6a72', roof: '#c9c6bb', surface: 'lace', bay: 3.6, wide: .66, sill: .1, tall: 2.5, deep: .25, pier: .16, split: [3, 1], frame: '#8f9799' },
  mccfront: { ...strip, wall: '#3e3c3b', band: '#666d72', glass: '#4f6a72', roof: '#c9c6bb', surface: 'lace', bay: 2.7, wide: .74, sill: .06, tall: 2.3, deep: .3, pier: .1, split: [2, 1], frame: '#5b6368', floor: 2.6 },
  mccgallery: { ...strip, wall: '#3b4246', band: '#59626a', glass: '#4f6a72', roof: '#c9c6bb', surface: 'plain', bay: 2.2, wide: .94, sill: .1, tall: 3.5, deep: .15, pier: .08, split: [1, 2], frame: '#8f9799', floor: 4.4 },
  mccwall: { ...punch, wall: '#3d3b3a', band: '#d9d6cb', glass: sky, roof: '#c9c6bb', surface: 'lace', wide: 0 },
  gymtile: { ...strip, wall: '#c4bd9d', band: '#c4bd9d', glass: '#6d8583', roof: '#a9a798', surface: 'tile', bay: 3.3, wide: .9, sill: 1.35, tall: 1.5, deep: .3, floor: 6, split: [3, 2], frame: '#2f3436' },
  gymstone: { ...punch, wall: '#cdd1ce', band: '#dcdfdc', glass: sky, roof: '#a9a798', surface: 'panel', wide: 0 },
  pinktile: { ...punch, wall: '#d8c3b8', band: '#dfcdc3', glass: '#6a7f8a', roof: '#c9bdb2', surface: 'panel', wide: 0 },
  drum: { ...strip, wall: '#646b70', band: '#70777c', glass: '#5c7078', roof: '#83898d', surface: 'slate', bay: 5, wide: .7, sill: .9, tall: 1.1, deep: .3 },
  'h-mirae': { ...strip, wall: '#e2e1db', band: '#f4f4f1', glass: '#7fb9b3', roof: '#8fb596', surface: 'plain', spandrel: '#f3f3f0', bay: 4.75, wide: .8, sill: 1.1, tall: 1.9, deep: .3, floor: 3.4 },
  miraebrick: { ...strip, wall: '#5c4540', band: '#f1f1ed', glass: '#6f9c9a', roof: '#c9c6bb', surface: 'brick', bay: 4.75, wide: .78, sill: 1.4, tall: 1.72, deep: .3, pier: .5, floor: 3.35 },
  miraeblank: { ...punch, wall: '#e8e6df', band: '#efeee9', glass: sky, roof: '#d9dad8', surface: 'plain', wide: 0 },
  miraetop: { ...punch, wall: '#74777d', band: '#74777d', glass: sky, roof: '#92979a', surface: 'rib', wide: 0 },
  'h-intl': { ...strip, wall: '#f1f1ee', band: '#f8f8f6', glass: '#8ea6ae', roof: '#dfe1e0', surface: 'plain', spandrel: '#f6f6f3', bay: 4.2, pier: 1.2, sill: .92, tall: 1.62, deep: .24, split: [4, 1], floor: 3.05 },
  intleast: { ...strip, wall: '#f1f1ee', band: '#f8f8f6', glass: '#8ea6ae', roof: '#dfe1e0', surface: 'plain', spandrel: '#e8eae9', bay: 4.2, pier: 1.2, sill: .92, tall: 1.62, deep: .24, split: [4, 1], floor: 3.05 },
  intltop: { ...punch, wall: '#f0f1ee', band: '#f7f7f5', glass: '#4f6068', roof: '#dfe1e0', surface: 'plain', bay: 1.7, wide: .5, sill: 1.1, tall: 1.75, deep: .16, split: [1, 1], floor: 3.55 },
  'h-admin': { ...strip, wall: '#d8d4d4', band: '#dedad9', glass: '#a3b8b1', roof: '#8fb596', surface: 'plain', spandrel: '#6a8593', bay: 4.5, wide: .84, sill: 1.35, tall: 1.8, deep: .3, pier: .74, slab: .3, split: [3, 2], floor: 3.65, frame: '#5d6663' },
  redblankwall: { ...punch, wall: '#c8937a', band: '#c8937a', glass: sky, roof: '#d8d6cf', surface: 'brick', wide: 0 },
  'h-dorm': { ...punch, wall: '#c8937a', band: '#c8937a', glass: '#7fbdb8', roof: '#d8d6cf', surface: 'brick', bay: 4.72, wide: .5, sill: .8, tall: 1.64, deep: .16, split: [3, 1], frame: '#e6e5de', floor: 3.1 },
  dormwhite: { ...punch, wall: '#d9d5cb', band: '#dedad0', glass: '#7fbdb8', roof: '#d8d6cf', surface: 'panel', bay: 4.72, wide: .5, sill: .95, tall: 1.64, deep: .16, split: [3, 1], frame: '#e6e5de', floor: 3.4 },
  blank: { ...punch, wall: '#f1f2f0', band: '#fafaf8', glass: sky, roof: '#d9dad8', surface: 'panel', wide: 0 },
  adminback: { ...strip, wall: '#eceae5', band: '#f3f1ec', glass: '#6d8b90', roof: '#8fb596', surface: 'plain', spandrel: '#66868b', bay: 4.5, wide: .84, sill: 1.5, tall: 1.85, deep: .3, pier: .8, slab: .82, split: [2, 2], frame: '#3b454a', floor: 3.4 },
  greywall: { ...punch, wall: '#d9d7d5', band: '#dfdddb', glass: sky, roof: '#c9ccca', surface: 'plain', wide: 0 },
  balcony: { ...strip, wall: '#747c82', band: '#8d9499', glass: '#23292d', roof: '#a5aaac', surface: 'slate', bay: 4.3, wide: .76, sill: 1.05, tall: 2.05, deep: 1.2, pier: .62, slab: .3, spandrel: '#bba598', split: [1, 1], frame: '#3a4146' },
  cream: { ...punch, wall: '#e6dcc6', band: '#efe8d8', glass: sky, roof: '#bdb8ac', surface: 'plain' },
  white: { ...punch, wall: '#eeeeea', band: '#f8f8f5', glass: sky, roof: '#d0d2cf', surface: 'tile' },
  brick: { ...strip, wall: '#a4573f', band: '#c9b8a6', glass: '#5b7180', roof: '#b8aea2', surface: 'brick', wide: .9, bay: 3.8, pier: .5 },
  base: { ...strip, wall: '#ddd9ce', band: '#e9e6dd', glass: '#5b7180', roof: '#c9c7bf', surface: 'panel', bay: 4.2, wide: .72, sill: .5, tall: 2.5 },
  stripes: { ...punch, wall: '#bac3d6', band: '#e6e9ee', glass: '#66798a', roof: '#d9dcdc', surface: 'plain', bay: 3.5, wide: .66, sill: .95, tall: 1.6, deep: .16, slab: .24, split: [3, 1], frame: '#565c63' },
  tiles: { ...punch, wall: '#d3d6d6', band: '#dfe2e1', glass: '#5c7485', roof: '#d6d8d5', surface: 'tile', bay: 3.3, wide: .54, tall: 1.8 },
  slate: { ...punch, wall: '#7f868b', band: '#8d9498', glass: '#5c7485', roof: '#8d9295', surface: 'slate', bay: 3.3, wide: .54, tall: 1.8 },
  tall: { ...punch, wall: '#eceae4', band: '#f7f6f2', glass: '#566c7b', roof: '#cfd0cc', surface: 'tile', bay: 2.7, wide: .46, sill: .6, tall: 2.35, deep: .35, split: [1, 2] },
  darkbase: { ...punch, wall: '#6b5148', band: '#837068', glass: '#566c7b', roof: '#a59d96', surface: 'brick', bay: 5.4, wide: .5, sill: .35, tall: 2.7, deep: .45, split: [2, 2] },
  pillars: { ...strip, wall: '#dcdcd4', band: '#8a6248', glass: '#6e8796', roof: '#a8adad', surface: 'panel', bay: 4.2, wide: .82, pier: .5 },
  stone: { ...strip, wall: '#ddd6c6', band: '#ebe6da', glass: '#617986', roof: '#c4bfb3', surface: 'panel', bay: 3.6, tall: 1.8 },
  slabs: { ...strip, wall: '#e9e2cd', band: '#efe9d8', glass: '#5d6f76', roof: '#dcdedb', surface: 'panel', slab: .4, spandrel: '#a9cfc3', tall: 1.9, deep: .55 },
  sparse: { ...punch, wall: '#dcdeda', band: '#e8eae6', glass: '#6a8b89', roof: '#c6c9c4', surface: 'tile', bay: 4.6, wide: .34, tall: 1.5 },
  teal: { ...punch, wall: '#e6dcc4', band: '#efe8d6', glass: '#5b8a8a', roof: '#c8c0ae', surface: 'plain', bay: 4.2, wide: .4, tall: 1.6, deep: .3 },
  frames: { ...punch, wall: '#f0f0ec', band: '#fbfbf8', glass: '#5c7686', roof: '#d5d7d3', surface: 'plain', bay: 4.6, wide: .8, sill: .5, tall: 2.55, deep: 1.1, pier: .4, slab: .42, split: [3, 2], frame: '#6f5a4c' },
  slits: { ...punch, wall: '#f3f3f0', band: '#fbfbf9', glass: '#7890a1', roof: '#dfe1de', surface: 'panel', bay: 2, wide: .56, sill: .75, tall: 1.95, deep: .35, split: [1, 1] },
  glass: { ...strip, wall: '#e8ecea', band: '#f1f4f2', glass: '#6f979c', roof: '#d3d8d5', surface: 'plain', bay: 2.4, wide: .97, sill: .15, tall: 3.05, deep: .1, split: [2, 2], frame: '#dfe5e3' },
  grid: { ...strip, wall: '#8b9398', band: '#99a1a5', glass: '#9dbcbf', roof: '#a5aaac', surface: 'slate', bay: 4.3, wide: .74, sill: .25, tall: 3.05, deep: .5, pier: .7, split: [3, 2], frame: '#eef2f2' },
  solid: { ...punch, wall: '#c9c8c1', band: '#d5d4cd', glass: sky, roof: '#cfd1cd', surface: 'panel', wide: 0 },
  shed: { ...strip, wall: '#c2c9ca', band: '#d6dbda', glass: '#7d929b', roof: '#9fabae', surface: 'rib', bay: 5, wide: .6, sill: 1.6, tall: 1 },
  dorm: { ...punch, wall: '#e8dcc4', band: '#f0e8d7', glass: '#5f7886', roof: '#c9c2b2', surface: 'tile', bay: 3.3, wide: .52, tall: 1.6 },
  pinkbase: { ...punch, wall: '#cfa38f', band: '#dcb8a6', glass: '#5f7886', roof: '#c9b5a6', surface: 'tile', bay: 3.3, wide: .52, tall: 1.6 },
  hanok: { ...punch, wall: '#e9e2d2', band: '#7a4a35', glass: '#c9b48c', roof: '#4a4f52', surface: 'plain' },
  beige: { ...strip, wall: '#cdc3aa', band: '#d6cbb0', glass: '#12e6cc', roof: '#8f938c', surface: 'plain', bay: 4.67, wide: .78, sill: 1.2, tall: 1.6, deep: .22, split: [3, 1], frame: '#a9b0ab', floor: 3.05 },
  greycon: { ...punch, wall: '#a3a79b', band: '#9a9e92', glass: sky, roof: '#eceeea', surface: 'plain', wide: 0 },
  hallbase: { ...punch, wall: '#a19b89', band: '#a19f90', glass: sky, roof: '#eceeea', surface: 'plain', wide: 0 },
  cream2: { ...punch, wall: '#cdc3aa', band: '#d6cbb0', glass: sky, roof: '#b9b5aa', surface: 'plain', wide: 0 },
  palepanel: { ...punch, wall: '#d3d1cc', band: '#d3d1cc', glass: sky, roof: '#cfd1cd', surface: 'panel', wide: 0 },
  greybrick: { ...punch, wall: '#6b6e6d', band: '#777a79', glass: sky, roof: '#c9c6bb', surface: 'brick', wide: 0 },
  chapelstone: { ...punch, wall: '#f3e8dd', band: '#f3e8dd', glass: sky, roof: '#cfd1cd', surface: 'panel', wide: 0 },
  chapeldrum: { ...punch, wall: '#e2dbd1', band: '#e2dbd1', glass: sky, roof: '#cfd1cd', surface: 'plain', wide: 0 },
  chapelbrick: { ...punch, wall: '#85837a', band: '#85837a', glass: sky, roof: '#c9c6bb', surface: 'brick', wide: 0 },
  chapelrock: { ...punch, wall: '#c6c0b0', band: '#d2ccbc', glass: sky, roof: '#c9ccc4', surface: 'rubble', wide: 0 },
  welfare: { ...punch, wall: '#d3cbc3', band: '#dcd5cd', glass: sky, roof: '#c9ccc4', surface: 'panel', wide: 0 },
  greyslit: { ...punch, wall: '#a3a6a6', band: '#b3b6b5', glass: '#4a5a64', roof: '#cfd1cd', surface: 'panel', wide: 0, floor: 3.25 },
  redblank: { ...punch, wall: '#a25c48', band: '#8b5140', glass: sky, roof: '#c9c6bb', surface: 'brick', bay: 7, wide: .4, sill: .8, tall: 2.2, deep: .3, split: [3, 1], floor: 4 },
  ivorytile: { ...punch, wall: '#dcdbc8', band: '#dcdbc8', glass: sky, roof: '#58b594', surface: 'stack', wide: 0 },
  mintboard: { ...punch, wall: '#a5dcca', band: '#a5dcca', glass: sky, roof: '#4a524f', surface: 'board', wide: 0 },
  stucco: { ...punch, wall: '#e9e6dc', band: '#e9e6dc', glass: sky, roof: '#eceeec', surface: 'plain', wide: 0 },
  peach: { ...punch, wall: '#d3a88c', band: '#d3a88c', glass: sky, roof: '#e6e7e4', surface: 'plain', wide: 0 },
  sandstone: { ...punch, wall: '#b5a585', band: '#b5a585', glass: sky, roof: '#57ab80', surface: 'plain', wide: 0 },
  greystone: { ...punch, wall: '#a6a9ab', band: '#a6a9ab', glass: sky, roof: '#f3f4f2', surface: 'panel', wide: 0 },
  siding: { ...punch, wall: '#e6e9e8', band: '#e6e9e8', glass: sky, roof: '#e2e5e3', surface: 'board', wide: 0 },
  greysiding: { ...punch, wall: '#b4bbbd', band: '#b4bbbd', glass: sky, roof: '#f1f3f2', surface: 'board', wide: 0 },
  yellowboard: { ...punch, wall: '#e3dfba', band: '#e3dfba', glass: sky, roof: '#a5503f', surface: 'board', wide: 0 },
  greypanel: { ...punch, wall: '#a4adb1', band: '#a4adb1', glass: sky, roof: '#e4e8e8', surface: 'panel', wide: 0 },
  cement: { ...punch, wall: '#b3aea6', band: '#b3aea6', glass: sky, roof: '#c3c4bf', surface: 'plain', wide: 0 },
  cementdark: { ...punch, wall: '#918e88', band: '#918e88', glass: sky, roof: '#c3c4bf', surface: 'plain', wide: 0 },
  podium: { ...punch, wall: '#c9c9c5', band: '#c9c9c5', glass: sky, roof: '#d5d7d5', surface: 'panel', wide: 0 },
  darkbrick: { ...punch, wall: '#a5645a', band: '#a5645a', glass: sky, roof: '#c9ccc9', surface: 'brick', wide: 0 },
  dormcream: { ...punch, wall: '#ddd0b0', band: '#ddd0b0', glass: sky, roof: '#cfcabb', surface: 'plain', wide: 0 },
  dormpeach: { ...punch, wall: '#bd9a84', band: '#bd9a84', glass: sky, roof: '#c3b5a2', surface: 'plain', wide: 0 },
  orangebrick: { ...punch, wall: '#b98a70', band: '#b98a70', glass: sky, roof: '#c3b5a2', surface: 'brick', wide: 0 },
  steelboard: { ...punch, wall: '#8b949b', band: '#8b949b', glass: sky, roof: '#8e979d', surface: 'board', wide: 0 },
  glasswall: { ...punch, wall: '#6f9594', band: '#6f9594', glass: sky, roof: '#c9d3d3', surface: 'plain', wide: 0 },
  camel: { ...punch, wall: '#d2bd9b', band: '#d2bd9b', glass: sky, roof: '#58b594', surface: 'plain', wide: 0 },
  gymcream: { ...punch, wall: '#d9cfb1', band: '#d9cfb1', glass: sky, roof: '#a9a798', surface: 'tile', wide: 0 },
  gymband: { ...strip, wall: '#2a2f31', band: '#2a2f31', glass: '#9fbdb8', roof: '#a9a798', surface: 'plain', bay: 1.4, wide: .93, sill: .1, tall: 1.86, deep: .12, split: [1, 3], frame: '#2a2f31', floor: 3 },
  gymband2: { ...strip, wall: '#8d9896', band: '#8d9896', glass: '#a3cdc8', roof: '#a9a798', surface: 'plain', bay: 1.6, wide: .97, sill: .06, tall: 1, deep: .1, split: [1, 1], frame: '#7d8987', floor: 3 },
  scigrid: { ...strip, wall: '#d3dad7', band: '#d3dad7', glass: '#6cf2d6', roof: '#d5d9d8', surface: 'panel', bay: 2.05, wide: .97, sill: .1, tall: 3.1, deep: .08, split: [2, 5], floor: 3.45, frame: '#e4eae7' },
  slateblank: { ...punch, wall: '#747b82', band: '#7d848a', glass: sky, roof: '#c9cccb', surface: 'slate', wide: 0 },
  /** 제2공학관: 푸른 잿빛 넓은 돌판, 흰 돌판, 북쪽 끝 짙은 루버 */
  bluestone: { ...punch, wall: '#828a92', band: '#828a92', glass: sky, roof: '#c9cccb', surface: 'ashlar', wide: 0 },
  whitestone: { ...punch, wall: '#dadbd9', band: '#dadbd9', glass: sky, roof: '#cfd1cd', surface: 'panel', wide: 0 },
  louverdark: { ...punch, wall: '#55545a', band: '#55545a', glass: sky, roof: '#8b9094', surface: 'louver', wide: 0 },
  darkpanel: { ...punch, wall: '#787d80', band: '#787d80', glass: sky, roof: '#c9cccb', surface: 'ashlar', wide: 0 },
  louver: { ...punch, wall: '#7f878b', band: '#7f878b', glass: sky, roof: '#8b9094', surface: 'louver', wide: 0 },
  bluewall: { ...punch, wall: '#b3c1d1', band: '#dfe3ea', glass: sky, roof: '#d9dcdc', surface: 'plain', wide: 0 },
  mintbox: { ...punch, wall: '#a9cdbf', band: '#e9ece6', glass: sky, roof: '#c9ccc6', surface: 'plain', wide: 0 },
  sandwall: { ...punch, wall: '#d9cebc', band: '#d9cebc', glass: sky, roof: '#eceae5', surface: 'plain', wide: 0 },
  darkglass: { ...strip, wall: '#4a5257', band: '#565f64', glass: '#4f656d', roof: '#cfd1cd', surface: 'plain', bay: 1.6, wide: .95, sill: .12, tall: 3.3, deep: .1, split: [1, 1], frame: '#8f999d' },
  paleglass: { ...strip, wall: '#8b9aa3', band: '#8b9aa3', glass: '#a9c6d4', roof: '#cfd1cd', surface: 'plain', bay: 1.6, wide: .95, sill: .06, tall: 1.75, deep: .08, split: [1, 1], frame: '#6f8088', floor: 1.9 },
  curtain: { ...strip, wall: '#5c6a76', band: '#5c6a76', glass: '#a9cbe2', roof: '#cfd1cd', surface: 'plain', bay: 1.35, wide: .94, sill: .05, tall: 2.62, deep: .06, split: [1, 1], frame: '#3f4b54', floor: 2.72 },
  columns: { ...strip, wall: '#cfc4ab', band: '#d3c9b1', glass: '#5f7f86', roof: '#cfc8b8', surface: 'plain', bay: 4.3, wide: .84, sill: .8, tall: 2.3, deep: .5, pier: .7, slab: .5, split: [3, 1], frame: '#aeb6b5', floor: 3.5 },
  creampanel: { ...punch, wall: '#e2d6bd', band: '#e2d6bd', glass: sky, roof: '#cfc8b8', surface: 'panel', wide: 0 },
  mjblank: { ...punch, wall: '#b3afa5', band: '#b3afa5', glass: sky, roof: '#d5d7d3', surface: 'brick', wide: 0 },
  /** 명진당 아래층의 거친 벽돌벽 */
  mjrough: { ...punch, wall: '#bab9b4', band: '#bab9b4', glass: sky, roof: '#d5d7d3', surface: 'brick', wide: 0 },
  mjstone: { ...punch, wall: '#a9a498', band: '#a9a498', glass: '#5b686c', roof: '#d5d7d3', surface: 'brick', bay: 2.12, wide: .46, sill: 1.05, tall: 1.8, deep: .3, split: [1, 2], frame: '#55493f', floor: 3.8 },
  redwall: { ...punch, wall: '#8f6a5c', band: '#8f6a5c', glass: sky, roof: '#c9c6bb', surface: 'brick', wide: 0 },
  mjgrid: { ...punch, wall: '#a3a199', band: '#a3a199', glass: '#5d7276', roof: '#d5d7d3', surface: 'brick', bay: 2.12, wide: .46, sill: 1.35, tall: 1.55, deep: .18, split: [1, 2], frame: '#2f2a26', floor: 3.7 },
  /** 길 건너 아파트: 2026년 7월 거리뷰의 새 칠. 흰 벽에 옅은 밤색·잿빛 세로줄, 짙은 창 줄, 아래 네 층은 베이지 돌 */
  tower: { ...punch, wall: '#ffffff', band: '#ffffff', glass: '#6f9496', roof: '#ffffff', surface: 'tower', bay: 3.7, wide: .5, sill: .85, tall: 1.5, deep: .12 },
  around: { ...punch, wall: '#ffffff', band: '#f4f2ec', glass: '#6d7f8a', roof: '#ffffff', surface: 'brick', bay: 4, wide: .46, sill: 1, tall: 1.35, deep: .12 },
}
/** 창에 켜지는 불. 모든 벽이 함께 쓴다. */
export const lamp = { value: 0 }
const color = (hex: string) => ({ value: new THREE.Color(hex) })

/**
 * 벽 하나를 픽셀마다 계산한다. 창은 그림이 아니라 안으로 들어간 구멍이라 옆에서 보면 옆면이 보인다.
 * 꼭짓점 값 skin = 벽을 따라간 거리, 바닥에서 높이, 창 한 칸 너비(0이면 창 없음), 벽 꼭대기 높이
 * 꼭짓점 값 along = 벽 방향(x, z), 가게 여부, 건물 번호. foot = 그 자리 땅 높이
 */
export function skin(id: SkinId | 'around' | 'tower') {
  const s = SKINS[id], material = new THREE.MeshStandardMaterial({ vertexColors: id === 'around' || id === 'tower', roughness: 1, metalness: 0 })
  const uniforms = {
    kWall: color(s.wall), kBand: color(s.band), kGlass: { value: s.wide > .02 ? smoke(s.glass, .8) : new THREE.Color(s.glass) }, kUnder: color(s.spandrel ?? s.wall), kFrame: color(s.frame ?? '#e9ebe9'), kLamp: lamp,
    kWin: { value: new THREE.Vector4(s.wide, s.sill, s.tall, s.deep) }, kGrid: { value: new THREE.Vector4(s.pier ?? 0, s.slab ?? 0, s.split?.[0] ?? 2, s.split?.[1] ?? 1) }, kKind: { value: SURFACES.indexOf(s.surface) }, kFloor: { value: s.floor ?? FLOOR },
  }
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 skin;attribute vec4 along;attribute float foot;varying float vFoot;varying vec4 vSkin;varying vec4 vAlong;varying vec3 vAt;varying vec3 vOut;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin=skin;vAlong=along;vFoot=foot;vAt=(modelMatrix*vec4(position,1.)).xyz;vOut=normal;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <map_fragment>', BODY).replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=kMetal;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=kGlow;')
  }
  material.customProgramCacheKey = () => 'skin'; material.userData.skin = true; return material
}
const HEAD = `
varying float vFoot;varying vec4 vSkin;varying vec4 vAlong;varying vec3 vAt;varying vec3 vOut;
uniform vec3 kWall,kBand,kGlass,kUnder,kFrame;uniform vec4 kWin,kGrid;uniform float kLamp,kFloor;uniform int kKind;
${MIRROR}
float kin(vec2 q,vec4 r,float e){vec2 a=(q-r.xy)/e+.5,b=(r.zw-q)/e+.5;return clamp(min(min(a.x,a.y),min(b.x,b.y)),0.,1.);}
int kK;
vec3 kFace(vec3 c,vec2 p,float e){
  float near=1.-smoothstep(.012,.05,e);c*=1.+(kn(p*vec2(.35,.12))-.5)*.09+(kn(p*vec2(2.1,.5)+7.)-.5)*.05;
  if(kK==1){vec2 b=vec2(p.x/.23,p.y/.075);b.x+=mod(floor(b.y),2.)*.5;vec2 f=fract(b);float m=min(min(f.x,1.-f.x)*.23,min(f.y,1.-f.y)*.075);c*=1.+(kh(floor(b))-.5)*.34*near;c=mix(c,vec3(.62,.6,.56)*mix(.42,1.,smoothstep(.1,.3,dot(kWall,vec3(.333))))*(.55+.45*c/max(max(c.r,c.g),max(c.b,.01))),(1.-smoothstep(.004,.009,m))*near*.75);}
  else if(kK==2){vec2 b=p/vec2(.3,.15),f=fract(b);float m=min(min(f.x,1.-f.x)*.3,min(f.y,1.-f.y)*.15);c*=1.+(kh(floor(b))-.5)*.07*near;c*=1.-(1.-smoothstep(.003,.008,m))*near*.22;}
  else if(kK==3||kK==5){vec2 z=kK==3?vec2(.6,.3):vec2(1.2,.6),b=p/z;if(kK==3)b.x+=mod(floor(b.y),2.)*.5;vec2 f=fract(b);float m=min(min(f.x,1.-f.x)*z.x,min(f.y,1.-f.y)*z.y),n=1.-smoothstep(.03,.14,e);c*=1.+(kh(floor(b))-.5)*(kK==3?.24:.08)*n;c*=1.-(1.-smoothstep(.005,.014,m))*n*.3;}
  else if(kK==4)c*=1.-.16*smoothstep(.3,.5,abs(fract(p.x/.32)-.5))*(1.-smoothstep(.06,.2,e));
  else if(kK==6){float n=1.-smoothstep(.05,.16,e);c*=1.-.5*smoothstep(.28,.5,abs(fract(p.y/.24)-.5))*n-.12*(1.-n);}
  else if(kK==7){vec2 b=p/vec2(.21,.4),f=fract(b);float m=min(min(f.x,1.-f.x)*.21,min(f.y,1.-f.y)*.4),n=1.-smoothstep(.03,.12,e);c*=1.+(kh(floor(b))-.5)*.08*n;c*=1.-(1.-smoothstep(.008,.022,m))*n*.42-.08*(1.-n);}
  else if(kK==8){float n=1.-smoothstep(.05,.16,e);c*=1.-(1.-smoothstep(.02,.05,fract(p.y/.32)*.32))*n*.22;}
  else if(kK==9){float n=1.-smoothstep(.05,.2,e);c*=1.-(1.-smoothstep(.02,.05,fract(p.y/.75)*.75))*n*.14;}
  else if(kK==10){vec2 wd=fwidth(p),b=p/vec2(.24,.085);b.x+=mod(floor(b.y),2.)*.5;vec2 f=fract(b);vec2 g=min(f,1.-f)*vec2(.24,.085),q=1.-smoothstep(vec2(.05,.018),vec2(.14,.055),wd),j=(1.-smoothstep(vec2(.003),vec2(.008)+wd*.6,g))*q;float m=max(j.x,j.y),n=min(q.x,q.y),far=1.-max(q.x*.35,q.y);c*=1.+(kh(floor(p/vec2(.72,.255)))-.5)*.22*(1.-n)*(1.-smoothstep(.08,.25,e));c*=1.+(kh(floor(b))-.5)*.3*n;c=mix(c,vec3(.42,.4,.37),max(m*.62,far*.12));}
  else if(kK==12){vec2 z=vec2(1.7,.65),b=p/z;b.x+=kh(vec2(floor(b.y),3.))*.7+mod(floor(b.y),2.)*.5;vec2 f=fract(b);float m=min(min(f.x,1.-f.x)*z.x,min(f.y,1.-f.y)*z.y),n=1.-smoothstep(.03,.14,e);c*=1.+((kh(floor(b))-.5)*.1+(kn(p*vec2(3.,9.))-.5)*.07)*n;c=mix(c,vec3(.6,.61,.61)*.55+c*.35,(1.-smoothstep(.002,.008,m))*n*.4);} // 넓은 돌판, 옅은 줄눈
  else if(kK==11){vec2 z=vec2(.62,.408),b=p/z;b.x+=mod(floor(b.y),2.)*.5;vec2 f=fract(b);float m=min(min(f.x,1.-f.x)*z.x,min(f.y,1.-f.y)*z.y),n=1.-smoothstep(.03,.14,e);c*=1.+((kh(floor(b))-.5)*.16+(kn(p*5.)-.5)*.34+(kn(p*13.)-.5)*.2+(f.y-.5)*.16)*n;c*=1.-(1.-smoothstep(.01,.03,m))*n*.36;} // 거칠게 쪼갠 돌
  return c*(1.+(kn(p*17.)-.5)*.07*near);
}`
const BODY = `
float kRough=.9,kMetal=0.;vec3 kGlow=vec3(0.);
{
  vec2 p=vSkin.xy;float W=vSkin.z,top=vSkin.w,shop=vAlong.z,id=floor(vAlong.w+.5);vec2 wd=fwidth(p);float e=max(max(wd.x,wd.y),.0005);
  vec3 tint=diffuseColor.rgb;
#ifdef USE_COLOR
tint*=vColor;
#endif
vec3 mullion=kFrame;float broad=kWin.x,lofty=kWin.z,trim=0.;bool home=id>1999.;kK=kKind;
if(home){ // 캠퍼스 둘레 집: 번호마다 벽돌·칠한 벽·돌판, 창 너비와 창틀, 층 띠를 달리한다
  float a=kh(vec2(id,1.7)),b=kh(vec2(id,5.3)),d=kh(vec2(id,9.1));if(a>.52)kK=a<.76?0:a<.9?5:2;broad=mix(.34,.62,b);lofty=mix(1.2,1.6,d);if(d<.38)mullion=vec3(.12,.11,.1);trim=step(.55,kh(vec2(id,13.9)));
}
vec3 wall=kFace(kWall,p,e);if(trim>.5){float t=mod(p.y+.12,kFloor);wall=mix(wall,vec3(.86,.85,.82),clamp((.24-t)/e+.5,0.,1.)*step(1.,p.y)*.75);}if(home&&kh(vec2(id,21.))<.45)wall*=mix(vec3(.62,.61,.6),vec3(1.),smoothstep(-e,e,p.y-vFoot-.9));
  if(kKind==9){float n=floor(p.x/max(W,.5)),g=kh(vec2(floor(n/2.)*3.7+1.,id*1.9)),x=W>.5?abs(fract(p.x/W)-.5):.5;vec3 s=g<.24?vec3(.225,.168,.156):g<.44?vec3(.44,.45,.46):vec3(.8,.81,.81);if(g>=.44&&mod(n,2.)<.5)s=mix(vec3(.13,.14,.15),s,smoothstep(-e,e,x-.24));s=mix(vec3(.74,.66,.57),s,step(11.2,p.y));wall*=s;}float low=smoothstep(0.,1.6,p.y-vFoot);
  vec3 c=wall;float cover=0.;
  float row=floor(p.y/kFloor);bool store=shop>.5&&row<.5;
  if(W>.5&&(kWin.x>.01||store)){
    float col=floor(p.x/W);vec2 q=vec2(p.x-col*W,p.y-row*kFloor);float wide=W*broad;vec4 r=vec4((W-wide)*.5,kWin.y,(W+wide)*.5,kWin.y+lofty);if(store)r=vec4(.12,.12,W-.12,2.6);
    float deep=store?.35:kWin.w;if(!store)r.y=max(r.y,vFoot-row*kFloor+.4);bool fits=row*kFloor+r.w<top-.25&&(store||r.w-r.y>.9);
    if(kGrid.y>0.||kGrid.x>0.||kUnder!=kWall){ // 창 아래 벽, 기둥, 층 띠
      if(!store){vec3 u=kFace(kUnder,p,e);c=mix(c,u,fits?1.:0.);}
      float pier=kGrid.x>0.?clamp((kGrid.x*.5-min(q.x,W-q.x))/e+.5,0.,1.):0.,slab=kGrid.y>0.?clamp((kGrid.y-q.y)/e+.5,0.,1.):0.;
      float shade=1.-.32*(1.-pier)*smoothstep(kGrid.x*.5+.35,kGrid.x*.5,q.x)*step(.01,kGrid.x)-.3*(1.-slab)*smoothstep(kFloor-.4,kFloor,q.y)*step(.01,kGrid.y);
      c=mix(c*shade,kFace(kBand,p,e),max(pier,slab));if(kGrid.x>0.&&!store)r.xz=vec2(max(r.x,kGrid.x*.5),min(r.z,W-kGrid.x*.5));
    }
    if(fits){
      float a=kin(q,r,e);
      if(a>0.){
        vec3 v=normalize(vAt-cameraPosition),n=normalize(vOut);vec3 t=vec3(vAlong.x,0.,vAlong.y);vec2 d=vec2(dot(v,t),v.y)/max(dot(v,-n),.12);
        float fade=1.-smoothstep(.12,.5,e);vec2 g=q+d*deep*fade;vec3 w;
        float light=dot(n,normalize(vec3(-.5,.6,.45)))*.5+.5;
        if(kin(g,r,.0001)<.5){ w=(store?vec3(.32):kWall)*(g.y>r.w?.42:g.y<r.y?.95:.6+.12*light); } // 창 옆면
        else{
          vec2 s=(g-r.xy)/(r.zw-r.xy),cells=store?vec2(max(1.,floor((r.z-r.x)/1.6)),1.):kGrid.zw,f=fract(s*cells),z=(r.zw-r.xy)/cells;float edge=min(min(f.x,1.-f.x)*z.x,min(f.y,1.-f.y)*z.y),frame=clamp((.045-edge)/e+.5,0.,1.)*(1.-smoothstep(.04,.16,e));
          float k=kh(vec2(col+id*7.3,row*3.1+id)),k2=kh(vec2(row+id*2.7,col*1.7+3.));vec2 room=g+d*2.6*fade;float inner=clamp((room.y-r.y)/kFloor,0.,1.);
          vec3 glass=kGlass*(.42+.3*inner+.16*k)*(1.-.25*smoothstep(.55,1.,s.y));
          float blind=store?0.:step(k,.4)*step(1.-(.2+.55*k2),s.y);glass=mix(glass,vec3(.72,.7,.64)*(.8+.1*sin(s.y*90.)*fade*(1.-smoothstep(.01,.03,e))),blind*.62);
          if(store){vec2 u=floor(vec2(room.x*1.6,room.y*2.2));glass=mix(kGlass*.5,vec3(.55,.5,.42)*(.5+kh(u+id)*.8),.5*step(room.y,1.9)*fade);}
          w=mix(glass,mullion,frame);cover=a*(1.-frame);
          float on=store?1.:step(.5,k2);kGlow=mix(vec3(1.,.76,.44),vec3(1.,.92,.76),k)*(.35+.65*k)*(blind>.5?.75:1.)*on*kLamp*cover*(store?1.25:.95);
          vec3 m=normalize(n+vec3(k-.5,(k2-.5)*.6,k2-.5)*.05);kGlow+=kMirror(v,m)*(1.-.55*blind)*(1.-kLamp*.92)*cover; // 유리에 비친 하늘과 나무
        }
        c=mix(c,w,a);
      }
      if(!store&&a<1.)c*=1.-.2*(1.-a)*smoothstep(.28,0.,r.y-q.y)*step(q.y,r.y)*step(r.x-.05,q.x)*step(q.x,r.z+.05); // 창턱 그늘
    }
    if(store&&q.y>2.72&&q.y<3.5){ // 간판
      float unit=floor(p.x/max(W,3.5)),k=kh(vec2(unit,id*1.3));vec3 sign=k<.2?vec3(.09,.17,.4):k<.36?vec3(.62,.1,.09):k<.5?vec3(.93,.92,.88):k<.64?vec3(.1,.3,.19):k<.8?vec3(.13,.13,.14):vec3(.86,.6,.1);
      vec2 f=vec2(fract(p.x/max(W,3.5)),(q.y-2.72)/.78);float n=kh(floor(vec2(p.x*7.,q.y*9.))+id),ink=step(.45,n)*step(.2,f.x)*step(f.x,.78)*step(.26,f.y)*step(f.y,.74)*step(fract(p.x*1.75),.8)*step(id,500.)*(1.-smoothstep(.03,.1,e));if(home)ink=step(.24,f.x)*step(f.x,.76)*step(.34,f.y)*step(f.y,.62);
      vec3 text=dot(sign,vec3(.33))>.6?vec3(.12,.16,.3):vec3(.95);sign=mix(sign,text,ink);c=sign*(f.x<.02||f.x>.98?.5:1.);tint=vec3(1.);kGlow=sign*kLamp*.55; // 번호가 500을 넘는 집은 글씨 없는 띠만
    }
  }
  c*=mix(.74,1.,low);c*=1.-.14*smoothstep(top-.5,top,p.y)*step(1.5,top)*(1.-cover);
  if(cover<1.&&e<.12){float drip=kn(vec2(p.x*2.7+id*9.,p.y*.09))*.65+kn(vec2(p.x*11.,p.y*.35+id))*.35;c*=1.-(kKind==0||kKind==5?.17:.08)*smoothstep(.5,.85,drip)*smoothstep(top-9.,top,p.y)*(1.-smoothstep(.04,.12,e))*(1.-cover);} // 지붕 끝에서 흘러내린 빗물 자국
  diffuseColor.rgb=mix(c*tint,c,cover*.6);kRough=mix(.88,.09,cover);kMetal=.5*cover;
}`
