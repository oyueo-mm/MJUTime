import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** CATS=off로 빌드하면 띵냥이를 뺀다. 명지공방의 캐릭터라 허락을 받기 전에는 공개 사이트에 싣지 않는다. 그냥 빌드하면 그대로 나온다 */
const withoutCats: Plugin = { name: 'without-cats', enforce: 'pre', transform(code, id) {
  if (/\/src\/map\/cat\.ts$/.test(id)) return "export const SIZE = 1, clays = () => [], shape = () => { throw new Error('cats are off') }"
  if (!/\/src\/map\/cats\.ts$/.test(id)) return
  const bare = code.replace(/(export const NOOKS[^=]*= )\{[\s\S]*?\n\}/, '$1{ human: [], nature: [] }')
  if (bare === code) this.error('cats.ts에서 NOOKS를 찾지 못함')
  return bare
} }

export default defineConfig({
  base: process.env.BASE_PATH ?? '/MJUTime/', // 배포할 때는 저장소 이름에서 온다
  plugins: [react(), tailwindcss(), ...(process.env.CATS === 'off' ? [withoutCats] : [])],
  test: { include: ['src/**/*.test.ts'] },
  build: { chunkSizeWarningLimit: 1200, rollupOptions: { output: { manualChunks: id => /node_modules\/(react|react-dom|scheduler)\/|commonjsHelpers|preload-helper/.test(id) ? 'react' : /node_modules\/three\/build\//.test(id) ? 'three' : /node_modules\/@react-three\//.test(id) ? 'scene' : undefined} } },
})
