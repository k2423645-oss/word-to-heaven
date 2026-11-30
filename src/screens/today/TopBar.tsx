import { navigate } from '../../lib/useRoute'

/** 로고 + 🌱 N일째 + 설정 (DESIGN.md 4장 ①-1) */
export default function TopBar({ streak }: { streak: number }) {
  return (
    <div className="mb-[18px] flex items-center justify-between">
      <div className="text-logo font-extrabold text-primary-ink">말씀에서 천국까지</div>
      <div className="flex items-center gap-2">
        <div className="inline-flex items-center gap-2 rounded-pill border border-line bg-surface px-[13px] py-2 text-[14px] leading-tight font-bold">
          <span aria-hidden>🌱</span>
          <span>{streak}일째</span>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'me' })}
          aria-label="설정"
          className="grid size-[46px] place-items-center rounded-full border border-line bg-surface"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--ink-soft)" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          </svg>
        </button>
      </div>
    </div>
  )
}
