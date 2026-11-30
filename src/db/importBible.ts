import { booksOf, versesOf, type AppDB } from './db'
import { countVerseSpan, hashText, parseBibleText } from '../lib/bibleFormat'
import type { BibleMeta, BibleVersion } from '../types/bible'

export type ImportResult =
  | { ok: true; status: 'imported' | 'skipped'; meta: BibleMeta }
  | { ok: false; error: string }

/**
 * 성경 JSON 텍스트를 검증한 뒤 IndexedDB에 적재한다.
 * - 같은 파일(해시 동일)이 이미 적재돼 있으면 건너뛴다.
 * - 다른 파일이면 해당 번역을 통째로 교체한다. 본문 내용은 변형하지 않는다.
 */
export async function importBibleText(db: AppDB, text: string): Promise<ImportResult> {
  const parsed = parseBibleText(text)
  if (!parsed.ok) return parsed
  const { version, books, verses } = parsed.data

  const hash = hashText(text)
  const existing = await db.bibleMeta.get(version)
  if (existing && existing.hash === hash) {
    return { ok: true, status: 'skipped', meta: existing }
  }

  const meta: BibleMeta = {
    version,
    entries: verses.length,
    verseSpan: countVerseSpan(verses),
    hash,
    importedAt: Date.now(),
  }

  await db.transaction('rw', db.verses, db.books, db.bibleMeta, async () => {
    await db.bibleMeta.delete(version) // 중간에 실패하면 '미적재' 상태로 남도록 먼저 지움
    await versesOf(db, version).delete()
    await booksOf(db, version).delete()
    await db.books.bulkAdd(books.map((bk) => ({ ...bk, version })))
    await db.verses.bulkAdd(verses.map((vs) => ({ ...vs, version })))
    await db.bibleMeta.put(meta)
  })

  return { ok: true, status: 'imported', meta }
}

export async function getBibleStatus(db: AppDB): Promise<Partial<Record<BibleVersion, BibleMeta>>> {
  const all = await db.bibleMeta.toArray()
  return Object.fromEntries(all.map((m) => [m.version, m]))
}

/** 사용자 기록·본문이 브라우저 정리로 지워지지 않도록 영구 저장 요청 (SPEC 7.1) */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}
