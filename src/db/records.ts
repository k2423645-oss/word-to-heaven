// 기록 읽기·쓰기 (화면용 훅 + 저장 함수)
import { CARDS } from '../content/content'
import { currentStreak, hiddenKey, maxStreak, toHiddenSets, totalPractice, type HiddenSets, type PracticeStatus } from '../lib/records'
import { db } from './db'
import { useLive } from './useLive'

/** 실천 상태 저장. null이면 기록 삭제 */
export async function setPractice(date: string, cardId: string, appIndex: number, status: PracticeStatus | null) {
  if (status === null) await db.practice.delete([date, cardId, appIndex])
  else await db.practice.put({ date, cardId, appIndex, status, updatedAt: Date.now() })
}

export function usePractice(date: string, cardId?: string, appIndex?: number): PracticeStatus | null | undefined {
  return useLive(
    async () => (cardId === undefined || appIndex === undefined ? null : ((await db.practice.get([date, cardId, appIndex]))?.status ?? null)),
    [date, cardId, appIndex],
  )
}

/** 말씀을 연 날 = 오늘 화면에 카드를 보여 준 날 (SPEC 4.3) */
export function useOpenedDays(): Set<string> | undefined {
  return useLive(async () => new Set((await db.shown.orderBy('date').uniqueKeys()) as string[]), [])
}

export function useStats(today: string) {
  return useLive(async () => {
    const opened = new Set((await db.shown.orderBy('date').uniqueKeys()) as string[])
    const practices = await db.practice.toArray()
    return {
      opened,
      practices,
      streak: currentStreak(opened, today),
      best: maxStreak(opened),
      total: totalPractice(practices),
    }
  }, [today])
}

// ───────── 숨기기 ─────────

export const hideCard = (cardId: string) => db.hidden.put({ key: hiddenKey(cardId), cardId, hiddenAt: Date.now() })
export const hideApp = (cardId: string, appIndex: number) =>
  db.hidden.put({ key: hiddenKey(cardId, appIndex), cardId, appIndex, hiddenAt: Date.now() })
export const unhide = (key: string) => db.hidden.delete(key)

export function useHidden(): HiddenSets | undefined {
  return useLive(async () => toHiddenSets(await db.hidden.toArray()), [])
}

export function useHiddenList() {
  return useLive(async () => (await db.hidden.orderBy('key').toArray()).sort((a, b) => b.hiddenAt - a.hiddenAt), [])
}

export const cardById = (id: string) => CARDS.find((c) => c.id === id)
