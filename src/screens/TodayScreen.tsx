import { useBibleStatus } from '../db/useBibleStatus'
import { VERSION_LABEL, type BibleVersion } from '../types/bible'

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

      {status !== null && missing.length > 0 && (
        <section className="rounded-card bg-surface p-card shadow-card">
          <div className="mb-3 text-[28px]" aria-hidden>
            📖
          </div>
          <h2 className="mb-2 text-card-title font-extrabold">
            {missing.length === 2 ? '성경 본문을 먼저 넣어 주세요' : `${VERSION_LABEL[missing[0]]} 본문이 아직 없어요`}
          </h2>
          <p className="mb-5 text-[17px] leading-[1.7] text-ink-2">
            이 앱은 본문을 인터넷에서 받지 않습니다. 설정에서 <b>krv.json</b>, <b>easy.json</b> 파일을 한 번만
            가져오면 이후에는 비행기 모드에서도 읽을 수 있어요.
          </p>
          <button
            type="button"
            onClick={onGoImport}
            className="flex h-btn w-full items-center justify-center rounded-btn bg-primary text-[18px] font-bold text-white"
          >
            성경 본문 가져오기
          </button>
        </section>
      )}
    </div>
  )
}
