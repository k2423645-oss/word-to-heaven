import { useEffect, useState } from 'react'
import { db } from '../../db/db'
import { getChapter } from '../../db/bibleQueries'
import { useBooks } from '../../db/useBooks'
import { alignChapter, blockLabel, type VerseBlock } from '../../lib/alignChapter'
import { getReadMode, setReadMode, type ReadMode } from '../../lib/readingPrefs'
import type { Card } from '../../types/card'

const SEG: { id: ReadMode; label: string }[] = [
  { id: 'both', label: '대조' },
  { id: 'krv', label: '개역개정' },
  { id: 'easy', label: '쉬운성경' },
]

const join = (vs: { t: string }[]) => vs.map((x) => x.t).join(' ')

/** 말씀 카드: 출처 + 카테고리 칩 → 번역 전환 → 절 목록 → 해석 (DESIGN.md 4장 ①-5) */
export default function WordCard({ card, chipLabel }: { card: Card; chipLabel: string }) {
  const books = useBooks()
  const [blocks, setBlocks] = useState<VerseBlock[] | null>(null)
  const [mode, setMode] = useState<ReadMode>(getReadMode)
  const { b, c, from, to } = card.ref

  useEffect(() => {
    let alive = true
    setBlocks(null)
    // 본문은 DB에서 절 단위 그대로 (SPEC P7)
    getChapter(db, b, c).then(({ krv, easy }) => {
      const inRange = <T extends { v: number; ve?: number }>(x: T) => x.v <= to && (x.ve ?? x.v) >= from
      if (alive) setBlocks(alignChapter(krv.filter(inRange), easy.filter(inRange)))
    })
    return () => {
      alive = false
    }
  }, [b, c, from, to])

  const bookName = books?.find((x) => x.b === b)?.name ?? ''
  const refText = `${bookName} ${c}:${from === to ? from : `${from}-${to}`}`

  function choose(m: ReadMode) {
    setMode(m)
    setReadMode(m)
  }

  return (
    <section className="mb-3.5 rounded-card bg-surface p-card shadow-card">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <h3 className="text-card-title leading-snug font-extrabold">{refText}</h3>
        <span className="shrink-0 rounded-[10px] bg-surface-2 px-[11px] py-1.5 text-[13px] leading-none font-semibold text-ink-2">
          {chipLabel}
        </span>
      </div>

      <div className="mb-4 flex rounded-[12px] bg-surface-2 p-[3px]" role="tablist" aria-label="번역 선택">
        {SEG.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={mode === s.id}
            onClick={() => choose(s.id)}
            className={[
              'min-h-[38px] flex-1 rounded-[10px] text-[13px] font-semibold',
              mode === s.id ? 'bg-surface text-ink shadow-[0_1px_4px_rgba(0,0,0,.08)]' : 'text-ink-2',
            ].join(' ')}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div>
        {blocks?.map((bl) => {
          const showK = mode !== 'easy' && bl.krv.length > 0
          const showE = mode !== 'krv' && bl.easy.length > 0
          if (!showK && !showE) return null
          return (
            <div key={bl.from} className="mb-3 flex gap-2.5">
              <div className="min-w-[18px] pt-1 text-[13px] font-extrabold text-primary-ink">{blockLabel(bl)}</div>
              <div>
                {showK && <div className="text-verse tracking-[-0.2px]">{join(bl.krv)}</div>}
                {showE && (
                  <div
                    className={
                      mode === 'easy' ? 'text-verse text-ink' : 'mt-1 text-verse-sm text-easy'
                    }
                  >
                    {join(bl.easy)}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="my-4 h-px bg-line" />
      <div className="mb-2 text-label font-bold tracking-[0.2px] text-ink-2">해석</div>
      <div className="rounded-box bg-bg px-4 py-3.5 text-[16px] leading-[1.65] text-ink-soft">{card.summary}</div>
    </section>
  )
}
