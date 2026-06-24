'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useCallback, useEffect } from 'react'
import type { FilterType, SortType } from '@/app/utils/filterTodos'
import { useToast } from '@/app/toast-provider'

type Props = {
  currentFilter: FilterType
  currentSort: SortType
  currentDate: string | undefined
  today: string
  dateWasInvalid: boolean
}

export default function FilterControls({
  currentFilter,
  currentSort,
  currentDate,
  today,
  dateWasInvalid,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { showToast } = useToast()

  useEffect(() => {
    if (dateWasInvalid) {
      showToast('잘못된 날짜입니다. 전체 목록을 표시합니다.', 'error')
    }
  }, [dateWasInvalid, showToast])

  const updateParam = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString())
      for (const [key, value] of Object.entries(updates)) {
        if (value === null) params.delete(key)
        else params.set(key, value)
      }
      const qs = params.toString()
      router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false })
    },
    [router, pathname, searchParams],
  )

  const handleFilterClick = (f: FilterType) => {
    if (f === 'all') {
      updateParam({ filter: null, date: null })
    } else if (f === 'week') {
      updateParam({ filter: 'week', date: null })
    } else {
      // date — keep existing date or default to today
      updateParam({ filter: 'date', date: currentDate ?? today })
    }
  }

  const filterLabels: Record<FilterType, string> = {
    all: '전체',
    week: '이번 주',
    date: '날짜 선택',
  }

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      {/* 필터 버튼 그룹 */}
      <div className="flex gap-1">
        {(['all', 'week', 'date'] as FilterType[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => handleFilterClick(f)}
            className={`px-3 py-1.5 rounded text-sm transition-colors ${
              currentFilter === f
                ? 'bg-accent-primary text-text-on-accent'
                : 'bg-surface-muted text-text-secondary hover:bg-surface-hover'
            }`}
          >
            {filterLabels[f]}
          </button>
        ))}
      </div>

      {/* 특정 날짜 input */}
      {currentFilter === 'date' && (
        <input
          type="date"
          value={currentDate ?? today}
          onChange={(e) => updateParam({ date: e.target.value })}
          className="rounded border border-border-default px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-border-focus"
        />
      )}

      {/* 정렬 토글 */}
      <button
        type="button"
        onClick={() =>
          updateParam({ sort: currentSort === 'deadline' ? null : 'deadline' })
        }
        className={`ml-auto px-3 py-1.5 rounded text-sm transition-colors ${
          currentSort === 'deadline'
            ? 'bg-accent-primary text-text-on-accent'
            : 'bg-surface-muted text-text-secondary hover:bg-surface-hover'
        }`}
      >
        마감일순
      </button>
    </div>
  )
}
