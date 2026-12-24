import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { Building2, ChevronLeft, ChevronRight, Compass, Footprints, History, Home, Layers, Map as MapIcon, Minus, Pause, Play, Plus, Route, Search, X } from 'lucide-react'
import { byId, campuses, openedYear, placesOf, search, stateAt, type CampusId } from './map/campus'
import { Engine } from './map/engine'
import { events as historyEvents } from './history/data/history'

type Mode = 'map' | 'walk' | 'course' | 'time'
const MODES = [['map', '지도', MapIcon], ['walk', '걷기', Footprints], ['course', '코스', Route], ['time', '시간여행', History]] as const
const FIRST = 1971, NOW = new Date().getFullYear()
declare global { interface Window { __MAP__?: () => ReturnType<Engine['debug']> } }

function readHash(): { campus: CampusId; place: string | null } {
  const [campus, place] = location.hash.slice(1).split('/')
  const found = place ? byId.get(place) : undefined
  return { campus: found?.campus ?? (campus === 'nature' ? 'nature' : 'human'), place: found?.id ?? null }
}
const opened = (value?: string) => value ? `${value.slice(0, 4)}년 ${Number(value.slice(5))}월` : '모름'

export default function App() {
  const start = useMemo(readHash, [])
  const host = useRef<HTMLDivElement>(null), layer = useRef<HTMLDivElement>(null), engine = useRef<Engine | null>(null), needle = useRef<HTMLSpanElement>(null)
  const [campus, setCampus] = useState(start.campus), [selected, setSelected] = useState(start.place), [mode, setMode] = useState<Mode>('map')
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading'), [near, setNear] = useState<string | null>(null)
  const [query, setQuery] = useState(''), [listing, setListing] = useState(false), [flat, setFlat] = useState(false)
  const [stop, setStop] = useState(0), [year, setYear] = useState(NOW), [playing, setPlaying] = useState(false)
  const info = campuses[campus], place = selected ? byId.get(selected) ?? null : null, results = useMemo(() => search(query, campus), [query, campus])
  const walkFrom = useRef<string | undefined>(undefined), pending = useRef<string | null>(start.place)

  useEffect(() => {
    try {
      const created = engine.current = new Engine(host.current!, layer.current!, { onSelect: id => setSelected(id), onNear: setNear, onHeading: degrees => { if (needle.current) needle.current.style.transform = `rotate(${-degrees}deg)` } })
      window.__MAP__ = () => created.debug()
      return () => { created.dispose(); engine.current = null; delete window.__MAP__ }
    } catch { setStatus('failed') }
  }, [])
  useEffect(() => {
    const current = engine.current; if (!current) return
    let live = true; setStatus('loading')
    current.load(campus).then(done => {
      if (!live || !done) return
      setStatus('ready'); if (pending.current) { current.select(pending.current); pending.current = null }
    }).catch(() => live && setStatus('failed'))
    return () => { live = false }
  }, [campus])
  useEffect(() => { history.replaceState(null, '', `#${campus}${selected ? `/${selected}` : ''}`) }, [campus, selected])
  useEffect(() => { if (status === 'ready' && mode !== 'course') engine.current?.select(selected, true) }, [selected, status, mode])
  useEffect(() => { if (status === 'ready' && mode === 'course') engine.current?.select(info.course.stops[stop].place, true, true) }, [mode, stop, status, info])
  useEffect(() => { if (status === 'ready') engine.current?.setYear(mode === 'time' ? year : null) }, [mode, year, status])
  useEffect(() => { if (status === 'ready') { engine.current?.walk(mode === 'walk', walkFrom.current); walkFrom.current = undefined } }, [mode, status])
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setYear(value => { if (value >= NOW) { setPlaying(false); return value } return value + 1 }), 420)
    return () => clearInterval(timer)
  }, [playing])
  const panel = Boolean(place) && mode === 'map'
  useEffect(() => { const narrow = innerWidth < 760; const sheet = mode === 'course' || mode === 'time'; engine.current?.setInset(panel && !narrow ? 330 : 0, sheet ? 170 : panel && narrow ? 220 : 0) }, [panel, mode])

  const change = useCallback((next: Mode, from?: string) => { walkFrom.current = from; setMode(next); setListing(false); setPlaying(false); setFlat(false); setStop(0); if (next !== 'map') setSelected(null); if (next === 'time') setYear(NOW) }, [])
  const go = (id: string) => {
    const target = byId.get(id)!; setListing(false); setQuery('')
    if (mode !== 'map') change('map')
    if (target.campus !== campus) { pending.current = id; setCampus(target.campus) }
    setSelected(id)
  }
  const switchTo = (next: CampusId) => { if (next === campus) return; setCampus(next); setSelected(null); change('map') }
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key !== 'Escape') return; if (listing) setListing(false); else if (mode !== 'map') change('map'); else setSelected(null) }
    addEventListener('keydown', escape); return () => removeEventListener('keydown', escape)
  }, [listing, mode, change])

  const stops = info.course.stops, yearEvents = historyEvents.filter(event => event.year === year && (event.campus === 'all' || event.campus === (campus === 'human' ? 'humanities' : 'nature')))
  const built = placesOf(campus).filter(item => stateAt(item, year) === 'built'), fresh = built.filter(item => openedYear(item) === year)

  return <main className={`app mode-${mode}`} data-status={status}>
    <div className="stage" ref={host} aria-label={`${info.name} 3D 지도`} />
    <div className="labels" ref={layer} />

    <header className="top">
      <h1>명지대 3D 지도</h1>
      <div className="switch" role="group" aria-label="캠퍼스">{Object.values(campuses).map(item => <button key={item.id} aria-pressed={item.id === campus} onClick={() => switchTo(item.id)}>{item.name.slice(0, 2)}<span>{item.city}</span></button>)}</div>
      <div className="search">
        <Search size={17} aria-hidden />
        <input value={query} placeholder="건물, 식당, 카페" aria-label="건물 찾기" onFocus={() => setListing(true)} onChange={event => { setQuery(event.target.value); setListing(true) }} onKeyDown={event => { if (event.key === 'Enter' && results[0]) { go(results[0].id); event.currentTarget.blur() } }} />
        {listing && <button aria-label="목록 닫기" onClick={() => { setListing(false); setQuery('') }}><X size={16} /></button>}
      </div>
    </header>

    {listing && <nav className="list" aria-label="건물 목록">
      {results.length ? results.map(item => <button key={item.id} onClick={() => go(item.id)}><i>{item.no ?? <Building2 size={13} />}</i><b>{item.name}</b><span>{(query && item.inside?.find(text => text.replace(/\s/g, '').includes(query.replace(/\s/g, '')))) || item.use}</span>{item.campus !== campus && <em>{campuses[item.campus].name.slice(0, 2)}</em>}</button>) : <p>찾는 건물이 없어요</p>}
    </nav>}

    {panel && place && <aside className="card" aria-label={place.name}>
      <button className="close" aria-label="닫기" onClick={() => setSelected(null)}><X size={18} /></button>
      <p className="kind">{place.no && <i>{place.no}</i>}{place.use}</p>
      <h2>{place.name}</h2>
      {place.alias && <p className="alias">{place.alias.join(' · ')}</p>}
      <dl><div><dt>층수</dt><dd>{place.guess?.startsWith('층수') ? '모름' : <>지상 {place.floors}{place.below ? ` · 지하 ${place.below}` : ''}</>}</dd></div><div><dt>문 연 때</dt><dd>{opened(place.opened)}</dd></div></dl>
      {place.inside && <ul>{place.inside.map(item => <li key={item}>{item}</li>)}</ul>}
      {place.guess && <p className="guess">{place.guess}</p>}
      <button className="primary" onClick={() => change('walk', place.id)}><Footprints size={16} />여기서 걷기</button>
    </aside>}

    {mode !== 'walk' && <div className="tools">
      <button aria-label="확대" onClick={() => engine.current?.zoom(.7)}><Plus size={18} /></button>
      <button aria-label="축소" onClick={() => engine.current?.zoom(1.4)}><Minus size={18} /></button>
      <button aria-label="위에서 보기" aria-pressed={flat} onClick={() => { engine.current?.flat(!flat); setFlat(!flat) }}><Layers size={18} /></button>
      <button aria-label="북쪽을 위로" onClick={() => engine.current?.north()}><span ref={needle} className="needle"><Compass size={18} /></span></button>
      <button aria-label="처음 화면" onClick={() => { setFlat(false); setSelected(null); engine.current?.home() }}><Home size={17} /></button>
    </div>}

    {mode === 'walk' && <>
      <p className="near">{near ? <><b>{byId.get(near)!.name}</b> 앞</> : info.name}</p>
      <p className="hint">W A S D 이동 · 드래그로 둘러보기 · Shift 빠르게</p>
      <Stick onMove={(x, y) => engine.current?.setStick(x, y)} />
    </>}

    {mode === 'course' && <section className="sheet course" aria-label="안내 코스">
      <button aria-label="이전" disabled={!stop} onClick={() => setStop(stop - 1)}><ChevronLeft /></button>
      <div><p>{info.course.title} <span>{stop + 1}/{stops.length}</span></p><h2>{byId.get(stops[stop].place)!.name}</h2><p className="say">{stops[stop].text}</p></div>
      <button aria-label="다음" disabled={stop === stops.length - 1} onClick={() => setStop(stop + 1)}><ChevronRight /></button>
    </section>}

    {mode === 'time' && <section className="sheet time" aria-label="시간여행">
      <div className="year"><button aria-label={playing ? '멈춤' : '재생'} onClick={() => { if (!playing && year >= NOW) setYear(FIRST); setPlaying(!playing) }}>{playing ? <Pause size={18} /> : <Play size={18} />}</button><output>{year}</output>
        <p>{fresh.length ? <><b>{fresh.map(item => item.name).join(', ')}</b> 문 엶</> : yearEvents.length ? <b>{yearEvents[0].title}</b> : `건물 ${built.length}동`}</p></div>
      <input type="range" min={FIRST} max={NOW} value={year} aria-label="연도" style={{ '--at': `${(year - FIRST) / (NOW - FIRST) * 100}%` } as CSSProperties} onChange={event => { setPlaying(false); setYear(Number(event.target.value)) }} />
      <p className="legend"><span className="ghost" />흐린 건물은 지은 때를 모르거나 지금의 주변 모습</p>
      <p className="more"><a href="./history.html">역사 타임머신</a><a href="./geography.html">남가좌동 변화 지도</a></p>
    </section>}

    <nav className="modes" aria-label="보기 방식">{MODES.map(([id, name, Icon]) => <button key={id} aria-pressed={mode === id} onClick={() => mode !== id && change(id)}><Icon size={18} aria-hidden />{name}</button>)}</nav>
    <footer>지도 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a> · 고도 <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noreferrer">Terrain Tiles</a> · 비공식</footer>

    {status === 'loading' && <p className="loading" role="status">{info.name} 불러오는 중</p>}
    {status === 'failed' && <section className="fallback"><h2>3D 화면을 열 수 없어요</h2><p>브라우저의 하드웨어 가속을 켜면 보일 수 있어요. 건물 정보는 아래에서 볼 수 있어요.</p>{placesOf(campus).map(item => <details key={item.id}><summary>{item.name}</summary><p>{[item.use, ...(item.inside ?? [])].join(' · ')}</p></details>)}</section>}
  </main>
}

function Stick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const [at, setAt] = useState<[number, number]>([0, 0])
  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect(), x = (event.clientX - rect.left) / rect.width * 2 - 1, y = (event.clientY - rect.top) / rect.height * 2 - 1, k = 1 / Math.max(1, Math.hypot(x, y))
    setAt([x * k, y * k]); onMove(x * k, y * k)
  }
  const end = () => { setAt([0, 0]); onMove(0, 0) }
  return <div className="stick" aria-hidden onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); move(event) }} onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event) }} onPointerUp={end} onPointerCancel={end}><i style={{ transform: `translate(${at[0] * 34}px,${at[1] * 34}px)` }} /></div>
}
