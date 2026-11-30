interface Props<T extends string> {
  options: readonly { id: T; label: string }[]
  value: T
  onChange: (v: T) => void
  label: string
  className?: string
}

/** 세그먼트 전환 (mockup .seg) — 높이 44px (DESIGN.md 터치 최소) */
export default function Segmented<T extends string>({ options, value, onChange, label, className = '' }: Props<T>) {
  return (
    <div className={`flex rounded-[12px] bg-surface-2 p-[3px] ${className}`} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={[
            'min-h-[38px] flex-1 rounded-[10px] text-[13px] font-semibold',
            value === o.id ? 'bg-surface text-ink shadow-[0_1px_4px_rgba(0,0,0,.08)]' : 'text-ink-2',
          ].join(' ')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
