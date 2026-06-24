export function formatDeadline(
  deadline: string,
  today?: string
): { dday: string; date: string; isOverdue: boolean } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
    return { dday: '', date: deadline, isOverdue: false }
  }

  const base = today ?? new Date().toLocaleDateString('en-CA')

  const [dy, dm, dd] = deadline.split('-').map(Number)
  const [ty, tm, td] = base.split('-').map(Number)

  const deadlineTs = Date.UTC(dy, dm - 1, dd)
  const todayTs = Date.UTC(ty, tm - 1, td)

  const diff = Math.round((deadlineTs - todayTs) / 86400000)

  let dday: string
  if (diff > 0) {
    dday = `D-${diff}`
  } else if (diff === 0) {
    dday = 'D-DAY'
  } else {
    dday = `D+${Math.abs(diff)}`
  }

  return { dday, date: deadline, isOverdue: diff < 0 }
}
