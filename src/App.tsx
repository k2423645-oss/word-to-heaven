import BottomNav from './components/BottomNav'
import type { TabId } from './components/navItems'
import { getLastChapter } from './lib/readingPrefs'
import type { Route } from './lib/router'
import { navigate, useRoute } from './lib/useRoute'
import BibleScreen from './screens/bible/BibleScreen'
import SettingsScreen from './screens/SettingsScreen'
import TodayScreen from './screens/TodayScreen'

export default function App() {
  const route = useRoute()
  const goImport = () => navigate({ name: 'me' })

  function onSelect(id: TabId) {
    let to: Route
    if (id === 'bible') {
      // 성경 탭: 다른 탭에서 오면 마지막으로 읽던 장, 성경 안에서 다시 누르면 책 목록
      const last = getLastChapter()
      to = route.name !== 'bible' && last ? { name: 'bible', ...last } : { name: 'bible' }
    } else {
      to = { name: id }
    }
    navigate(to)
  }

  return (
    <div className="min-h-dvh bg-bg">
      <main className="mx-auto max-w-[960px] px-gutter pt-gutter pb-[calc(var(--nav-h)+48px+env(safe-area-inset-bottom))]">
        {route.name === 'today' && <TodayScreen onGoImport={goImport} />}
        {route.name === 'bible' && <BibleScreen route={route} onGoImport={goImport} />}
        {route.name === 'me' && <SettingsScreen />}
        {/* 마음·기록 화면은 이후 단계 */}
      </main>
      <BottomNav active={route.name} onSelect={onSelect} />
    </div>
  )
}
