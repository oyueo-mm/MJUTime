// 한 번에 확인하고 결과만 짧게 출력. 실패했을 때만 관련 줄을 보여 준다.
// npm run check            타입 + 단위 테스트 + 빌드
// npm run check -- --e2e   + 새 지도 화면 테스트
// npm run check -- --full  + 예전 역사 화면 테스트
import { spawn } from 'node:child_process'
import { preview } from 'vite'

const full = process.argv.includes('--full'), e2e = full || process.argv.includes('--e2e')
const run = (name, command) => new Promise(resolve => {
  const start = Date.now(); let output = ''
  const child = spawn(command, { shell: true, env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' } })
  child.stdout.on('data', data => { output += data }); child.stderr.on('data', data => { output += data })
  child.on('close', code => {
    console.log(`${code ? 'FAIL' : 'ok  '} ${name} ${((Date.now() - start) / 1000).toFixed(1)}s`)
    if (code) {
      const lines = output.split('\n').filter(line => line.trim()), telling = lines.filter(line => /error|fail|✘|×|expected|received|\.ts:\d+/i.test(line))
      console.log((telling.length ? telling : lines).slice(0, 25).map(line => `     ${line.slice(0, 220)}`).join('\n'))
    }
    resolve(!code)
  })
})
const results = await Promise.all([
  run('타입', 'npx tsc --noEmit'), run('단위 테스트', 'npx vitest run'), run('빌드', 'npx vite build'),
  ...(full ? [run('동네 변화 단위 테스트', 'npx vitest run --config experiments/geography/vitest.config.ts')] : []),
])
if (e2e && results.every(Boolean)) {
  // 서버 하나를 같이 쓰고 화면별로 나눠 동시에 돌린다
  const server = await preview({ preview: { host: '127.0.0.1', port: 4187, strictPort: true }, logLevel: 'error' })
  const suites = full ? ['tests/map.spec.ts', '--config tests/history/playwright.config.ts'] : ['tests/map.spec.ts']
  results.push(...await Promise.all(suites.flatMap(suite => ['desktop', 'mobile'].map(project => run(`${suite} ${project}`, `npx playwright test ${suite} --project=${project} --reporter=line --trace=off --output=test-results/${suite.replace(/\W/g, '-')}-${project}`)))))
  await server.close()
}
console.log(results.every(Boolean) ? 'check: 통과' : 'check: 실패'); process.exit(results.every(Boolean) ? 0 : 1)
