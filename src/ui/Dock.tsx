import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronsRight, Mouse, Plane } from 'lucide-react'

/** 컴퓨터에서 걷는 동안 아래 막대에 붙는 단추 셋. 이름과 글쇠는 가리키면 뜬다 */
export function Actions({ running, soaring, onRun, onFly, onLock }: { running: boolean; soaring: boolean; onRun: () => void; onFly: () => void; onLock: () => void }) {
  const one = (name: string, key: string, icon: ReactNode, act: () => void, on?: boolean, word?: string) => <button aria-label={name} aria-keyshortcuts={key} aria-pressed={on} onClick={event => { event.currentTarget.blur(); act() }}>{icon}{word && <span className="name">{word}</span>}<span className="tip" aria-hidden>{name}<kbd>{key}</kbd></span></button>
  return <div className="acts" role="group" aria-label="움직이기">
    {one(soaring ? '더 빠르게' : '달리기', 'Shift', <ChevronsRight size={19} />, onRun, running, soaring ? '빠르게' : '달리기')}
    {one('날기', 'R', <Plane size={17} />, onFly, soaring, '날기')}
    {one('마우스로 둘러보기', 'F', <Mouse size={17} />, onLock)}
  </div>
}

export type Lesson = 'map' | 'walk' | 'fly' | 'lock' | 'glide'
const WASD = <span className="wasd" aria-hidden>{['W', 'A', 'S', 'D'].map(key => <kbd key={key}>{key}</kbd>)}</span>
const LESSONS: Record<Lesson, [ReactNode, string][]> = {
  map: [[<Mouse size={18} />, '끌어서 이동'], ['오른쪽 끌기', '돌리기'], ['휠', '확대'], ['땅 누르기', '거기서 걷기']],
  walk: [[WASD, '걷기'], [<Mouse size={18} />, '끌어서 둘러보기'], ['Shift', '달리기'], ['Space', '점프'], ['R', '날기']],
  fly: [[WASD, '날기'], ['Space', '위로'], ['C', '아래로'], ['R', '내려앉기']],
  lock: [['누르기', '가운데 이름 보기'], ['Esc', '마우스 풀기']],
  glide: [['Space', '위로'], ['C', '아래로'], ['R', '내려앉기'], ['Esc', '마우스 풀기']],
}
/** 조작 귀띔. 알려 줄 것이 바뀌면 뜨고, stay가 풀리면 잠깐 더 보이다 사라진다 */
export function Coach({ lesson, stay }: { lesson: Lesson | null; stay: boolean }) {
  const [gone, setGone] = useState(false), last = useRef(lesson); if (lesson) last.current = lesson
  useEffect(() => { setGone(false) }, [lesson])
  useEffect(() => { if (stay || !lesson) return; const timer = setTimeout(() => setGone(true), lesson === 'walk' ? 2500 : lesson === 'map' ? 0 : 6000); return () => clearTimeout(timer) }, [lesson, stay])
  const rows = last.current && LESSONS[last.current]; if (!rows) return null
  return <p className="coach" data-on={Boolean(lesson) && !gone} aria-hidden={!lesson || gone}>{rows.map(([key, what]) => <span key={what}>{typeof key === 'string' ? <kbd>{key}</kbd> : key}{what}</span>)}</p>
}

const MOVING = /^(Key[WASDEQC]|Arrow|Space)/
/** 걷는 동안 단추를 물려 둔다. 마우스를 움직이거나 한동안 서 있으면 다시 나온다. auto는 저절로 걷는 중, pulse가 바뀌면 달라진 것을 잠깐 보여 준다 */
export function useQuiet(on: boolean, locked: boolean, auto: boolean, pulse: string) {
  const [quiet, setQuiet] = useState(false), peek = useRef<() => void>(() => undefined), first = useRef(true)
  useEffect(() => {
    if (!on) { setQuiet(false); return }
    const held = new Set<string>(); let timer = 0, travel = 0, since = 0
    const busy = () => locked || auto || held.size > 0
    const using = () => !locked && Boolean(document.querySelector('.dock:hover, .tools:hover, .near:hover'))
    const later = (wait: number) => { clearTimeout(timer); timer = window.setTimeout(() => { if (!busy()) setQuiet(false); else if (using()) later(1500); else setQuiet(true) }, wait) }
    const show = (wait: number) => { setQuiet(false); later(wait) }
    peek.current = () => show(1800)
    const down = (event: KeyboardEvent) => { if (event.key === 'Tab') { show(4000); return } if (!MOVING.test(event.code) || event.ctrlKey || event.metaKey || event.target instanceof HTMLInputElement || held.has(event.code)) return; const fresh = !busy(); held.add(event.code); if (fresh) later(900) }
    const up = (event: KeyboardEvent) => { if (held.delete(event.code) && !busy()) later(2500) }
    const move = (event: MouseEvent) => { // 끌어서 둘러보는 것과 손이 스친 것은 뺀다
      if (locked || event.buttons) return
      if (event.timeStamp - since > 400) travel = 0; since = event.timeStamp; travel += Math.hypot(event.movementX, event.movementY); if (travel > 24) show(2200)
    }
    const blur = () => { held.clear(); later(0) }
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('mousemove', move); addEventListener('blur', blur); later(locked || auto ? 1500 : 0)
    return () => { clearTimeout(timer); peek.current = () => undefined; removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('mousemove', move); removeEventListener('blur', blur) }
  }, [on, locked, auto])
  useEffect(() => { if (first.current) { first.current = false; return } peek.current() }, [pulse])
  return on && quiet
}
