// 성경 본문 JSON 구조 — SPEC 5.1 (scripts/import_bible.py 출력 형식)

export type BibleVersion = 'krv' | 'easy'

export const VERSION_LABEL: Record<BibleVersion, string> = {
  krv: '개역개정',
  easy: '쉬운성경',
}

export interface BibleBook {
  /** 책 번호 1~66 */
  b: number
  /** 약어 (예: "창") */
  abbr: string
  /** 책 이름 (예: "창세기") */
  name: string
}

export interface BibleVerse {
  /** 책 번호 1~66 */
  b: number
  /** 장 */
  c: number
  /** 절 (묶음 절이면 시작 절) */
  v: number
  /** 묶음 절의 끝 절. 없으면 단일 절 */
  ve?: number
  /** 본문 (소제목 제거됨). 빈 문자열이면 원본에 내용이 없는 절 */
  t: string
  /** 이 절 앞에 오는 소제목 */
  h?: string
  /** 이 절 중간에 오는 소제목 (표시 안 해도 됨) */
  hm?: string
}

export interface BibleFile {
  version: BibleVersion
  books: BibleBook[]
  verses: BibleVerse[]
}

/** IndexedDB에 저장되는 절 (번역 구분 필드 추가) */
export interface StoredVerse extends BibleVerse {
  version: BibleVersion
}

export interface StoredBook extends BibleBook {
  version: BibleVersion
}

/** 번역별 적재 상태 */
export interface BibleMeta {
  version: BibleVersion
  /** verses 배열 항목 수 (묶음 절은 1개로 셈) */
  entries: number
  /** 실제 절 수 (묶음 절 범위를 펼쳐서 셈) */
  verseSpan: number
  /** 원본 JSON 텍스트 해시 — 같은 파일 재적재를 건너뛰는 데 사용 */
  hash: string
  importedAt: number
}
