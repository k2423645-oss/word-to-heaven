import { useCallback, useEffect, useMemo, useState } from 'react'
import BibleMissingNotice from '../components/BibleMissingNotice'
import { CATEGORIES, CATEGORY, hasCards } from '../content/content'
import { hideApp, hideCard, setPractice, usePractice, useStats } from '../db/records'
import { useBibleStatus } from '../db/useBibleStatus'
import { useTodayPick } from '../db/useTodayPick'
import { getRecentMoods, pushRecentMood } from '../lib/readingPrefs'
import { TODAY } from '../lib/selectCard'
import { useToday } from '../lib/useToday'
import { goBack, navigate } from '../lib/useRoute'
import type { BibleVersion } from '../types/bible'
import ApplyCard from './today/ApplyCard'
import CategoryTiles from './today/CategoryTiles'
import MoodSheet from './today/MoodSheet'
import TopBar from './today/TopBar'
import WeekBar from './today/WeekBar'
import WordCard from './today/WordCard'

interface Props {
  /** URL ?c= 카테고리 (없으면 오늘의 배움) */
  cat?: string
  sheetOpen: boolean
}

/** 오늘 — SPEC 3.1·3.2·4.3, DESIGN.md 4장 ①② */
export default function TodayScreen({ cat, sheetOpen }: Props) {
  const status = useBibleStatus()
  const today = useToday()
  const stats = useStats(today)
  const category = cat && CATEGORY.has(cat) && hasCards(cat) ? cat : TODAY
  const [recent, setRecent] = useState(getRecentMoods)

  // URL로 바로 들어온 마음도 '최근'에 넣는다
  useEffect(() => {
    if (category !== TODAY) setRecent(pushRecentMood(category))
  }, [category])

  // 타일: 오늘의 배움 + 최근 고른 마음 2개 (없으면 카드가 있는 마음으로 채움)
  const tileIds = useMemo(() => {
    const fill = CATEGORIES.filter((c) => c.id !== TODAY && hasCards(c.id)).map((c) => c.id)
    const moods = [...recent.filter(hasCards), ...fill.filter((id) => !recent.includes(id))].slice(0, 2)
    return [TODAY, ...moods]
  }, [recent])

  const missing = (['krv', 'easy'] as BibleVersion[]).filter((v) => status && !status[v])
  // 본문이 있어 카드를 실제로 보여 줄 때만 '말씀을 연 날'로 기록
  const todayPick = useTodayPick(category, today, status !== null && missing.length < 2)
  const pick = todayPick?.pick
  const practice = usePractice(today, pick?.card.id, pick?.appIndex)

  const select = (id: string) => navigate({ name: 'today', ...(id === TODAY ? {} : { cat: id }) }, { replace: true })
  const closeSheet = useCallback(() => goBack({ name: 'today', cat }), [cat])

  const meta = CATEGORY.get(category)!
  const streak = stats?.streak ?? 0

  return (
    <div>
      <TopBar streak={streak} />
      <CategoryTiles
        ids={tileIds}
        active={category}
        sheetOpen={sheetOpen}
        onSelect={select}
        onOpenSheet={() => navigate({ name: 'heart', cat })}
      />

      <h1 className="mx-1 mt-1.5 mb-[18px] text-title font-extrabold">{meta.headline}</h1>
      <WeekBar today={today} opened={stats?.opened} streak={streak} />

      {status !== null && missing.length === 2 ? (
        <BibleMissingNotice missing={missing} onGoImport={() => navigate({ name: 'me' })} />
      ) : todayPick && !pick ? (
        <div className="rounded-card bg-surface p-card text-ink-2 shadow-card">
          이 카테고리에 보여 드릴 말씀이 없습니다. 숨긴 카드는 [나] 탭에서 되돌릴 수 있어요.
        </div>
      ) : (
        pick &&
        todayPick && (
          // md 이상: 말씀 | 적용 2단
          <div className="md:grid md:grid-cols-2 md:items-start md:gap-3.5">
            <WordCard card={pick.card} chipLabel={meta.label} />
            <ApplyCard
              app={pick.card.applications[pick.appIndex]}
              status={practice ?? null}
              onStatus={(s) => void setPractice(today, pick.card.id, pick.appIndex, s)}
              left={todayPick.left}
              onNext={todayPick.next}
              onContext={() => {
                const { b, c, from, to } = pick.card.ref
                navigate({ name: 'bible', b, c, hl: { from, to }, from: 'today' })
              }}
              onHideCard={() => void hideCard(pick.card.id)}
              onHideApp={() => void hideApp(pick.card.id, pick.appIndex)}
            />
          </div>
        )
      )}

      {sheetOpen && (
        <MoodSheet
          recent={recent}
          onClose={closeSheet}
          onPick={(id) => {
            setRecent(pushRecentMood(id))
            select(id)
          }}
        />
      )}
    </div>
  )
}
