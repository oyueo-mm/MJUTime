import { ChevronRight, FastForward, Footprints, Pause, RotateCcw } from 'lucide-react'
import { byId, type Stop } from '../map/campus'

/** 걸어서 도는 코스의 때: 장소 앞에 섬, 가는 중, 가다가 스스로 움직임 */
export type Stroll = 'here' | 'go' | 'free'
export function Guide({ stroll, at, stops, onHead, onHold, onEnd }: { stroll: Stroll; at: number; stops: Stop[]; onHead: (stop: number, walk?: boolean) => void; onHold: () => void; onEnd: () => void }) {
  const name = (i: number) => byId.get(stops[i].place)!.name, last = at === stops.length - 1
  return <section className="guide" aria-label="걸어서 도는 코스">
    <p className="step">{stroll === 'here' ? '' : '다음 · '}{at + 1}/{stops.length}</p><h2>{name(at)}</h2>
    {stroll === 'here' && <p>{stops[at].text}</p>}
    {/* 단추에 초점이 남으면 Space가 점프 대신 단추를 누른다 */}
    <div onClick={() => (document.activeElement as HTMLElement | null)?.blur()}>
      {stroll === 'here' ? last ? <><button onClick={() => onHead(0, false)}><RotateCcw size={14} />처음부터</button><button className="next" onClick={onEnd}>끝내기</button></> : <button className="next" onClick={() => onHead(at + 1)}>{name(at + 1)}<ChevronRight size={15} /></button>
        : <>{stroll === 'go' ? <button onClick={onHold}><Pause size={14} />멈춤</button> : <button className="next" onClick={() => onHead(at)}><Footprints size={14} />이어서 걷기</button>}<button onClick={() => onHead(at, false)}><FastForward size={14} />바로 가기</button></>}
    </div>
  </section>
}
