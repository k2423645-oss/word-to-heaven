// 백업/복원 — SPEC 5.3·8.5: 읽음 체크, (예전) 실천 기록, 보여 준 기록, 숨긴 카드, 설정을 JSON 파일로
// 성경 본문은 넣지 않는다 (본문은 '성경 본문 가져오기'로 따로 넣음).
import type { HiddenEntry, PracticeEntry, ReadEntry } from '../lib/records'
import type { ShownEntry } from '../lib/selectCard'
import type { AppDB } from './db'

export const BACKUP_APP = 'word-to-heaven'
/** 2: 읽음 체크(reads) 추가. 1로 만든 백업도 읽는다 (reads 없음 = 빈 목록) */
export const BACKUP_VERSION = 2

export interface BackupFile {
  app: typeof BACKUP_APP
  version: number
  exportedAt: string
  /** 말씀 읽음 체크 */
  reads: ReadEntry[]
  /** 예전 실천 기록 (적용 화면을 뺀 뒤에도 지우지 않고 보관) */
  practice: PracticeEntry[]
  shown: ShownEntry[]
  hidden: HiddenEntry[]
  /** 기기 설정 (localStorage wth:* 값 그대로) */
  settings: Record<string, string>
}

/** localStorage와 같은 모양 (테스트에서 바꿔 끼울 수 있게) */
export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export async function exportBackup(db: AppDB, store: KeyValueStore, keys: readonly string[]): Promise<BackupFile> {
  const settings: Record<string, string> = {}
  for (const k of keys) {
    const v = store.getItem(k)
    if (v !== null) settings[k] = v
  }
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    reads: await db.reads.toArray(),
    practice: await db.practice.toArray(),
    shown: await db.shown.toArray(),
    hidden: await db.hidden.toArray(),
    settings,
  }
}

export type ParsedBackup = { ok: true; data: BackupFile } | { ok: false; error: string }

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const isDate = (x: unknown) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)
const isIdx = (x: unknown) => Number.isInteger(x) && (x as number) >= 0

/** 백업 파일 형식 검사 */
export function parseBackup(text: string): ParsedBackup {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'JSON 파일이 아니거나 내용이 깨져 있습니다.' }
  }
  if (!isObj(raw) || raw.app !== BACKUP_APP) return { ok: false, error: '이 앱의 백업 파일이 아닙니다.' }
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION)
    return { ok: false, error: '더 새로운 버전의 앱에서 만든 백업입니다. 앱을 업데이트한 뒤 다시 시도하세요.' }
  const { practice, shown, hidden, settings } = raw
  const reads = raw.reads ?? []
  if (!Array.isArray(reads) || !Array.isArray(practice) || !Array.isArray(shown) || !Array.isArray(hidden) || !isObj(settings))
    return { ok: false, error: '백업 파일에 필요한 항목이 없습니다.' }

  for (const r of reads)
    if (!isObj(r) || !isDate(r.date) || typeof r.cardId !== 'string')
      return { ok: false, error: '읽음 기록 형식이 올바르지 않습니다.' }

  for (const p of practice)
    if (!isObj(p) || !isDate(p.date) || typeof p.cardId !== 'string' || !isIdx(p.appIndex) || !['none', 'partial', 'done'].includes(p.status as string))
      return { ok: false, error: '실천 기록 형식이 올바르지 않습니다.' }
  for (const s of shown)
    if (!isObj(s) || !isDate(s.date) || typeof s.category !== 'string' || !isIdx(s.reroll) || typeof s.cardId !== 'string' || !isIdx(s.appIndex))
      return { ok: false, error: '보여 준 기록 형식이 올바르지 않습니다.' }
  for (const h of hidden)
    if (!isObj(h) || typeof h.key !== 'string' || typeof h.cardId !== 'string' || (h.appIndex !== undefined && !isIdx(h.appIndex)))
      return { ok: false, error: '숨긴 카드 형식이 올바르지 않습니다.' }
  for (const v of Object.values(settings)) if (typeof v !== 'string') return { ok: false, error: '설정 형식이 올바르지 않습니다.' }

  return { ok: true, data: { ...(raw as unknown as BackupFile), reads: reads as ReadEntry[] } }
}

/**
 * 백업으로 지금 기록을 덮어쓴다 (읽음·실천·보여 준 기록·숨긴 카드는 전부 교체).
 * 설정은 백업에 있는 키만 덮어쓰고, keys 중 백업에 없는 키는 지운다.
 */
export async function restoreBackup(db: AppDB, data: BackupFile, store: KeyValueStore, keys: readonly string[]) {
  await db.transaction('rw', [db.reads, db.practice, db.shown, db.hidden], async () => {
    await Promise.all([db.reads.clear(), db.practice.clear(), db.shown.clear(), db.hidden.clear()])
    await db.reads.bulkPut(data.reads)
    await db.practice.bulkPut(data.practice)
    await db.shown.bulkPut(data.shown)
    await db.hidden.bulkPut(data.hidden)
  })
  for (const k of keys) {
    if (k in data.settings) store.setItem(k, data.settings[k])
    else store.removeItem(k)
  }
}

export const backupFileName = (date: string) => `word-to-heaven-backup-${date}.json`
