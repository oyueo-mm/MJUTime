import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { BookOpen, Building2, RefreshCw, Camera, CircleHelp, Flower2, Leaf, MousePointer2, Plane, Rotate3d, Snowflake, TreeDeciduous, ChevronLeft, ChevronDown, ChevronRight, Coffee, Ellipsis, Compass, Footprints, History, Home, Landmark, Layers, Map as MapIcon, Minus, Moon, Navigation, Pause, Play, Plus, Printer, BedDouble, Route, Search, Store, Sun, Sunset, Utensils, X } from 'lucide-react'
import { aboutOf, byFloor, byId, campuses, collect, kinds, openedYear, placesOf, search, spotsOf, stateAt, type CampusId, type Place, type Point } from './map/campus'
import { Engine, type Spot } from './map/engine'
import type { Path } from './map/route'
import type { Time } from './map/sky'
import { VIEWS } from './map/tour'
import type { Season } from './map/trees'
import { events as historyEvents } from './history/data/history'
import { BigMap, type Aim } from './ui/BigMap'
import { Card } from './ui/Card'
import { Help } from './ui/Help'
import { heldSpot, reopen, useFresh } from './ui/fresh'
import { Guide, type Stroll } from './ui/Guide'
import { useBack, useShape } from './ui/phone'
import { MiniMap, type Pose } from './ui/MiniMap'
import { RouteSheet, type Trip } from './ui/RouteSheet'
import { Moves, Stick } from './ui/Stick'

type Mode = 'map' | 'route' | 'walk' | 'course' | 'time'
const MODES = [['map', '지도', MapIcon], ['route', '길찾기', Navigation], ['walk', '걷기', Footprints], ['course', '코스', Route], ['time', '시간여행', History]] as const
const TIMES: [Time, string, typeof Sun][] = [['day', '낮', Sun], ['dusk', '노을', Sunset], ['night', '밤', Moon]]
const SEASONS: [Season, string, typeof Sun][] = [['spring', '봄', Flower2], ['summer', '여름', TreeDeciduous], ['autumn', '가을', Leaf], ['winter', '겨울', Snowflake]]
const ICONS: Record<string, typeof Sun> = { food: Utensils, cafe: Coffee, store: Store, read: BookOpen, bank: Landmark, copy: Printer, dorm: BedDouble }
const FIRST = 1971, NOW = new Date().getFullYear(), touch = matchMedia('(pointer: coarse)').matches
declare global { interface Window { __MAP__?: () => ReturnType<Engine['debug']>; __CLIMB__?: () => ReturnType<Engine['climb']>; __TANGLE__?: () => ReturnType<Engine['tangled']> } }

const saved = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const save = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* 저장이 막힌 브라우저 */ } }
/** #nature/n-gym 건물, #nature/gate>n-gym 길 */
function readHash(): { campus: CampusId; place: string | null; trip: Trip | null } {
  const [name, rest = ''] = decodeURIComponent(location.hash.slice(1)).split('/'), [a, b] = rest.split('>'), place = byId.get(a), end = b ? byId.get(b) : undefined
  const campus = (b ? end ?? place : place)?.campus ?? (name === 'nature' ? 'nature' : 'human'), fits = (id: string) => id === 'gate' || byId.get(id)?.campus === campus
  return { campus, place: b ? null : place?.id ?? null, trip: b && fits(a) && fits(b) ? { from: a, to: b } : null }
}
/** 3D가 안 열리는 까닭: 그래픽을 못 씀, 도중에 자꾸 끊김, 지도 파일을 못 읽음 */
type Why = 'gpu' | 'lost' | 'data'
const TROUBLE: Record<Why, [string, string]> = {
  gpu: ['이 브라우저에서 3D를 못 켰어요', '브라우저를 껐다 켜거나, 설정에서 하드웨어 가속을 켜 주세요.'],
  lost: ['3D가 자꾸 끊겨요', '다른 탭이나 프로그램을 몇 개 닫고 다시 시도해 주세요.'],
  data: ['지도를 불러오지 못했어요', '새로고침해도 그대로면 지도 쪽 문제예요.'],
}
/** 걸으며 안내받는 곳과 그 길 */
type Lead = Aim & { path: Path }
const nameOf = (id: string) => id === 'gate' ? '정문' : byId.get(id)!.name

export default function App() {
  const [start, held] = useState(() => [readHash(), heldSpot()] as const)[0], renewed = useFresh()
  const host = useRef<HTMLDivElement>(null), layer = useRef<HTMLDivElement>(null), engine = useRef<Engine | null>(null), needle = useRef<HTMLSpanElement>(null), field = useRef<HTMLInputElement>(null)
  const [campus, setCampus] = useState(start.campus), [selected, setSelected] = useState(start.place), [mode, setMode] = useState<Mode>(start.trip ? 'route' : held?.walk ? 'walk' : 'map')
  const [open, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading'), [shown, setShown] = useState<CampusId | null>(null), [near, setNear] = useState<string | null>(null)
  const [why, setWhy] = useState<Why>('gpu'), [round, setRound] = useState(0), lite = useRef(false), losses = useRef<number[]>([]), spotBack = useRef<{ campus: CampusId; at: Spot } | null>(held)
  const [query, setQuery] = useState(''), [listing, setListing] = useState(false), [flat, setFlat] = useState(false), [kind, setKind] = useState<string | null>(null)
  const [stroll, setStroll] = useState<Stroll | null>(null), strolling = useRef(false), atStop = useRef(0)
  const [stop, setStop] = useState(0), [year, setYear] = useState(NOW), [playing, setPlaying] = useState(false), [touring, setTouring] = useState<number | null>(null)
  const [time, setTime] = useState<Time>(() => TIMES.find(item => item[0] === saved('mju-time'))?.[0] ?? 'day'), [guide, setGuide] = useState(() => !saved('mju-guide')), [toast, setToast] = useState('')
  const [trip, setTrip] = useState<Trip>(start.trip ?? { from: 'gate', to: '' }), [path, setPath] = useState<Path | null>(null), [tourPath, setTourPath] = useState<Path | null>(null)
  const [season, setSeason] = useState<Season>(() => SEASONS.find(item => item[0] === saved('mju-season'))?.[0] ?? 'summer'), [help, setHelp] = useState(false), [locked, setLocked] = useState(false), [running, setRunning] = useState(false), [soaring, setSoaring] = useState(false), [turning, setTurning] = useState(false), [walked, setWalked] = useState(false), [more, setMore] = useState(false), shape = useShape()
  const status = open === 'ready' && shown !== campus ? 'loading' : open // 캠퍼스를 막 바꾼 때는 아직 앞의 지도다
  const [big, setBig] = useState(false), [intro, setIntro] = useState(false), [lead, setLead] = useState<Lead | null>(null), leadNow = useRef(lead); leadNow.current = lead
  const info = campuses[campus], place = selected ? byId.get(selected) ?? null : null, results = useMemo(() => query.trim() ? search(query, campus) : [...placesOf(campus), ...spotsOf(campus)], [query, campus])
  const walkFrom = useRef<string | Point | undefined>(undefined), dropAt = useRef<(at: Point) => void>(() => undefined), walkPath = useRef<Path | null>(null), pending = useRef<string | null>(start.place), modeNow = useRef(mode), drawMini = useRef<((pose: Pose) => void) | null>(null)
  modeNow.current = mode; const campusNow = useRef(campus), timeNow = useRef(time), seasonNow = useRef(season); campusNow.current = campus; timeNow.current = time; seasonNow.current = season
  const listen = useCallback((draw: ((pose: Pose) => void) | null) => { drawMini.current = draw }, [])

  useEffect(() => {
    let timer = 0
    const fail = (error: unknown) => { console.error(error); setWhy('gpu'); setStatus('failed') }
    const open = (light: boolean): Engine => {
      const created: Engine = new Engine(host.current!, layer.current!, {
        onSelect: id => { if (modeNow.current === 'route') { if (id) setTrip(value => ({ ...value, to: id })) } else if (modeNow.current !== 'walk') setSelected(id) },
        onNear: setNear, onHeading: degrees => { if (needle.current) needle.current.style.transform = `rotate(${-degrees}deg)` },
        onPose: (x, z, yaw) => drawMini.current?.({ x, z, yaw }), onTour: left => { setTouring(left === null ? null : Math.ceil(left / 10) * 10); if (left === null) setStroll(value => value === 'go' ? 'free' : value) }, onArrive: () => { if (!strolling.current) { const to = leadNow.current; if (to) { setLead(null); setToast(`${to.name} 도착`); if (to.id) created.glance(to.id) } return } setStroll('here'); created.stand(campuses[campusNow.current].course.stops[atStop.current].place, true) }, onTouch: () => { setMore(false); if (touch) { setListing(false); field.current?.blur() } if (modeNow.current === 'walk') setWalked(true); else { if (modeNow.current === 'course') setPlaying(false); setGuide(false); save('mju-guide', '1') } }, onLock: setLocked, onRun: setRunning, onFly: setSoaring, onDrop: at => dropAt.current(at),
        onLost: () => { // 끊기면 보던 자리를 기억해 두고 가볍게 다시 연다
          spotBack.current = { campus: campusNow.current, at: created.where() }; lite.current = true
          const now = Date.now(); losses.current = [...losses.current.filter(at => now - at < 60_000), now]
          if (losses.current.length > 3) { setWhy('lost'); setStatus('failed'); return }
          setStatus('loading'); timer = window.setTimeout(() => setRound(value => value + 1), 700 * losses.current.length)
        },
      }, light)
      return created
    }
    let created: Engine
    try { created = open(lite.current) } catch (error) { if (lite.current) { fail(error); return } try { lite.current = true; created = open(true) } catch (again) { fail(again); return } }
    engine.current = created; created.setTime(timeNow.current); created.setSeason(seasonNow.current)
    window.__MAP__ = () => created.debug(); window.__CLIMB__ = () => created.climb(); window.__TANGLE__ = () => created.tangled(); if (import.meta.env.DEV) Object.assign(window, { __ENGINE__: created })
    return () => { clearTimeout(timer); created.dispose(); engine.current = null; delete window.__MAP__ }
  }, [round])
  useEffect(() => {
    const current = engine.current; if (!current) return
    let live = true; setStatus('loading')
    current.load(campus).then(done => {
      if (!live || !done) return
      setShown(campus); setStatus('ready'); if (pending.current) { current.select(pending.current); pending.current = null }
    }).catch(error => { console.error(error); if (live) { setWhy('data'); setStatus('failed') } })
    return () => { live = false }
  }, [campus, round])
  useEffect(() => { if (lead && touring === null && near === lead.id) setLead(null) }, [lead, touring, near]) // 안내를 멈추고 스스로 다 온 때
  const again = () => { if (why === 'data') { location.reload(); return } losses.current = []; setStatus('loading'); setRound(value => value + 1) }
  const spot = mode === 'route' && trip.to ? `/${trip.from}>${trip.to}` : selected ? `/${selected}` : ''
  useEffect(() => { history.replaceState(history.state, '', `#${campus}${spot}`) }, [campus, spot, mode, listing, help])
  useEffect(() => { engine.current?.setTime(time); save('mju-time', time) }, [time])
  useEffect(() => { engine.current?.setSeason(season); save('mju-season', season) }, [season])
  useEffect(() => { engine.current?.setDrag(turning ? 'turn' : 'pan') }, [turning, round])
  const panel = Boolean(place) && mode === 'map', sheet = mode === 'course' || mode === 'time' || mode === 'route'
  useEffect(() => { // 창이 가리는 만큼 비켜서 본다. 길이나 건물로 옮겨 가기 전에 정해 둔다
    const [left, bottom, top] = shape === 'low' ? [panel || sheet ? 330 : 0, 0, 0] : shape === 'tall' ? [0, sheet ? mode === 'route' && trip.to ? 330 : mode === 'course' ? 300 : 225 : panel ? 88 + Math.min(250, innerHeight * .4) : 0, sheet ? 68 : panel ? 114 : 0] : [panel ? 330 : 0, sheet ? 200 : 0, 0]
    engine.current?.setInset(left, bottom, top)
  }, [panel, sheet, mode, round, shape, trip.to])
  useEffect(() => { if (status === 'ready' && mode !== 'course') engine.current?.select(selected, true) }, [selected, status, mode])
  useEffect(() => { if (status === 'ready') engine.current?.setYear(mode === 'time' ? year : null) }, [mode, year, status])
  useEffect(() => { if (status === 'ready') engine.current?.setMarks(kind && mode === 'map' ? collect(kind, campus) : null) }, [kind, mode, status, campus])
  useEffect(() => { // 길찾기: 길 계산. 코스: 정류지를 모두 잇는 길.
    const current = engine.current; if (status !== 'ready' || !current || mode === 'walk') return
    if (mode === 'route') { const found = trip.to && trip.to !== trip.from ? current.route(trip.from, trip.to) : null; setPath(found); current.showRoute(found, [nameOf(trip.from), trip.to ? nameOf(trip.to) : '']) }
    else if (mode === 'course') {
      const stops = info.course.stops.map(item => ({ at: VIEWS[item.place].stand })), legs = stops.slice(1).map((to, i) => current.route(stops[i], to)).filter((leg): leg is Path => Boolean(leg))
      const whole: Path = { points: legs.flatMap(leg => leg.points), levels: legs.flatMap(leg => leg.levels), meters: legs.reduce((sum, leg) => sum + leg.meters, 0), climb: 0, minutes: legs.reduce((sum, leg) => sum + leg.minutes, 0), profile: [] }
      setTourPath(whole); current.showRoute(legs.length ? whole : null, ['', ''], false)
    } else current.showRoute(null)
  }, [mode, trip, status, info])
  useEffect(() => {
    if (status !== 'ready') return
    engine.current?.walk(mode === 'walk', walkFrom.current); walkFrom.current = undefined
    if (mode === 'walk' && walkPath.current) engine.current?.follow(walkPath.current)
    if (mode === 'walk' && strolling.current) { engine.current?.stand(info.course.stops[atStop.current].place); setStroll('here') }
    const spot = spotBack.current; spotBack.current = null; if (spot?.campus === campusNow.current) engine.current?.back(spot.at)
  }, [mode, status])
  useEffect(() => { if (status === 'ready' && mode === 'time') engine.current?.home() }, [mode, status]) // 건물이 서고 사라지는 것이 한눈에 들게
  useEffect(() => { if (status === 'ready' && mode === 'course') engine.current?.visit(info.course.stops[stop].place, true) }, [mode, stop, status, info]) // 걷기에서 돌아온 뒤에 옮긴다
  useEffect(() => {
    if (!playing) return
    if (mode === 'course') { // 옮겨 가는 시간과 글 읽을 시간만큼 머문다
      const { stops } = info.course; if (stop >= stops.length - 1) { setPlaying(false); return }
      const timer = setTimeout(() => setStop(stop + 1), 5500 + stops[stop].text.length * 80); return () => clearTimeout(timer)
    }
    const timer = setInterval(() => setYear(value => { if (value >= NOW) { setPlaying(false); return value } return value + 1 }), 420)
    return () => clearInterval(timer)
  }, [playing, mode, info, stop])
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 1800); return () => clearTimeout(timer) }, [toast])

  const change = useCallback((next: Mode, from?: string | Point, along: Path | null = null, tour: number | null = null) => { strolling.current = next === 'walk' && tour !== null; atStop.current = tour ?? 0; setStroll(null); walkFrom.current = from; walkPath.current = along; setMode(next); setListing(false); setMore(false); setPlaying(false); setFlat(false); setStop(tour ?? 0); setTouring(null); setWalked(false); setBig(false); setIntro(false); setLead(null); if (next !== 'map') { setSelected(null); setKind(null) } if (next === 'time') setYear(NOW) }, [])
  dropAt.current = at => change('walk', at)
  useEffect(() => { engine.current?.setDoors(mode === 'map') }, [mode, round])
  const go = (id: string) => {
    const target = byId.get(id)!; setListing(false); setQuery('')
    if (mode !== 'map') change('map')
    if (target.campus !== campus) { pending.current = id; setCampus(target.campus); setTrip({ from: 'gate', to: '' }); setKind(null) }
    setSelected(id)
  }
  const switchTo = (next: CampusId) => { if (next === campus) return; setCampus(next); setSelected(null); setKind(null); setTrip({ from: 'gate', to: '' }); change(mode === 'walk' ? 'map' : mode) }
  /** 찾은 까닭: 안에 있는 것 가운데 맞는 하나 */
  const found = (item: Place) => { const plain = (text: string) => text.replace(/\s/g, ''), q = plain(query), kind = kinds.find(one => one.name === q); return item.inside?.find(text => plain(text).includes(q)) ?? (kind && item.inside?.find(text => kind.test.test(text))) }
  const share = async () => {
    if (touch && navigator.share) { try { await navigator.share({ title: document.title, url: location.href }) } catch { /* 취소 */ } return }
    try { await navigator.clipboard.writeText(location.href); setToast('링크 복사됨') } catch { setToast('주소창의 링크를 복사하세요') }
  }
  const back = useCallback(() => strolling.current ? change('course', undefined, null, atStop.current) : change(walkPath.current ? 'route' : 'map'), [change])
  /** 아래 메뉴. 골라 둔 건물이 있으면 그리로 이어진다 */
  const turnTo = (next: Mode) => { if (next === mode) return; const id = mode === 'map' && place?.name !== '정문' ? selected : null; if (id && next === 'route') setTrip({ from: 'gate', to: id }); change(next, id && next === 'walk' ? id : undefined) }
  /** 걷다가 고른 곳까지 안내한다. 멈췄다 다시 누르면 선 자리에서 새로 찾는다 */
  const guideTo = (aim: Lead | Aim) => {
    const current = engine.current; if (!current) return
    const leg = current.route(current.here(), aim.id ?? { at: aim.at }); setBig(false); if (!leg || leg.meters < 4) { setToast(leg ? '바로 앞이에요' : '이어진 길을 못 찾았어요'); return }
    if (strolling.current) { setStroll('free'); return }
    walkPath.current = walkPath.current && leg; current.follow(leg); current.showRoute(leg, ['', aim.name], false); setLead({ ...aim, path: leg })
  }
  const leap = (aim: Aim) => { setBig(false); setLead(null); if (aim.id) engine.current?.goto(aim.id); else engine.current?.jump(...aim.at); if (!strolling.current) engine.current?.showRoute(null); else setStroll('free') }
  /** 걸어서 도는 코스: i번째 장소로 걸어가거나, 바로 옮겨 선다 */
  const head = (i: number, walk = true) => {
    const current = engine.current, { place } = info.course.stops[i]; if (!current) return
    atStop.current = i; setStop(i); const leg = walk ? current.route(current.here(), { at: VIEWS[place].stand }) : null
    if (leg && leg.meters > 3) { current.follow(leg); setStroll('go') } else { current.stand(place); setStroll('here') }
  }
  const photo = async () => {
    const blob = await engine.current?.photo(); if (!blob) return
    const file = new File([blob], `명지대-${info.name}.png`, { type: 'image/png' })
    if (touch && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }) } catch { /* 취소 */ } return }
    const link = document.createElement('a'), url = URL.createObjectURL(blob); link.href = url; link.download = file.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); setToast('사진 저장됨')
  }
  const nearPlace = near ? byId.get(near)! : null, telling = mode === 'walk' && intro && !stroll && !lead && nearPlace
  const close = () => { if (help) setHelp(false); else if (big) setBig(false); else if (intro && !stroll && nearPlace) setIntro(false); else if (listing) { setListing(false); field.current?.blur() } else if (mode === 'walk') back(); else if (mode !== 'map') change('map'); else if (selected) setSelected(null); else setKind(null) }
  useBack(touch, help || big || listing || mode !== 'map' || Boolean(selected || kind), close)
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.key === '?' && !(event.target instanceof HTMLInputElement)) setHelp(value => !value)
      if (event.code === 'KeyF' && mode === 'walk' && !event.repeat) engine.current?.lock()
      if (event.code === 'KeyM' && mode === 'walk' && !event.repeat && !event.ctrlKey && !event.metaKey) { if (engine.current?.locked) document.exitPointerLock(); setBig(value => !value) }
      if (event.key === '/' && !(event.target instanceof HTMLInputElement) && field.current?.offsetParent) { event.preventDefault(); field.current.focus() }
      if (event.key === 'Escape') close()
    }
    addEventListener('keydown', keys); return () => removeEventListener('keydown', keys)
  }, [listing, mode, change, selected, back, help, big, intro, near, stroll])

  const stops = info.course.stops, yearEvents = historyEvents.filter(event => event.year === year && (event.campus === 'all' || event.campus === (campus === 'human' ? 'humanities' : 'nature')))
  const built = placesOf(campus).filter(item => stateAt(item, year) === 'built'), fresh = built.filter(item => openedYear(item) === year)
  const now = SEASONS.findIndex(item => item[0] === season), [, seasonName, SeasonIcon] = SEASONS[now]
  const at = TIMES.findIndex(item => item[0] === time), [, timeName, TimeIcon] = TIMES[at]
  return <main className={`app mode-${mode} time-${time}${panel ? ' has-card' : ''}${stroll || telling ? ' has-guide' : ''}`} data-status={status}>
    <div className="stage" ref={host} aria-label={`${info.name} 3D 지도`} />
    <div className="labels" ref={layer} />

    <header className="top">
      <h1>명지대 3D 지도</h1>
      <div className="switch" role="group" aria-label="캠퍼스">{Object.values(campuses).map(item => <button key={item.id} aria-pressed={item.id === campus} onClick={() => switchTo(item.id)}>{item.name.slice(0, 2)}<span>{item.city}</span></button>)}</div>
      <div className="search">
        <Search size={17} aria-hidden />
        <input ref={field} value={query} placeholder="건물, 식당, 카페" aria-label="건물 찾기" enterKeyHint="search" autoComplete="off" onFocus={() => setListing(true)} onChange={event => { setQuery(event.target.value); setListing(true) }} onKeyDown={event => { if (event.nativeEvent.isComposing) return; if (event.key === 'Enter' && results[0]) { go(results[0].id); event.currentTarget.blur() } if (event.key === 'ArrowDown') { event.preventDefault(); document.querySelector<HTMLButtonElement>('.list button')?.focus() } }} />
        {listing ? <button aria-label="목록 닫기" onClick={() => { setListing(false); setQuery('') }}><X size={16} /></button> : <kbd aria-hidden>/</kbd>}
      </div>
    </header>

    {mode === 'map' && !listing && <div className="chips" role="group" aria-label="모아 보기">{kinds.map(item => { const count = collect(item.id, campus).size, Icon = ICONS[item.id]; return count ? <button key={item.id} aria-pressed={kind === item.id} onClick={() => { setSelected(null); setKind(kind === item.id ? null : item.id) }}><Icon size={15} aria-hidden />{item.name}</button> : null })}</div>}

    {listing && <nav className="list" aria-label="건물 목록" onTouchMove={() => field.current?.blur()} onKeyDown={event => { const step = event.key === 'ArrowDown' ? 'nextElementSibling' : event.key === 'ArrowUp' ? 'previousElementSibling' : null; if (step) { event.preventDefault(); ((document.activeElement?.[step] as HTMLElement | null) ?? field.current)?.focus() } }}>
      {results.length ? results.map(item => <button key={item.id} onClick={() => go(item.id)}><i>{item.no ?? <Building2 size={13} />}</i><b>{item.name}</b><span>{(query && found(item)) || item.use}</span>{item.campus !== campus && <em>{campuses[item.campus].name.slice(0, 2)}</em>}</button>) : <><p>찾는 건물이 없어요</p><div className="tries">{kinds.filter(item => collect(item.id, campus).size).map(item => <button key={item.id} onClick={() => { change('map'); setQuery(''); setSelected(null); setKind(item.id) }}>{item.name}</button>)}</div></>}
    </nav>}

    {panel && place && <Card place={place} onClose={() => setSelected(null)} onShare={share} onWalk={() => change('walk', place.id)} onRoute={place.name === '정문' ? undefined : () => { setTrip({ from: 'gate', to: place.id }); change('route') }} />}

    <div className="tools" data-more={more}>
      {mode !== 'walk' && <>
        <button className="zoom" aria-label="확대" onClick={() => engine.current?.zoom(.7)}><Plus size={18} /></button>
        <button className="zoom" aria-label="축소" onClick={() => engine.current?.zoom(1.4)}><Minus size={18} /></button>
        {!touch && <button aria-label="끌어서 돌리기" aria-pressed={turning} onClick={() => setTurning(!turning)}><Rotate3d size={18} /></button>}
        <button aria-label="위에서 보기" aria-pressed={flat} onClick={() => { engine.current?.flat(!flat); setFlat(!flat) }}><Layers size={18} /></button>
        <button aria-label="북쪽을 위로" onClick={() => engine.current?.north()}><span ref={needle} className="needle"><Compass size={18} /></span></button>
        <button aria-label="처음 화면" onClick={() => { setFlat(false); setSelected(null); setKind(null); engine.current?.home() }}><Home size={17} /></button>
      </>}
      <button className="more-tools" aria-label="더 보기" aria-expanded={more} onClick={() => setMore(!more)}>{more ? <X size={18} /> : <Ellipsis size={18} />}</button>
      <div className="extra">
      <button aria-label={`${timeName}. 눌러서 바꾸기`} onClick={() => { const next = TIMES[(at + 1) % 3]; setTime(next[0]); setToast(next[1]) }}><TimeIcon size={18} /><span className="word">{timeName}</span></button>
      <button aria-label={`${seasonName}. 눌러서 계절 바꾸기`} onClick={() => { const next = SEASONS[(now + 1) % 4]; setSeason(next[0]); setToast(next[1]) }}><SeasonIcon size={18} /><span className="word">{seasonName}</span></button>
      <button aria-label="사진 저장" onClick={photo}><Camera size={18} /><span className="word">사진</span></button>
      <button aria-label="조작법" onClick={() => { setMore(false); setHelp(true) }}><CircleHelp size={18} /><span className="word">조작법</span></button>
      </div>
    </div>

    {mode === 'walk' && <>
      <div className="near">{stroll ? <b>{touring !== null ? `도착까지 ${touring}m` : info.course.title}</b> : lead ? <><b>{lead.name}</b>{touring !== null ? <span>{touring}m</span> : <button className="resume" onClick={event => { event.currentTarget.blur(); guideTo(lead) }}><Footprints size={14} />이어서 걷기</button>}</> : nearPlace ? <button className="tell" aria-expanded={Boolean(telling)} aria-label={`${nearPlace.name} 소개`} onClick={event => { event.currentTarget.blur(); setIntro(!intro) }}><b>{nearPlace.name}</b><span>{nearPlace.inside?.slice(0, 2).join(' · ') ?? nearPlace.use}</span><ChevronDown size={15} /></button> : <b>{info.name}</b>}<button aria-label="걷기 끝내기" onClick={back}><span className="word">나가기</span><X size={16} /></button></div>
      {status === 'ready' && engine.current && <MiniMap engine={engine.current} path={stroll ? tourPath : lead?.path ?? null} listen={listen} onJump={(x, z) => engine.current?.jump(x, z)} onOpen={() => setBig(true)} />}
      {telling && <section className="guide tells" aria-label={`${telling.name} 소개`}><h2>{telling.name}</h2>{aboutOf(telling) && <p>{aboutOf(telling)}</p>}{telling.inside && <ul className="floors">{byFloor(telling).map(group => <li key={group.floor}><i>{group.floor || '안에'}</i><span>{group.items.join(', ')}</span></li>)}</ul>}</section>}
{locked ? <><i className="cross" aria-hidden /><p className="hint">Esc로 마우스 풀기{soaring ? ' · Space·E 위로 · C·Q 아래로 · R 내려앉기' : running && ' · 달리는 중'}</p></> : <>
        {!walked && <p className="hint">{touch ? '왼쪽 스틱으로 걷기 · 화면을 끌어 둘러보기' : 'W A S D 걷기 · 끌어서 둘러보기 · Shift 달리기 · R 날기 · M 큰 지도'}</p>}
        {walked && soaring && !touch && <p className="hint">Space·E 위로 · C·Q 아래로 · R 내려앉기</p>}
        {!touch && <div className="looks"><button className="look" onClick={() => engine.current?.lock()}><MousePointer2 size={15} />마우스로 둘러보기<kbd>F</kbd></button><button className="look" aria-pressed={running} onClick={event => { event.currentTarget.blur(); engine.current?.setRun() }}><Footprints size={15} />{soaring ? '더 빠르게' : '달리기'}<kbd>Shift</kbd></button><button className="look" aria-pressed={soaring} onClick={event => { event.currentTarget.blur(); engine.current?.setFly() }}><Plane size={15} />날기<kbd>R</kbd></button></div>}
      </>}
      {stroll && <Guide stroll={stroll} at={stop} stops={stops} onHead={head} onHold={() => engine.current?.hold()} onEnd={back} />}
      <Stick onMove={(x, y) => { if (x || y) setWalked(true); engine.current?.setStick(x, y) }} />
      {touch && <Moves run={running} fly={soaring} onJump={on => engine.current?.holdJump(on)} onSink={on => engine.current?.holdSink(on)} onFly={() => engine.current?.setFly()} onRun={() => engine.current?.setRun()} />}
    </>}

    {mode === 'route' && <RouteSheet campus={campus} trip={trip} path={path} onChange={setTrip} onShare={share} onFollow={() => { if (!path) return; change('walk', undefined, path); setLead({ id: trip.to, name: nameOf(trip.to), at: path.points.at(-1)!, path }) }} />}

    {mode === 'course' && <section className="sheet course" aria-label="안내 코스">
      <button aria-label="이전" disabled={!stop} onClick={() => { setPlaying(false); setStop(stop - 1) }}><ChevronLeft /></button>
      <div><p>{info.course.title} <span className="length">· {stop + 1}/{stops.length}{tourPath && ` · ${tourPath.minutes}분`}</span></p><h2>{byId.get(stops[stop].place)!.name}</h2><p className="say">{stops[stop].text}</p>
        <div className="dots">{stops.map((item, i) => <button key={item.place} aria-label={byId.get(item.place)!.name} aria-current={i === stop} onClick={() => { setPlaying(false); setStop(i) }} />)}</div>
        <div className="ways"><button aria-label={playing ? '멈춤' : '자동으로 넘기기'} aria-pressed={playing} onClick={() => { if (!playing && stop === stops.length - 1) setStop(0); setPlaying(!playing) }}>{playing ? <Pause size={14} /> : <Play size={14} />}{playing ? '멈춤' : '자동'}</button><button onClick={() => change('walk', undefined, null, stop)}><Footprints size={14} />걸어서 돌기</button></div></div>
      <button aria-label="다음" disabled={stop === stops.length - 1} onClick={() => { setPlaying(false); setStop(stop + 1) }}><ChevronRight /></button>
    </section>}

    {mode === 'time' && <section className="sheet time" aria-label="시간여행">
      <div className="year"><button aria-label={playing ? '멈춤' : '재생'} onClick={() => { if (!playing && year >= NOW) setYear(FIRST); setPlaying(!playing) }}>{playing ? <Pause size={18} /> : <Play size={18} />}</button><output>{year}</output>
        <p>{fresh.length ? <><b>{fresh.map(item => item.name).join(', ')}</b> 문 엶</> : yearEvents.length ? <b>{yearEvents[0].title}</b> : `건물 ${built.length}동`}</p></div>
      <input type="range" min={FIRST} max={NOW} value={year} aria-label="연도" style={{ '--at': `${(year - FIRST) / (NOW - FIRST) * 100}%` } as CSSProperties} onChange={event => { setPlaying(false); setYear(Number(event.target.value)) }} />
      <p className="legend"><span className="ghost" />흐린 건물은 지은 때를 모르거나 지금의 주변 모습</p>
      <p className="more"><a href="./history.html">역사 타임머신</a><a href="./geography.html">남가좌동 변화 지도</a></p>
    </section>}

    {guide && !kind && !listing && mode === 'map' && status === 'ready' && !panel && <p className="hint">{touch ? '한 손가락 이동 · 두 손가락 확대 · 땅을 누르면 걷기' : '끌어서 이동 · 오른쪽 버튼으로 돌리기 · 휠로 확대 · 땅을 누르면 거기서 걷기'}</p>}
    {big && mode === 'walk' && status === 'ready' && engine.current && <BigMap engine={engine.current} name={info.name} path={stroll ? tourPath : lead?.path ?? null} onWalk={guideTo} onJump={leap} onClose={() => setBig(false)} />}
    {help && <Help touch={touch} onClose={() => setHelp(false)} />}
    <p className="toast" role="status" data-on={Boolean(toast)}>{toast}</p>
    {renewed && <button className="fresh" onClick={() => reopen(engine.current && status === 'ready' && (mode === 'map' || mode === 'walk') ? { campus, walk: mode === 'walk', at: engine.current.where() } : null)}><RefreshCw size={15} aria-hidden />새 지도 열기</button>}

    <nav className="modes" aria-label="보기 방식">{MODES.map(([id, name, Icon]) => <button key={id} aria-pressed={mode === id} onClick={() => turnTo(id)}><Icon size={18} aria-hidden />{name}</button>)}</nav>
    <footer><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a> · <button onClick={() => setHelp(true)}>자료 출처</button> · 비공식</footer>

    {status === 'loading' && <p className="loading" role="status">{info.name} 불러오는 중</p>}
    {status === 'failed' && <section className="fallback"><h2>{TROUBLE[why][0]}</h2><p>{TROUBLE[why][1]}</p><button className="again" onClick={again}>{why === 'data' ? '새로고침' : '다시 시도'}</button><h3>건물 정보</h3>{placesOf(campus).map(item => <details key={item.id}><summary>{item.name}</summary><p>{[item.use, ...(item.inside ?? [])].join(' · ')}</p></details>)}</section>}
  </main>
}
