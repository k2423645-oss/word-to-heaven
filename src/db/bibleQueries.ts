import type { AppDB } from './db'
import { booksOf } from './db'
import type { BibleBook, BibleVerse, BibleVersion } from '../types/bible'

const strip = <T extends { version: BibleVersion }>({ version: _v, ...rest }: T) => rest

/** 책 목록 — 개역개정 이름 우선, 없으면 쉬운성경 */
export async function getBooks(db: AppDB): Promise<BibleBook[]> {
  for (const v of ['krv', 'easy'] as const) {
    const list = await booksOf(db, v).toArray()
    if (list.length) return list.map(strip).sort((a, b) => a.b - b.b)
  }
  return []
}

/** 한 책의 장 번호 목록 (두 번역 합집합) */
export async function getChapters(db: AppDB, b: number): Promise<number[]> {
  const set = new Set<number>()
  for (const v of ['krv', 'easy'] as const) {
    const keys = await db.verses.where('[version+b+c]').between([v, b, -Infinity], [v, b, Infinity], true, true).uniqueKeys()
    for (const k of keys) set.add((k as unknown as [string, number, number])[2])
  }
  return [...set].sort((x, y) => x - y)
}

/** 한 장의 두 번역 본문 (절 순서) */
export async function getChapter(db: AppDB, b: number, c: number): Promise<Record<BibleVersion, BibleVerse[]>> {
  const load = async (v: BibleVersion) =>
    (await db.verses.where('[version+b+c]').equals([v, b, c]).toArray()).map(strip).sort((x, y) => x.v - y.v)
  const [krv, easy] = await Promise.all([load('krv'), load('easy')])
  return { krv, easy }
}
