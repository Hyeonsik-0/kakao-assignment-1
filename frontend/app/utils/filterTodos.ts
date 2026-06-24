import type { Todo } from '@/app/types'

export type FilterType = 'all' | 'week' | 'date'
export type SortType = 'none' | 'deadline'

// 이번 주 월~일 범위 계산 (Asia/Seoul today 기준, Date.UTC 사용)
export function getThisWeekRange(today: string): { start: string; end: string } {
  const [y, m, d] = today.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  const day = date.getUTCDay() // 0=Sun, 1=Mon...
  const diffToMon = day === 0 ? -6 : 1 - day
  const mon = new Date(date)
  mon.setUTCDate(date.getUTCDate() + diffToMon)
  const sun = new Date(mon)
  sun.setUTCDate(mon.getUTCDate() + 6)
  const fmt = (dt: Date) => dt.toISOString().slice(0, 10)
  return { start: fmt(mon), end: fmt(sun) }
}

export function applyFilter(
  todos: Todo[],
  filter: FilterType,
  today: string,
  specificDate?: string,
): Todo[] {
  if (filter === 'all') return todos
  if (filter === 'week') {
    const { start, end } = getThisWeekRange(today)
    return todos.filter(
      (t) => t.deadline !== null && t.deadline >= start && t.deadline <= end,
    )
  }
  if (filter === 'date' && specificDate) {
    return todos.filter((t) => t.deadline === specificDate)
  }
  return todos
}

export function applySort(todos: Todo[], sort: SortType): Todo[] {
  if (sort !== 'deadline') return todos
  return [...todos].sort((a, b) => {
    if (a.deadline === null && b.deadline === null) return 0
    if (a.deadline === null) return 1
    if (b.deadline === null) return -1
    return a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : 0
  })
}

export function normalizeParams(sp: Record<string, string | string[] | undefined>): {
  filter: FilterType
  sort: SortType
  date: string | undefined
  dateWasInvalid: boolean
} {
  const raw = (key: string) => {
    const v = sp[key]
    return Array.isArray(v) ? v[0] : v
  }
  const rawFilter = raw('filter')
  const rawSort = raw('sort')
  const rawDate = raw('date')

  const filter = (['all', 'week', 'date'] as FilterType[]).includes(rawFilter as FilterType)
    ? (rawFilter as FilterType)
    : 'all'

  const sort = (['none', 'deadline'] as SortType[]).includes(rawSort as SortType)
    ? (rawSort as SortType)
    : 'none'

  const date = rawDate

  // 날짜 유효성 검사: 형식 + round-trip 체크 (2026-13-45 같은 불가능한 날짜 차단)
  const isValidDate = (d: string | undefined): boolean => {
    if (!d?.match(/^\d{4}-\d{2}-\d{2}$/)) return false
    const parsed = new Date(`${d}T00:00:00Z`)
    if (isNaN(parsed.getTime())) return false
    return parsed.toISOString().slice(0, 10) === d
  }

  // filter=date인데 date 불량이면 all로 폴백
  const finalFilter = filter === 'date' && !isValidDate(date) ? 'all' : filter

  // finalFilter가 date가 아니면 date 파라미터를 잔류시키지 않음
  return {
    filter: finalFilter,
    sort,
    date: finalFilter === 'date' ? date : undefined,
    dateWasInvalid: filter === 'date' && finalFilter === 'all',
  }
}
