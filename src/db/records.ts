// 기록 읽기·쓰기 (화면용 훅 + 저장 함수)
import { CARDS } from '../content/content'
import { currentStreak, hiddenKey, maxStreak, toHiddenSets, type HiddenSets } from '../lib/records'
import { db } from './db'
import { useLive } from './useLive'

// 적용(실천) 화면은 잠시 빼 두었다 (2026-12-01 사용자 결정). 지난 실천 기록(db.practice)은 지우지 않고 백업에만 남긴다.

/** 말씀 읽음 체크 저장/해제 */
export async function setRead(date: string, cardId: string, read: boolean) {
  if (read) await db.reads.put({ date, cardId, readAt: Date.now() })
  else await db.reads.delete([date, cardId])
}

export function useRead(date: string, cardId?: string): boolean | undefined {
  return useLive(async () => (cardId === undefined ? false : !!(await db.reads.get([date, cardId]))), [date, cardId])
}

/** 말씀을 연 날 = 오늘 화면에 카드를 보여 준 날 (SPEC 4.3) */
export function useOpenedDays(): Set<string> | undefined {
  return useLive(async () => new Set((await db.shown.orderBy('date').uniqueKeys()) as string[]), [])
}

export function useStats(today: string) {
  return useLive(async () => {
    const opened = new Set((await db.shown.orderBy('date').uniqueKeys()) as string[])
    const reads = await db.reads.toArray()
    return {
      opened,
      reads,
      readDays: new Set(reads.map((r) => r.date)),
      streak: currentStreak(opened, today),
      best: maxStreak(opened),
      /** 누적 읽은 말씀 수 */
      total: reads.length,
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
