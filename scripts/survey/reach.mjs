// 정문에서 걸어서 못 가는 곳, 들어가면 못 나오는 곳을 모두 찾는다: node .preview/reach.mjs [h|n]   → .preview/reach-h.json, .preview/reach-n.json
// 처음 돌릴 때와 견주려면 앞의 파일을 이름을 바꿔 두고 OLD=그 파일. 새로 생긴 줄만 적는다
import { readFileSync, writeFileSync } from 'node:fs'
import { close, free, open } from './open.mjs'
const only = process.argv[2], LEAST = +(process.env.LEAST || 4)
await Promise.all(['h', 'n'].filter(c => !only || only === c).map(async c => {
  const p = await open(c, { width: 640, height: 400, bare: true, labels: false }); let out
  try {
    out = await p.evaluate(async () => { const { reachAll } = await import('/MJUTime/src/map/reach.ts'), { readStreet } = await import('/MJUTime/src/map/street.ts'), { campuses } = await import('/MJUTime/src/map/campus.ts'), e = window.__ENGINE__; return reachAll(e.world, e.data.site, campuses[e.campus].gate.at, readStreet(e.campus, e.data).lanes) })
  } finally { await free(p) }
  writeFileSync(`.preview/reach-${c}.json`, JSON.stringify(out)); const old = process.env.OLD ? JSON.parse(readFileSync(process.env.OLD, 'utf8')) : null
  const say = (name, list, line) => { const fresh = old ? list.filter(a => !old[name]?.some(b => (a.id ? a.id === b.id : Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) < 3))) : list; if (fresh.length) console.log(`[${c}] ${name} ${fresh.length}\n` + fresh.map(a => '  ' + line(a)).join('\n')) }
  console.log(`[${c}] 걸은 자리 ${out.spots}, ${out.seconds}초`)
  say('islands', out.islands.filter(a => a.paved >= LEAST && !a.hidden), a => `${a.at} y${a.y} 넓이 ${a.size}(포장 ${a.paved}, 바닥 ${a.deck}, 땅에서 ${a.over}) 틈 ${a.gap} 턱 ${a.step} @${a.near} ${a.wall}`)
  say('traps', out.traps, a => `${a.at} y${a.y} 넓이 ${a.size} 떨어짐 ${a.drop} @${a.from}`)
  say('lanes', out.lanes, a => `${a.kind} ${a.at} → ${a.to} ${a.length}m ${a.why}`)
  say('doors', out.doors, a => `${a.id} ${a.why}`)
  say('splits', out.splits, a => `${a.at} y${a.y} 조각 ${a.parts} ${a.wall}`)
  say('low', out.low, a => `${a.at} y${a.y} 넓이 ${a.size} 머리 위 ${a.room}`)
  say('tight', out.tight, a => `${a.at} y${a.y} 넓이 ${a.size} 머리 위 ${a.room}`)
  say('ends', out.ends, a => `${a.at} → ${a.to} y${a.y} 턱 ${a.step} ${a.wall}`)
  say('ditches', out.ditches, a => `${a.at} y${a.y} 넓이 ${a.size} 깊이 ${a.deep}`)
  say('buried', out.buried, a => `${a.at} y${a.y} 넓이 ${a.size} 높이 ${a.most}`)
}))
await close()
