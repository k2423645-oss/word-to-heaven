const DAYS = ['월', '화', '수', '목', '금', '토', '일']

/**
 * 주간 연속 바 (DESIGN.md 4장 ①-4) — 지금은 모양만.
 * 완료한 날(초록 채움)과 연속 일수는 STEP 6에서 기록과 연결한다.
 */
export default function WeekBar({ streak, doneDays = [] }: { streak: number; doneDays?: number[] }) {
  const todayIdx = (new Date().getDay() + 6) % 7 // 월=0 … 일=6
  return (
    <div className="mb-3.5 flex items-center justify-between gap-2 rounded-btn bg-surface-2 p-3.5">
      <div className="flex gap-[5px]">
        {DAYS.map((d, i) => {
          const done = doneDays.includes(i)
          const today = i === todayIdx
          return (
            <div
              key={d}
              aria-label={`${d}요일${today ? ' (오늘)' : ''}${done ? ' 완료' : ''}`}
              className={[
                'grid size-[30px] place-items-center rounded-full text-[13px] leading-none',
                done
                  ? 'border-[1.5px] border-green bg-green font-bold text-white'
                  : today
                    ? 'border-2 border-green bg-surface font-extrabold text-green'
                    : 'border-[1.5px] border-line-2 bg-surface text-ink-2',
              ].join(' ')}
            >
              {d}
            </div>
          )
        })}
      </div>
      <div className="flex items-center gap-1.5 text-[13px] whitespace-nowrap text-ink-2">
        연속 <b className="text-[22px] font-extrabold text-green">{streak}</b>
      </div>
    </div>
  )
}
