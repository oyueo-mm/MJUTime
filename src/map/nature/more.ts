import type { Built, Tools } from './buildings'
import { chapel } from './chapel'

/** 두 번째로 다시 만든 건물들. 건물마다 파일 하나 */
export const buildMore = (t: Tools): Built | null => {
  switch (t.place.id) {
    case 'n-chapel': return chapel(t)
  }
  return null
}
