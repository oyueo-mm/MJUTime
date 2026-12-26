import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, Cat, Building2, ExternalLink, RefreshCw, Camera, CircleHelp, Rotate3d, ChevronDown, Coffee, Ellipsis, Compass, Footprints, Home, Landmark, Layers, Map as MapIcon, Minus, Navigation, Plus, BedDouble, Search, Store, type LucideIcon, Utensils, X } from 'lucide-react'
import { byId, campuses, collect, kinds, offers, placesOf, search, spotsOf, type CampusId, type Place, type Point } from './map/campus'
import { ALL } from './map/cats'
import { Engine, type Petting, type Spot } from './map/engine'
import { codeOf, findRooms, floorName, roomAt, type Room } from './map/rooms'
import type { Path } from './map/route'
import type { Time } from './map/sky'
import type { Season } from './map/trees'
import { BigMap, type Aim } from './ui/BigMap'
import { CatStrip, PetDock } from './ui/Cats'
import { hush, purr } from './ui/purr'
import { Card, Details, gist } from './ui/Card'
import { Actions, Coach, useQuiet } from './ui/Dock'
import { Help } from './ui/Help'
import { heldSpot, reopen, useFresh } from './ui/fresh'
import { copy, inKakao, openOutside } from './ui/inapp'
import { useBack, useShape } from './ui/phone'
import { Scenery, SEASONS, TIMES } from './ui/Scenery'
import { Spots } from './ui/Spots'
import { MiniMap, type Pose } from './ui/MiniMap'
import { RouteSheet, type Trip } from './ui/RouteSheet'
import { Moves, Stick } from './ui/Stick'

type Mode = 'map' | 'route' | 'walk'
const MODES = [['map', '지도', MapIcon], ['route', '길찾기', Navigation], ['walk', '걷기', Footprints]] as const
const ICONS: Record<string, LucideIcon> = { food: Utensils, cafe: Coffee, store: Store, read: BookOpen, spot: Landmark, dorm: BedDouble }
const touch = matchMedia('(pointer: coarse)').matches
declare global { interface Window { __MAP__?: () => ReturnType<Engine['debug']>; __CLIMB__?: () => ReturnType<Engine['climb']>; __TANGLE__?: () => ReturnType<Engine['tangled']> } }

const saved = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const save = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* 저장이 막힌 브라우저 */ } }
const list = (key: string) => new Set((saved(key) ?? '').split(',').filter(id => ALL.some(cat => cat.id === id)))
/** #nature/n-gym 건물, #human/S4318 강의실, #nature/gate>n-gym 길 */
function readHash(): { campus: CampusId; place: string | null; trip: Trip | null; room: Room | null } {
  const [name, rest = ''] = decodeURIComponent(location.hash.slice(1)).split('/'), [a, b] = rest.split('>'), room = roomAt(b ?? a), place = (!b && room?.place) || byId.get(a), end = b ? room?.place ?? byId.get(b) : undefined
  const campus = (b ? end ?? place : place)?.campus ?? (name === 'nature' ? 'nature' : 'human'), fits = (id: string) => id === 'gate' || byId.get(id)?.campus === campus
  return { campus, place: b ? null : place?.id ?? null, trip: b && fits(a) && (end || fits(b)) ? { from: a, to: end?.id ?? b } : null, room }
}
/** 3D가 안 열리는 까닭: 그래픽을 못 씀, 도중에 자꾸 끊김, 지도 파일을 못 읽음 */
type Why = 'gpu' | 'lost' | 'data'
const TROUBLE: Record<Why, [string, string]> = {
  gpu: ['이 브라우저에서 3D를 못 켰어요', inKakao ? '카카오톡 말고 휴대폰 브라우저로 열어 보세요.' : touch ? '다른 브라우저로 열어 보세요.' : '브라우저를 껐다 켜거나, 설정에서 하드웨어 가속을 켜 주세요.'],
  lost: ['3D가 자꾸 끊겨요', '다른 탭이나 프로그램을 몇 개 닫고 다시 시도해 주세요.'],
  data: ['지도를 불러오지 못했어요', '인터넷 연결을 확인하고 새로고침해 주세요.'],
}
/** 걸으며 안내받는 곳과 그 길 */
type Lead = Aim & { path: Path; room?: string }
const nameOf = (id: string) => id === 'gate' ? '정문' : byId.get(id)!.name

/** 불러온 만큼 차는 막대 */
const Bar = ({ done }: { done: number }) => <div className="bar" aria-hidden><i style={{ width: `${8 + done * 92}%` }} /></div>

export default function App() {
  const [start, held] = useState(() => [readHash(), heldSpot()] as const)[0], renewed = useFresh()
  const host = useRef<HTMLDivElement>(null), layer = useRef<HTMLDivElement>(null), engine = useRef<Engine | null>(null), needle = useRef<HTMLSpanElement>(null), field = useRef<HTMLInputElement>(null)
  const [campus, setCampus] = useState(start.campus), [selected, setSelected] = useState(start.place), [mode, setMode] = useState<Mode>(start.trip ? 'route' : held?.walk ? 'walk' : 'map')
  const [open, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading'), [shown, setShown] = useState<CampusId | null>(null), [near, setNear] = useState<string | null>(null)
  const [built, setBuilt] = useState(0)
  const [why, setWhy] = useState<Why>('gpu'), [round, setRound] = useState(0), lite = useRef(false), losses = useRef<number[]>([]), spotBack = useRef<{ campus: CampusId; at: Spot } | null>(held)
  const [query, setQuery] = useState(''), [listing, setListing] = useState(false), [flat, setFlat] = useState(false), [kind, setKind] = useState<string | null>(null)
  const [touring, setTouring] = useState<number | null>(null)
  const [time, setTime] = useState<Time>(() => TIMES.find(item => item[0] === saved('mju-time'))?.[0] ?? 'day'), [guide, setGuide] = useState(() => !saved('mju-guide')), [toast, setToast] = useState('')
  const [trip, setTrip] = useState<Trip>(start.trip ?? { from: 'gate', to: '' }), [path, setPath] = useState<Path | null>(null), [room, setRoom] = useState(start.room)
  const [season, setSeason] = useState<Season>(() => SEASONS.find(item => item[0] === saved('mju-season'))?.[0] ?? 'summer'), [help, setHelp] = useState(false), [locked, setLocked] = useState(false), [running, setRunning] = useState(false), [soaring, setSoaring] = useState(false), [turning, setTurning] = useState(false), [walked, setWalked] = useState(false), [more, setMore] = useState(false), [airing, setAiring] = useState(false), [veil, setVeil] = useState(true), shape = useShape()
  const status = open === 'ready' && shown !== campus ? 'loading' : open // 캠퍼스를 막 바꾼 때는 아직 앞의 지도다
  const [big, setBig] = useState(false), [intro, setIntro] = useState(false), [asked, setAsked] = useState<string | null>(null), [lead, setLead] = useState<Lead | null>(null), [met, setMet] = useState(() => list('mju-cats')), [friends, setFriends] = useState(() => list('mju-cat-friends')), [catNear, setCatNear] = useState<string | null>(null), [pet, setPet] = useState<Petting | null>(null), [purring, setPurring] = useState(() => saved('mju-purr') !== 'off'), [catPicked, setCatPicked] = useState<string | null>(null), purrNow = useRef(purring), catWait = useRef<string | null>(null), leadNow = useRef(lead); leadNow.current = lead; purrNow.current = purring
  const info = campuses[campus], place = selected ? byId.get(selected) ?? null : null, rooms = useMemo(() => findRooms(query, campus), [query, campus]), results = useMemo(() => query.trim() ? search(query, campus).filter(item => !rooms?.list.some(room => room.place === item)) : [...placesOf(campus), ...spotsOf(campus)], [query, campus, rooms])
  const walkFrom = useRef<string | Point | undefined>(undefined), dropAt = useRef<(at: Point | string) => void>(() => undefined), walkPath = useRef<Path | null>(null), pending = useRef<string | null>(start.place), modeNow = useRef(mode), drawMini = useRef<((pose: Pose) => void) | null>(null)
  modeNow.current = mode; const campusNow = useRef(campus), timeNow = useRef(time), seasonNow = useRef(season); campusNow.current = campus; timeNow.current = time; seasonNow.current = season
  const listen = useCallback((draw: ((pose: Pose) => void) | null) => { drawMini.current = draw }, [])

  useEffect(() => {
    let timer = 0
    const fail = (error: unknown) => { console.error(error); setWhy('gpu'); setStatus('failed') }
    const open = (light: boolean): Engine => {
      const created: Engine = new Engine(host.current!, layer.current!, {
        onSelect: id => { if (modeNow.current === 'route') { if (id) setTrip(value => ({ ...value, to: id })) } else if (modeNow.current !== 'walk') setSelected(id); else { const same = tellingNow.current === id; setIntro(false); setMore(false); setAiring(false); setAsked(same ? null : id) } },
        onCat: id => { const met = list('mju-cats'), cat = ALL.find(one => one.id === id)!; if (met.has(id)) return; met.add(id); save('mju-cats', [...met].join()); setMet(met); setToast(`${cat.name}를 만났어요 ${met.size}/${ALL.length}`) },
        onHear: () => setToast('가까이서 고양이 소리가 나요'), onCatNear: setCatNear,
        onPet: state => { setPet(state); if (state) { setIntro(false); setAsked(null) } if (!state) hush(); else if (state.love && purrNow.current) purr(state.id, state.love) },
        onFriend: id => { const friends = list('mju-cat-friends'), cat = ALL.find(one => one.id === id)!; if (friends.has(id)) return; friends.add(id); save('mju-cat-friends', [...friends].join()); setFriends(friends); setToast(friends.size === ALL.length ? '여덟 마리 모두 친구! 고양이 목록에 단체 사진이 열렸어요' : `${cat.name}와 친구가 됐어요 ${friends.size}/${ALL.length}`) },
        onNear: setNear, onHeading: degrees => { if (needle.current) needle.current.style.transform = `rotate(${-degrees}deg)` },
        onPose: (x, z, yaw) => drawMini.current?.({ x, z, yaw }), onTour: left => { setTouring(left === null ? null : Math.ceil(left / 10) * 10) }, onArrive: () => { const to = leadNow.current; if (to) { setLead(null); setToast(`${to.name} 도착${to.room ? ` · ${to.room}` : ''}`); if (to.id) created.glance(to.id) } }, onTouch: () => { setMore(false); setAiring(false); if (touch) { setListing(false); field.current?.blur() } if (modeNow.current === 'walk') setWalked(true); else { setGuide(false); save('mju-guide', '1') } }, onLock: setLocked, onRun: setRunning, onFly: setSoaring, onDrop: at => dropAt.current(at),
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
    engine.current = created; created.setTime(timeNow.current); created.setSeason(seasonNow.current); created.knowCats(list('mju-cats'), list('mju-cat-friends'))
    window.__MAP__ = () => created.debug(); window.__CLIMB__ = () => created.climb(); window.__TANGLE__ = () => created.tangled(); if (import.meta.env.DEV) Object.assign(window, { __ENGINE__: created })
    return () => { clearTimeout(timer); created.dispose(); engine.current = null; delete window.__MAP__ }
  }, [round])
  const first = useRef(true)
  useEffect(() => {
    const current = engine.current; if (!current) return
    let live = true; setStatus('loading')
    setBuilt(0); current.load(campus, done => { if (live) setBuilt(done) }).then(done => {
      if (!live || !done) return
      if (first.current && !pending.current && !start.trip && !spotBack.current && modeNow.current === 'map') current.arrive(); first.current = false
      setShown(campus); setStatus('ready'); if (pending.current) { current.select(pending.current); pending.current = null } if (catWait.current) { const id = catWait.current; catWait.current = null; setTimeout(() => current.seek(id)) }
    }).catch(error => { console.error(error); if (live) { setWhy('data'); setStatus('failed') } })
    return () => { live = false }
  }, [campus, round])
  useEffect(() => { if (!shown) return; const timer = setTimeout(() => setVeil(false), 900); return () => clearTimeout(timer) }, [shown]) // 첫 화면은 지도 위에서 스르르 걷힌다
  useEffect(() => { if (lead && touring === null && near === lead.id) setLead(null) }, [lead, touring, near]) // 안내를 멈추고 스스로 다 온 때
  const again = () => { if (why === 'data') { location.reload(); return } losses.current = []; setStatus('loading'); setRound(value => value + 1) }
  /** 찾은 강의실이 지금 보는 건물 안이면 그 방 */
  const within = room && room.place.id === (mode === 'route' ? trip.to : selected) ? room : null, code = within && codeOf(within)
  useEffect(() => { if (mode === 'map') setRoom(value => value?.place.id === selected ? value : null) }, [mode, selected])
  const spot = mode === 'route' && trip.to ? `/${trip.from}>${code ?? trip.to}` : selected ? `/${code ?? selected}` : ''
  const [visits, setVisits] = useState(0)
  useEffect(() => { history.replaceState({ ...history.state, here: true }, '', `#${campus}${spot}`) }, [campus, spot, mode, listing, help, visits])
  useEffect(() => { engine.current?.setTime(time); save('mju-time', time) }, [time])
  useEffect(() => { engine.current?.setSeason(season); save('mju-season', season) }, [season])
  useEffect(() => { engine.current?.setDrag(turning ? 'turn' : 'pan') }, [turning, round])
  const panel = Boolean(place) && mode === 'map', sheet = mode === 'route', strip = mode === 'map' && (kind === 'spot' || kind === 'cat') && !listing && !(panel && shape !== 'wide')
  useEffect(() => { // 창이 가리는 만큼 비켜서 본다. 길이나 건물로 옮겨 가기 전에 정해 둔다
    const [left, bottom, top] = shape === 'low' ? [panel || sheet ? 330 : 0, strip ? 105 : 0, strip ? 60 : 0] : shape === 'tall' ? [0, sheet ? trip.to ? 330 : 290 : panel ? 88 + Math.min(250, innerHeight * .4) : strip ? 190 : 0, sheet ? 68 : panel ? 114 : 0] : [panel ? 330 : 0, sheet ? 180 : strip ? 180 : 0, 0]
    engine.current?.setInset(left, bottom, top)
  }, [panel, sheet, strip, mode, round, shape, trip.to])
  useEffect(() => { if (status === 'ready') engine.current?.select(selected, true) }, [selected, status, mode])
  useEffect(() => { if (status === 'ready') engine.current?.setMarks(kind && kind !== 'cat' && mode === 'map' ? collect(kind, campus) : null) }, [kind, mode, status, campus])
  useEffect(() => {
    const current = engine.current; if (status !== 'ready' || !current || mode === 'walk') return
    if (mode === 'route') { const found = trip.to && trip.to !== trip.from ? current.route(trip.from, trip.to) : null; setPath(found); current.showRoute(found, [nameOf(trip.from), trip.to ? nameOf(trip.to) : '']) }
    else current.showRoute(null)
  }, [mode, trip, status])
  useEffect(() => {
    if (status !== 'ready') return
    engine.current?.walk(mode === 'walk', walkFrom.current); walkFrom.current = undefined
    if (mode === 'walk' && walkPath.current) { engine.current?.follow(walkPath.current); engine.current?.showRoute(walkPath.current, ['', leadNow.current?.name ?? ''], false) }
    const spot = spotBack.current; spotBack.current = null; if (spot?.campus === campusNow.current) engine.current?.back(spot.at)
  }, [mode, status])
  const said = useRef(''); if (toast) said.current = toast // 사라지는 동안에도 글이 남아 빈 상자가 보이지 않는다
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 1500 + toast.length * 45); return () => clearTimeout(timer) }, [toast])

  const change = useCallback((next: Mode, from?: string | Point, along: Path | null = null) => { walkFrom.current = from; walkPath.current = along; setMode(next); setListing(false); setMore(false); setAiring(false); setFlat(false); setTouring(null); setWalked(false); setBig(false); setIntro(false); setAsked(null); setLead(null); setCatPicked(null); if (next !== 'map') { setSelected(null); setKind(null) } }, [])
  dropAt.current = at => change('walk', at)
  useEffect(() => { engine.current?.setDoors(mode === 'map') }, [mode, round])
  /** 고양이 목록에서 고르면 사는 곳으로 간다. 다른 캠퍼스면 그리로 옮겨서 */
  const meet = (id: string, at: CampusId) => { setSelected(null); setCatPicked(id); if (at === campus) engine.current?.seek(id); else { catWait.current = id; setCampus(at); setTrip({ from: 'gate', to: '' }) } }
  const go = (id: string, to: Room | null = null) => {
    const target = byId.get(id)!; setListing(false); setQuery('')
    if (mode !== 'map') change('map')
    if (target.campus !== campus) { pending.current = id; setCampus(target.campus); setTrip({ from: 'gate', to: '' }); setKind(null) }
    setSelected(id); setRoom(to?.floor === null ? null : to)
  }
  const switchTo = (next: CampusId) => { if (next === campus) return; setCampus(next); setSelected(null); setKind(null); setTrip({ from: 'gate', to: '' }); change(mode === 'walk' ? 'map' : mode) }
  /** 찾은 까닭: 안에 있는 것 가운데 맞는 하나 */
  const found = (item: Place) => { const plain = (text: string) => text.replace(/\s/g, ''), q = plain(query), kind = kinds.find(one => one.name === q); return item.inside?.find(text => plain(text).includes(q)) ?? (kind && offers(item, kind.id)[0]) }
  const share = async () => {
    if (touch && navigator.share) { try { await navigator.share({ title: document.title, url: location.href }) } catch { /* 취소 */ } return }
    setToast(await copy(location.href) ? '링크 복사됨' : '주소창의 링크를 복사하세요')
  }
  const back = useCallback(() => change(walkPath.current ? 'route' : 'map'), [change])
  /** 아래 메뉴. 골라 둔 건물이 있으면 그리로 이어진다 */
  const turnTo = (next: Mode) => { if (next === mode) return; const id = mode === 'map' && place?.name !== '정문' ? selected : null; if (id && next === 'route') setTrip({ from: 'gate', to: id }); else if (mode === 'map' && next === 'route' && !trip.to && engine.current!.debug().view.distance < 150) engine.current!.home(); /* 갈 곳을 지도에서 고를 수 있게 물러선다 */ change(next, id && next === 'walk' ? id : undefined) }
  /** 걷다가 고른 곳까지 안내한다. 멈췄다 다시 누르면 선 자리에서 새로 찾는다 */
  const guideTo = (aim: Lead | Aim) => {
    const current = engine.current; if (!current) return
    const leg = current.route(current.here(), aim.id ?? { at: aim.at }); setBig(false); if (!leg || leg.meters < 4) { setToast(leg ? '바로 앞이에요' : '이어진 길을 못 찾았어요'); return }
    walkPath.current = walkPath.current && leg; current.follow(leg); current.showRoute(leg, ['', aim.name], false); setLead({ ...aim, path: leg })
  }
  const leap = (aim: Aim) => { setBig(false); setLead(null); if (aim.id) engine.current?.goto(aim.id); else engine.current?.jump(...aim.at); engine.current?.showRoute(null) }
  const photo = async () => {
    if (inKakao && !navigator.canShare) { setToast('카톡 안에서는 저장이 안 돼요'); return } // 바로 아래 단추로 브라우저에서 열 수 있다
    const blob = await engine.current?.photo(); if (!blob) return
    const file = new File([blob], `명지대-${info.name}.png`, { type: 'image/png' })
    if (touch && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }) } catch { /* 취소 */ } return }
    const link = document.createElement('a'), url = URL.createObjectURL(blob); link.href = url; link.download = file.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); setToast('사진 저장됨')
  }
  const starting = guide && !kind && !listing && mode === 'map' && status === 'ready' && !panel
  const nearPlace = near ? byId.get(near)! : null, telling = mode !== 'walk' ? null : asked ? byId.get(asked)! : intro && !lead ? nearPlace : null
  const tellingNow = useRef<string | null>(null); tellingNow.current = telling?.id ?? null
  const fold = () => { setIntro(false); setAsked(null) }
  useEffect(() => { engine.current?.ask(asked) }, [asked, status])
  const close = () => { if (help) setHelp(false); else if (pet) engine.current?.unpet(); else if (more || airing) { setMore(false); setAiring(false) } else if (big) setBig(false); else if (telling) fold(); else if (listing) { setListing(false); field.current?.blur() } else if (mode === 'walk') back(); else if (mode !== 'map') change('map'); else if (selected) setSelected(null); else setKind(null) }
  const eaten = useBack(touch, help || more || big || listing || mode !== 'map' || Boolean(selected || kind), close)
  useEffect(() => { // 열어 둔 채 주소의 # 뒤만 바꾼 때. 휴대폰에서 뒤로 가기로 무엇을 닫은 때는 아니다
    const visit = () => {
      setVisits(value => value + 1); if (eaten.current) return
      const next = readHash(), moved = next.campus !== campusNow.current
      change(next.trip ? 'route' : 'map'); setHelp(false); setQuery(''); if (moved) setKind(null)
      pending.current = moved ? next.place : null; setCampus(next.campus); setSelected(next.place); setTrip(next.trip ?? { from: 'gate', to: '' }); setRoom(next.room)
    }
    addEventListener('hashchange', visit); return () => removeEventListener('hashchange', visit)
  }, [change, eaten])
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.key === '?' && !(event.target instanceof HTMLInputElement)) setHelp(value => !value)
      if (event.code === 'KeyG' && mode === 'walk' && !event.ctrlKey && !event.metaKey) { if (pet) engine.current?.stroke(); else if (!event.repeat) engine.current?.pet() }
      if (event.code === 'KeyF' && mode === 'walk' && !event.repeat) engine.current?.lock()
      if (event.code === 'KeyM' && mode === 'walk' && !event.repeat && !event.ctrlKey && !event.metaKey) { if (engine.current?.locked) document.exitPointerLock(); setBig(value => !value) }
      if (event.key === '/' && !(event.target instanceof HTMLInputElement) && field.current?.offsetParent) { event.preventDefault(); field.current.focus() }
      if (event.key === 'Escape') close()
    }
    addEventListener('keydown', keys); return () => removeEventListener('keydown', keys)
  }, [listing, mode, change, selected, back, help, big, intro, asked, lead, near, more, airing, pet])

  const quiet = useQuiet(!touch && mode === 'walk' && status === 'ready' && !help && !big && !airing && !pet, locked, touring !== null, `${running}${soaring}`)
  const sorts = kinds.filter(item => ICONS[item.id] && collect(item.id, campus).size)
  const TimeIcon = TIMES.find(item => item[0] === time)![2]
  /** 시간과 계절. 휴대폰에서는 접지 않고 단추 줄 맨 위에 둔다 */
  const air = <div className="air"><button className="air-open" data-look={time} aria-label="시간과 계절" aria-expanded={airing} onClick={() => { setAiring(!airing); setMore(false) }}><TimeIcon size={18} /></button>{airing && <Scenery time={time} season={season} onTime={setTime} onSeason={setSeason} />}</div>
  /** 보는 방향과 거리. 컴퓨터의 넓은 화면에서는 오른쪽 아래에 따로 모은다 */
  const apart = !touch && shape === 'wide', views = <>
    <button className="zoom" aria-label="확대" onClick={() => engine.current?.zoom(.7)}><Plus size={18} /></button>
    <button className="zoom" aria-label="축소" onClick={() => engine.current?.zoom(1.4)}><Minus size={18} /></button>
    <i className="rule zoom" aria-hidden />
    {!touch && <button aria-label="끌어서 돌리기" aria-pressed={turning} onClick={() => setTurning(!turning)}><Rotate3d size={18} /></button>}
    <button aria-label="위에서 보기" aria-pressed={flat} onClick={() => { engine.current?.flat(!flat); setFlat(!flat) }}><Layers size={18} /></button>
    <button aria-label="북쪽을 위로" onClick={() => engine.current?.north()}><span ref={needle} className="needle"><Compass size={18} /></span></button>
    <button aria-label="처음 화면" onClick={() => { setFlat(false); setSelected(null); setKind(null); engine.current?.home() }}><Home size={17} /></button>
  </>
  const item = (one: Place) => <button key={one.id} onClick={() => go(one.id)}><i>{one.no ?? (one.open ? <Landmark size={13} /> : <Building2 size={13} />)}</i><b>{one.name}</b><span>{(query && found(one)) || one.use}</span>{one.campus !== campus && <em>{campuses[one.campus].name.slice(0, 2)}</em>}</button>
  return <main className={`app mode-${mode} time-${time}${panel ? ' has-card' : ''}${telling ? ' has-guide' : ''}${touch ? '' : ' desk'}${quiet ? ' is-quiet' : ''}${locked ? ' is-locked' : ''}${pet ? ' is-petting' : catNear && mode === 'walk' ? ' has-cat' : ''}`} data-status={status}>
    <div className="stage" ref={host} aria-label={`${info.name} 3D 지도`} />
    <div className="labels" ref={layer} />

    <header className="top">
      <h1>명지대학교 3D 캠퍼스</h1>
      <div className="switch" role="group" aria-label="캠퍼스">{Object.values(campuses).map(item => <button key={item.id} aria-pressed={item.id === campus} onClick={() => switchTo(item.id)}>{item.name.slice(0, 2)}<span>{item.city}</span></button>)}</div>
      <div className="search">
        <Search size={17} aria-hidden />
        <input ref={field} value={query} placeholder="건물·강의실" aria-label="건물 찾기" enterKeyHint="search" autoComplete="off" onFocus={() => setListing(true)} onChange={event => { setQuery(event.target.value); setListing(true) }} onKeyDown={event => { if (event.nativeEvent.isComposing) return; if (event.key === 'Enter') { const first = rooms?.list[0]; if (first) go(first.place.id, first); else if (results[0]) go(results[0].id); if (first || results[0]) event.currentTarget.blur() } if (event.key === 'ArrowDown') { event.preventDefault(); document.querySelector<HTMLButtonElement>('.list button')?.focus() } }} />
        {listing ? <button aria-label="목록 닫기" onClick={() => { setListing(false); setQuery('') }}><X size={16} /></button> : <kbd aria-hidden>/</kbd>}
      </div>
    </header>

    {mode === 'map' && !listing && <div className="chips" role="group" aria-label="모아 보기">{sorts.map(item => { const Icon = ICONS[item.id]; return <button key={item.id} aria-pressed={kind === item.id} onClick={() => { setSelected(null); setAiring(false); setMore(false); setKind(kind === item.id ? null : item.id) }}><Icon size={15} aria-hidden />{item.name}</button> })}<button aria-pressed={kind === 'cat'} onClick={() => { setSelected(null); setAiring(false); setMore(false); setCatPicked(null); setKind(kind === 'cat' ? null : 'cat') }}><Cat size={15} aria-hidden />고양이{friends.size > 0 && <small>{friends.size}/{ALL.length}</small>}</button></div>}

    {listing && <nav className="list" aria-label="건물 목록" onTouchMove={() => field.current?.blur()} onKeyDown={event => { const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0; if (step) { event.preventDefault(); const all = [...event.currentTarget.querySelectorAll('button')], at = all.indexOf(document.activeElement as HTMLButtonElement) + step; if (at < 0) field.current?.focus(); else all[at]?.focus() } }}>
      {rooms?.hint && (rooms.list.length > 0 || !results.length) && <p>{rooms.hint}</p>}
      {rooms?.list.map(item => <button key={`${item.place.id}${item.floor}`} onClick={() => go(item.place.id, item)}><i>{item.place.no}</i><b>{item.place.name} {floorName(item)}</b><span>{codeOf(item) ?? item.place.use}</span>{item.place.campus !== campus && <em>{campuses[item.place.campus].name.slice(0, 2)}</em>}</button>)}
      {!query.trim() ? <><h3>건물</h3>{placesOf(campus).map(item)}<h3>명소</h3>{spotsOf(campus).map(item)}</> : results.length || rooms ? results.map(item) : <><p>찾는 곳이 없어요</p><div className="tries">{sorts.map(item => <button key={item.id} onClick={() => { change('map'); setQuery(''); setSelected(null); setKind(item.id) }}>{item.name}</button>)}</div></>}
    </nav>}

    {panel && place && !(listing && shape !== 'wide') && <Card place={place} room={within} onClose={() => setSelected(null)} onShare={share} onWalk={() => change('walk', place.id)} onRoute={place.name === '정문' ? undefined : () => { setTrip({ from: 'gate', to: place.id }); change('route') }} />}

    {strip && kind === 'cat' && <CatStrip campus={campus} met={met} friends={friends} picked={catPicked} onPick={meet} />}
    {strip && kind === 'spot' && <Spots campus={campus} selected={selected} onPick={setSelected} />}

    <div className="tools" data-more={more}>
      {shape !== 'wide' && air}
      {mode !== 'walk' && !apart && <>{views}<i className="rule" aria-hidden /></>}
      <button className="more-tools" aria-label="더 보기" aria-expanded={more} onClick={() => { setMore(!more); setAiring(false) }}>{more ? <X size={18} /> : <Ellipsis size={18} />}</button>
      <div className="extra">
      {shape === 'wide' && air}
      <button aria-label="사진 저장" onClick={photo}><Camera size={18} /><span className="word">사진</span></button>
      <button aria-label="조작법" onClick={() => { setMore(false); setHelp(true) }}><CircleHelp size={18} /><span className="word">조작법</span></button>
      {inKakao && <button className="outside" onClick={openOutside}><ExternalLink size={17} /><span className="word">브라우저로 열기</span></button>}
      </div>
    </div>

    {apart && mode !== 'walk' && <div className="tools views" role="group" aria-label="보는 방향">{views}</div>}

    {mode === 'walk' && <>
      <div className="near">{lead ? <><b>{lead.name}</b>{touring !== null ? <span>{touring}m</span> : <button className="resume" onClick={event => { event.currentTarget.blur(); guideTo(lead) }}><Footprints size={14} />이어서 걷기</button>}</> : nearPlace ? <button className="tell" aria-expanded={telling === nearPlace} aria-label={`${nearPlace.name} 소개`} onClick={event => { event.currentTarget.blur(); const open = telling === nearPlace; fold(); setIntro(!open) }}><b>{nearPlace.name}</b><span>{gist(nearPlace)}</span><ChevronDown size={15} /></button> : <b>{info.name}</b>}<button aria-label="걷기 끝내기" onClick={back}><span className="word">나가기</span><X size={16} /></button></div>
      {status === 'ready' && engine.current && <MiniMap engine={engine.current} path={lead?.path ?? null} listen={listen} onJump={(x, z) => engine.current?.jump(x, z)} onOpen={() => setBig(true)} />}
      {telling && <section className={`guide tells${asked ? ' asked' : ''}`} key={telling.id} aria-label={`${telling.name} 소개`}><button className="shut" aria-label="소개 닫기" onClick={fold}><X size={17} /></button><h2>{telling.name}</h2><Details place={telling} /></section>}
      {locked && <i className="cross" aria-hidden />}
      {touch && !walked && <p className="hint">{soaring ? '왼쪽 스틱으로 날기 · 오른쪽 화살표로 위아래' : '왼쪽 스틱으로 걷기 · 화면을 끌어 둘러보기'}</p>}
      <PetDock near={catNear} pet={pet} friend={friends.has(pet?.id ?? '')} sound={purring} onStart={() => engine.current?.pet()} onStroke={() => engine.current?.stroke()} onSound={() => { save('mju-purr', purring ? 'off' : 'on'); setPurring(!purring); if (purring) hush() }} onEnd={() => engine.current?.unpet()} />
      <Stick onMove={(x, y) => { if (x || y) setWalked(true); engine.current?.setStick(x, y) }} />
      {touch && <Moves run={running} fly={soaring} onJump={on => engine.current?.holdJump(on)} onSink={on => engine.current?.holdSink(on)} onFly={() => engine.current?.setFly()} onRun={() => engine.current?.setRun()} />}
    </>}

    {mode === 'route' && <RouteSheet campus={campus} trip={trip} path={path} room={within && floorName(within)} onChange={setTrip} onShare={share} onFollow={() => { if (!path) return; change('walk', undefined, path); setLead({ id: trip.to, name: nameOf(trip.to), at: path.points.at(-1)!, path, room: within ? floorName(within) : undefined }) }} />}

    {touch && starting && <p className="hint">한 손가락 이동 · 두 손가락 확대 · 땅을 누르면 걷기</p>}
    {!touch && <Coach lesson={status !== 'ready' ? null : mode === 'walk' ? locked ? soaring ? 'glide' : 'lock' : soaring ? 'fly' : 'walk' : starting ? 'map' : null} stay={mode === 'walk' ? !locked && !soaring && !walked : starting} />}
    {big && mode === 'walk' && status === 'ready' && engine.current && <BigMap engine={engine.current} name={info.name} path={lead?.path ?? null} onWalk={guideTo} onJump={leap} onClose={() => setBig(false)} />}
    {help && <Help touch={touch} onClose={() => setHelp(false)} />}
    <p className="toast" role="status" data-on={Boolean(toast)}>{said.current}</p>
    {renewed && <button className="fresh" onClick={() => reopen(engine.current && status === 'ready' && (mode === 'map' || mode === 'walk') ? { campus, walk: mode === 'walk', at: engine.current.where() } : null)}><RefreshCw size={15} aria-hidden />새 지도 열기</button>}

    <div className="dock"><nav className="modes" aria-label="보기 방식">{MODES.map(([id, name, Icon]) => <button key={id} aria-pressed={mode === id} onClick={event => { if (event.detail) event.currentTarget.blur(); /* 누른 단추에 초점이 남으면 걷는 글쇠를 누를 때 테두리가 뜬다 */ turnTo(id) }}><Icon size={18} aria-hidden />{name}</button>)}</nav>{!touch && mode === 'walk' && <Actions running={running} soaring={soaring} onRun={() => engine.current?.setRun()} onFly={() => engine.current?.setFly()} onLock={() => engine.current?.lock()} />}</div>
    <footer><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a> · <button onClick={() => setHelp(true)}>자료 출처</button> · 비공식</footer>

    {status === 'loading' && shown && <div className="loading"><p role="status">{info.name} 불러오는 중</p><Bar done={built} /></div>}
    {veil && status !== 'failed' && <div className="splash" data-gone={Boolean(shown)} aria-hidden={Boolean(shown)}><h2>명지대학교 3D 캠퍼스</h2><p role={shown ? undefined : 'status'}>{info.name} 불러오는 중</p><Bar done={shown ? 1 : built} /></div>}
    {status === 'failed' && <section className="fallback"><h2>{TROUBLE[why][0]}</h2><p>{TROUBLE[why][1]}</p><div className="ways">{inKakao && <button className="again" onClick={openOutside}>브라우저로 열기</button>}<button className="again" onClick={again}>{why === 'data' ? '새로고침' : '다시 시도'}</button></div><h3>건물 정보</h3>{placesOf(campus).map(item => <details key={item.id}><summary>{item.name}</summary><p>{[item.use, ...(item.inside ?? [])].join(' · ')}</p></details>)}</section>}
  </main>
}
