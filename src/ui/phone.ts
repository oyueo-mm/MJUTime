import { useEffect, useRef, useState } from 'react'

/** 화면 꼴. styles.css의 두 묶음과 같은 조건. tall 세로로 좁음, low 가로로 눕힌 휴대폰 */
export type Shape = 'wide' | 'tall' | 'low'
const LOW = matchMedia('(min-width:480px) and (max-height:499px) and (pointer:coarse)'), NARROW = matchMedia('(max-width:759px)')
const read = (): Shape => LOW.matches ? 'low' : NARROW.matches ? 'tall' : 'wide'
export function useShape() {
  const [shape, setShape] = useState(read)
  useEffect(() => { const look = () => setShape(read()); for (const query of [LOW, NARROW]) query.addEventListener('change', look); return () => { for (const query of [LOW, NARROW]) query.removeEventListener('change', look) } }, [])
  return shape
}

/** 휴대폰의 뒤로 가기: 열린 것이 있으면 사이트를 나가지 않고 그것부터 닫는다. 기록은 한 칸만 쓴다.
 * 주소의 # 뒤를 손으로 바꿔도 popstate가 온다. 우리가 쓴 칸에는 here를 적어 두고 가린다. 돌려주는 값은 방금 것이 닫기였는지 */
export function useBack(on: boolean, open: boolean, close: () => void) {
  const now = useRef({ open, close }), armed = useRef(Boolean(history.state?.held)); now.current = { open, close }
  const [turn, setTurn] = useState(0), eaten = useRef(false)
  useEffect(() => { if (on && open && !armed.current) { history.pushState({ held: true, here: true }, '', location.href); armed.current = true } }, [on, open, turn])
  useEffect(() => {
    if (!on) return
    const pop = () => {
      const held = armed.current; armed.current = false; eaten.current = held && Boolean(history.state?.here)
      if (!eaten.current) return
      if (now.current.open) { now.current.close(); setTurn(value => value + 1) } else history.back() // 닫을 것이 없으면 그대로 나간다
    }
    addEventListener('popstate', pop); return () => removeEventListener('popstate', pop)
  }, [on])
  return eaten
}
