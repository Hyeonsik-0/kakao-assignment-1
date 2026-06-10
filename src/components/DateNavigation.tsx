import { formatWeekRange } from '../utils/dateUtils'

interface Props {
  weekStart: Date
  onChangeWeek: (dir: -1 | 1) => void
}

export default function DateNavigation({ weekStart, onChangeWeek }: Props) {
  return (
    <div className="flex items-center justify-between mb-6 gap-3">
      <button
        onClick={() => onChangeWeek(-1)}
        className="px-4 py-2.5 text-sm font-semibold bg-[#7711D2]/10 text-[#7711D2] rounded-lg hover:bg-[#7711D2]/20 active:scale-[0.95] transition-all"
      >
        ← 이전
      </button>
      <span className="flex-1 text-center text-base font-semibold text-[#7711D2]">
        {formatWeekRange(weekStart)}
      </span>
      <button
        onClick={() => onChangeWeek(1)}
        className="px-4 py-2.5 text-sm font-semibold bg-[#7711D2]/10 text-[#7711D2] rounded-lg hover:bg-[#7711D2]/20 active:scale-[0.95] transition-all"
      >
        다음 →
      </button>
    </div>
  )
}
