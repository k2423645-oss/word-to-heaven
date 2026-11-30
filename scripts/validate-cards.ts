// 카드 검증: npm run validate
// - content/cards/  : 문제가 하나라도 있으면 실패 (종료 코드 1). reviewed가 true가 아니어도 실패.
// - content/drafts/ : 경고만 출력 (종료 코드에 영향 없음)
// 옵션: --skip-db  본문 DB(data/bible/krv.json) 없이 참조 검사를 건너뜀
//
// Node 24의 TypeScript 직접 실행(type stripping)으로 돌린다 — 추가 의존성 없음.

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import type { BibleFile } from '../src/types/bible.ts'
import type { Card, Category } from '../src/types/card.ts'
import { checkCard, findSimilarActions, type ChapterIndex, type RuleContext } from './validate/rules.ts'

const ROOT = resolve(import.meta.dirname, '..')
const CARDS_DIR = join(ROOT, 'content/cards')
const DRAFTS_DIR = join(ROOT, 'content/drafts')
const KRV = join(ROOT, 'data/bible/krv.json')
const skipDb = process.argv.includes('--skip-db')

// ───────── 준비 ─────────

const categories = JSON.parse(readFileSync(join(ROOT, 'content/categories.json'), 'utf8')) as Category[]
const categoryIds = new Set(categories.map((c) => c.id))

let chapters: ChapterIndex | null = null
const verseText = new Map<string, string>()
if (existsSync(KRV)) {
  const bible = JSON.parse(readFileSync(KRV, 'utf8')) as BibleFile
  chapters = new Map()
  for (const x of bible.verses) {
    const k = `${x.b}:${x.c}`
    if (!chapters.has(k)) chapters.set(k, [])
    chapters.get(k)!.push([x.v, x.ve ?? x.v])
    verseText.set(`${x.b}:${x.c}:${x.v}`, x.t)
  }
} else if (!skipDb) {
  console.error(`✕ 본문 DB가 없습니다: data/bible/krv.json\n  참조 검사 없이 돌리려면: npm run validate -- --skip-db`)
  process.exit(1)
}

const ctx: RuleContext = {
  categoryIds,
  chapters,
  passageText: (ref) => {
    if (!chapters) return null
    const parts: string[] = []
    for (let v = ref.from; v <= ref.to; v++) {
      const t = verseText.get(`${ref.b}:${ref.c}:${v}`)
      if (t) parts.push(t)
    }
    return parts.join(' ')
  },
}

// ───────── 파일 검사 ─────────

interface Loaded {
  file: string
  card: Card | null
  problems: string[]
}

function loadDir(dir: string, isCards: boolean): Loaded[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => {
      const id = basename(f, '.json')
      let raw: unknown
      try {
        raw = JSON.parse(readFileSync(join(dir, f), 'utf8'))
      } catch (e) {
        return { file: f, card: null, problems: [`JSON 파싱 실패: ${(e as Error).message}`] }
      }
      const problems = checkCard(raw, ctx, id)
      const card = raw as Card
      if (isCards && card?.reviewed !== true) problems.push('reviewed가 true가 아닙니다 (검토 전 카드는 content/drafts/에 두세요)')
      return { file: f, card, problems }
    })
}

const cards = loadDir(CARDS_DIR, true)
const drafts = loadDir(DRAFTS_DIR, false)

// id 중복 (cards·drafts 전체)
const idCount = new Map<string, number>()
for (const l of [...cards, ...drafts]) if (l.card?.id) idCount.set(l.card.id, (idCount.get(l.card.id) ?? 0) + 1)
for (const l of [...cards, ...drafts]) {
  if (l.card?.id && idCount.get(l.card.id)! > 1) l.problems.push(`id ${l.card.id}가 cards/drafts에 중복됩니다`)
}

// 같은 카테고리 action 유사도
const okCards = (ls: Loaded[]) => ls.map((l) => l.card).filter((c): c is Card => !!c && typeof c.id === 'string')
const addSimilar = (ls: Loaded[], pool: Card[], focus?: Set<string>) => {
  const byId = new Map(ls.filter((l) => l.card).map((l) => [l.card!.id, l]))
  for (const p of findSimilarActions(pool, focus)) {
    const msg = (self: typeof p.a, other: typeof p.b) =>
      `[${p.category}] applications[${self.index}] action이 ${other.id === self.id ? '같은 카드' : other.id}의 applications[${other.index}]와 거의 같습니다 (유사도 ${p.score.toFixed(2)}): "${self.action}" ≈ "${other.action}"`
    byId.get(p.a.id)?.problems.push(msg(p.a, p.b))
    if (p.b.id !== p.a.id) byId.get(p.b.id)?.problems.push(msg(p.b, p.a))
  }
}
addSimilar(cards, okCards(cards))
// drafts는 앞으로 cards에 합쳐질 것이므로 cards + drafts 전체와 비교 (drafts가 낀 쌍만)
addSimilar(drafts, [...okCards(cards), ...okCards(drafts)], new Set(okCards(drafts).map((c) => c.id)))

// ───────── 출력 ─────────

function report(title: string, list: Loaded[], mark: string) {
  const bad = list.filter((l) => l.problems.length)
  console.log(`\n■ ${title}: ${list.length}장, 문제 있는 카드 ${bad.length}장`)
  for (const l of list) {
    if (!l.problems.length) {
      console.log(`  ✓ ${l.file}`)
      continue
    }
    console.log(`  ${mark} ${l.file}`)
    for (const p of l.problems) console.log(`      - ${p}`)
  }
  return bad.length
}

if (!chapters) console.log('⚠ --skip-db: 본문 DB 참조 검사를 건너뜁니다')
const cardErrors = report('content/cards (실패 조건)', cards, '✕')
const draftWarns = report('content/drafts (경고만)', drafts, '⚠')

console.log('')
if (cardErrors > 0) {
  console.log(`✕ 검증 실패: content/cards/ ${cardErrors}장에 문제가 있습니다.`)
  process.exit(1)
}
console.log(`✓ 검증 통과: content/cards/ ${cards.length}장${draftWarns ? ` (drafts 경고 ${draftWarns}장)` : ''}`)
