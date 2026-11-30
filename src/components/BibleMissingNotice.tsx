import { VERSION_LABEL, type BibleVersion } from '../types/bible'

interface Props {
  missing: BibleVersion[]
  onGoImport: () => void
}

/** 본문이 없을 때 가져오기 안내 (SPEC 7.1) */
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
        이 앱은 본문을 인터넷에서 받지 않습니다. 설정에서 <b>krv.json</b>, <b>easy.json</b> 파일을 한 번만 가져오면
        이후에는 비행기 모드에서도 읽을 수 있어요.
      </p>
      <button
        type="button"
        onClick={onGoImport}
        className="flex h-btn w-full items-center justify-center rounded-btn bg-primary text-[18px] font-bold text-white"
      >
        성경 본문 가져오기
      </button>
    </section>
  )
}
