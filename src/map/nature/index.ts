import { arts } from './arts'
import { chapelYard } from './chapel'
import { gather } from './draw'
import { engYard } from './eng'
import { gate } from './gate'
import { main } from './main'
import { coopYard, hambakYard } from './hambak'
import { places } from './places'
import { quad } from './quad'
import { science } from './science'
import { student } from './student'

/** 자연캠퍼스 바닥과 놓인 것들. 장소마다 파일 하나 */
export const nature = gather(places, gate, student, main, quad, arts, science, chapelYard, engYard, coopYard, hambakYard)
