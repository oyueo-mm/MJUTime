import type { Built, Tools } from './buildings'
import { chapel } from './chapel'
import { coop, hambak } from './hambak'
import { athlete, rotc } from './campus-east'
import { culture } from './culture'
import { design } from './design'
import { dorm1, dorm2, dorm3, dorm4, dorm5, dormb } from './dorm'
import { eng1, eng2, eng5 } from './eng'
import { eng3 } from './eng3'
import { eng4, hybrid, lab14, lab15, lab18, tennis } from './labs'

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
    case 'n-dorm1': return dorm1(t)
    case 'n-dorm2': return dorm2(t)
    case 'n-dorm3': return dorm3(t)
    case 'n-dorm4': return dorm4(t)
    case 'n-dorm5': return dorm5(t)
    case 'n-dormb': return dormb(t)
    case 'n-eng1': return eng1(t)
    case 'n-eng2': return eng2(t)
    case 'n-eng3': return eng3(t)
    case 'n-eng4': return eng4(t)
    case 'n-lab14': return lab14(t)
    case 'n-lab15': return lab15(t)
    case 'n-lab18': return lab18(t)
    case 'n-hybrid': return hybrid(t)
    case 'n-tennis': return tennis(t)
    case 'n-eng5': return eng5(t)
  }
  return null
}
