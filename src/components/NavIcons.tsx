// 하단 내비 아이콘 — design/mockup.html의 직접 그린 SVG를 그대로 옮김.
// 안쪽 선(시계 바늘, 달력 줄)은 내비 배경색(--surface)으로 칠해 '뚫린' 모양을 낸다.
import type { SVGProps } from 'react'
import type { TabId } from './navItems'

type P = SVGProps<SVGSVGElement>
const cut = 'var(--surface)'

const Today = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 7v5l3 2" stroke={cut} strokeWidth="2" strokeLinecap="round" fill="none" />
  </svg>
)

const Heart = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <path d="M12 21s-7.5-4.6-9.5-9.2C1 8.4 3.2 4.5 7 4.5c2.1 0 3.5 1.1 5 2.8 1.5-1.7 2.9-2.8 5-2.8 3.8 0 6 3.9 4.5 7.3C19.5 16.4 12 21 12 21z" />
  </svg>
)

const Bible = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden {...p}>
    <path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z" />
    <path d="M12 6v13.5" />
  </svg>
)

const Record = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <rect x="3" y="4" width="18" height="17" rx="3" />
    <path d="M3 9h18" stroke={cut} strokeWidth="2" />
    <rect x="7" y="2" width="2" height="4" rx="1" />
    <rect x="15" y="2" width="2" height="4" rx="1" />
  </svg>
)

const Me = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <circle cx="12" cy="8" r="4.5" />
    <path d="M3.5 21c.8-4.3 4.2-6.5 8.5-6.5s7.7 2.2 8.5 6.5z" />
  </svg>
)

export const NAV_ICONS: Record<TabId, (p: P) => React.JSX.Element> = {
  today: Today,
  heart: Heart,
  bible: Bible,
  record: Record,
  me: Me,
}
