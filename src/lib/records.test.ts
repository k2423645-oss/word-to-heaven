import { describe, expect, it } from 'vitest'
import type { Application, Card } from '../types/card'
import {
  addDays,
  currentStreak,
  dayMark,
  maxStreak,
  monthGrid,
  toHiddenSets,
  totalPractice,
  weekOf,
  type HiddenEntry,
  type PracticeEntry,
} from './records'
import { localDate, pickCard, poolFor, type ShownEntry } from './selectCard'

const set = (...d: string[]) => new Set(d)

describe('연속일 (말씀을 연 날 기준)', () => {
  const today = '2026-11-30'

  it('오늘까지 매일 열었으면 오늘 포함', () => {
    expect(currentStreak(set('2026-11-28', '2026-11-29', '2026-11-30'), today)).toBe(3)
  })

  it('오늘 아직 안 열었으면 어제까지의 연속 (끊지 않음)', () => {
    expect(currentStreak(set('2026-11-27', '2026-11-28', '2026-11-29'), today)).toBe(3)
  })

  it('하루 빠졌으면 그 뒤부터 다시', () => {
    // 28일을 빠뜨림
    expect(currentStreak(set('2026-11-26', '2026-11-27', '2026-11-29', '2026-11-30'), today)).toBe(2)
  })

  it('어제도 오늘도 안 열었으면 0', () => {
    expect(currentStreak(set('2026-11-27', '2026-11-28'), today)).toBe(0)
  })

  it('월·연도 경계를 넘어 이어진다', () => {
    expect(currentStreak(set('2025-12-30', '2025-12-31', '2026-01-01'), '2026-01-01')).toBe(3)
    expect(currentStreak(set('2028-02-28', '2028-02-29', '2028-03-01'), '2028-03-01')).toBe(3) // 윤년
  })

  it('자정 무렵: 23:59와 00:01은 다른 날로 센다 (기기 현지 시간)', () => {
    const before = localDate(new Date(2026, 10, 30, 23, 59, 59))
    const after = localDate(new Date(2026, 11, 1, 0, 0, 1))
    expect(before).toBe('2026-11-30')
    expect(after).toBe('2026-12-01')
    // 11/30 23:59에 열고, 자정을 넘긴 12/1 00:01에는 아직 안 열었어도 연속은 유지
    const opened = set('2026-11-29', before)
    expect(currentStreak(opened, after)).toBe(2)
    // 12/1에 다시 열면 3
    expect(currentStreak(set('2026-11-29', before, after), after)).toBe(3)
  })

  it('최대 연속', () => {
    expect(maxStreak(set('2026-11-01', '2026-11-02', '2026-11-03', '2026-11-10', '2026-11-11'))).toBe(3)
    expect(maxStreak(set())).toBe(0)
    expect(maxStreak(set('2026-12-31', '2027-01-01'))).toBe(2)
  })
})

describe('실천 기록 → 달력·누적', () => {
  const p = (date: string, status: PracticeEntry['status'], cardId = 'a'): PracticeEntry => ({
    date, cardId, appIndex: 0, status, updatedAt: 0,
  })

  it('했어요 > 조금 > 읽기만 > 없음', () => {
    const practices = [p('2026-11-01', 'done'), p('2026-11-01', 'partial', 'b'), p('2026-11-02', 'partial'), p('2026-11-03', 'none')]
    const opened = set('2026-11-01', '2026-11-02', '2026-11-04')
    expect(dayMark('2026-11-01', opened, practices)).toBe('full')
    expect(dayMark('2026-11-02', opened, practices)).toBe('part')
    expect(dayMark('2026-11-03', opened, practices)).toBe('read') // 못 했어요
    expect(dayMark('2026-11-04', opened, practices)).toBe('read') // 열기만
    expect(dayMark('2026-11-05', opened, practices)).toBe('none')
  })

  it('누적 실천 = 했어요 + 조금 했어요', () => {
    expect(totalPractice([p('2026-11-01', 'done'), p('2026-11-02', 'partial'), p('2026-11-03', 'none')])).toBe(2)
  })

  it('이번 주 월~일, 월 달력', () => {
    expect(weekOf('2026-11-30')).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
    expect(weekOf('2026-12-06')[0]).toBe('2026-11-30') // 일요일 → 그 주 월요일
    const nov = monthGrid(2026, 11)
    expect(nov.blanks).toBe(6) // 2026-11-01은 일요일
    expect(nov.days).toHaveLength(30)
    expect(monthGrid(2028, 2).days).toHaveLength(29)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('숨긴 카드 제외', () => {
  const app = (n: number, categories?: string[]): Application => ({
    lead: `lead ${n}`, action: `행동 ${n}`, metric: { type: 'once' }, ...(categories ? { categories } : {}),
  })
  const card = (id: string, apps = [app(0), app(1), app(2)], categories = ['today', 'anger']): Card => ({
    id, ref: { b: 1, c: 1, from: 1, to: 1 }, categories, summary: 's', applications: apps, reviewed: true, reviewer: 'auto',
  })
  const h = (cardId: string, appIndex?: number): HiddenEntry => ({
    key: appIndex === undefined ? `card:${cardId}` : `app:${cardId}#${appIndex}`, cardId, appIndex, hiddenAt: 0,
  })

  it('숨긴 카드는 어떤 날짜·기기에서도 뽑히지 않는다', () => {
    const cards = ['a', 'b', 'c', 'd'].map((id) => card(id))
    const hidden = toHiddenSets([h('b')])
    const history: ShownEntry[] = []
    for (let i = 0; i < 40; i++) {
      const date = addDays('2026-01-01', i)
      const p = pickCard({ cards, category: 'today', date, salt: 'x', history, hidden })!
      expect(p.card.id).not.toBe('b')
      history.push({ date, category: 'today', reroll: 0, cardId: p.card.id, appIndex: p.appIndex })
    }
  })

  it('숨긴 적용은 나오지 않는다', () => {
    const hidden = toHiddenSets([h('a', 0), h('a', 2)])
    for (const salt of ['1', '2', '3', '4', '5']) {
      expect(pickCard({ cards: [card('a')], category: 'today', date: '2026-11-30', salt, history: [], hidden })!.appIndex).toBe(1)
    }
  })

  it('보여 줄 적용이 모두 숨겨진 카드는 풀에서 빠진다', () => {
    const cards = [card('a'), card('b')]
    const hidden = toHiddenSets([h('a', 0), h('a', 1), h('a', 2)])
    expect(poolFor(cards, 'today', hidden).map((c) => c.id)).toEqual(['b'])
  })

  it('전용 적용을 숨기면 공용 적용으로 돌아간다', () => {
    const c = card('a', [app(0), app(1), app(2, ['anger'])])
    const hidden = toHiddenSets([h('a', 2)])
    const got = pickCard({ cards: [c], category: 'anger', date: '2026-11-30', salt: 's', history: [], hidden })!
    expect([0, 1]).toContain(got.appIndex)
  })

  it('모든 카드를 숨기면 null', () => {
    expect(pickCard({ cards: [card('a')], category: 'today', date: '2026-11-30', salt: 's', history: [], hidden: toHiddenSets([h('a')]) })).toBeNull()
  })
})
