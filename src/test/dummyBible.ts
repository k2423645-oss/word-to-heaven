// 테스트용 더미 성경 파일 — 실제 본문이 아님 (CLAUDE.md 규칙 2)
import type { BibleFile, BibleVersion } from '../types/bible'

export function dummyBible(version: BibleVersion = 'krv', text = '더미 본문'): BibleFile {
  return {
    version,
    books: Array.from({ length: 66 }, (_, i) => ({ b: i + 1, abbr: `책${i + 1}`, name: `테스트책${i + 1}` })),
    verses: [
      { b: 1, c: 1, v: 1, t: `${text} 1`, h: '더미 소제목' },
      { b: 1, c: 1, v: 2, t: `${text} 2` },
      { b: 5, c: 6, v: 18, ve: 19, t: `${text} 묶음` },
      { b: 1, c: 35, v: 22, t: `${text} 3`, hm: '더미 중간 소제목' },
      { b: 7, c: 20, v: 22, t: '' },
    ],
  }
}
