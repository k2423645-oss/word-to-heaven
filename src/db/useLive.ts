import { liveQuery } from 'dexie'
import { useEffect, useState, type DependencyList } from 'react'

/** Dexie liveQuery 구독 — 관련 테이블이 바뀌면 다시 읽는다. 로딩 중 undefined */
export function useLive<T>(query: () => Promise<T>, deps: DependencyList = []): T | undefined {
  const [value, setValue] = useState<T>()
  useEffect(() => {
    const sub = liveQuery(query).subscribe({ next: setValue, error: (e) => console.warn('[db]', e) })
    return () => sub.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return value
}
