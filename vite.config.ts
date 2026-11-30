/// <reference types="vitest/config" />
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * 개발 서버 전용: data/bible/{krv,easy}.json을 /__dev-bible/ 경로로 내준다.
 * apply: 'serve'라 `vite build`에서는 실행되지 않고, 파일은 public/ 밖에 있어 dist/에 복사되지 않는다.
 */
function devBible(): Plugin {
  return {
    name: 'dev-bible',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__dev-bible/', async (req, res, next) => {
        const m = /^\/(krv|easy)\.json$/.exec(req.url ?? '')
        if (!m) return next()
        try {
          const body = await readFile(resolve(import.meta.dirname, 'data/bible', `${m[1]}.json`))
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(body)
        } catch {
          res.statusCode = 404
          res.end()
        }
      })
    },
  }
}

// 성경 본문(data/bible/)은 public/에 두지 않으므로 dist/에 포함되지 않는다 (SPEC 7.1, 8장).
export default defineConfig({
  plugins: [
    devBible(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: '말씀에서 천국까지',
        short_name: '천국까지',
        description: '짧은 말씀과 오늘의 실천 하나',
        lang: 'ko',
        start_url: '.',
        display: 'standalone',
        background_color: '#F2F2F6',
        theme_color: '#F2F2F6',
        // TODO: 앱 아이콘(192/512 PNG) 추가 후 icons 등록
      },
      workbox: {
        // Pretendard 글꼴(woff2)까지 미리 캐시해 오프라인에서도 같은 글꼴로 보이게 한다.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
})
