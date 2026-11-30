import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { toHiddenSets } from '../lib/records'
import { AppDB, db } from './db'
import { hideApp, hideCard, setPractice, unhide } from './records'

describe('실천 기록 저장 (IndexedDB)', () => {
  it('날짜·카드·적용 기준으로 저장되고, DB를 다시 열어도(새로고침) 남는다', async () => {
    await setPractice('2026-11-30', 'eph-4-29-a', 2, 'partial')
    await setPractice('2026-11-30', 'eph-4-29-a', 2, 'done') // 같은 키는 덮어씀
    await setPractice('2026-11-30', 'prov-15-1-a', 0, 'none')
    db.close()

    const reopened = new AppDB()
    const rows = await reopened.practice.where('date').equals('2026-11-30').toArray()
    expect(rows.map((r) => [r.cardId, r.appIndex, r.status]).sort()).toEqual([
      ['eph-4-29-a', 2, 'done'],
      ['prov-15-1-a', 0, 'none'],
    ])
    reopened.close()
    await db.open()
  })

  it('체크를 풀면(null) 기록이 지워진다', async () => {
    await setPractice('2026-12-01', 'a', 0, 'done')
    await setPractice('2026-12-01', 'a', 0, null)
    expect(await db.practice.get(['2026-12-01', 'a', 0])).toBeUndefined()
  })
})

describe('숨기기 저장', () => {
  it('카드·적용 숨기기와 되돌리기', async () => {
    await hideCard('x')
    await hideApp('y', 1)
    let sets = toHiddenSets(await db.hidden.toArray())
    expect(sets.cards.has('x')).toBe(true)
    expect(sets.apps.has('y#1')).toBe(true)

    await unhide('card:x')
    sets = toHiddenSets(await db.hidden.toArray())
    expect(sets.cards.has('x')).toBe(false)
    expect(sets.apps.has('y#1')).toBe(true)
  })
})
