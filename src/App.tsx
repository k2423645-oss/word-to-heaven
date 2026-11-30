import { useState } from 'react'
import BottomNav from './components/BottomNav'
import type { TabId } from './components/navItems'

export default function App() {
  const [tab, setTab] = useState<TabId>('today')

  return (
    <div className="min-h-dvh bg-bg">
      {/* 화면 내용은 이후 기능 구현 단계에서 채운다 */}
      <main className="px-gutter pt-gutter pb-[calc(var(--nav-h)+48px+env(safe-area-inset-bottom))]" />
      <BottomNav active={tab} onSelect={setTab} />
    </div>
  )
}
