import { FILTERS } from '../schemas/todo'
import type { Filter } from '../schemas/todo'

interface Props {
  currentFilter: Filter
  onSetFilter: (filter: Filter) => void
}

export default function FilterTabs({ currentFilter, onSetFilter }: Props) {
  return (
    <div className="flex gap-1 mt-4 mb-4 bg-[#7711D2]/10 rounded-xl p-1">
      {FILTERS.map(({ value, label }) => (
        <button
          key={value}
          onClick={() => onSetFilter(value)}
          className={[
            'flex-1 py-2 px-4 text-[0.95rem] font-semibold cursor-pointer transition-all rounded-lg',
            currentFilter === value
              ? 'bg-white text-[#7711D2] shadow-sm'
              : 'text-[#51336B] hover:text-[#7711D2]',
          ].join(' ')}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
