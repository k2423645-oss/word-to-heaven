// 앱에 포함되는 콘텐츠: 카테고리와 통과 카드 (본문 아님 — SPEC 7.1)
// content/cards/만 번들한다. drafts·rejected는 포함하지 않는다.
import categoriesJson from '../../content/categories.json'
import type { Card, Category, CategoryGroup } from '../types/card'
import { inCategory, poolFor, TODAY } from '../lib/selectCard'

const modules = import.meta.glob<Card>('../../content/cards/*.json', { eager: true, import: 'default' })

/** reviewed: true 카드만 (CLAUDE.md 규칙 4) */
export const CARDS: Card[] = poolFor(Object.values(modules), TODAY)

export const CATEGORIES = categoriesJson as Category[]
export const CATEGORY = new Map(CATEGORIES.map((c) => [c.id, c]))

export const GROUPS: { id: CategoryGroup; title: string }[] = [
  { id: 'emotion', title: '마음·감정' },
  { id: 'relation', title: '관계' },
  { id: 'faith', title: '신앙' },
  { id: 'life', title: '삶의 상황' },
]

/** 통과 카드가 하나라도 있는 카테고리인가 (없으면 '준비 중') */
export const hasCards = (categoryId: string) =>
  categoryId === TODAY ? CARDS.length > 0 : CARDS.some((c) => inCategory(c, categoryId))
