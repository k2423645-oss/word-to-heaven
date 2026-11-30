import { useState } from 'react'
import BottomNav from './components/BottomNav'
import type { TabId } from './components/navItems'
import SettingsScreen from './screens/SettingsScreen'
import TodayScreen from './screens/TodayScreen'

export default function App() {
  const [tab, setTab] = useState<TabId>('today')

  return (
    <div className="min-h-dvh bg-bg">
      <main className="mx-auto max-w-[960px] px-gutter pt-gutter pb-[calc(var(--nav-h)+48px+env(safe-area-inset-bottom))]">
        {tab === 'today' && <TodayScreen onGoImport={() => setTab('me')} />}
        {tab === 'me' && <SettingsScreen />}
        {/* 마음·성경·기록 화면은 이후 단계 */}
      </main>
      <BottomNav active={tab} onSelect={setTab} />
    </div>
  )
}
