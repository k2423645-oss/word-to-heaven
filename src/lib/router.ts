// 작은 경로 라우터 (의존성 없이 history API 사용)
// 경로: /?c=anger  /heart  /bible  /bible/:b  /bible/:b/:c?hl=29|28-30&from=today  /record  /me

import type { TabId } from '../components/navItems'

export interface VerseRange {
  from: number
  to: number
}

export type Route =
  | { name: 'today'; cat?: string }
  | { name: 'heart'; cat?: string }
  | { name: 'record' }
  | { name: 'me' }
  | { name: 'bible'; b?: number; c?: number; hl?: VerseRange; from?: 'today' }

const SIMPLE: Record<string, Route> = {
  record: { name: 'record' },
  me: { name: 'me' },
}

const CAT_RE = /^[a-z][a-z0-9-]{0,31}$/

const posInt = (s: string | undefined) => (s && /^\d+$/.test(s) && Number(s) >= 1 ? Number(s) : undefined)

/** "29" 또는 "28-30" → 범위. 잘못된 값이면 undefined */
export function parseRange(s: string | null): VerseRange | undefined {
  const m = s ? /^(\d+)(?:-(\d+))?$/.exec(s) : null
  if (!m) return undefined
  const from = Number(m[1])
  const to = m[2] ? Number(m[2]) : from
  return from >= 1 && to >= from ? { from, to } : undefined
}

export const formatRange = (r: VerseRange) => (r.from === r.to ? `${r.from}` : `${r.from}-${r.to}`)

/** base(예: '/' 또는 '/word-to-heaven/')를 뺀 경로와 쿼리로 Route를 만든다 */
export function parseRoute(path: string, search = ''): Route {
  const parts = path.split('/').filter(Boolean)
  const q = new URLSearchParams(search)
  if (!parts[0] || parts[0] === 'heart') {
    // 오늘 화면 (+ '지금 내 마음' 바텀시트). ?c=카테고리 id
    const route: Extract<Route, { name: 'today' | 'heart' }> = { name: parts[0] === 'heart' ? 'heart' : 'today' }
    const cat = q.get('c')
    if (cat && CAT_RE.test(cat) && cat !== 'today') route.cat = cat
    return route
  }
  if (parts[0] !== 'bible') return SIMPLE[parts[0]] ?? { name: 'today' }

  const b = posInt(parts[1])
  const c = b && b <= 66 ? posInt(parts[2]) : undefined
  const route: Route = { name: 'bible' }
  if (b && b <= 66) route.b = b
  if (c) {
    route.c = c
    const hl = parseRange(q.get('hl'))
    if (hl) route.hl = hl
    if (q.get('from') === 'today') route.from = 'today'
  }
  return route
}

/** Route → base를 뺀 경로+쿼리 */
export function buildPath(r: Route): string {
  switch (r.name) {
    case 'today':
    case 'heart': {
      const base = r.name === 'today' ? '/' : '/heart'
      return r.cat ? `${base}?c=${r.cat}` : base
    }
    case 'bible': {
      if (!r.b) return '/bible'
      if (!r.c) return `/bible/${r.b}`
      const q = new URLSearchParams()
      if (r.hl) q.set('hl', formatRange(r.hl))
      if (r.from) q.set('from', r.from)
      const qs = q.toString()
      return `/bible/${r.b}/${r.c}${qs ? `?${qs}` : ''}`
    }
    default:
      return `/${r.name}`
  }
}

export const tabOf = (r: Route): TabId => r.name
