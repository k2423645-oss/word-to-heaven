import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { AppDB } from './db'
import { getBooks, getChapter, getChapters } from './bibleQueries'
import { importBibleText } from './importBible'
import { dummyBible } from '../test/dummyBible'

const opened: AppDB[] = []
let seq = 0
async function seeded() {
  const d = new AppDB(`q-${Date.now()}-${seq++}`)
  opened.push(d)
  await importBibleText(d, JSON.stringify(dummyBible('krv')))
  const easy = dummyBible('easy', '쉬운 더미')
  easy.verses.push({ b: 1, c: 2, v: 1, t: '쉬운 더미 2장' }) // 쉬운성경에만 있는 장
  await importBibleText(d, JSON.stringify(easy))
  return d
}
afterEach(async () => {
  for (const d of opened.splice(0)) await d.delete()
})

describe('bibleQueries (더미)', () => {
  it('책 목록은 66권, 번호 순', async () => {
    const books = await getBooks(await seeded())
    expect(books).toHaveLength(66)
    expect(books[0]).toEqual({ b: 1, abbr: '책1', name: '테스트책1' })
  })

  it('장 목록은 두 번역의 합집합', async () => {
    expect(await getChapters(await seeded(), 1)).toEqual([1, 2, 35])
  })

  it('한 장의 두 번역을 절 순서로', async () => {
    const ch = await getChapter(await seeded(), 1, 1)
    expect(ch.krv.map((x) => x.v)).toEqual([1, 2])
    expect(ch.easy.map((x) => x.t)).toEqual(['쉬운 더미 1', '쉬운 더미 2'])
    expect(ch.krv[0]).not.toHaveProperty('version')
  })
})
