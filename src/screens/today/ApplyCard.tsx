import { useEffect, useState } from 'react'
import type { Application } from '../../types/card'

type Status = 'none' | 'partial' | 'done'

const STATUS: { id: Status; label: string }[] = [
  { id: 'none', label: '못 했어요' },
  { id: 'partial', label: '조금 했어요' },
  { id: 'done', label: '했어요' },
]

interface Props {
  app: Application
  /** 남은 [다른 말씀] 횟수. null이면 제한 없음 */
  left: number | null
  onContext: () => void
  onNext: () => void
}

/**
 * 오늘의 적용 카드 (DESIGN.md 4장 ①-6)
 * 체크·실천 상태는 지금은 화면에서만 바뀐다 — 저장은 STEP 6.
 */
export default function ApplyCard({ app, left, onContext, onNext }: Props) {
  const [status, setStatus] = useState<Status | null>(null)
  useEffect(() => setStatus(null), [app])
  const done = status === 'done'

  return (
    <section className="relative mb-3.5 rounded-card bg-surface p-card shadow-card">
      <div className="mb-2 text-label font-bold tracking-[0.2px] text-ink-2">오늘의 적용</div>
      <p className="mb-3.5 text-lead font-medium">{app.lead}</p>

      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        onClick={() => setStatus(done ? null : 'done')}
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
            onClick={() => setStatus(s.id)}
            className={[
              'min-h-touch flex-1 rounded-[10px] text-[13px] font-semibold',
              status === s.id ? 'bg-green text-white' : 'bg-surface-2 text-ink-2',
            ].join(' ')}
          >
            {s.label}
          </button>
        ))}
      </div>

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
          다른 말씀{left !== null && ` (${left})`}
        </button>
      </div>
    </section>
  )
}
