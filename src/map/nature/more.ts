import type { Built, Tools } from './buildings'
import { chapel } from './chapel'
import { coop, hambak } from './hambak'
import { athlete, rotc } from './campus-east'
import { culture } from './culture'
import { design } from './design'
import { eng1, eng2, eng5 } from './eng'

/** 두 번째로 다시 만든 건물들. 건물마다 파일 하나 */
export const buildMore = (t: Tools): Built | null => {
  switch (t.place.id) {
    case 'n-chapel': return chapel(t)
    case 'n-hambak': return hambak(t)
    case 'n-coop': return coop(t)
    case 'n-rotc': return rotc(t)
    case 'n-athlete': return athlete(t)
    case 'n-culture': return culture(t)
    case 'n-design': return design(t)
    case 'n-eng1': return eng1(t)
    case 'n-eng2': return eng2(t)
    case 'n-eng5': return eng5(t)
  }
  return null
}
