import BibleMissingNotice from '../../components/BibleMissingNotice'
import { useBibleStatus } from '../../db/useBibleStatus'
import type { Route } from '../../lib/router'
import type { BibleVersion } from '../../types/bible'
import BookList from './BookList'
import ChapterList from './ChapterList'
import ChapterReader from './ChapterReader'

type BibleRoute = Extract<Route, { name: 'bible' }>

/** 하단 [성경] 탭: 책 목록 → 장 목록 → 본문 */
export default function BibleScreen({ route, onGoImport }: { route: BibleRoute; onGoImport: () => void }) {
  const status = useBibleStatus()
  if (status === null) return null

  const missing = (['krv', 'easy'] as BibleVersion[]).filter((v) => !status[v])
  if (missing.length === 2) return <BibleMissingNotice missing={missing} onGoImport={onGoImport} />

  if (route.b && route.c)
    return <ChapterReader b={route.b} c={route.c} hl={route.hl} fromToday={route.from === 'today'} />
  if (route.b) return <ChapterList b={route.b} />
  return <BookList />
}
