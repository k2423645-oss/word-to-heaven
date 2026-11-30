// 실천 기록·연속일·달력 계산 — SPEC 4.3·5.3 (순수 함수, 테스트: records.test.ts)
import { daysBetween } from './selectCard'

export type PracticeStatus = 'none' | 'partial' | 'done'

/** 실천 기록 한 줄 (날짜·카드·적용 기준) */
export interface PracticeEntry {
  date: string
  cardId: string
  appIndex: number
  status: PracticeStatus
  updatedAt: number
}

/** 달력 칸 상태: 했어요 / 조금 / 읽기만 / 없음 */
export type DayMark = 'full' | 'part' | 'read' | 'none'

/** YYYY-MM-DD에 n일 더하기 (달력 날짜 기준, 시간대 영향 없음) */
export function addDays(date: string, n: number): string {
  const t = new Date(Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10) + n))
  return t.toISOString().slice(0, 10)
}

/**
 * 현재 연속일 — '말씀을 연 날' 기준 (실천 여부로 끊지 않음, SPEC 4.3).
 * 오늘 아직 안 열었으면 어제까지의 연속을 보여 준다 (오늘이 끝나기 전엔 끊지 않음).
 */
export function currentStreak(opened: ReadonlySet<string>, today: string): number {
  let d = opened.has(today) ? today : addDays(today, -1)
  let n = 0
  while (opened.has(d)) {
    n++
    d = addDays(d, -1)
  }
  return n
}

/** 지금까지 가장 긴 연속일 */
export function maxStreak(opened: ReadonlySet<string>): number {
  const days = [...opened].sort()
  let best = 0
  let run = 0
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && daysBetween(days[i - 1], days[i]) === 1 ? run + 1 : 1
    best = Math.max(best, run)
  }
  return best
}

/** 누적 실천: [했어요]·[조금 했어요] 기록 수 */
export const totalPractice = (practices: readonly PracticeEntry[]) =>
  practices.filter((p) => p.status === 'done' || p.status === 'partial').length

/** 그날 달력 표시: 했어요 > 조금 > 읽기만(연 날 또는 '못 했어요') > 없음 */
export function dayMark(date: string, opened: ReadonlySet<string>, practices: readonly PracticeEntry[]): DayMark {
  const mine = practices.filter((p) => p.date === date)
  if (mine.some((p) => p.status === 'done')) return 'full'
  if (mine.some((p) => p.status === 'partial')) return 'part'
  if (opened.has(date) || mine.length) return 'read'
  return 'none'
}

/** 이번 주 월~일 날짜 7개 */
export function weekOf(today: string): string[] {
  const dow = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7 // 월=0
  const monday = addDays(today, -dow)
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

/** 월 달력: 앞쪽 빈칸 수(월요일 시작) + 그달 날짜들 */
export function monthGrid(year: number, month: number): { blanks: number; days: string[] } {
  const first = `${year}-${String(month).padStart(2, '0')}-01`
  const blanks = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return { blanks, days: Array.from({ length: count }, (_, i) => addDays(first, i)) }
}

// ───────── 숨기기 ─────────

/** 숨긴 항목: 카드 전체 또는 적용 하나 */
export interface HiddenEntry {
  /** 'card:<id>' 또는 'app:<id>#<index>' */
  key: string
  cardId: string
  appIndex?: number
  hiddenAt: number
}

export const hiddenKey = (cardId: string, appIndex?: number) =>
  appIndex === undefined ? `card:${cardId}` : `app:${cardId}#${appIndex}`

export interface HiddenSets {
  cards: ReadonlySet<string>
  /** '<id>#<index>' */
  apps: ReadonlySet<string>
}

export function toHiddenSets(list: readonly HiddenEntry[]): HiddenSets {
  return {
    cards: new Set(list.filter((h) => h.appIndex === undefined).map((h) => h.cardId)),
    apps: new Set(list.filter((h) => h.appIndex !== undefined).map((h) => `${h.cardId}#${h.appIndex}`)),
  }
}
