import { useEffect, useState } from 'react'
import { db } from '../../db/db'
import { getChapters } from '../../db/bibleQueries'
import { useBooks } from '../../db/useBooks'
import { getLastChapter } from '../../lib/readingPrefs'
import { navigate } from '../../lib/useRoute'

/** 성경 — 장 목록 */
export default function ChapterList({ b }: { b: number }) {
  const books = useBooks()
  const [chapters, setChapters] = useState<number[] | null>(null)
  useEffect(() => {
    setChapters(null)
    getChapters(db, b).then(setChapters)
  }, [b])

  const book = books?.find((x) => x.b === b)
  const last = getLastChapter()
  if (!books || !chapters) return null

  return (
    <div>
      <button
        type="button"
        onClick={() => navigate({ name: 'bible' })}
        className="-ml-1 mb-1 flex min-h-touch items-center gap-1 px-1 text-[15px] font-semibold text-ink-2"
      >
        <span aria-hidden>‹</span> 책 목록
      </button>
      <h1 className="mb-5 text-title font-extrabold">{book?.name ?? `${b}번째 책`}</h1>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
        {chapters.map((c) => {
          const isLast = last?.b === b && last.c === c
          return (
            <button
              key={c}
              type="button"
              onClick={() => navigate({ name: 'bible', b, c })}
              aria-label={`${c}장`}
              className={[
                'aspect-square min-h-touch rounded-box text-[17px] font-semibold',
                isLast ? 'bg-primary-soft text-primary-ink outline-[1.5px] outline-primary' : 'bg-surface text-ink',
              ].join(' ')}
            >
              {c}
            </button>
          )
        })}
      </div>
    </div>
  )
}
