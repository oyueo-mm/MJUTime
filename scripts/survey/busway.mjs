// 버스 다니는 길 살피기: node .preview/busway.mjs h|n   (5174가 켜져 있어야 함)
// 차 폭 안에 걸리는 벽·나무·판, 5m에 22%가 넘는 가파른 자리, 앞뒤 바퀴 사이 땅이 차 밑으로 솟거나 꺼진 자리를 적는다.
import { close, free, open } from './open.mjs'

const page = await open(process.argv[2] === 'n' ? 'n' : 'h', { width: 400, height: 300 })
const { hits, steep, belly } = await page.evaluate(() => {
  const w = window.__ENGINE__.world, hits = [], steep = [], belly = [], y = p => w.ground.at(p[0], p[1])
  const tracks = new Map(w.buses.traffic.flows.flatMap(f => f.list).map(t => [t.at, t]))
  for (const { route: { line }, out, at } of tracks.values()) {
    let hit = -9, cliff = -9, bump = -9; const name = s => `${line} ${out ? '나가는 쪽' : '들어오는 쪽'} (${at[s].map(v => v.toFixed(0)).join(', ')})`
    for (let s = 12; s < at.length - 8; s++) {
      const [x, z] = at[s], u = [x - at[s - 1][0], z - at[s - 1][1]]
      for (const o of [-1.25, 0, 1.25]) { const a = x - u[1] * o, b = z + u[0] * o, h = w.ground.at(a, b), q = w.push(a, b, .08, h), over = w.floor(a, b) - h; if ((Math.hypot(q[0] - a, q[1] - b) > .01 || over > .25) && s - hit > 3) { hit = s; hits.push(`${name(s)} 옆 ${o}m, 판 ${over.toFixed(2)}m`) } }
      const g = (y(at[s + 5]) - y(at[s])) / 5; if (Math.abs(g) > .22 && s - cliff > 6) { cliff = s; steep.push(`${name(s)} ${Math.round(g * 100)}%`) }
      const mid = y(at[s]) - (y(at[s + 3]) + y(at[s - 3])) / 2; if (Math.abs(mid) > .2 && s - bump > 6) { bump = s; belly.push(`${name(s)} ${mid.toFixed(2)}m`) }
    }
  }
  return { hits, steep, belly }
})
for (const [title, list] of [['걸리는 것', hits], ['가파른 곳', steep], ['솟거나 꺼진 곳', belly]]) console.log(`${title}: ${list.length ? `\n  ${list.join('\n  ')}` : '없음'}`)
await free(page); await close()
