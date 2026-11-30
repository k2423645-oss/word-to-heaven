import { describe, expect, it } from 'vitest'
import type { Application, Card } from '../types/card'
import { daysBetween, eligibleApps, pickCard, poolFor, rerollsLeft, type ShownEntry } from './selectCard'

// 테스트용 더미 카드 — 실제 본문 아님
const app = (n: number, categories?: string[]): Application => ({
  lead: `lead ${n}`,
  action: `행동 ${n}`,
  metric: { type: 'once' },
  ...(categories ? { categories } : {}),
})

function card(id: string, categories = ['today'], apps: Application[] = [app(0), app(1), app(2)], reviewed = true): Card {
  return { id, ref: { b: 1, c: 1, from: 1, to: 1 }, categories, summary: 's', applications: apps, reviewed, reviewer: 'auto' }
}

const deck = (n: number, categories = ['today']) => Array.from({ length: n }, (_, i) => card(`c${String(i).padStart(2, '0')}`, categories))

/** YYYY-MM-DD에 n일 더하기 */
function addDays(d: string, n: number) {
  const t = new Date(`${d}T00:00:00Z`)
  t.setUTCDate(t.getUTCDate() + n)
  return t.toISOString().slice(0, 10)
}

/** 매일 오늘의 카드를 보고 기록하는 사용자를 days일 동안 흉내 */
function simulate(cards: Card[], days: number, category = 'today', start = '2026-01-01', salt = 'salt') {
  const history: ShownEntry[] = []
  for (let i = 0; i < days; i++) {
    const date = addDays(start, i)
    const p = pickCard({ cards, category, date, salt, history })!
    history.push({ date, category, reroll: 0, cardId: p.card.id, appIndex: p.appIndex })
  }
  return history
}

describe('pickCard — 날짜 고정', () => {
  it('같은 날 10번 호출하면 같은 카드·같은 적용', () => {
    const cards = deck(20)
    const input = { cards, category: 'today', date: '2026-11-30', salt: 'abc', history: [] }
    const first = pickCard(input)!
    for (let i = 0; i < 10; i++) {
      const p = pickCard(input)!
      expect(p.card.id).toBe(first.card.id)
      expect(p.appIndex).toBe(first.appIndex)
    }
  })

  it('오늘 본 기록을 저장해도 오늘 결과는 그대로', () => {
    const cards = deck(20)
    const input = { cards, category: 'today', date: '2026-11-30', salt: 'abc', history: [] as ShownEntry[] }
    const first = pickCard(input)!
    input.history.push({ date: '2026-11-30', category: 'today', reroll: 0, cardId: first.card.id, appIndex: first.appIndex })
    expect(pickCard(input)!.card.id).toBe(first.card.id)
  })

  it('날짜가 바뀌면 다른 카드', () => {
    const h = simulate(deck(20), 2)
    expect(h[1].cardId).not.toBe(h[0].cardId)
  })

  it('기기(salt)가 다르면 순서가 다르다', () => {
    const a = simulate(deck(20), 10, 'today', '2026-01-01', 'A').map((x) => x.cardId)
    const b = simulate(deck(20), 10, 'today', '2026-01-01', 'B').map((x) => x.cardId)
    expect(a).not.toEqual(b)
  })
})

describe('pickCard — 셔플 덱', () => {
  it('한 바퀴(N일) 동안 같은 카드가 다시 나오지 않는다', () => {
    const n = 25
    const ids = simulate(deck(n), n).map((x) => x.cardId)
    expect(new Set(ids).size).toBe(n)
  })

  it('reviewed: true 카드만 나온다', () => {
    const cards = [...deck(5), card('hidden', ['today'], undefined, false)]
    const ids = simulate(cards, 30).map((x) => x.cardId)
    expect(ids).not.toContain('hidden')
    expect(poolFor(cards, 'today')).toHaveLength(5)
  })

  it('감정 탭은 그 카테고리 카드만 (전용 적용이 붙은 카드 포함)', () => {
    const cards = [card('a', ['today', 'anger']), card('b', ['today']), card('c', ['today'], [app(0), app(1), app(2, ['anger'])])]
    expect(poolFor(cards, 'anger').map((c) => c.id)).toEqual(['a', 'c'])
    expect(poolFor(cards, 'today').map((c) => c.id)).toEqual(['a', 'b', 'c'])
  })

  it('[다른 말씀]은 그날 앞서 본 카드와 다른 카드', () => {
    const cards = deck(10)
    const history: ShownEntry[] = []
    const seen: string[] = []
    for (let reroll = 0; reroll <= 2; reroll++) {
      const p = pickCard({ cards, category: 'today', date: '2026-11-30', salt: 's', history, reroll })!
      seen.push(p.card.id)
      history.push({ date: '2026-11-30', category: 'today', reroll, cardId: p.card.id, appIndex: p.appIndex })
    }
    expect(new Set(seen).size).toBe(3)
  })
})

describe('pickCard — 최근 60일/30일', () => {
  // 3장 덱에서 한 바퀴가 끝난 뒤(새 바퀴) 어떤 카드를 고르는지
  const cards = deck(3)
  const date = '2026-06-01'
  const seenOn = (id: string, daysAgo: number): ShownEntry => ({
    date: addDays(date, -daysAgo), category: 'today', reroll: 0, cardId: id, appIndex: 0,
  })

  it('최근 60일 안에 본 구절은 제외', () => {
    const history = [seenOn('c00', 70), seenOn('c01', 6), seenOn('c02', 5)]
    expect(pickCard({ cards, category: 'today', date, salt: 's', history })!.card.id).toBe('c00')
  })

  it('60일 안에서 고를 게 없으면 30일 기준', () => {
    const history = [seenOn('c00', 40), seenOn('c01', 6), seenOn('c02', 5)]
    expect(pickCard({ cards, category: 'today', date, salt: 's', history })!.card.id).toBe('c00')
  })

  it('30일 안에서도 없으면 마지막으로 본 카드만 피한다', () => {
    const history = [seenOn('c00', 3), seenOn('c01', 2), seenOn('c02', 1)]
    for (const salt of ['a', 'b', 'c', 'd', 'e']) {
      expect(pickCard({ cards, category: 'today', date, salt, history })!.card.id).not.toBe('c02')
    }
  })

  it('daysBetween', () => {
    expect(daysBetween('2026-02-27', '2026-03-01')).toBe(2)
  })
})

describe('적용 선택', () => {
  it('감정 탭에서는 그 카테고리 전용 적용을 우선', () => {
    const c = card('x', ['today', 'anger'], [app(0), app(1), app(2, ['anger']), app(3, ['tired'])])
    expect(eligibleApps(c, 'anger')).toEqual([2])
    for (const salt of ['a', 'b', 'c', 'd']) {
      expect(pickCard({ cards: [c], category: 'anger', date: '2026-11-30', salt, history: [] })!.appIndex).toBe(2)
    }
  })

  it('전용 적용이 없으면 공용 적용만 (다른 카테고리 전용 적용은 제외)', () => {
    const c = card('x', ['today', 'anger'], [app(0), app(1), app(2, ['tired'])])
    expect(eligibleApps(c, 'anger')).toEqual([0, 1])
    expect(eligibleApps(c, 'today')).toEqual([0, 1])
  })

  it('같은 구절이 다시 나오면 아직 안 받은 적용 우선', () => {
    const c = card('x', ['today'], [app(0), app(1), app(2)])
    const history: ShownEntry[] = [
      { date: '2026-01-01', category: 'today', reroll: 0, cardId: 'x', appIndex: 0 },
      { date: '2026-03-01', category: 'today', reroll: 0, cardId: 'x', appIndex: 2 },
    ]
    for (const salt of ['a', 'b', 'c', 'd']) {
      expect(pickCard({ cards: [c], category: 'today', date: '2026-06-01', salt, history })!.appIndex).toBe(1)
    }
  })

  it('모두 받았으면 가장 오래전에 받은 적용', () => {
    const c = card('x', ['today'], [app(0), app(1)])
    const history: ShownEntry[] = [
      { date: '2026-03-01', category: 'today', reroll: 0, cardId: 'x', appIndex: 0 },
      { date: '2026-01-01', category: 'today', reroll: 0, cardId: 'x', appIndex: 1 },
    ]
    expect(pickCard({ cards: [c], category: 'today', date: '2026-06-01', salt: 's', history })!.appIndex).toBe(1)
  })
})

describe('적용이 없는 카드 (말씀·해석만)', () => {
  it('풀에 들어가고, 숨김 정보가 있어도 뽑힌다 (appIndex 0)', () => {
    const plain = card('plain', ['today', 'joy'], [])
    const hidden = { cards: new Set<string>(), apps: new Set<string>() }
    expect(poolFor([plain], 'joy', hidden).map((c) => c.id)).toEqual(['plain'])
    const p = pickCard({ cards: [plain], category: 'joy', date: '2026-12-01', salt: 's', history: [], hidden })
    expect(p).toEqual({ card: plain, appIndex: 0 })
  })

  it('카드를 숨기면 빠진다', () => {
    const plain = card('plain', ['today'], [])
    expect(poolFor([plain], 'today', { cards: new Set(['plain']), apps: new Set() })).toEqual([])
  })
})

describe('rerollsLeft', () => {
  it('오늘의 배움만 하루 2회, 감정 탭은 제한 없음', () => {
    expect(rerollsLeft('today', 0)).toBe(2)
    expect(rerollsLeft('today', 2)).toBe(0)
    expect(rerollsLeft('anger', 5)).toBeNull()
  })
})
