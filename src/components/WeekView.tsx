import { getWeekDates, isSameDate, isToday, getTodoCountForDate } from '../utils/dateUtils'
import type { Todo } from '../schemas/todo'
import DayButton from './DayButton'

interface Props {
  weekStart: Date
  currentDate: Date
  todos: Todo[]
  onSelectDate: (date: Date) => void
}

export default function WeekView({ weekStart, currentDate, todos, onSelectDate }: Props) {
  const weekDates = getWeekDates(weekStart)

  return (
    <div className="grid grid-cols-7 gap-2 mb-6">
      {weekDates.map((date, i) => (
        <DayButton
          key={i}
          date={date}
          isSelected={isSameDate(date, currentDate)}
          isToday={isToday(date)}
          todoCount={getTodoCountForDate(todos, date)}
          onClick={() => onSelectDate(date)}
        />
      ))}
    </div>
  )
}
