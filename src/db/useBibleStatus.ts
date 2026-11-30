import { useCallback, useEffect, useState } from 'react'
import { db } from './db'
import { getBibleStatus } from './importBible'
import type { BibleMeta, BibleVersion } from '../types/bible'

const EVENT = 'bible-changed'

/** 본문 적재 상태가 바뀌었음을 화면에 알린다. */
export const notifyBibleChanged = () => window.dispatchEvent(new Event(EVENT))

export type BibleStatus = Partial<Record<BibleVersion, BibleMeta>>

/** 번역별 적재 상태. 로딩 중에는 null. */
export function useBibleStatus(): BibleStatus | null {
  const [status, setStatus] = useState<BibleStatus | null>(null)
  const load = useCallback(() => {
    getBibleStatus(db).then(setStatus, () => setStatus({}))
  }, [])

  useEffect(() => {
    load()
    window.addEventListener(EVENT, load)
    return () => window.removeEventListener(EVENT, load)
  }, [load])

  return status
}
