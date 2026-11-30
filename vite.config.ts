/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// 성경 본문(data/bible/)은 public/에 두지 않으므로 dist/에 포함되지 않는다 (SPEC 7.1, 8장).
export default defineConfig({
  plugins: [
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
