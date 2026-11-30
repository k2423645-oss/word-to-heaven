// 카드 검증 규칙 — SPEC 5.2·8.5, CONTENT_GUIDE.md 6·7장
// 순수 함수만 둔다 (파일 읽기는 validate-cards.ts). 테스트: rules.test.ts

import { METRIC_TYPES, type Application, type Card } from '../../src/types/card.ts'

export const MAX_VERSES = 5
export const MAX_SUMMARY = 80
export const MIN_APPS = 3
export const MAX_APPS = 5
export const SIMILARITY_LIMIT = 0.8
export const MAX_SHARED_CATEGORIES = 3

/**
 * 공용 카테고리 태그: 카드 categories 중 어떤 applications[].categories에도 붙지 않은 것.
 * (전용 적용이 있는 카테고리는 다른 카테고리 작업에서 덧붙인 것이라 개수 제한에서 뺀다)
 */
export function sharedCategories(card: Pick<Card, 'categories' | 'applications'>): string[] {
  const dedicated = new Set<string>()
  if (Array.isArray(card.applications))
    for (const a of card.applications) if (Array.isArray(a?.categories)) a.categories.forEach((c) => dedicated.add(c))
  return card.categories.filter((c) => !dedicated.has(c))
}

/** 본문 DB에서 만든 장 색인: "b:c" → 그 장의 절 범위 목록 [v, ve] */
export type ChapterIndex = Map<string, Array<[number, number]>>

export interface RuleContext {
  categoryIds: Set<string>
  /** null이면 본문 참조 검사를 하지 않는다 (DB 파일 없음) */
  chapters: ChapterIndex | null
  /** 카드 범위의 개역개정 본문 (없으면 null) — '가르쳐 줍니다' 예외 판단용 */
  passageText: (ref: Card['ref']) => string | null
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const isPosInt = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 1
const len = (s: string) => [...s].length

// ───────── 금지 표현 (CONTENT_GUIDE 7장) ─────────

interface Banned {
  label: string
  re: RegExp
  /** 이 카테고리가 적용 대상일 때만 금지 (없으면 항상) */
  onlyIn?: string[]
}

export const SUMMARY_BANNED: Banned[] = [
  { label: '상징', re: /상징/ },
  { label: '의미합니다', re: /의미합니다/ },
  { label: '뜻합니다', re: /뜻합니다/ },
  // 줍니다·주셨습니다·주었습니다 등 활용형 포함. 본문에 '가르'가 있으면 예외 (아래에서 처리)
  { label: '가르쳐 줍니다', re: /가르쳐\s*(줍|주|줬)/ },
  { label: '영적', re: /영적/ },
  { label: '반드시 ~될 것', re: /반드시.*될\s*것/ },
  { label: '당신은', re: /당신은/ },
]

export const APPLICATION_BANNED: Banned[] = [
  { label: '헌금', re: /헌금/ },
  { label: '십일조', re: /십일조/ },
  { label: '전도 N명', re: /전도\s*\d+\s*명|\d+\s*명\S*\s*전도/ },
  { label: '금식', re: /금식/, onlyIn: ['sick', 'tired'] },
  { label: '병원+대신', re: /병원.*대신|대신.*병원/ },
  // '약'만으로는 '약속'·'약한' 등이 걸리므로 약을 끊는/중단하는 표현만 잡는다
  { label: '약+끊', re: /약을?\s*(끊|중단)|복용을?\s*(끊|중단)/ },
  { label: '참고 견디', re: /참고\s*견디/, onlyIn: ['family', 'hurt'] },
  { label: '믿음이 없', re: /믿음이\s*없/ },
  { label: '벌을 받', re: /벌을\s*받/ },
]

/** 적용이 실제로 노출되는 카테고리 */
export const appCategories = (card: Pick<Card, 'categories'>, app: Pick<Application, 'categories'>) =>
  app.categories?.length ? app.categories : card.categories

// ───────── 카드 한 장 검사 ─────────

/** 카드 한 장의 문제 목록. 비어 있으면 통과 */
export function checkCard(raw: unknown, ctx: RuleContext, fileId?: string): string[] {
  const errs: string[] = []
  if (!isObj(raw)) return ['JSON 최상위가 객체가 아닙니다']
  const card = raw as unknown as Card

  // id
  if (typeof card.id !== 'string' || !card.id) errs.push('id가 없습니다')
  else if (fileId && card.id !== fileId) errs.push(`id(${card.id})가 파일 이름(${fileId})과 다릅니다`)

  // ref
  const ref = card.ref as unknown
  if (!isObj(ref) || !isPosInt(ref.b) || ref.b > 66 || !isPosInt(ref.c) || !isPosInt(ref.from) || !isPosInt(ref.to)) {
    errs.push('ref(b, c, from, to)가 올바르지 않습니다')
  } else {
    errs.push(...checkRef(card.ref, ctx.chapters))
  }

  // categories
  if (!Array.isArray(card.categories) || card.categories.length === 0) {
    errs.push('categories가 비어 있습니다')
  } else {
    for (const c of card.categories) if (!ctx.categoryIds.has(c)) errs.push(`없는 카테고리: ${c}`)
    // 공용 태그 = 어떤 applications[].categories에도 붙지 않은 카드 태그 (CONTENT_GUIDE 5장)
    const shared = sharedCategories(card)
    if (shared.length > MAX_SHARED_CATEGORIES)
      errs.push(`공용 카테고리 ${shared.length}개 (최대 ${MAX_SHARED_CATEGORIES}개): ${shared.join(', ')}`)
  }

  // summary
  if (typeof card.summary !== 'string' || !card.summary.trim()) {
    errs.push('summary가 없습니다')
  } else {
    if (len(card.summary) > MAX_SUMMARY) errs.push(`summary ${len(card.summary)}자 (최대 ${MAX_SUMMARY}자)`)
    const passage = isObj(ref) ? ctx.passageText(card.ref) : null
    for (const b of SUMMARY_BANNED) {
      if (!b.re.test(card.summary)) continue
      if (b.label === '가르쳐 줍니다' && passage && /가르/.test(passage)) continue
      errs.push(`summary 금지 표현 "${b.label}"`)
    }
  }

  // applications
  if (!Array.isArray(card.applications)) {
    errs.push('applications가 없습니다')
  } else {
    const n = card.applications.length
    // 0개 = 말씀·해석만 있는 카드 (적용 화면은 2026-12-01부터 잠시 뺌). 적용을 쓰면 3~5개
    if (n !== 0 && (n < MIN_APPS || n > MAX_APPS)) errs.push(`applications ${n}개 (0개 또는 ${MIN_APPS}~${MAX_APPS}개)`)
    card.applications.forEach((app, i) => errs.push(...checkApplication(app, i, card, ctx)))
  }

  if (typeof card.reviewed !== 'boolean') errs.push('reviewed가 true/false가 아닙니다')
  return errs
}

function checkRef(ref: Card['ref'], chapters: ChapterIndex | null): string[] {
  const errs: string[] = []
  const { b, c, from, to } = ref
  if (to < from) return [`ref 범위가 거꾸로입니다 (${from}-${to})`]
  const count = to - from + 1
  if (count > MAX_VERSES) errs.push(`본문 ${count}절 (최대 ${MAX_VERSES}절)`)
  if (!chapters) return errs

  const ranges = chapters.get(`${b}:${c}`)
  if (!ranges) return [...errs, `본문 DB에 없는 장: ${b}:${c}`]
  const last = Math.max(...ranges.map((r) => r[1]))
  if (to > last) {
    errs.push(`장 경계를 넘습니다: ${c}장은 ${last}절까지인데 ${from}-${to}절`)
    return errs
  }
  for (let v = from; v <= to; v++) {
    if (!ranges.some(([s, e]) => v >= s && v <= e)) errs.push(`본문 DB에 없는 절: ${b}:${c}:${v}`)
  }
  // 묶음 절(예: 18-19)의 일부만 잘라 쓰면 본문을 그대로 보여 줄 수 없다
  for (const [s, e] of ranges) {
    if (s === e) continue
    const overlap = s <= to && from <= e
    if (overlap && (s < from || e > to)) errs.push(`묶음 절 ${s}-${e}의 일부만 포함합니다`)
  }
  return errs
}

function checkApplication(raw: unknown, i: number, card: Card, ctx: RuleContext): string[] {
  const at = `applications[${i}]`
  if (!isObj(raw)) return [`${at}가 객체가 아닙니다`]
  const app = raw as unknown as Application
  const errs: string[] = []

  if (typeof app.lead !== 'string' || !app.lead.trim()) errs.push(`${at}.lead가 없습니다`)
  if (typeof app.action !== 'string' || !app.action.trim()) errs.push(`${at}.action이 없습니다`)

  const m = app.metric as unknown
  if (!isObj(m)) errs.push(`${at}.metric이 없습니다`)
  else if (!METRIC_TYPES.includes(m.type as never)) errs.push(`${at}.metric.type이 올바르지 않습니다 (${String(m.type)})`)
  else if ((m.type === 'count' || m.type === 'minutes') && typeof m.value !== 'number')
    errs.push(`${at}.metric.value가 없습니다 (${m.type}는 숫자 필수)`)

  if (app.categories !== undefined) {
    if (!Array.isArray(app.categories)) errs.push(`${at}.categories가 배열이 아닙니다`)
    else
      for (const c of app.categories) {
        if (!ctx.categoryIds.has(c)) errs.push(`${at}: 없는 카테고리 ${c}`)
        else if (Array.isArray(card.categories) && !card.categories.includes(c))
          errs.push(`${at}: 카드 categories에 없는 카테고리 ${c}`)
      }
  }

  const text = `${app.lead ?? ''}\n${app.action ?? ''}`
  const cats = Array.isArray(card.categories) ? appCategories(card, app) : []
  for (const b of APPLICATION_BANNED) {
    if (b.onlyIn && !b.onlyIn.some((c) => cats.includes(c))) continue
    if (b.re.test(text)) errs.push(`${at} 금지 표현 "${b.label}"${b.onlyIn ? ` (${b.onlyIn.join('·')} 카테고리)` : ''}`)
  }
  return errs
}

// ───────── 카드 사이 검사: 같은 카테고리 action 유사도 ─────────

const normalize = (s: string) => s.replace(/[\s.,·!?'"“”‘’()\-~]/g, '')

/** 정규화한 문자열의 레벤슈타인 유사도 (1 = 같음) */
export function similarity(a: string, b: string): number {
  const x = [...normalize(a)]
  const y = [...normalize(b)]
  if (!x.length && !y.length) return 1
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j)
  for (let i = 1; i <= x.length; i++) {
    const cur = [i]
    for (let j = 1; j <= y.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return 1 - prev[y.length] / Math.max(x.length, y.length)
}

export interface SimilarPair {
  category: string
  a: { id: string; index: number; action: string }
  b: { id: string; index: number; action: string }
  score: number
}

/**
 * 같은 카테고리 안에서 action이 거의 같은 쌍을 찾는다.
 * `focus`가 있으면 그 카드가 포함된 쌍만 돌려준다 (drafts를 cards와 함께 비교할 때).
 */
export function findSimilarActions(cards: Card[], focus?: Set<string>): SimilarPair[] {
  const byCat = new Map<string, Array<{ id: string; index: number; action: string }>>()
  for (const card of cards) {
    if (!Array.isArray(card.applications) || !Array.isArray(card.categories)) continue
    card.applications.forEach((app, index) => {
      if (typeof app?.action !== 'string') return
      for (const cat of appCategories(card, app)) {
        if (!byCat.has(cat)) byCat.set(cat, [])
        byCat.get(cat)!.push({ id: card.id, index, action: app.action })
      }
    })
  }
  const pairs: SimilarPair[] = []
  const seen = new Set<string>()
  for (const [category, list] of byCat) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const [a, b] = [list[i], list[j]]
        if (focus && !focus.has(a.id) && !focus.has(b.id)) continue
        const score = similarity(a.action, b.action)
        if (score < SIMILARITY_LIMIT) continue
        // 같은 두 적용이 여러 카테고리에서 겹치면 한 번만 보고
        const key = `${a.id}#${a.index}|${b.id}#${b.index}`
        if (seen.has(key)) continue
        seen.add(key)
        pairs.push({ category, a, b, score })
      }
    }
  }
  return pairs
}
