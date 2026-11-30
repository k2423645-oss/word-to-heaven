import { useEffect, type ReactNode } from 'react'

interface Props {
  title: string
  children: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

/** 확인 창 — 되돌릴 수 없는 작업 전에 */
export default function ConfirmDialog({ title, children, confirmLabel, onConfirm, onCancel }: Props) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onCancel])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center px-gutter" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="absolute inset-0 bg-black/35" onClick={onCancel} />
      <div className="relative w-full max-w-[400px] rounded-card bg-surface p-card shadow-card">
        <h2 id="confirm-title" className="mb-2 text-card-title font-extrabold">
          {title}
        </h2>
        <div className="mb-5 text-[16px] leading-[1.6] text-ink-2">{children}</div>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onCancel} className="h-btn-2 rounded-btn bg-surface-2 text-[16px] font-bold text-ink-2" autoFocus>
            취소
          </button>
          <button type="button" onClick={onConfirm} className="h-btn-2 rounded-btn bg-primary text-[16px] font-bold text-white">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
