import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { db } from './db/db'
import { requestPersistentStorage } from './db/importBible'
import { notifyBibleChanged } from './db/useBibleStatus'
import { applyFontScale } from './lib/readingPrefs'

applyFontScale()
void requestPersistentStorage()

if (import.meta.env.DEV) {
  import('./db/devAutoLoad')
    .then((m) => m.devAutoLoadBible(db))
    .then((changed) => changed && notifyBibleChanged())
    .catch((e) => console.warn('[dev] 본문 자동 적재 오류', e))
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
