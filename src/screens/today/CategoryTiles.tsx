import { CATEGORY } from '../../content/content'

interface Props {
  /** 타일에 보일 카테고리 id 3개: today + 최근 마음 2개 */
  ids: string[]
  active: string
  sheetOpen: boolean
  onSelect: (id: string) => void
  onOpenSheet: () => void
}

function Tile({ emoji, label, on, onClick }: { emoji: string; label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className="flex w-[76px] flex-col items-center gap-2"
    >
      <span
        className={[
          'grid size-16 place-items-center rounded-[22px] text-[28px]',
          on ? 'bg-primary-soft outline-2 outline-primary' : 'bg-tile',
        ].join(' ')}
        aria-hidden
      >
        {emoji}
      </span>
      <span className="text-[13px] leading-tight font-semibold whitespace-nowrap text-ink-soft">{label}</span>
    </button>
  )
}

/** 카테고리 타일 4개 (DESIGN.md 4장 ①-2) */
export default function CategoryTiles({ ids, active, sheetOpen, onSelect, onOpenSheet }: Props) {
  return (
    <div className="mb-[22px] flex justify-between md:justify-start md:gap-8">
      {ids.map((id) => {
        const c = CATEGORY.get(id)
        if (!c) return null
        return (
          <Tile key={id} emoji={c.emoji} label={c.short ?? c.label} on={!sheetOpen && active === id} onClick={() => onSelect(id)} />
        )
      })}
      <Tile emoji="💭" label="지금 내 마음" on={sheetOpen} onClick={onOpenSheet} />
    </div>
  )
}
