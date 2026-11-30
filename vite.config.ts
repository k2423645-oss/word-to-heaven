/// <reference types="vitest/config" />
import { copyFileSync, existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

/** GitHub Pages 저장소 이름 = 배포 하위 경로 (https://<user>.github.io/word-to-heaven/) */
const PAGES_BASE = '/word-to-heaven/'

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

/**
 * GitHub Pages 새로고침 404 방지: 빌드 후 index.html을 404.html로 복사한다.
 * (/word-to-heaven/bible/40/11 같은 주소로 바로 들어와도 앱이 뜨고, 앱 라우터가 경로를 읽는다)
 */
function pagesFallback(): Plugin {
  let outDir = ''
  return {
    name: 'pages-404-fallback',
    apply: 'build',
    configResolved(c) {
      outDir = resolve(c.root, c.build.outDir)
    },
    closeBundle() {
      const index = join(outDir, 'index.html')
      if (existsSync(index)) copyFileSync(index, join(outDir, '404.html'))
    },
  }
}

// 성경 본문(data/bible/)과 data/easy-patch.json은 public/에 두지 않으므로 dist/에 포함되지 않는다 (SPEC 7.1, 8장).
export default defineConfig(({ command, isPreview }) => {
  // 개발 서버는 지금처럼 '/', 빌드·preview는 GitHub Pages 하위 경로
  const base = command === 'build' || isPreview ? PAGES_BASE : '/'
  return {
    base,
    plugins: [
      devBible(),
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon.png'],
        manifest: {
          id: base,
          name: '말씀에서 천국까지',
          short_name: '천국까지',
          description: '짧은 말씀을 읽고, 오늘 하루 실천할 행동 하나를 받아 가는 앱',
          lang: 'ko',
          dir: 'ltr',
          scope: base,
          start_url: base,
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#F2F2F6',
          theme_color: '#A3845E',
          icons: [
            { src: `${base}icons/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: `${base}icons/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // 앱 화면·카드(번들 JS)·글꼴(woff2)·아이콘을 미리 캐시해 오프라인에서 동작 (SPEC P6)
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          globIgnores: ['404.html'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          // 어떤 경로로 열어도(오프라인 포함) 앱 화면으로
          navigateFallback: `${base}index.html`,
          cleanupOutdatedCaches: true,
        },
      }),
      pagesFallback(),
    ],
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    },
  }
})
