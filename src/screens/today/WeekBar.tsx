import { weekOf } from '../../lib/records'

const DAYS = ['월', '화', '수', '목', '금', '토', '일']

interface Props {
  today: string
  /** 말씀을 연 날 (로딩 중이면 undefined) */
  opened?: ReadonlySet<string>
  streak: number
}

/**
 * 주간 연속 바 (DESIGN.md 4장 ①-4): 이번 주 월~일.
 * 말씀을 연 날 = 초록 채움 (연속일과 같은 기준), 오늘 = 초록 테두리(열었으면 채움 + 바깥 테두리).
 */
export default function WeekBar({ today, opened, streak }: Props) {
  const week = weekOf(today)
  return (
    <div className="mb-3.5 flex items-center justify-between gap-2 rounded-btn bg-surface-2 p-3.5">
      <div className="flex gap-[5px]">
        {week.map((date, i) => {
          const done = !!opened?.has(date)
          const isToday = date === today
          return (
            <div
              key={date}
              aria-label={`${DAYS[i]}요일${isToday ? ' (오늘)' : ''}${done ? ' 말씀 읽음' : ''}`}
              className={[
                'grid size-[30px] place-items-center rounded-full text-[13px] leading-none',
                done
                  ? 'border-[1.5px] border-green bg-green font-bold text-white'
                  : isToday
                    ? 'border-2 border-green bg-surface font-extrabold text-green'
                    : 'border-[1.5px] border-line-2 bg-surface text-ink-2',
                done && isToday ? 'outline-2 outline-offset-2 outline-green' : '',
              ].join(' ')}
            >
              {DAYS[i]}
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
