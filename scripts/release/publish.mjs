// 작업 가지에서 공개판(main에 올릴 커밋)을 만든다. 작업 가지와 폴더는 그대로 두므로 하던 일을 계속할 수 있다.
// node scripts/release/publish.mjs [작업 커밋, 없으면 HEAD]
// 작업 커밋의 파일에서 만드는 사람만 보는 것과 예전 역사 기능을 빼고 저장소 이름을 바꿔, main과 작업 커밋을 함께 부모로 둔 커밋 하나를 만든다.
// 매번 작업 커밋에서 새로 만들기 때문에 합치다 부딪히지 않는다. 대신 main에 직접 고친 것이 있으면 멈춘다. 푸시는 하지 않는다.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim(), lines = text => text.split('\n').filter(Boolean)
/** 시간여행과 동네 변화 지도. 서비스에서 이미 빠졌다 */
const OLD = ['src/history', 'experiments', 'tests/history', 'history.html', 'geography.html', 'restoration.html', 'docs/v02', 'docs/preview.png', 'docs/HISTORY_APP.md', 'docs/MODELING_REPORT.md', 'docs/BUILDING_REFERENCES.md', 'docs/verification.md', 'scripts/github.mjs']
/** 만드는 사람만 보는 것 */
const NOTES = ['docs/HANDOFF.md', 'docs/DECISIONS.md', 'docs/PLACE-SOURCES.md', 'CLAUDE.md', 'scripts/survey', 'scripts/readme', '.claude', 'scripts/release/publish.mjs']
/** 작업 가지에서 쓰는 이름과 공개 저장소의 이름 */
const [WAS, NOW] = ['MJUTime', 'mju-3d-campus'], TITLE = '공개판'

git('fetch', '-q', 'origin', 'main')
const work = git('rev-parse', `${process.argv[2] ?? 'HEAD'}^{commit}`), main = git('rev-parse', 'origin/main')
const strange = lines(git('rev-list', main, `^${work}`)).filter(id => {
  const [subject, tree, parents] = git('show', '-s', '--format=%s%n%T%n%P', id).split('\n'), second = parents.split(' ')[1]
  return !(second && (subject.startsWith(TITLE) || git('rev-parse', `${second}^{tree}`) === tree))
})
if (strange.length) { console.error(`작업 커밋에 없는 것이 main에 있음. 먼저 작업 가지에 옮기기:\n${strange.map(id => git('show', '-s', '--format=  %h %s', id)).join('\n')}`); process.exit(1) }

const at = mkdtempSync(join(tmpdir(), 'publish-')), file = name => join(at, name)
git('worktree', 'add', '-q', '--detach', at, work)
try {
  const here = (...args) => git('-C', at, ...args)
  /** 꼭 있어야 할 글을 바꾼다. 없으면 멈춘다 */
  const edit = (name, ...pairs) => { let text = readFileSync(file(name), 'utf8').replaceAll('\r\n', '\n'); for (const [from, to] of pairs) { if (!text.includes(from)) throw new Error(`${name}: 바꿀 글이 없음: ${from.slice(0, 60)}`); text = text.replaceAll(from, to) } writeFileSync(file(name), text) }
  here('rm', '-r', '-q', '--ignore-unmatch', '--', ...OLD, ...NOTES)
  for (const name of ['README.md', 'index.html', 'playwright.config.ts', 'scripts/shot.mjs']) edit(name, [WAS, NOW])
  edit('vite.config.ts', [WAS, NOW], [" : /node_modules\\/@react-three\\//.test(id) ? 'scene' : undefined", ' : undefined'])
  edit('playwright.config.ts', ["  testIgnore: 'history/**', // 예전 화면은 tests/history/playwright.config.ts\n", ''])
  edit('scripts/check.mjs',
    ['// npm run check -- --full  + 예전 역사 화면 테스트\n', ''],
    ["const full = process.argv.includes('--full'), e2e = full || process.argv.includes('--e2e')", "const e2e = process.argv.includes('--e2e')"],
    ["  ...(full ? [run('동네 변화 단위 테스트', 'npx vitest run --config experiments/geography/vitest.config.ts')] : []),\n", ''],
    ["full ? ['tests/map.spec.ts', '--config tests/history/playwright.config.ts'] : ['tests/map.spec.ts']", "['tests/map.spec.ts']"])
  const pkg = JSON.parse(readFileSync(file('package.json'), 'utf8'))
  for (const name of Object.keys(pkg.scripts)) if (/^restore:|:geo$/.test(name)) delete pkg.scripts[name]
  delete pkg.dependencies['@react-three/drei']; delete pkg.dependencies['@react-three/fiber']; pkg.name = NOW
  writeFileSync(file('package.json'), `${JSON.stringify(pkg, null, 2)}\n`)
  execFileSync('npm', ['install', '--package-lock-only', '--no-audit', '--no-fund'], { cwd: at, stdio: ['ignore', 'ignore', 'inherit'], shell: process.platform === 'win32' })
  here('add', '-u')
  const message = `${TITLE}: ${git('show', '-s', '--format=%h', work)}까지\n\n${git('show', '-s', '--format=%(trailers:key=Co-Authored-By)', work)}`.trim()
  const id = git('commit-tree', here('write-tree'), '-p', main, '-p', work, '-m', message)
  console.log(`${id}\n파일 ${lines(git('ls-tree', '-r', '--name-only', id)).length}개, main과 다른 파일 ${lines(git('diff', '--name-only', main, id)).length}개. 다음: 이 커밋을 받아 npm ci, npm run check -- --e2e, node scripts/release/guard.mjs dist`)
} finally { git('worktree', 'remove', '--force', at); rmSync(at, { recursive: true, force: true }) }
