import { useEffect, useRef, useState } from 'react'

interface Props {
  /** 읽음 체크 여부 (로딩 중 undefined) */
  read: boolean | undefined
  onRead: (read: boolean) => void
  /** 체크 문구 (기본: 오늘) */
  label?: string
  /** 남은 [다른 말씀] 횟수. null이면 제한 없음 */
  left?: number | null
  onContext?: () => void
  onNext?: () => void
  onHideCard?: () => void
}

/** ⋯ 메뉴: 이 카드 숨기기 (SPEC 8.5) */
function MoreMenu({ onHideCard }: { onHideCard: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  const item = 'block w-full px-4 py-3 text-left text-[16px] font-semibold text-ink min-h-touch'
  return (
    <div ref={ref} className="absolute top-2.5 right-2.5">
      <button
        type="button"
        aria-label="더 보기"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="grid size-touch place-items-center rounded-full text-ink-3"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="absolute top-11 right-0 z-20 w-52 overflow-hidden rounded-box border border-line bg-surface shadow-card">
          <button role="menuitem" type="button" className={item} onClick={() => (setOpen(false), onHideCard())}>
            이 카드 숨기기
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * 읽음 체크 카드 — 말씀을 읽었는지 체크하고, 앞뒤 문맥 보기·다른 말씀으로 이어진다.
 * (오늘의 적용 카드는 2026-12-01 사용자 결정으로 잠시 빼 둠. 카드 JSON의 applications는 그대로 둔다)
 */
export default function ReadCard({ read, onRead, label = '오늘 말씀을 읽었어요', left, onContext, onNext, onHideCard }: Props) {
  const done = read === true

  return (
    <section className="relative mb-3.5 rounded-card bg-surface p-card shadow-card">
      {onHideCard && <MoreMenu onHideCard={onHideCard} />}
      <div className="mb-3 text-label font-bold tracking-[0.2px] text-ink-2">읽기 체크</div>

      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        disabled={read === undefined}
        onClick={() => onRead(!done)}
        className="flex w-full items-center gap-3.5 rounded-btn bg-green-soft p-4 text-left"
      >
        <span
          className={[
            'grid size-[30px] flex-none place-items-center rounded-full border-2',
            done ? 'border-green bg-green' : 'border-green-line bg-surface',
          ].join(' ')}
          aria-hidden
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12l5 5L19 7" />
          </svg>
        </span>
        <span className={['text-read leading-[1.45] font-bold', done ? 'text-green' : 'text-ink'].join(' ')}>{label}</span>
      </button>

      {onContext && onNext && (
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onContext}
            className="h-btn-2 rounded-btn bg-primary-soft text-[15px] font-bold text-primary-ink"
          >
            앞뒤 문맥 보기
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={left === 0}
            className="h-btn-2 rounded-btn bg-primary-soft text-[15px] font-bold text-primary-ink disabled:opacity-40"
          >
            다른 말씀{left !== null && left !== undefined && ` (${left})`}
          </button>
        </div>
      )}
    </section>
  )
}
