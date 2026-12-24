import { arts } from './arts'
import { eastYard } from './campus-east'
import { chapelYard } from './chapel'
import { cultureYard } from './culture'
import { designYard } from './design'
import { gather } from './draw'
import { engYard } from './eng'
import { gate } from './gate'
import { main } from './main'
import { coopYard, hambakYard } from './hambak'
import { places } from './places'
import { quad } from './quad'
import { science } from './science'
import { stadium } from './stadium'
import { student } from './student'
import { west } from './west'

/** 자연캠퍼스 바닥과 놓인 것들. 장소마다 파일 하나 */
export const nature = gather(places, gate, student, main, quad, arts, science, chapelYard, engYard, coopYard, hambakYard, cultureYard, eastYard, designYard, west, stadium)
