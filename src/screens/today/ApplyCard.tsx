import { useEffect, useRef, useState } from 'react'
import type { PracticeStatus } from '../../lib/records'
import type { Application } from '../../types/card'

const STATUS: { id: PracticeStatus; label: string }[] = [
  { id: 'none', label: '못 했어요' },
  { id: 'partial', label: '조금 했어요' },
  { id: 'done', label: '했어요' },
]

interface Props {
  app: Application
  /** 저장된 실천 상태 (null = 기록 없음) */
  status: PracticeStatus | null
  onStatus: (s: PracticeStatus | null) => void
  /** 남은 [다른 말씀] 횟수. null이면 제한 없음 */
  left?: number | null
  onContext?: () => void
  onNext?: () => void
  onHideCard?: () => void
  onHideApp?: () => void
}

/** ⋯ 메뉴: 이 카드 숨기기 / 이 적용만 숨기기 (SPEC 8.5) */
function MoreMenu({ onHideCard, onHideApp }: { onHideCard: () => void; onHideApp: () => void }) {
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
          <div className="h-px bg-line" />
          <button role="menuitem" type="button" className={item} onClick={() => (setOpen(false), onHideApp())}>
            이 적용만 숨기기
          </button>
        </div>
      )}
    </div>
  )
}

/** 오늘의 적용 카드 (DESIGN.md 4장 ①-6). 실천 상태는 IndexedDB에 저장 */
export default function ApplyCard({ app, status, onStatus, left, onContext, onNext, onHideCard, onHideApp }: Props) {
  const done = status === 'done'

  return (
    <section className="relative mb-3.5 rounded-card bg-surface p-card shadow-card">
      {onHideCard && onHideApp && <MoreMenu onHideCard={onHideCard} onHideApp={onHideApp} />}
      <div className="mb-2 text-label font-bold tracking-[0.2px] text-ink-2">오늘의 적용</div>
      <p className="mb-3.5 text-lead font-medium">{app.lead}</p>

      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        onClick={() => onStatus(done ? null : 'done')}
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
        <span className={['text-[16px] leading-[1.45] font-bold', done ? 'text-green' : 'text-ink'].join(' ')}>
          {app.action}
        </span>
      </button>

      <div className="mt-2.5 flex gap-2" role="radiogroup" aria-label="오늘 실천">
        {STATUS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={status === s.id}
            onClick={() => onStatus(status === s.id ? null : s.id)}
            className={[
              'min-h-touch flex-1 rounded-[10px] text-[13px] font-semibold',
              status === s.id ? 'bg-green text-white' : 'bg-surface-2 text-ink-2',
            ].join(' ')}
          >
            {s.label}
          </button>
        ))}
      </div>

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
