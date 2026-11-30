import { useCallback, useEffect, useState } from 'react'
import { buildPath, parseRoute, type Route } from './router'

// vite base (기본 '/'). GitHub Pages 하위 경로 배포 시에도 동작하도록 앞뒤를 정리한다.
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function current(): Route {
  const path = location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length) : location.pathname
  return parseRoute(path, location.search)
}

const EVENT = 'route-change'

/** 앱 안에서 이동했는지 표시 — '돌아가기'를 history.back()으로 할 수 있는지 판단 */
type HistState = { inApp?: boolean } | null

export function navigate(to: Route, opts: { replace?: boolean } = {}) {
  const url = BASE + buildPath(to)
  const state: HistState = { inApp: true }
  if (opts.replace) history.replaceState(state, '', url)
  else history.pushState(state, '', url)
  window.dispatchEvent(new Event(EVENT))
}

/** 앱 안에서 넘어온 화면이면 뒤로, 아니면 fallback으로 이동 */
export function goBack(fallback: Route) {
  if ((history.state as HistState)?.inApp) history.back()
  else navigate(fallback, { replace: true })
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(current)
  const sync = useCallback(() => setRoute(current()), [])
  useEffect(() => {
    window.addEventListener('popstate', sync)
    window.addEventListener(EVENT, sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener(EVENT, sync)
    }
  }, [sync])
  return route
}
