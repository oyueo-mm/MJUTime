import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** 시간여행이 있을 때의 주소. 열면 지도로 보낸다. 예전 화면은 개발 서버에서만 열린다 */
const moved: Plugin = { name: 'moved', apply: 'build', generateBundle() { for (const fileName of ['history.html', 'geography.html']) this.emitFile({ type: 'asset', fileName, source: '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>명지대 캠퍼스 탐방</title><meta http-equiv="refresh" content="0;url=./"><script>location.replace("./")</script></head><body><a href="./">명지대 캠퍼스 탐방</a></body></html>' }) } }

export default defineConfig({
  base: '/MJUTime/',
  plugins: [react(), tailwindcss(), moved],
  test: { include: ['src/**/*.test.ts'] },
  build: { chunkSizeWarningLimit: 1200, rollupOptions: { output: { manualChunks: id => /node_modules\/(react|react-dom|scheduler)\/|commonjsHelpers|preload-helper/.test(id) ? 'react' : /node_modules\/three\/build\//.test(id) ? 'three' : /node_modules\/@react-three\//.test(id) ? 'scene' : undefined} } },
})
