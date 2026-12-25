// 공개용으로 저장소를 정리한다. 모든 가지를 합친 뒤, 새 가지에서 한 번만 돌린다. 커밋과 푸시는 하지 않는다.
// node scripts/release/clean.mjs        무엇이 바뀌는지 보기만
// node scripts/release/clean.mjs --go   실제로 정리
// 예전 커밋과 가지는 건드리지 않는다. 지운 파일도 기록에는 남는다.
// 띵냥이는 명지공방의 캐릭터라 모양을 담은 파일도 .notes/cats/로 옮기고 빈 것을 둔다. 허락을 받았으면 --cats를 붙여 그대로 둔다.
// 작업 노트는 지우지 않고 git이 무시하는 .notes/로 옮긴다.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'

const go = process.argv.includes('--go'), git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
/** 시간여행과 동네 변화 지도. 서비스에서 이미 빠졌다 */
const OLD = ['src/history', 'experiments', 'tests/history', 'history.html', 'geography.html', 'restoration.html', 'docs/v02', 'docs/preview.png', 'docs/HISTORY_APP.md', 'docs/MODELING_REPORT.md', 'docs/BUILDING_REFERENCES.md', 'docs/verification.md', 'scripts/github.mjs']
/** 만드는 사람만 보는 것 */
const NOTES = ['docs/HANDOFF.md', 'docs/DECISIONS.md', 'CLAUDE.md', 'scripts/survey', '.claude']
if (git('status', '--porcelain', '--untracked-files=no').trim()) { console.error('커밋하지 않은 변경이 있음. 먼저 정리'); process.exit(1) }
/** 띵냥이의 모양과 자리. .notes/cats/에 있으면 이 컴퓨터에서만 나온다 */
const CATS = process.argv.includes('--cats') ? [] : ['src/map/cat.ts', 'src/map/cats.ts', 'src/map/cats.test.ts'].filter(existsSync)
const count = path => git('ls-files', '--', path).split('\n').filter(Boolean).length
for (const [title, list] of [['지움', OLD], ['.notes/로 옮김', NOTES], ['.notes/cats/로 옮김', CATS]]) { console.log(title); for (const path of list) console.log(`  ${path} (${count(path)}개)`) }
if (!go) { console.log('보기만 했음. 실제로 하려면 --go'); process.exit(0) }

for (const path of NOTES) if (existsSync(path)) { mkdirSync(dirname(join('.notes', path)), { recursive: true }); cpSync(path, join('.notes', path), { recursive: true }) }
for (const path of CATS) { mkdirSync('.notes/cats', { recursive: true }); cpSync(path, join('.notes/cats', basename(path))) }
for (const path of [...OLD, ...NOTES, ...CATS]) if (count(path)) git('rm', '-r', '-q', '--', path)

/** 꼭 있어야 할 글을 바꾼다. 없으면 멈춘다 */
const edit = (file, ...pairs) => { let text = readFileSync(file, 'utf8'); for (const [from, to] of pairs) { if (!text.includes(from)) throw new Error(`${file}: 바꿀 글이 없음: ${from.slice(0, 60)}`); text = text.replace(from, to) } writeFileSync(file, text) }
/** 저장소 이름을 바꾸는 때에 같이 돌린다 */
const [WAS, NOW] = ['MJUTime', 'mju-3d-campus']
for (const file of ['README.md', 'index.html', 'vite.config.ts', 'playwright.config.ts', 'tests/map.spec.ts', 'scripts/shot.mjs']) { const text = readFileSync(file, 'utf8'); if (!text.includes(WAS)) throw new Error(`${file}: ${WAS} 없음`); writeFileSync(file, text.replaceAll(WAS, NOW)); git('add', '--', file) }
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
for (const name of Object.keys(pkg.scripts)) if (/^restore:|:geo$/.test(name)) delete pkg.scripts[name]
delete pkg.dependencies['@react-three/drei']; delete pkg.dependencies['@react-three/fiber']
pkg.name = NOW
writeFileSync('package.json', `${JSON.stringify(pkg, null, 2)}\n`)
edit('playwright.config.ts', ["  testIgnore: 'history/**', // 예전 화면은 tests/history/playwright.config.ts\n", ''])
edit('vite.config.ts', [" : /node_modules\\/@react-three\\//.test(id) ? 'scene' : undefined", ' : undefined'])
edit('scripts/check.mjs',
  ['// npm run check -- --full  + 예전 역사 화면 테스트\n', ''],
  ["const full = process.argv.includes('--full'), e2e = full || process.argv.includes('--e2e')", "const e2e = process.argv.includes('--e2e')"],
  ["  ...(full ? [run('동네 변화 단위 테스트', 'npx vitest run --config experiments/geography/vitest.config.ts')] : []),\n", ''],
  ["full ? ['tests/map.spec.ts', '--config tests/history/playwright.config.ts'] : ['tests/map.spec.ts']", "['tests/map.spec.ts']"])
if (CATS.length) {
  writeFileSync('src/map/cats.ts', `import * as THREE from 'three'
import type { CampusId } from './campus'

/** 캠퍼스에 숨은 친구들. 지금은 아무도 없다. 자리와 모양은 .notes/cats/cats.ts에 두면 그 컴퓨터에서만 나온다 */
export const NOOKS: Record<CampusId, { id: string }[]> = { human: [], nature: [] }
export interface Guest { x: number; z: number; yaw: number; level: number }
export interface Hello { id: string; say: string; at: THREE.Vector3 }
export class Cats {
  readonly group = new THREE.Group()
  constructor(_campus: CampusId, _floor: (x: number, z: number) => number) {}
  advance(_dt: number, _eye: THREE.Vector3, _view: THREE.Frustum, _guest: Guest | null, _still: boolean): { moved: boolean; hello: Hello | null } { return { moved: false, hello: null } }
  poke(_ray: THREE.Raycaster, _wall: () => number): Hello | null { return null }
  where(): { id: string; at: THREE.Vector3 }[] { return [] }
  dispose() { this.group.removeFromParent() }
}
`)
  const swap = (file, from, to) => { const text = readFileSync(file, 'utf8'), next = text.replace(from, () => to); if (next === text) throw new Error(`${file}: 바꿀 곳이 없음: ${from}`); writeFileSync(file, next) }
  swap('vite.config.ts', /\/\*\* CATS=off로[\s\S]*?\n\} \}\n/, `/** 이 컴퓨터에만 있는 .notes/cats/를 쓴다. CATS=off면 쓰지 않는다 */
const OURS = fileURLToPath(new URL('./.notes/cats/cats.ts', import.meta.url))
const localCats: Plugin = { name: 'local-cats', enforce: 'pre', resolveId: id => /\\/cats$/.test(id) ? OURS : undefined }
`)
  swap('vite.config.ts', "...(process.env.CATS === 'off' ? [withoutCats] : [])", "...(process.env.CATS !== 'off' && existsSync(OURS) ? [localCats] : [])")
  swap('vite.config.ts', "import { defineConfig }", "import { existsSync } from 'node:fs'\nimport { fileURLToPath } from 'node:url'\nimport { defineConfig }")
  swap('tests/map.spec.ts', /test\('명지호수의 띵냥이를 눌러 찾는다'[\s\S]*?\n\}\)\n+/, '')
  git('add', '--', 'src/map/cats.ts', 'tests/map.spec.ts')
}
writeFileSync('.gitignore', `${readFileSync('.gitignore', 'utf8').trimEnd()}\n.notes/\nCLAUDE.md\n.claude/\n`)
// 폴더에서 계속 일할 때 지침이 읽히도록 되돌려 둔다. git은 무시한다
for (const path of ['CLAUDE.md', '.claude']) cpSync(join('.notes', path), path, { recursive: true })
execFileSync('npm', ['install', '--package-lock-only', '--no-audit', '--no-fund'], { stdio: 'inherit', shell: process.platform === 'win32' })
git('rm', '-q', '--cached', '--', 'scripts/release/clean.mjs')
git('add', '--', 'package.json', 'package-lock.json', 'playwright.config.ts', 'vite.config.ts', 'scripts/check.mjs', '.gitignore')
console.log(`정리 끝. 남은 파일 ${git('ls-files').split('\n').filter(Boolean).length}개. 다음: npm ci, npm run check -- --e2e, node scripts/release/guard.mjs dist, 그다음 커밋`)
