import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'

/** 볼 캠퍼스의 지도 자료를 코드와 나란히 받는다. 코드가 켜진 뒤에 받으면 그만큼 더 기다린다 */
const early = (): Plugin => ({ name: 'early-map', transformIndexHtml: { order: 'post', handler(_, { bundle }) {
  const file = (name: string) => Object.values(bundle ?? {}).find(chunk => chunk.type === 'chunk' && chunk.facadeModuleId?.replaceAll('\\', '/').endsWith(`/map/data/${name}.json`))?.fileName, human = file('human'), nature = file('nature')
  if (!human || !nature) return []
  return [{ tag: 'script', injectTo: 'head', children: `(function(l){l.rel='modulepreload';l.crossOrigin='';l.href=${JSON.stringify(process.env.BASE_PATH ?? '/MJUTime/')}+(location.hash.indexOf('#nature')?${JSON.stringify(human)}:${JSON.stringify(nature)});document.head.appendChild(l)})(document.createElement('link'))` }]
} } })

export default defineConfig({
  base: process.env.BASE_PATH ?? '/MJUTime/', // 배포할 때는 저장소 이름에서 온다
  plugins: [react(), tailwindcss(), early()],
  test: { include: ['src/**/*.test.ts'], testTimeout: 30_000 },
  build: { chunkSizeWarningLimit: 1200, rollupOptions: { output: { manualChunks: id => /node_modules\/(react|react-dom|scheduler)\/|commonjsHelpers|preload-helper/.test(id) ? 'react' : /node_modules\/three\/build\//.test(id) ? 'three' : /node_modules\/@react-three\//.test(id) ? 'scene' : undefined} } },
})
