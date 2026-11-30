import { useState } from 'react'
import Segmented from '../../components/Segmented'
import { getFontScale, getReadMode, setFontScale, setReadMode, type FontScale, type ReadMode } from '../../lib/readingPrefs'

const FONT: { id: FontScale; label: string }[] = [
  { id: 's', label: '작게' },
  { id: 'm', label: '보통' },
  { id: 'l', label: '크게' },
]

const MODE: { id: ReadMode; label: string }[] = [
  { id: 'both', label: '대조' },
  { id: 'krv', label: '개역개정' },
  { id: 'easy', label: '쉬운성경' },
]

const PX: Record<FontScale, number> = { s: 16, m: 18, l: 21 }

/** 글자 크기 3단계 (본문 16/18/21px) + 기본 번역 */
export default function DisplaySettings() {
  const [fs, setFs] = useState<FontScale>(getFontScale)
  const [mode, setMode] = useState<ReadMode>(getReadMode)

  return (
    <section className="mt-3.5 rounded-card bg-surface p-card shadow-card">
      <h2 className="mb-3 text-card-title font-extrabold">화면</h2>

      <div className="mb-2 text-label font-bold text-ink-2">글자 크기 · 성경 본문 {PX[fs]}px</div>
      <Segmented
        label="글자 크기"
        options={FONT}
        value={fs}
        onChange={(v) => {
          setFs(v)
          setFontScale(v)
        }}
      />
      {/* 미리보기 — 성경 본문이 아닌 안내 문장 */}
      <p className="mt-3 mb-5 rounded-box bg-bg px-4 py-3 text-verse">이 크기로 말씀과 해석을 보여 드려요.</p>

      <div className="mb-2 text-label font-bold text-ink-2">기본 번역</div>
      <Segmented
        label="기본 번역"
        options={MODE}
        value={mode}
        onChange={(v) => {
          setMode(v)
          setReadMode(v)
        }}
      />
      <p className="mt-2 text-[16px] leading-[1.6] text-ink-2">말씀 카드와 성경 읽기에서 처음 보여 줄 번역입니다.</p>
    </section>
  )
}
