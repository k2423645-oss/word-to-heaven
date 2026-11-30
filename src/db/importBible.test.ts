import 'fake-indexeddb/auto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { AppDB, versesOf } from './db'
import { getBibleStatus, importBibleText } from './importBible'
import { dummyBible } from '../test/dummyBible'
import type { BibleFile, BibleVersion } from '../types/bible'

let seq = 0
const opened: AppDB[] = []
function freshDB() {
  const d = new AppDB(`test-${Date.now()}-${seq++}`)
  opened.push(d)
  return d
}
afterEach(async () => {
  for (const d of opened.splice(0)) await d.delete()
})

const countOf = (d: AppDB, v: BibleVersion) => versesOf(d, v).count()

describe('importBibleText (더미 데이터)', () => {
  it('적재하고 ve/h/hm/빈 t를 그대로 보존한다', async () => {
    const d = freshDB()
    const r = await importBibleText(d, JSON.stringify(dummyBible()))
    expect(r.ok && r.status).toBe('imported')
    expect(await countOf(d, 'krv')).toBe(5)
    expect(await d.books.count()).toBe(66)
    const bundled = await d.verses.get(['krv', 5, 6, 18])
    expect(bundled).toMatchObject({ ve: 19, t: '더미 본문 묶음' })
    expect(await d.verses.get(['krv', 1, 1, 1])).toMatchObject({ h: '더미 소제목' })
    expect(await d.verses.get(['krv', 1, 35, 22])).toMatchObject({ hm: '더미 중간 소제목' })
    expect(await d.verses.get(['krv', 7, 20, 22])).toMatchObject({ t: '' })
  })

  it('같은 파일을 다시 넣으면 건너뛴다', async () => {
    const d = freshDB()
    const text = JSON.stringify(dummyBible())
    await importBibleText(d, text)
    const r = await importBibleText(d, text)
    expect(r.ok && r.status).toBe('skipped')
    expect(await countOf(d, 'krv')).toBe(5)
  })

  it('내용이 바뀐 파일은 해당 번역만 교체한다', async () => {
    const d = freshDB()
    await importBibleText(d, JSON.stringify(dummyBible('krv')))
    await importBibleText(d, JSON.stringify(dummyBible('easy')))
    const changed: BibleFile = { ...dummyBible('krv', '바뀐 본문'), verses: dummyBible('krv', '바뀐 본문').verses.slice(0, 2) }
    const r = await importBibleText(d, JSON.stringify(changed))
    expect(r.ok && r.status).toBe('imported')
    expect(await countOf(d, 'krv')).toBe(2)
    expect(await countOf(d, 'easy')).toBe(5)
    expect(await d.verses.get(['krv', 1, 1, 1])).toMatchObject({ t: '바뀐 본문 1' })
  })

  it('형식이 틀리면 아무것도 적재하지 않는다', async () => {
    const d = freshDB()
    const r = await importBibleText(d, JSON.stringify({ version: 'krv', books: [], verses: [] }))
    expect(r.ok).toBe(false)
    expect(await d.verses.count()).toBe(0)
    expect(await getBibleStatus(d)).toEqual({})
  })
})

// 실제 본문 파일 검증 — data/bible/은 git에 없으므로 파일이 있을 때만 실행
const BIBLE_DIR = resolve(import.meta.dirname, '../../data/bible')
const EXPECTED: Record<BibleVersion, number> = { krv: 31088, easy: 31099 }

describe.each(Object.entries(EXPECTED) as [BibleVersion, number][])('실제 본문 적재: %s', (version, expected) => {
  const path = resolve(BIBLE_DIR, `${version}.json`)
  it.skipIf(!existsSync(path))(
    `${expected.toLocaleString()}줄이 적재되고 내용이 원본과 같다`,
    async () => {
      const text = readFileSync(path, 'utf8')
      const d = freshDB()
      const r = await importBibleText(d, text)
      expect(r.ok).toBe(true)
      if (!r.ok) return
      expect(r.meta.version).toBe(version)
      expect(r.meta.entries).toBe(expected)
      expect(await countOf(d, version)).toBe(expected)

      // 적재된 내용이 원본과 한 글자도 다르지 않은지 (version 필드만 추가됨)
      const original = (JSON.parse(text) as BibleFile).verses
      const stored = await versesOf(d, version).toArray()
      const key = (x: { b: number; c: number; v: number }) => x.b * 1e6 + x.c * 1e3 + x.v
      const byKey = new Map(stored.map(({ version: _ver, ...rest }) => [key(rest), rest]))
      for (const o of original) expect(byKey.get(key(o))).toEqual(o)
    },
    120_000,
  )
})
