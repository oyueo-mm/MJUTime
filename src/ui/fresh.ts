import { useEffect, useState } from 'react'
import type { CampusId } from '../map/campus'
import type { Spot } from '../map/engine'

const KEY = 'mju-spot'
export interface Held { campus: CampusId; walk: boolean; at: Spot }

/** 이 탭을 연 뒤 새 판이 올라왔는지. 탭으로 돌아올 때와 1분마다 본다 */
export function useFresh() {
  const [fresh, setFresh] = useState(false)
  useEffect(() => {
    if (import.meta.env.DEV || fresh) return
    const mine = import.meta.url.split('/').pop()!.split('?')[0]
    const look = async () => { if (document.hidden) return; try { const got = await fetch(import.meta.env.BASE_URL, { cache: 'no-store' }), page = got.ok ? await got.text() : ''; if (page.includes('/assets/') && !page.includes(mine)) setFresh(true) } catch { /* 끊겼으면 다음에 */ } }
    const timer = setInterval(look, 60_000); document.addEventListener('visibilitychange', look); addEventListener('focus', look)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look); removeEventListener('focus', look) }
  }, [fresh])
  return fresh
}
/** 보던 자리를 적어 두고 새 판을 연다 */
export function reopen(held: Held | null) { try { if (held) sessionStorage.setItem(KEY, JSON.stringify(held)) } catch { /* 저장이 막힌 브라우저 */ } location.reload() }
/** 적어 둔 자리를 한 번만 꺼낸다 */
export function heldSpot(): Held | null { try { const text = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); return text ? JSON.parse(text) as Held : null } catch { return null } }
