// 오늘의 말씀 선택 로직 — SPEC 4.1·4.2·8.5
// 순수 함수: 같은 입력(카드·날짜·기기 salt·이전 기록)이면 항상 같은 결과.
// 오늘 기록은 '오늘 이전에 다른 말씀으로 넘긴 것'만 반영하므로, 오늘 본 카드를 기록해도 오늘 결과는 바뀌지 않는다.

import type { Card } from '../types/card'
import type { HiddenSets } from './records'

export const TODAY = 'today'
export const RECENT_DAYS = 60
export const RECENT_DAYS_SHORT = 30

/** 화면에 보여 준 기록 한 줄 */
export interface ShownEntry {
  /** YYYY-MM-DD (기기 현지 날짜) */
  date: string
  category: string
  /** 그날 그 카테고리에서 [다른 말씀]을 누른 횟수 (처음 = 0) */
  reroll: number
  cardId: string
  appIndex: number
}

export interface PickInput {
  cards: readonly Card[]
  category: string
  date: string
  /** 기기마다 다른 값 (SPEC 4.1 deviceSalt) */
  salt: string
  history: readonly ShownEntry[]
  reroll?: number
  /** 사용자가 숨긴 카드·적용 — 다시 뽑지 않는다 (SPEC 8.5) */
  hidden?: HiddenSets
}

export interface Pick {
  card: Card
  appIndex: number
}

// ───────── 난수 ─────────

/** FNV-1a 32비트 */
export function hash32(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** mulberry32 — 시드 고정 난수 */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const dayNum = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000
export const daysBetween = (a: string, b: string) => Math.round(dayNum(b) - dayNum(a))

/** 기기 현지 날짜 YYYY-MM-DD */
export function localDate(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// ───────── 풀 ─────────

/** 카드가 이 카테고리에 속하는가 (카드 태그 또는 전용 적용) */
export const inCategory = (card: Card, category: string) =>
  card.categories.includes(category) || card.applications.some((a) => a.categories?.includes(category))

/**
 * reviewed: true 카드만. 오늘의 배움은 통과 카드 전체 (PROMPTS '권장 진행 순서').
 * 숨긴 카드와, 이 카테고리에서 보여 줄 적용이 모두 숨겨진 카드는 뺀다.
 */
export function poolFor(cards: readonly Card[], category: string, hidden?: HiddenSets): Card[] {
  return cards
    .filter((c) => c.reviewed === true)
    .filter((c) => category === TODAY || inCategory(c, category))
    .filter(
      (c) =>
        !hidden ||
        (!hidden.cards.has(c.id) && (c.applications.length === 0 || eligibleApps(c, category, hidden.apps).length > 0)),
    )
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}

/** 이 카테고리에서 보여 줄 수 있는 적용 번호: 전용 적용 우선, 없으면 공용 적용. 숨긴 적용은 없는 것으로 본다 */
export function eligibleApps(card: Card, category: string, hiddenApps?: ReadonlySet<string>): number[] {
  const idx = card.applications.map((_, i) => i).filter((i) => !hiddenApps?.has(`${card.id}#${i}`))
  const dedicated = idx.filter((i) => card.applications[i].categories?.includes(category))
  if (dedicated.length) return dedicated
  const shared = idx.filter((i) => !card.applications[i].categories?.length)
  return shared.length ? shared : idx
}

// ───────── 선택 ─────────

export function pickCard(input: PickInput): Pick | null {
  const { cards, category, date, salt, history, hidden } = input
  const reroll = input.reroll ?? 0
  const pool = poolFor(cards, category, hidden)
  if (!pool.length) return null
  const poolIds = new Set(pool.map((c) => c.id))

  // 이번 선택 이전의 기록: 지난 날짜 전부 + 오늘 앞선 [다른 말씀]
  const before = history
    .filter((h) => h.date < date || (h.date === date && h.reroll < reroll))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.reroll - b.reroll))
  const mine = before.filter((h) => h.category === category && poolIds.has(h.cardId))

  // 셔플 덱: 이번 바퀴에 아직 안 나온 카드만. 전부 나오면 새 바퀴
  const lapSeen = new Set<string>()
  for (const h of mine) {
    lapSeen.add(h.cardId)
    if (lapSeen.size === pool.length) lapSeen.clear()
  }
  let candidates = pool.filter((c) => !lapSeen.has(c.id))

  // 최근 60일(부족하면 30일) 안에 이 카테고리에서 본 구절 제외
  const seenWithin = (days: number) =>
    new Set(mine.filter((h) => daysBetween(h.date, date) < days).map((h) => h.cardId))
  for (const days of [RECENT_DAYS, RECENT_DAYS_SHORT]) {
    const recent = seenWithin(days)
    const fresh = candidates.filter((c) => !recent.has(c.id))
    if (fresh.length) {
      candidates = fresh
      break
    }
  }
  // 그래도 없으면: 마지막으로 본 카드만 연속으로 나오지 않게 (SPEC 4.2)
  const last = mine.at(-1)?.cardId
  if (candidates.length > 1 && last) candidates = candidates.filter((c) => c.id !== last)

  const r = rng(hash32(`${salt}|${date}|${category}|${reroll}`))
  const card = candidates[Math.floor(r() * candidates.length)]
  return { card, appIndex: pickApplication(card, category, before, r, hidden?.apps) }
}

/** 아직 안 받은 적용 우선, 전부 받았으면 가장 오래전에 받은 적용 */
function pickApplication(
  card: Card,
  category: string,
  before: readonly ShownEntry[],
  r: () => number,
  hiddenApps?: ReadonlySet<string>,
): number {
  const eligible = eligibleApps(card, category, hiddenApps)
  if (!eligible.length) return 0 // 적용이 없는 카드 (말씀·해석만)
  const lastGot = new Map<number, string>()
  for (const h of before) if (h.cardId === card.id) lastGot.set(h.appIndex, h.date)

  const fresh = eligible.filter((i) => !lastGot.has(i))
  if (fresh.length) return fresh[Math.floor(r() * fresh.length)]

  const oldest = eligible.reduce((m, i) => (lastGot.get(i)! < m ? lastGot.get(i)! : m), lastGot.get(eligible[0])!)
  const tied = eligible.filter((i) => lastGot.get(i) === oldest)
  return tied[Math.floor(r() * tied.length)]
}

/** 오늘의 배움 [다른 말씀] 하루 제한 (SPEC 3.2, 설정에서 변경 예정) */
export const REROLL_LIMIT_TODAY = 2

export function rerollsLeft(category: string, reroll: number, limit = REROLL_LIMIT_TODAY): number | null {
  return category === TODAY ? Math.max(0, limit - reroll) : null
}
