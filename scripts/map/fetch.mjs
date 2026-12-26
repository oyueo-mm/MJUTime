// 공개 지도 원본 받기. 다시 받을 때만 실행. 결과는 .preview/geo (git 제외).
import { mkdir, writeFile } from 'node:fs/promises'
const dir = '.preview/geo'
const headers = { 'User-Agent': 'campus-map-build/1.0' }
const osm = { 'osm-full.xml': '126.916,37.5735,126.937,37.592', 'yongin-osm.xml': '127.176,37.214,127.200,37.2305' }
const tiles = [[6984, 3171], [6984, 3172], [6989, 3181], [6989, 3182], [6990, 3181], [6990, 3182]]
await mkdir(dir, { recursive: true })
async function save(name, url) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(90_000) })
  if (!response.ok) throw new Error(`${name}: ${response.status}`)
  await writeFile(`${dir}/${name}`, Buffer.from(await response.arrayBuffer()))
}
for (const [name, box] of Object.entries(osm)) await save(name, `https://api.openstreetmap.org/api/0.6/map?bbox=${box}`)
await Promise.all(tiles.map(([x, y]) => save(`dem-${x}-${y}.png`, `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/${x}/${y}.png`)))
await mkdir('.preview/dem', { recursive: true })
for (const east of [126, 127]) { const name = `Copernicus_DSM_COG_10_N37_00_E${east}_00_DEM`; await save(`../dem/${name}.tif`, `https://copernicus-dem-30m.s3.amazonaws.com/${name}/${name}.tif`) }
console.log('ok: .preview/geo')
