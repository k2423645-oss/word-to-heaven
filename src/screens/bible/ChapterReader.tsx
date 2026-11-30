import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { db } from '../../db/db'
import { getChapter, getChapters } from '../../db/bibleQueries'
import { useBooks } from '../../db/useBooks'
import { alignChapter, blockLabel, overlaps, type VerseBlock } from '../../lib/alignChapter'
import { getReadMode, setLastChapter, setReadMode, type ReadMode } from '../../lib/readingPrefs'
import { formatRange, type VerseRange } from '../../lib/router'
import { goBack, navigate } from '../../lib/useRoute'
import type { BibleVerse } from '../../types/bible'

interface Props {
  b: number
  c: number
  hl?: VerseRange
  fromToday?: boolean
}

const MODE_LABEL: Record<ReadMode, string> = {
  both: '개역개정 | 쉬운성경',
  krv: '개역개정',
  easy: '쉬운성경',
}

function Num({ children }: { children: string }) {
  return <span className="mr-1.5 text-[13px] font-extrabold text-primary-ink">{children}</span>
}

const label = (x: BibleVerse) => blockLabel({ from: x.v, to: x.ve ?? x.v })

/** 한 번역의 본문 (블록 안 절들) */
function VerseText({ verses, showNum, className }: { verses: BibleVerse[]; showNum: boolean; className: string }) {
  return (
    <div className={className}>
      {verses.map((x, i) => (
        <span key={x.v}>
          {i > 0 && ' '}
          {showNum && <Num>{label(x)}</Num>}
          {x.t === '' ? <span className="text-ink-3">(이 절은 원본 파일에 내용이 없습니다)</span> : x.t}
        </span>
      ))}
    </div>
  )
}

function Missing({ name }: { name: string }) {
  return <span className="text-[16px] leading-[1.7] text-ink-3">({name}에는 이 절 번호가 없습니다)</span>
}

/** 성경 읽기 — DESIGN.md 4장 ③, mockup.html 세 번째 화면 */
export default function ChapterReader({ b, c, hl, fromToday }: Props) {
  const books = useBooks()
  const [blocks, setBlocks] = useState<VerseBlock[] | null>(null)
  const [mode, setMode] = useState<ReadMode>(getReadMode)
  const firstHl = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let alive = true
    setBlocks(null)
    getChapter(db, b, c).then(({ krv, easy }) => {
      if (alive) setBlocks(alignChapter(krv, easy))
    })
    return () => {
      alive = false
    }
  }, [b, c])

  useEffect(() => {
    if (blocks?.length) setLastChapter(b, c)
  }, [blocks, b, c])

  // 강조 구절이 있으면 그 위치로, 없으면 맨 위로
  useLayoutEffect(() => {
    if (!blocks) return
    if (firstHl.current) firstHl.current.scrollIntoView({ block: 'center' })
    else window.scrollTo(0, 0)
  }, [blocks, hl?.from, hl?.to])

  const book = books?.find((x) => x.b === b)
  const title = `${book?.name ?? ''} ${c}장`

  function changeMode(m: ReadMode) {
    setMode(m)
    setReadMode(m)
  }

  async function goChapter(dir: -1 | 1) {
    const chapters = await getChapters(db, b)
    const idx = chapters.indexOf(c) + dir
    if (idx >= 0 && idx < chapters.length) return navigate({ name: 'bible', b, c: chapters[idx] })
    const nb = b + dir
    if (nb < 1 || nb > 66) return
    const nc = await getChapters(db, nb)
    if (nc.length) navigate({ name: 'bible', b: nb, c: dir === 1 ? nc[0] : nc[nc.length - 1] })
  }

  // 단일 번역 보기에서는 그 번역에 없는 블록(예: 개역개정 행 24:7)을 숨긴다
  const visible = blocks?.filter((bl) => mode === 'both' || bl[mode].length > 0) ?? []
  const firstHlFrom = visible.find((bl) => overlaps(bl, hl))?.from

  return (
    <div>
      {/* 상단 고정: 장 제목 + 번역 선택 */}
      <div className="sticky top-0 z-10 -mx-gutter -mt-gutter mb-2.5 bg-bg px-gutter pt-gutter pb-3.5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate({ name: 'bible', b })}
            aria-label={`${title}, 장 목록 보기`}
            className="min-h-touch text-left text-title font-extrabold"
          >
            {title}
          </button>
          <label className="relative inline-flex min-h-touch shrink-0 items-center">
            <span className="rounded-pill border border-line bg-surface px-3 py-[7px] text-[13px] leading-none font-bold">
              {MODE_LABEL[mode]} ▾
            </span>
            <select
              value={mode}
              onChange={(e) => changeMode(e.target.value as ReadMode)}
              aria-label="번역 선택"
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              <option value="both">개역개정 | 쉬운성경 (대조)</option>
              <option value="krv">개역개정만</option>
              <option value="easy">쉬운성경만</option>
            </select>
          </label>
        </div>
      </div>

      {fromToday && hl && (
        <button
          type="button"
          onClick={() => goBack({ name: 'today' })}
          className="mb-3 flex min-h-touch w-full items-center gap-2 rounded-box bg-primary-soft px-3.5 py-2.5 text-label font-bold text-primary-ink"
        >
          ← 오늘의 말씀으로 돌아가기 · {formatRange(hl)}절
        </button>
      )}

      {blocks !== null && blocks.length === 0 && (
        <div className="rounded-btn bg-surface px-[18px] py-4 text-ink-2">이 장의 본문을 찾을 수 없습니다.</div>
      )}

      {visible.map((bl) => {
        const isHl = overlaps(bl, hl)
        // 소제목: 보고 있는 번역 기준 (대조 모드는 개역개정, 개역개정이 없는 블록은 쉬운성경)
        const headSide = mode === 'easy' || bl.krv.length === 0 ? bl.easy : bl.krv
        const headings = headSide.map((x) => x.h).filter((h): h is string => !!h)

        return (
          <div key={bl.from}>
            {headings.map((h) => (
              <h3 key={h} className="mt-2.5 mb-3.5 text-center text-[15px] font-bold text-primary-ink">
                {h}
              </h3>
            ))}
            <div
              ref={bl.from === firstHlFrom ? firstHl : undefined}
              data-verse={blockLabel(bl)}
              className={[
                'mb-2.5 rounded-btn px-[18px] py-4',
                isHl ? 'bg-highlight outline-2 outline-highlight-line' : 'bg-surface',
              ].join(' ')}
            >
              {mode === 'both' ? (
                <div className="md:grid md:grid-cols-2 md:gap-6">
                  {bl.krv.length ? (
                    <VerseText verses={bl.krv} showNum className="text-verse text-ink" />
                  ) : (
                    <div className="text-verse">
                      <Num>{blockLabel(bl)}</Num>
                      <Missing name="개역개정" />
                    </div>
                  )}
                  <div className="mt-1.5 pl-0.5 md:mt-0 md:pl-0">
                    {bl.easy.length ? (
                      <>
                        {/* 모바일: 쉬운성경 절 번호는 묶음이 갈릴 때만 (시안과 같음) / PC 2단: 항상 */}
                        <VerseText
                          verses={bl.easy}
                          showNum={bl.easy.length > 1 || bl.krv.length === 0}
                          className="text-verse-sm text-easy md:hidden"
                        />
                        <VerseText verses={bl.easy} showNum className="hidden text-verse-sm text-easy md:block" />
                      </>
                    ) : (
                      <Missing name="쉬운성경" />
                    )}
                  </div>
                </div>
              ) : (
                <VerseText verses={bl[mode]} showNum className="text-verse text-ink" />
              )}
            </div>
          </div>
        )
      })}

      {blocks && blocks.length > 0 && (
        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={() => void goChapter(-1)}
            disabled={b === 1 && c === 1}
            className="h-btn-2 flex-1 rounded-btn bg-primary-soft text-[15px] font-bold text-primary-ink disabled:opacity-40"
          >
            ‹ 이전 장
          </button>
          <button
            type="button"
            onClick={() => void goChapter(1)}
            className="h-btn-2 flex-1 rounded-btn bg-primary-soft text-[15px] font-bold text-primary-ink"
          >
            다음 장 ›
          </button>
        </div>
      )}
    </div>
  )
}
