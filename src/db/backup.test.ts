import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { AppDB } from './db'
import { exportBackup, parseBackup, restoreBackup, type KeyValueStore } from './backup'

const KEYS = ['wth:bibleMode', 'wth:salt', 'wth:fontScale', 'wth:recentMoods']

function memoryStore(init: Record<string, string> = {}): KeyValueStore & { data: Map<string, string> } {
  const data = new Map(Object.entries(init))
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  }
}

const opened: AppDB[] = []
let seq = 0
function freshDB() {
  const d = new AppDB(`backup-${Date.now()}-${seq++}`)
  opened.push(d)
  return d
}
afterEach(async () => {
  for (const d of opened.splice(0)) await d.delete()
})

async function seed(d: AppDB) {
  await d.reads.bulkPut([
    { date: '2026-11-29', cardId: 'phil-4-6-7-a', readAt: 1 },
    { date: '2026-11-30', cardId: 'jas-1-19-20-a', readAt: 2 },
  ])
  await d.practice.bulkPut([
    { date: '2026-11-29', cardId: 'phil-4-6-7-a', appIndex: 2, status: 'done', updatedAt: 1 },
    { date: '2026-11-30', cardId: 'jas-1-19-20-a', appIndex: 0, status: 'partial', updatedAt: 2 },
  ])
  await d.shown.bulkPut([
    { date: '2026-11-29', category: 'today', reroll: 0, cardId: 'phil-4-6-7-a', appIndex: 2 },
    { date: '2026-11-30', category: 'today', reroll: 0, cardId: 'matt-11-28-30-a', appIndex: 1 },
    { date: '2026-11-30', category: 'today', reroll: 1, cardId: 'jas-1-19-20-a', appIndex: 0 },
    { date: '2026-11-30', category: 'anger', reroll: 0, cardId: 'prov-15-1-a', appIndex: 3 },
  ])
  await d.hidden.bulkPut([
    { key: 'card:eph-4-29-a', cardId: 'eph-4-29-a', hiddenAt: 10 },
    { key: 'app:prov-15-1-a#1', cardId: 'prov-15-1-a', appIndex: 1, hiddenAt: 11 },
  ])
}

const snapshot = async (d: AppDB) => ({
  reads: await d.reads.toArray(),
  practice: await d.practice.toArray(),
  shown: await d.shown.toArray(),
  hidden: await d.hidden.toArray(),
})

describe('백업/복원', () => {
  it('내보내기 → DB 비우기 → 가져오기 하면 그대로', async () => {
    const d = freshDB()
    await seed(d)
    const store = memoryStore({ 'wth:bibleMode': 'krv', 'wth:salt': 'abc123', 'wth:fontScale': 'l', 'other:key': 'x' })
    const before = await snapshot(d)

    // 내보내기 → 파일 텍스트
    const text = JSON.stringify(await exportBackup(d, store, KEYS))
    expect(JSON.parse(text).settings).toEqual({ 'wth:bibleMode': 'krv', 'wth:salt': 'abc123', 'wth:fontScale': 'l' })

    // DB와 설정 비우기
    await Promise.all([d.practice.clear(), d.shown.clear(), d.hidden.clear()])
    for (const k of KEYS) store.removeItem(k)
    store.setItem('wth:recentMoods', '["sad"]') // 백업에 없던 설정은 복원 후 지워져야 함
    expect((await snapshot(d)).practice).toHaveLength(0)

    // 가져오기
    const parsed = parseBackup(text)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    await restoreBackup(d, parsed.data, store, KEYS)

    expect(await snapshot(d)).toEqual(before)
    expect(store.getItem('wth:bibleMode')).toBe('krv')
    expect(store.getItem('wth:salt')).toBe('abc123')
    expect(store.getItem('wth:fontScale')).toBe('l')
    expect(store.getItem('wth:recentMoods')).toBeNull()
    expect(store.getItem('other:key')).toBe('x') // 이 앱 설정이 아닌 키는 건드리지 않음
  })

  it('가져오기는 지금 기록을 덮어쓴다 (합치지 않음)', async () => {
    const d = freshDB()
    await seed(d)
    const text = JSON.stringify(await exportBackup(d, memoryStore(), KEYS))
    await d.practice.put({ date: '2026-12-01', cardId: 'new', appIndex: 0, status: 'done', updatedAt: 3 })
    await d.reads.put({ date: '2026-12-01', cardId: 'new', readAt: 3 })
    const parsed = parseBackup(text)
    if (!parsed.ok) throw new Error(parsed.error)
    await restoreBackup(d, parsed.data, memoryStore(), KEYS)
    expect(await d.practice.get(['2026-12-01', 'new', 0])).toBeUndefined()
    expect(await d.practice.count()).toBe(2)
    expect(await d.reads.get(['2026-12-01', 'new'])).toBeUndefined()
    expect(await d.reads.count()).toBe(2)
  })

  it('읽음 기록이 없는 예전(version 1) 백업도 가져온다', () => {
    const old = { app: 'word-to-heaven', version: 1, exportedAt: '2026-11-30T00:00:00Z', practice: [], shown: [], hidden: [], settings: {} }
    const parsed = parseBackup(JSON.stringify(old))
    expect(parsed.ok && parsed.data.reads).toEqual([])
  })

  it('잘못된 파일은 거부', () => {
    expect(parseBackup('not json').ok).toBe(false)
    expect(parseBackup(JSON.stringify({ app: 'other' })).ok).toBe(false)
    expect(parseBackup(JSON.stringify({ app: 'word-to-heaven', version: 99, practice: [], shown: [], hidden: [], settings: {} })).ok).toBe(false)
    const bad = { app: 'word-to-heaven', version: 1, practice: [{ date: '11/30', cardId: 'a', appIndex: 0, status: 'done' }], shown: [], hidden: [], settings: {} }
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false)
  })
})
