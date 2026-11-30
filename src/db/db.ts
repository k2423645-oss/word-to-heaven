import Dexie, { type Table } from 'dexie'
import type { BibleMeta, BibleVersion, StoredBook, StoredVerse } from '../types/bible'
import type { ShownEntry } from '../lib/selectCard'
import type { HiddenEntry, PracticeEntry, ReadEntry } from '../lib/records'

export class AppDB extends Dexie {
  verses!: Table<StoredVerse, [string, number, number, number]>
  books!: Table<StoredBook, [string, number]>
  bibleMeta!: Table<BibleMeta, string>
  /** 오늘 화면에 보여 준 카드 기록 (선택 로직용). 실천 체크 저장은 STEP 6 */
  shown!: Table<ShownEntry, [string, string, number]>
  /** 실천 기록 (날짜·카드·적용 기준) — SPEC 4.3·5.3 */
  practice!: Table<PracticeEntry, [string, string, number]>
  /** 숨긴 카드·적용 — SPEC 8.5 */
  hidden!: Table<HiddenEntry, string>
  /** 오늘의 말씀을 읽었다는 체크 (날짜·카드 기준) */
  reads!: Table<ReadEntry, [string, string]>

  constructor(name = 'word-to-heaven') {
    super(name)
    this.version(1).stores({
      // 기본 키: [번역+책+장+절] / 장 단위 조회용 보조 색인
      verses: '[version+b+c+v], [version+b+c]',
      books: '[version+b]',
      bibleMeta: 'version',
    })
    this.version(2).stores({
      shown: '[date+category+reroll], date, cardId',
    })
    this.version(3).stores({
      practice: '[date+cardId+appIndex], date',
      hidden: 'key, cardId',
    })
    this.version(4).stores({
      reads: '[date+cardId], date',
    })
  }
}

// b·c·v는 모두 숫자라 ±Infinity로 범위를 잡는다.
// (Dexie.maxKey는 같은 배열 객체라 한 키에 여러 번 넣으면 IndexedDB가 DataError를 낸다)
const LO = -Infinity
const HI = Infinity

/** 한 번역 전체 절을 고르는 쿼리 (기본 키 [version+b+c+v] 범위) */
export function versesOf(d: AppDB, version: BibleVersion) {
  return d.verses.where('[version+b+c+v]').between([version, LO, LO, LO], [version, HI, HI, HI], true, true)
}

/** 한 번역 전체 책을 고르는 쿼리 */
export function booksOf(d: AppDB, version: BibleVersion) {
  return d.books.where('[version+b]').between([version, LO], [version, HI], true, true)
}

export const db = new AppDB()
