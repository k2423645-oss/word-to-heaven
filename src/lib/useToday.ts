import { useEffect, useState } from 'react'
import { localDate } from './selectCard'

/** 오늘 날짜(기기 현지). 자정이 지나거나 앱으로 돌아오면 갱신된다. */
export function useToday(): string {
  const [today, setToday] = useState(localDate)
  useEffect(() => {
    const sync = () => setToday(localDate())
    const now = new Date()
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1)
    const timer = setTimeout(sync, nextMidnight.getTime() - now.getTime())
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('focus', sync)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('focus', sync)
    }
  }, [today])
  return today
}
