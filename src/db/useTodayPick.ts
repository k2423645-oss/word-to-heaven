import { useCallback, useEffect, useMemo, useState } from 'react'
import { CARDS } from '../content/content'
import { getDeviceSalt } from '../lib/readingPrefs'
import { localDate, pickCard, rerollsLeft, type Pick, type ShownEntry } from '../lib/selectCard'
import { db } from './db'

export interface TodayPick {
  pick: Pick | null
  /** 그날 이 카테고리에서 [다른 말씀]을 누른 횟수 */
  reroll: number
  /** 남은 [다른 말씀] 횟수 (오늘의 배움만, 감정 탭은 null = 제한 없음) */
  left: number | null
  next: () => void
}

/** 오늘 이 카테고리에서 보여 줄 카드. 보여 준 기록은 db.shown에 남긴다. */
export function useTodayPick(category: string): TodayPick | null {
  const [history, setHistory] = useState<ShownEntry[] | null>(null)
  const date = useMemo(() => localDate(), [])
  const salt = useMemo(() => getDeviceSalt(), [])

  const load = useCallback(() => db.shown.toArray().then(setHistory), [])
  useEffect(() => {
    void load()
  }, [load])

  // 이 카테고리에서 오늘 마지막으로 넘긴 횟수부터 이어서 보여 준다 (새로고침해도 같은 카드)
  const reroll = useMemo(() => {
    if (!history) return 0
    const mine = history.filter((h) => h.date === date && h.category === category)
    return mine.length ? Math.max(...mine.map((h) => h.reroll)) : 0
  }, [history, date, category])

  // 오늘 이미 보여 준 기록이 있으면 그대로 쓴다 — 하루 중 앱이 갱신돼 카드가 늘어도 오늘 카드는 바뀌지 않게
  const recorded = useMemo(() => {
    const h = history?.find((x) => x.date === date && x.category === category && x.reroll === reroll)
    const card = h && CARDS.find((c) => c.id === h.cardId)
    return card && card.applications[h.appIndex] ? { card, appIndex: h.appIndex } : null
  }, [history, date, category, reroll])

  const pick = useMemo(
    () => recorded ?? (history ? pickCard({ cards: CARDS, category, date, salt, history, reroll }) : null),
    [recorded, history, category, date, salt, reroll],
  )

  useEffect(() => {
    if (!pick || recorded) return
    void db.shown.put({ date, category, reroll, cardId: pick.card.id, appIndex: pick.appIndex })
  }, [pick, recorded, date, category, reroll])

  const left = rerollsLeft(category, reroll)

  const next = useCallback(() => {
    if (!history || left === 0) return
    const r = reroll + 1
    const p = pickCard({ cards: CARDS, category, date, salt, history, reroll: r })
    if (!p) return
    void db.shown.put({ date, category, reroll: r, cardId: p.card.id, appIndex: p.appIndex }).then(load)
  }, [history, left, reroll, category, date, salt, load])

  if (!history) return null
  return { pick, reroll, left, next }
}
