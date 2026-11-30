// 개발 중에만 쓰는 자동 적재. main.tsx에서 import.meta.env.DEV일 때만 동적 import하므로 빌드에는 포함되지 않는다.
import type { AppDB } from './db'
import { importBibleText } from './importBible'
import type { BibleVersion } from '../types/bible'

const VERSIONS: BibleVersion[] = ['krv', 'easy']

/** 아직 적재되지 않은 번역만 개발 서버의 data/bible/에서 읽어 적재한다. */
export async function devAutoLoadBible(db: AppDB): Promise<boolean> {
  let changed = false
  for (const v of VERSIONS) {
    if (await db.bibleMeta.get(v)) continue
    const res = await fetch(`/__dev-bible/${v}.json`) // 같은 출처(개발 서버)만 호출
    if (!res.ok) continue
    const result = await importBibleText(db, await res.text())
    if (result.ok) {
      changed = true
      console.info(`[dev] ${v} 자동 적재: ${result.meta.entries}줄 / ${result.meta.verseSpan}절`)
    } else {
      console.warn(`[dev] ${v} 자동 적재 실패: ${result.error}`)
    }
  }
  return changed
}
