import { useBooks } from '../../db/useBooks'
import { navigate } from '../../lib/useRoute'

const GROUPS = [
  { title: '구약', from: 1, to: 39 },
  { title: '신약', from: 40, to: 66 },
]

/** 성경 — 책 목록 */
export default function BookList() {
  const books = useBooks()
  if (!books) return null

  return (
    <div>
      <h1 className="mb-5 text-title font-extrabold">성경</h1>
      {GROUPS.map((g) => (
        <section key={g.title} className="mb-6">
          <h2 className="mb-2.5 text-label font-extrabold text-primary-ink">{g.title}</h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {books
              .filter((bk) => bk.b >= g.from && bk.b <= g.to)
              .map((bk) => (
                <button
                  key={bk.b}
                  type="button"
                  onClick={() => navigate({ name: 'bible', b: bk.b })}
                  className="min-h-touch rounded-box bg-surface px-2 py-3 text-[15px] leading-tight font-semibold text-ink"
                >
                  {bk.name}
                </button>
              ))}
          </div>
        </section>
      ))}
    </div>
  )
}
