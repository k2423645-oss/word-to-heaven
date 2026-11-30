// 성경 읽기 화면의 가벼운 기기 설정 (나중에 설정 화면/Dexie settings로 옮길 수 있음)
export type ReadMode = 'both' | 'krv' | 'easy'

const MODE_KEY = 'wth:bibleMode'
const LAST_KEY = 'wth:lastChapter'

/** 기본 번역 = 마지막으로 고른 번역 보기 (설정과 카드·성경 화면이 같은 값을 쓴다) */
export function getReadMode(): ReadMode {
  const v = localStorage.getItem(MODE_KEY)
  return v === 'krv' || v === 'easy' ? v : 'both'
}
export const setReadMode = (m: ReadMode) => localStorage.setItem(MODE_KEY, m)

export function getLastChapter(): { b: number; c: number } | null {
  const m = /^(\d+)\/(\d+)$/.exec(localStorage.getItem(LAST_KEY) ?? '')
  return m ? { b: Number(m[1]), c: Number(m[2]) } : null
}
export const setLastChapter = (b: number, c: number) => localStorage.setItem(LAST_KEY, `${b}/${c}`)

// ───────── 오늘 화면 ─────────

const SALT_KEY = 'wth:salt'
const MOODS_KEY = 'wth:recentMoods'

/** 기기마다 다른 값 — 오늘의 말씀 순서를 기기별로 다르게 (SPEC 4.1 deviceSalt) */
export function getDeviceSalt(): string {
  let s = localStorage.getItem(SALT_KEY)
  if (!s) {
    const a = new Uint32Array(2)
    crypto.getRandomValues(a)
    s = Array.from(a, (n) => n.toString(36)).join('')
    localStorage.setItem(SALT_KEY, s)
  }
  return s
}

/** 최근 고른 마음 (최신순, 최대 3개) */
export function getRecentMoods(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(MOODS_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 3) : []
  } catch {
    return []
  }
}

export function pushRecentMood(id: string): string[] {
  const next = [id, ...getRecentMoods().filter((x) => x !== id)].slice(0, 3)
  localStorage.setItem(MOODS_KEY, JSON.stringify(next))
  return next
}

// ───────── 글자 크기 ─────────

export type FontScale = 's' | 'm' | 'l'
const FONT_KEY = 'wth:fontScale'

export function getFontScale(): FontScale {
  const v = localStorage.getItem(FONT_KEY)
  return v === 's' || v === 'l' ? v : 'm'
}

/** <html data-fs>로 읽는 글 크기 배율을 바꾼다 (index.css --fs) */
export function applyFontScale(fs: FontScale = getFontScale()) {
  if (fs === 'm') delete document.documentElement.dataset.fs
  else document.documentElement.dataset.fs = fs
}

export function setFontScale(fs: FontScale) {
  localStorage.setItem(FONT_KEY, fs)
  applyFontScale(fs)
}

/** 백업에 넣는 기기 설정 키 (localStorage) */
export const PREF_KEYS = [MODE_KEY, LAST_KEY, SALT_KEY, MOODS_KEY, FONT_KEY] as const
