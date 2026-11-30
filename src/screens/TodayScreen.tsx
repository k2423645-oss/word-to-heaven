import BibleMissingNotice from '../components/BibleMissingNotice'
import { useBibleStatus } from '../db/useBibleStatus'
import type { BibleVersion } from '../types/bible'

interface Props {
  onGoImport: () => void
}

/** 오늘 — 카드 기능은 다음 단계. 지금은 본문이 없을 때 가져오기 안내만 (SPEC 7.1). */
export default function TodayScreen({ onGoImport }: Props) {
  const status = useBibleStatus()
  const missing = (['krv', 'easy'] as BibleVersion[]).filter((v) => status && !status[v])

  return (
    <div>
      <div className="mb-[18px] flex items-center">
        <div className="text-logo font-extrabold text-primary-ink">말씀에서 천국까지</div>
      </div>
      {status !== null && missing.length > 0 && <BibleMissingNotice missing={missing} onGoImport={onGoImport} />}
    </div>
  )
}
