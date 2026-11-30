import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { toHiddenSets } from '../lib/records'
import { AppDB, db } from './db'
import { hideApp, hideCard, setRead, unhide } from './records'

describe('말씀 읽음 체크 저장 (IndexedDB)', () => {
  it('날짜·카드 기준으로 저장되고, DB를 다시 열어도(새로고침) 남는다', async () => {
    await setRead('2026-11-30', 'eph-4-29-a', true)
    await setRead('2026-11-30', 'eph-4-29-a', true) // 같은 키는 덮어씀
    await setRead('2026-11-30', 'prov-15-1-a', true)
    db.close()

    const reopened = new AppDB()
    const rows = await reopened.reads.where('date').equals('2026-11-30').toArray()
    expect(rows.map((r) => r.cardId).sort()).toEqual(['eph-4-29-a', 'prov-15-1-a'])
    reopened.close()
    await db.open()
  })

  it('체크를 풀면 기록이 지워진다', async () => {
    await setRead('2026-12-01', 'a', true)
    await setRead('2026-12-01', 'a', false)
    expect(await db.reads.get(['2026-12-01', 'a'])).toBeUndefined()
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
