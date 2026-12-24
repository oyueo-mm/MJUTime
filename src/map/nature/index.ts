import { gather } from './draw'
import { gate } from './gate'
import { places } from './places'

/** 자연캠퍼스 바닥과 놓인 것들. 장소마다 파일 하나 */
export const nature = gather(places, gate)
