import type { BibleVerse } from '../types/bible'

/** 대조 화면의 한 칸. 묶음 절(ve)이 겹치면 두 번역을 한 블록으로 묶는다 (SPEC 5.1 표시 규칙) */
export interface VerseBlock {
  from: number
  to: number
  krv: BibleVerse[]
  easy: BibleVerse[]
}

const end = (x: BibleVerse) => x.ve ?? x.v

/**
 * 한 장의 두 번역을 절 번호 기준으로 맞춘다.
 * 한쪽이 18-19 묶음이면 다른 쪽의 18, 19절을 같은 블록에 넣는다.
 * 한쪽에만 있는 절(예: 개역개정 행 24:7)은 다른 쪽이 빈 배열인 블록이 된다.
 */
export function alignChapter(krv: readonly BibleVerse[], easy: readonly BibleVerse[]): VerseBlock[] {
  const items = [
    ...krv.map((x) => ({ x, side: 'krv' as const })),
    ...easy.map((x) => ({ x, side: 'easy' as const })),
  ].sort((a, b) => a.x.v - b.x.v || (a.side === 'krv' ? -1 : 1))

  const blocks: VerseBlock[] = []
  let cur: VerseBlock | null = null
  for (const { x, side } of items) {
    if (!cur || x.v > cur.to) {
      cur = { from: x.v, to: end(x), krv: [], easy: [] }
      blocks.push(cur)
    } else {
      cur.to = Math.max(cur.to, end(x))
    }
    cur[side].push(x)
  }
  return blocks
}

export const blockLabel = (b: { from: number; to: number }) => (b.from === b.to ? `${b.from}` : `${b.from}-${b.to}`)

/** 블록이 강조 범위와 겹치는지 */
export const overlaps = (b: { from: number; to: number }, r: { from: number; to: number } | undefined) =>
  !!r && b.from <= r.to && r.from <= b.to
