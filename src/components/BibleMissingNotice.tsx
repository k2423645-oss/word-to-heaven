import { VERSION_LABEL, type BibleVersion } from '../types/bible'
import BibleUnlock from './BibleUnlock'

interface Props {
  missing: BibleVersion[]
  onGoImport: () => void
}

/** 본문이 없을 때: 비밀번호로 본문 열기, 또는 설정에서 파일로 가져오기 (SPEC 7.1) */
export default function BibleMissingNotice({ missing, onGoImport }: Props) {
  return (
    <section className="rounded-card bg-surface p-card shadow-card">
      <div className="mb-3 text-[28px]" aria-hidden>
        📖
      </div>
      <h2 className="mb-2 text-card-title font-extrabold">
        {missing.length === 2 ? '성경 본문을 먼저 넣어 주세요' : `${VERSION_LABEL[missing[0]]} 본문이 아직 없어요`}
      </h2>
      <p className="mb-5 text-[17px] leading-[1.7] text-ink-2">
        받은 비밀번호를 넣으면 본문이 이 기기에 저장됩니다. 한 번만 하면 이후에는 비행기 모드에서도 읽을 수 있어요.
      </p>
      <BibleUnlock />
      <button
        type="button"
        onClick={onGoImport}
        className="mt-3 flex h-btn w-full items-center justify-center rounded-btn bg-surface-2 text-[17px] font-bold text-ink-2"
      >
        파일로 가져오기
      </button>
    </section>
  )
}
