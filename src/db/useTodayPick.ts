import { useCallback, useEffect, useMemo } from 'react'
import { CARDS } from '../content/content'
import { getDeviceSalt } from '../lib/readingPrefs'
import { pickCard, rerollsLeft, type Pick } from '../lib/selectCard'
import { db } from './db'
import { useHidden } from './records'
import { useLive } from './useLive'

export interface TodayPick {
  date: string
  pick: Pick | null
  /** 그날 이 카테고리에서 [다른 말씀]을 누른 횟수 */
  reroll: number
  /** 남은 [다른 말씀] 횟수 (오늘의 배움만, 감정 탭은 null = 제한 없음) */
  left: number | null
  next: () => void
}

/**
 * 오늘(date) 이 카테고리에서 보여 줄 카드. 보여 준 기록은 db.shown에 남긴다.
 * record=false(성경 본문이 아직 없어 카드를 못 보여 줄 때)면 기록하지 않는다 — '말씀을 연 날'로 세지 않음.
 */
export function useTodayPick(category: string, date: string, record = true): TodayPick | null {
  const history = useLive(() => db.shown.toArray(), [])
  const hidden = useHidden()
  const salt = useMemo(() => getDeviceSalt(), [])

  // 이 카테고리에서 오늘 마지막으로 넘긴 횟수부터 이어서 보여 준다 (새로고침해도 같은 카드)
  const reroll = useMemo(() => {
    const mine = history?.filter((h) => h.date === date && h.category === category) ?? []
    return mine.length ? Math.max(...mine.map((h) => h.reroll)) : 0
  }, [history, date, category])

  // 오늘 이미 보여 준 기록이 있으면 그대로 쓴다 — 하루 중 앱이 갱신돼 카드가 늘어도 오늘 카드는 바뀌지 않게.
  // 단, 사용자가 숨긴 카드·적용이면 기록을 버리고 다시 고른다.
  const recorded = useMemo(() => {
    const h = history?.find((x) => x.date === date && x.category === category && x.reroll === reroll)
    const card = h && CARDS.find((c) => c.id === h.cardId)
    if (!card || !hidden || (card.applications.length > 0 && !card.applications[h.appIndex])) return null
    if (hidden.cards.has(card.id) || hidden.apps.has(`${card.id}#${h.appIndex}`)) return null
    return { card, appIndex: h.appIndex }
  }, [history, hidden, date, category, reroll])

  const ready = history !== undefined && hidden !== undefined
  const pick = useMemo(
    () => recorded ?? (ready ? pickCard({ cards: CARDS, category, date, salt, history, reroll, hidden }) : null),
    [recorded, ready, history, hidden, category, date, salt, reroll],
  )

  useEffect(() => {
    if (!pick || recorded || !record) return
    void db.shown.put({ date, category, reroll, cardId: pick.card.id, appIndex: pick.appIndex })
  }, [pick, recorded, record, date, category, reroll])

  const left = rerollsLeft(category, reroll)

  const next = useCallback(() => {
    if (!ready || left === 0) return
    const r = reroll + 1
    const p = pickCard({ cards: CARDS, category, date, salt, history, reroll: r, hidden })
    if (p) void db.shown.put({ date, category, reroll: r, cardId: p.card.id, appIndex: p.appIndex })
  }, [ready, left, reroll, category, date, salt, history, hidden])

  if (!ready) return null
  return { date, pick, reroll, left, next }
}
