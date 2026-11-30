export type TabId = 'today' | 'heart' | 'bible' | 'record' | 'me'

export interface NavItem {
  id: TabId
  label: string
  center?: boolean
}

/** 하단 내비 5칸 — SPEC 3.3, DESIGN.md 4장. 가운데(성경)는 솟은 원형 버튼. */
export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'today', label: '오늘' },
  { id: 'heart', label: '마음' },
  { id: 'bible', label: '성경', center: true },
  { id: 'record', label: '기록' },
  { id: 'me', label: '나' },
]
