import { cardById, unhide, useHiddenList } from '../../db/records'
import { useBooks } from '../../db/useBooks'

/** 숨긴 카드·적용 목록과 되돌리기 (SPEC 3.3 '나', 8.5) */
export default function HiddenCards() {
  const list = useHiddenList()
  const books = useBooks()
  if (!list) return null

  return (
    <section className="mt-3.5 rounded-card bg-surface p-card shadow-card">
      <h2 className="mb-1 text-card-title font-extrabold">숨긴 카드</h2>
      <p className="mb-4 text-[16px] leading-[1.6] text-ink-2">
        숨긴 카드와 적용은 다시 나오지 않습니다. 되돌리면 다음 날부터 다시 나올 수 있어요.
      </p>
      {list.length === 0 ? (
        <p className="text-[16px] text-ink-3">숨긴 카드가 없습니다.</p>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((h) => {
            const card = cardById(h.cardId)
            const ref = card
              ? `${books?.find((x) => x.b === card.ref.b)?.name ?? ''} ${card.ref.c}:${card.ref.from === card.ref.to ? card.ref.from : `${card.ref.from}-${card.ref.to}`}`
              : h.cardId
            const what = h.appIndex === undefined ? '카드 전체' : (card?.applications[h.appIndex]?.action ?? `적용 ${h.appIndex + 1}`)
            return (
              <li key={h.key} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <b className="block text-[16px]">{ref}</b>
                  <span className="block text-[15px] leading-[1.5] text-ink-2">
                    {h.appIndex === undefined ? what : `적용: ${what}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void unhide(h.key)}
                  className="min-h-touch shrink-0 rounded-pill bg-primary-soft px-4 text-[15px] font-bold text-primary-ink"
                >
                  되돌리기
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
