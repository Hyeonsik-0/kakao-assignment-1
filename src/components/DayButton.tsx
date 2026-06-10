const DAY_NAMES = ['월', '화', '수', '목', '금', '토', '일']

interface Props {
  date: Date
  isSelected: boolean
  isToday: boolean
  todoCount: number
  onClick: () => void
}

export default function DayButton({ date, isSelected, isToday, todoCount, onClick }: Props) {
  // getDay()는 0=일요일 기준이므로 0=월요일 기준으로 변환
  const dayIndex = (date.getDay() + 6) % 7

  return (
    <button
      onClick={onClick}
      className={[
        'flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl text-sm font-semibold transition-all',
        isSelected
          ? 'bg-[#7711D2] text-white shadow-md'
          : isToday
            ? 'bg-[#51336B] text-white hover:opacity-90'
            : 'bg-[#7711D2]/10 text-[#51336B] hover:bg-[#7711D2]/20',
      ]
        .join(' ')}
    >
      <span className="text-xs opacity-80">{DAY_NAMES[dayIndex]}</span>
      <span className="text-lg font-bold">{date.getDate()}</span>
      <span
        className={`text-xs px-1.5 py-0.5 rounded min-w-[20px] text-center ${
          isSelected || isToday ? 'bg-white/20' : 'bg-black/10'
        }`}
      >
        {todoCount}
      </span>
    </button>
  )
}
