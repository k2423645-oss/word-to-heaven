import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORY } from '../content/content'
import { db } from '../db/db'
import { cardById, setRead, useStats } from '../db/records'
import { useBooks } from '../db/useBooks'
import { useLive } from '../db/useLive'
import { dayMark, monthGrid, type DayMark, type ReadEntry } from '../lib/records'
import type { ShownEntry } from '../lib/selectCard'
import { useToday } from '../lib/useToday'
import type { Card } from '../types/card'
import ReadCard from './today/ReadCard'
import WordCard from './today/WordCard'

const W = ['월', '화', '수', '목', '금', '토', '일']

const MARK_CLASS: Record<DayMark, string> = {
  read: 'border-green bg-green',
  open: 'border-primary bg-primary-soft',
  none: 'border-line-2 bg-surface',
}
const MARK_LABEL: Record<DayMark, string> = { read: '읽었어요', open: '열기만', none: '기록 없음' }

interface DayItem {
  cardId: string
  category: string
  read: boolean
}

/** 그날 본 카드 목록 (읽음 체크한 것 먼저, 같은 카드는 한 번만) */
function itemsOf(date: string, shown: readonly ShownEntry[], reads: readonly ReadEntry[]): DayItem[] {
  const map = new Map<string, DayItem>()
  for (const r of reads.filter((x) => x.date === date)) map.set(r.cardId, { cardId: r.cardId, category: 'today', read: true })
  for (const s of shown.filter((x) => x.date === date).sort((a, b) => a.reroll - b.reroll)) {
    const prev = map.get(s.cardId)
    if (prev) prev.category = prev.category === 'today' ? s.category : prev.category
    else map.set(s.cardId, { cardId: s.cardId, category: s.category, read: false })
  }
  return [...map.values()].sort((a, b) => Number(b.read) - Number(a.read))
}

const md = (date: string) => ({ m: Number(date.slice(5, 7)), d: Number(date.slice(8, 10)) })

/** [기록] — SPEC 3.3·4.3, DESIGN.md 4장 ④ */
export default function RecordScreen() {
  const today = useToday()
  const stats = useStats(today)
  const shown = useLive(() => db.shown.toArray(), [])
  const books = useBooks()

  const [ym, setYm] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) }))
  const [selected, setSelected] = useState<string | null>(null)
  const detailRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (selected) detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [selected])

  const refText = (card: Card) => {
    const { b, c, from, to } = card.ref
    return `${books?.find((x) => x.b === b)?.name ?? ''} ${c}:${from === to ? from : `${from}-${to}`}`
  }

  // 지난 말씀: 연 날·읽은 날 최신순 30일
  const past = useMemo(() => {
    if (!stats || !shown) return []
    const dates = [...new Set([...stats.opened, ...stats.readDays])].sort().reverse().slice(0, 30)
    return dates.map((date) => ({ date, main: itemsOf(date, shown, stats.reads)[0] }))
  }, [stats, shown])

  if (!stats || !shown) return null
  const grid = monthGrid(ym.y, ym.m)
  const moveMonth = (n: number) =>
    setYm(({ y, m }) => {
      const t = new Date(Date.UTC(y, m - 1 + n, 1))
      return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1 }
    })
  const selectedItems = selected ? itemsOf(selected, shown, stats.reads) : []

  return (
    <div>
      {/* 프로필 */}
      <div className="mx-1 mt-2 mb-[22px] flex items-center gap-4">
        <div className="grid size-16 place-items-center rounded-full bg-primary-soft text-[28px]" aria-hidden>
          🌿
        </div>
        <h1 className="text-[24px] font-extrabold">나의 걸음</h1>
      </div>

      {/* 통계 3칸 */}
      <div className="mb-3.5 grid grid-cols-3 rounded-card bg-surface px-2 py-5 text-center shadow-card">
        <div>
          <b className="mb-1 block text-[26px] leading-tight font-extrabold text-green">🌱 {stats.streak}</b>
          <span className="text-[13px] text-ink-2">연속일</span>
        </div>
        <div>
          <b className="mb-1 block text-[26px] leading-tight font-extrabold">{stats.best}</b>
          <span className="text-[13px] text-ink-2">최대 연속</span>
        </div>
        <div>
          <b className="mb-1 block text-[26px] leading-tight font-extrabold">{stats.total}</b>
          <span className="text-[13px] text-ink-2">읽은 말씀</span>
        </div>
      </div>

      <div className="md:grid md:grid-cols-2 md:items-start md:gap-3.5">
        {/* 월 달력 */}
        <section className="mb-3.5 rounded-card bg-surface p-card shadow-card">
          <div className="mb-3.5 flex items-center justify-between">
            <button type="button" aria-label="이전 달" onClick={() => moveMonth(-1)} className="grid size-touch place-items-center text-[20px] text-ink-2">
              ‹
            </button>
            <b className="text-[18px] font-extrabold">
              {ym.y}년 {ym.m}월
            </b>
            <button type="button" aria-label="다음 달" onClick={() => moveMonth(1)} className="grid size-touch place-items-center text-[20px] text-ink-2">
              ›
            </button>
          </div>
          <div className="grid grid-cols-7 gap-y-2.5 text-center">
            {W.map((w) => (
              <div key={w} className="text-[12px] font-semibold text-ink-2">
                {w}
              </div>
            ))}
            {Array.from({ length: grid.blanks }, (_, i) => (
              <div key={`b${i}`} />
            ))}
            {grid.days.map((date) => {
              const mark = dayMark(date, stats.opened, stats.readDays)
              const isToday = date === today
              const isSel = date === selected
              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelected(isSel ? null : date)}
                  aria-label={`${md(date).m}월 ${md(date).d}일 ${MARK_LABEL[mark]}`}
                  aria-pressed={isSel}
                  className="flex flex-col items-center gap-1 text-[12px] text-ink-2"
                >
                  <i
                    className={[
                      'block size-[30px] rounded-full border-[1.5px]',
                      MARK_CLASS[mark],
                      isSel ? 'outline-2 outline-offset-2 outline-primary-ink' : '',
                    ].join(' ')}
                  />
                  <span className={isToday ? 'font-extrabold text-ink' : ''}>{md(date).d}</span>
                </button>
              )
            })}
          </div>
          <div className="mt-4 flex justify-center gap-3.5 text-[12px] text-ink-2">
            {(['read', 'open'] as const).map((m) => (
              <span key={m} className="flex items-center gap-[5px]">
                <i className={`inline-block size-3 rounded-full border ${MARK_CLASS[m]}`} />
                {MARK_LABEL[m]}
              </span>
            ))}
          </div>
        </section>

        <div>
          {/* 날짜를 누르면: 그날 말씀 다시 보기 */}
          {selected && (
            <div ref={detailRef} className="scroll-mt-4">
              <div className="mx-1 mb-2.5 flex items-center justify-between">
                <h2 className="text-card-title font-extrabold">
                  {md(selected).m}월 {md(selected).d}일
                </h2>
                <button type="button" onClick={() => setSelected(null)} className="min-h-touch px-2 text-[15px] font-semibold text-ink-2">
                  닫기
                </button>
              </div>
              {selectedItems.length === 0 && (
                <div className="mb-3.5 rounded-card bg-surface p-card text-[16px] text-ink-2 shadow-card">이날은 기록이 없습니다.</div>
              )}
              {selectedItems.map((it) => {
                const card = cardById(it.cardId)
                if (!card)
                  return (
                    <div key={it.cardId} className="mb-3.5 rounded-card bg-surface p-card text-[16px] text-ink-2 shadow-card">
                      이 카드는 지금 앱에 없습니다 ({it.cardId}).
                    </div>
                  )
                return (
                  <div key={it.cardId}>
                    <WordCard card={card} chipLabel={CATEGORY.get(it.category)?.label ?? ''} />
                    <ReadCard read={it.read} label="이날 말씀을 읽었어요" onRead={(r) => void setRead(selected, it.cardId, r)} />
                  </div>
                )
              })}
            </div>
          )}

          {/* 지난 말씀 */}
          <section className="mb-3.5 rounded-card bg-surface p-card shadow-card">
            <div className="mb-2 text-label font-bold tracking-[0.2px] text-ink-2">지난 말씀</div>
            {past.length === 0 && <p className="text-[16px] text-ink-2">아직 기록이 없습니다. 오늘의 말씀을 열어 보세요.</p>}
            <ul>
              {past.map(({ date, main }) => {
                const card = main && cardById(main.cardId)
                return (
                  <li key={date}>
                    <button
                      type="button"
                      onClick={() => {
                        setYm({ y: Number(date.slice(0, 4)), m: md(date).m })
                        setSelected(date)
                      }}
                      className="flex min-h-touch w-full items-center gap-3 py-1.5 text-left"
                    >
                      <div className="w-[38px] shrink-0 text-center text-[12px] font-bold text-ink-2">
                        {md(date).m}월<b className="block text-[20px] text-ink">{md(date).d}</b>
                      </div>
                      <div className="min-w-0">
                        <b className="mb-0.5 block text-[15px]">{card ? refText(card) : '—'}</b>
                        <span className="block truncate text-[13px] text-ink-2">
                          {card ? `${main.read ? '✓ ' : ''}${card.summary}` : ''}
                        </span>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
