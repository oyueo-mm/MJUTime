// 공개하면 안 되는 것이 섞였는지 배포 전에 본다. node scripts/release/guard.mjs [빌드 폴더]
// 1) 땅 자료가 공개 원본으로 만든 것인지 2) 큰 그림이나 원본 자료가 저장소에 들어왔는지 3) 빌드에 모르는 파일이 있는지
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/** 위성 고도(Terrain Tiles + Copernicus)로 만든 땅의 지문. build.py로 다시 만들었으면 TOPO 없이 만든 것인지 확인하고 고친다 */
const GROUND = { human: 'c30a936deda8', nature: '8270299ff756' }
const wrong = []
for (const [campus, want] of Object.entries(GROUND)) {
  const { terrain } = JSON.parse(readFileSync(`src/map/data/${campus}.json`, 'utf8')), got = createHash('sha1').update(JSON.stringify(terrain)).digest('hex').slice(0, 12)
  if (got !== want) wrong.push(`${campus} 땅이 확인한 공개 자료와 다름 (${got})`)
}
/** 원본 자료처럼 보이지만 확인한 것. 동상 머리: MakeHuman(CC0) 모양을 맞춘 꼭짓점과 카메라 자리뿐, 사진은 없다 */
const KNOWN = new Set(['scripts/map/statue_head.npz'])
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean)
for (const file of files) if (!KNOWN.has(file) && (/\.(tif|npy|npz|shp|dxf|gpkg|mp4|webm)$/i.test(file) || /(^|\/)(topo|positions|views)[^/]*\.json$/i.test(file))) wrong.push(`원본 자료로 보임: ${file}`)
/** 확인한 녹음 둘(`src/ui/purr.mp3`, `meow.mp3`)의 지문. 모두 CC0, 출처는 README. 소리를 바꾸면 허락을 다시 확인하고 고친다 */
const SOUNDS = new Set(['0370cd66f420d963372829e3cfb4663dee151274', '1b5a9af98f3a36a920fd7028133bb9bb335f4632'])
const dist = process.argv[2]
if (dist) for (const name of readdirSync(dist, { recursive: true })) {
  const path = join(dist, name); if (!statSync(path).isFile()) continue
  if (path.endsWith('.mp3') && SOUNDS.has(createHash('sha1').update(readFileSync(path)).digest('hex'))) continue
  if (!/\.(html|js|css|bin|svg|png|jpg|webmanifest|json|txt)$/.test(path)) wrong.push(`모르는 파일: ${path}`)
}
if (wrong.length) { console.error(wrong.map(line => `FAIL ${line}`).join('\n')); process.exit(1) }
console.log('guard: 통과')
