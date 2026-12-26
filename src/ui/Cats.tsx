import { useEffect, useRef, useState } from 'react'
import { Download, Hand, Heart, Lock, Volume2, VolumeX, X } from 'lucide-react'
import type { CampusId } from '../map/campus'
import { ALL, RESIDENTS } from '../map/cats'
import type { Petting } from '../map/engine'

const picture = (id: string) => `${import.meta.env.BASE_URL}cats/${id}.jpg`
/** 캠퍼스 고양이 여덟 마리. 못 만난 고양이는 그림자로만 보이고 사는 곳을 귀띔한다. 그림은 지도를 찍은 것(scripts/survey/cats.mjs)이고 이 줄을 열 때만 받는다 */
export function CatStrip({ campus, met, friends, picked, onPick }: { campus: CampusId; met: Set<string>; friends: Set<string>; picked: string | null; onPick: (id: string, campus: CampusId) => void }) {
  const row = useRef<HTMLDivElement>(null), [all, setAll] = useState(false), list = [...RESIDENTS[campus].map(cat => ({ cat, at: campus })), ...RESIDENTS[campus === 'human' ? 'nature' : 'human'].map(cat => ({ cat, at: (campus === 'human' ? 'nature' : 'human') as CampusId }))], done = friends.size >= ALL.length
  useEffect(() => { // 마우스 휠로도 옆으로 넘긴다
    const el = row.current!, turn = (event: WheelEvent) => { if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) { event.preventDefault(); el.scrollLeft += event.deltaY } }
    el.addEventListener('wheel', turn, { passive: false }); return () => el.removeEventListener('wheel', turn)
  }, [])
  return <><div className="spots cats" ref={row} role="group" aria-label="캠퍼스 고양이">
    {list.map(({ cat, at }) => { const known = met.has(cat.id), friend = friends.has(cat.id); return <button key={cat.id} data-known={known} aria-pressed={cat.id === picked} aria-label={known ? `${cat.name}, ${cat.look}${friend ? ', 친구' : ''}` : `아직 못 만난 고양이, ${cat.where}`} onClick={() => onPick(cat.id, at)}><img src={picture(cat.id)} alt="" width={240} height={150} decoding="async" draggable={false} />{friend && <Heart className="pal" size={17} aria-hidden />}<b>{known ? cat.name : '누구일까?'}<small>{known ? cat.look : cat.where}</small></b></button> })}
    <button className="group" data-known={done} disabled={!done} onClick={() => setAll(true)}><img src={picture('all')} alt="" width={240} height={150} decoding="async" draggable={false} />{!done && <Lock className="pal" size={16} aria-hidden />}<b>단체 사진<small>{done ? '여덟 마리 모두 친구!' : `모두와 친구가 되면 · ${friends.size}/${ALL.length}`}</small></b></button>
  </div>
  {all && <div className="help" role="dialog" aria-label="고양이 단체 사진" onClick={() => setAll(false)}><div className="together" onClick={event => event.stopPropagation()}><button aria-label="닫기" onClick={() => setAll(false)}><X size={18} /></button><img src={picture('all')} alt="명지대 캠퍼스 고양이 여덟 마리" /><a className="primary" href={picture('all')} download="명지대-고양이들.jpg"><Download size={17} />저장</a></div></div>}</>
}

/** 고양이 곁에 서면 뜨는 단추, 쓰다듬는 동안에는 마음 막대 */
export function PetDock({ near, pet, friend, sound, onStart, onStroke, onSound, onEnd }: { near: string | null; pet: Petting | null; friend: boolean; sound: boolean; onStart: () => void; onStroke: () => void; onSound: () => void; onEnd: () => void }) {
  const cat = ALL.find(one => one.id === (pet?.id ?? near)); if (!cat) return null
  if (!pet) return <button className="pet-start" onClick={event => { event.currentTarget.blur(); onStart() }}><Hand size={18} aria-hidden />{cat.name} 쓰다듬기<kbd>G</kbd></button>
  return <section className="pet" aria-label={`${cat.name} 쓰다듬기`}>
    <div className="pet-line"><b>{cat.name}{friend && <em>친구</em>}</b><span role="status">{pet.trick ? '기분이 아주 좋아요' : pet.joy ? '거기 좋아요!' : pet.love > 0 ? '골골골…' : '살살 문질러 보세요'}</span></div>
    <div className="love" role="progressbar" aria-label="마음" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pet.love * 100)}><Heart size={16} aria-hidden /><i><u style={{ width: `${pet.love * 100}%` }} /></i></div>
    <div className="pet-acts"><button aria-label={sound ? '골골송 끄기' : '골골송 켜기'} onClick={onSound}>{sound ? <Volume2 size={18} /> : <VolumeX size={18} />}</button><button className="stroke" onClick={onStroke}><Hand size={17} aria-hidden />쓰다듬기</button><button onClick={onEnd}>일어나기</button></div>
  </section>
}
