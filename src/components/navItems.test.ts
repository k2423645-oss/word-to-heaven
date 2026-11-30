import { describe, expect, it } from 'vitest'
import { NAV_ITEMS } from './navItems'

describe('NAV_ITEMS', () => {
  it('5칸이 시안 순서대로 있다', () => {
    expect(NAV_ITEMS.map((i) => i.label)).toEqual(['오늘', '마음', '성경', '기록', '나'])
  })
  it('가운데 버튼은 성경 하나뿐이다', () => {
    const centers = NAV_ITEMS.filter((i) => i.center)
    expect(centers).toHaveLength(1)
    expect(centers[0].id).toBe('bible')
    expect(NAV_ITEMS.indexOf(centers[0])).toBe(2)
  })
})
