import type { BibleBook, BibleFile, BibleVerse, BibleVersion } from '../types/bible'

export type ParseResult = { ok: true; data: BibleFile } | { ok: false; error: string }

const VERSIONS: readonly BibleVersion[] = ['krv', 'easy']

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const isPosInt = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 1
const isOptStr = (x: unknown) => x === undefined || typeof x === 'string'

/** 파싱된 JSON이 SPEC 5.1 형식인지 검사한다. 본문 내용은 건드리지 않는다. */
export function validateBibleFile(raw: unknown): ParseResult {
  if (!isObj(raw)) return { ok: false, error: 'JSON 최상위가 객체가 아닙니다.' }

  const { version, books, verses } = raw
  if (!VERSIONS.includes(version as BibleVersion)) {
    return { ok: false, error: `version이 krv 또는 easy가 아닙니다 (${String(version)}).` }
  }
  if (!Array.isArray(books) || books.length !== 66) {
    return { ok: false, error: 'books는 66권 배열이어야 합니다.' }
  }
  for (const [i, bk] of books.entries()) {
    if (!isObj(bk) || bk.b !== i + 1 || typeof bk.abbr !== 'string' || typeof bk.name !== 'string') {
      return { ok: false, error: `books[${i}] 형식이 올바르지 않습니다.` }
    }
  }
  if (!Array.isArray(verses) || verses.length === 0) {
    return { ok: false, error: 'verses 배열이 비어 있습니다.' }
  }

  const seen = new Set<string>()
  for (const [i, vs] of verses.entries()) {
    const where = `verses[${i}]`
    if (!isObj(vs)) return { ok: false, error: `${where}가 객체가 아닙니다.` }
    const { b, c, v, ve, t, h, hm } = vs
    if (!isPosInt(b) || b > 66 || !isPosInt(c) || !isPosInt(v)) {
      return { ok: false, error: `${where}의 b/c/v가 올바르지 않습니다.` }
    }
    if (typeof t !== 'string') return { ok: false, error: `${where}의 t가 문자열이 아닙니다.` }
    if (ve !== undefined && (!isPosInt(ve) || ve <= v)) {
      return { ok: false, error: `${where}의 ve가 v보다 커야 합니다.` }
    }
    if (!isOptStr(h) || !isOptStr(hm)) return { ok: false, error: `${where}의 h/hm이 문자열이 아닙니다.` }
    const key = `${b}:${c}:${v}`
    if (seen.has(key)) return { ok: false, error: `${where} (${key})가 중복됩니다.` }
    seen.add(key)
  }

  return {
    ok: true,
    data: { version: version as BibleVersion, books: books as BibleBook[], verses: verses as BibleVerse[] },
  }
}

export function parseBibleText(text: string): ParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'JSON 파일이 아니거나 내용이 깨져 있습니다.' }
  }
  return validateBibleFile(raw)
}

/** 묶음 절 범위를 펼친 실제 절 수 */
export function countVerseSpan(verses: readonly BibleVerse[]): number {
  return verses.reduce((n, x) => n + ((x.ve ?? x.v) - x.v + 1), 0)
}

/** FNV-1a 32비트 해시 — 같은 파일인지 확인하는 용도 (보안 용도 아님) */
export function hashText(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return `${(h >>> 0).toString(16).padStart(8, '0')}-${text.length}`
}
