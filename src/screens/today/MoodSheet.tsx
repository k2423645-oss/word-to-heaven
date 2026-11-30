import { useEffect } from 'react'
import { CATEGORIES, CATEGORY, GROUPS, hasCards } from '../../content/content'

interface Props {
  recent: string[]
  onPick: (id: string) => void
  onClose: () => void
}

function Chip({ id, recent, onPick }: { id: string; recent?: boolean; onPick: (id: string) => void }) {
  const c = CATEGORY.get(id)
  if (!c) return null
  const ready = hasCards(id)
  return (
    <button
      type="button"
      disabled={!ready}
      onClick={() => onPick(id)}
      className={[
        'rounded-pill px-3.5 py-2.5 text-[15px] font-semibold',
        !ready
          ? 'bg-bg text-ink-3'
          : recent
            ? 'bg-primary-soft text-primary-ink outline-[1.5px] outline-primary'
            : 'bg-bg text-ink-soft',
      ].join(' ')}
    >
      {c.label}
      {!ready && ' · 준비 중'}
    </button>
  )
}

/** '지금 내 마음은?' 바텀시트 (DESIGN.md 4장 ②) */
export default function MoodSheet({ recent, onPick, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const recentReady = recent.filter(hasCards)

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="mood-title">
      <div className="absolute inset-0 bg-black/35" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 mx-auto max-h-[88%] max-w-[560px] overflow-y-auto rounded-t-card bg-surface px-5 pt-3 pb-[calc(34px+env(safe-area-inset-bottom))]">
        <button type="button" onClick={onClose} aria-label="닫기" className="mx-auto mb-4 block h-5 w-16">
          <span className="mx-auto block h-[5px] w-10 rounded-[3px] bg-line-2" />
        </button>
        <h2 id="mood-title" className="mb-1 text-[22px] font-extrabold">
          지금 내 마음은?
        </h2>
        <p className="mb-[18px] text-[16px] text-ink-2">고르면 그 마음에 맞는 말씀과 적용을 보여 드려요</p>

        {recentReady.length > 0 && (
          <section className="mb-[18px]">
            <h3 className="mb-2.5 text-label font-extrabold text-primary-ink">최근</h3>
            <div className="flex flex-wrap gap-2">
              {recentReady.map((id) => (
                <Chip key={id} id={id} recent onPick={onPick} />
              ))}
            </div>
          </section>
        )}

        {GROUPS.map((g) => (
          <section key={g.id} className="mb-[18px]">
            <h3 className="mb-2.5 text-label font-extrabold text-primary-ink">{g.title}</h3>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.filter((c) => c.group === g.id).map((c) => (
                <Chip key={c.id} id={c.id} onPick={onPick} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
