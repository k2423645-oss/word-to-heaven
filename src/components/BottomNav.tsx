import { NAV_ICONS } from './NavIcons'
import { NAV_ITEMS, type TabId } from './navItems'

interface Props {
  active: TabId
  onSelect: (id: TabId) => void
}

/**
 * 하단 내비 (DESIGN.md 4장 '하단 내비', mockup.html .nav)
 * - 높이 92px, 흰 배경, 위 테두리 1px
 * - 가운데 '성경': 92px 원, #F3EEE8 + 흰 6px 테두리, 위로 34px 솟음. 활성 시 --primary 배경 + 흰 아이콘
 * - 활성 탭: 검정 + 800 / 비활성: --ink-3
 */
export default function BottomNav({ active, onSelect }: Props) {
  return (
    <nav
      aria-label="주 메뉴"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex h-nav max-w-[560px] items-start justify-around pt-3">
        {NAV_ITEMS.map((item) => {
          const Icon = NAV_ICONS[item.id]
          const on = active === item.id

          if (item.center) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                aria-current={on ? 'page' : undefined}
                className={[
                  'relative -top-[34px] flex size-[92px] shrink-0 flex-col items-center justify-center gap-0.5',
                  'rounded-full border-[6px] border-surface text-[14px] leading-tight font-extrabold',
                  'shadow-[0_-2px_10px_rgba(0,0,0,.06)]',
                  on ? 'bg-primary text-white' : 'bg-nav-center text-primary-ink',
                ].join(' ')}
              >
                <Icon className="size-[30px]" />
                {item.label}
              </button>
            )
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-current={on ? 'page' : undefined}
              className={[
                'flex min-h-touch w-16 flex-col items-center gap-[5px] text-[12px] leading-tight',
                on ? 'font-extrabold text-ink' : 'font-semibold text-ink-3',
              ].join(' ')}
            >
              <Icon className="size-[26px]" />
              {item.label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
