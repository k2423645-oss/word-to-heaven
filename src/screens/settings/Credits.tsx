/** 출처·저작권 */
export default function Credits() {
  const row = 'border-b border-line py-3 last:border-0'
  return (
    <section className="mt-3.5 rounded-card bg-surface p-card shadow-card">
      <h2 className="mb-2 text-card-title font-extrabold">출처 · 저작권</h2>
      <dl className="text-[16px] leading-[1.6]">
        <div className={row}>
          <dt className="font-bold">성경 본문</dt>
          <dd className="text-ink-2">
            개역개정판 © 대한성서공회
            <br />
            쉬운성경 © 아가페출판사
            <br />
            본문은 앱에 들어 있지 않습니다. 사용자가 직접 가져온 파일을 이 기기에만 저장하며, 개인 용도로만 사용합니다.
          </dd>
        </div>
        <div className={row}>
          <dt className="font-bold">말씀 카드 (해석·적용)</dt>
          <dd className="text-ink-2">
            앱을 만들 때 미리 작성하고 자동 검증과 별도 검토를 거친 내용입니다. 앱이 실행 중에 말씀을 해석하거나 만들어 내지 않습니다.
            어색한 카드는 ⋯ 메뉴에서 숨길 수 있습니다.
          </dd>
        </div>
        <div className={row}>
          <dt className="font-bold">글꼴</dt>
          <dd className="text-ink-2">Pretendard — SIL Open Font License 1.1</dd>
        </div>
      </dl>
    </section>
  )
}
