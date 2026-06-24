'use client'

import { useOptimistic, useTransition, useState } from 'react'
import Link from 'next/link'
import { LazyMotion, domAnimation, m, MotionConfig, useReducedMotion } from 'motion/react'
import DeleteButton from './DeleteButton'
import { toggleTodo } from '@/app/actions'
import { formatDeadline } from '@/app/utils/formatDeadline'
import type { Todo } from '@/app/types'

function DeadlineBadge({ deadline, today, applyOverdueColor }: {
  deadline: string
  today: string
  applyOverdueColor: boolean
}) {
  const { dday, date, isOverdue: overdue } = formatDeadline(deadline, today)

  const [dy, dm, dd] = deadline.split('-').map(Number)
  const [ty, tm, td] = today.split('-').map(Number)
  const diff = Math.round((Date.UTC(dy, dm - 1, dd) - Date.UTC(ty, tm - 1, td)) / 86400000)

  let colorClass = 'text-text-secondary'
  if (applyOverdueColor) {
    if (overdue) {
      colorClass = 'text-status-overdue'
    } else if (diff >= 0 && diff <= 3) {
      colorClass = 'text-status-dday'
    }
  }

  return (
    <span className={`text-sm ${colorClass}`}>
      {dday} <span className="text-text-muted">({date})</span>
    </span>
  )
}

type Props = { todo: Todo; today: string; applyOverdueColor: boolean }

export default function TodoItem({ todo, today, applyOverdueColor }: Props) {
  const [optimisticCompleted, setOptimisticCompleted] = useOptimistic(todo.completed)
  const [justToggled, setJustToggled] = useState(false)
  const [, startTransition] = useTransition()
  const prefersReducedMotion = useReducedMotion()

  function handleToggle() {
    const next = !todo.completed
    if (next && !prefersReducedMotion) {
      // 체크: 먼저 애니메이션 500ms 재생 → 그 후 서버 요청
      setJustToggled(true)
      setTimeout(() => {
        startTransition(async () => {
          setOptimisticCompleted(true)
          await toggleTodo(todo.id, true)
        })
      }, 500)
    } else {
      // 언체크 또는 reduced-motion: 즉시 서버 요청
      startTransition(async () => {
        setOptimisticCompleted(next)
        await toggleTodo(todo.id, next)
      })
    }
  }

  return (
    <li className="group/item flex items-center gap-3 border-b border-border-default last:border-b-0 px-4 py-3 transition-colors hover:bg-surface-hover first:rounded-t-card last:rounded-b-card">
      <button
        type="button"
        role="checkbox"
        aria-checked={todo.completed || justToggled || optimisticCompleted}
        aria-label={todo.title}
        onClick={handleToggle}
        className="relative flex-shrink-0 w-5 h-5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        <span className={`absolute inset-0 rounded border-2 transition-colors duration-200 ${
          (todo.completed || justToggled || optimisticCompleted)
            ? 'bg-accent-primary border-accent-primary'
            : 'bg-white border-border-default'
        }`} />
        <MotionConfig reducedMotion="user">
          <LazyMotion features={domAnimation}>
            <svg
              className="absolute inset-0 w-full h-full"
              viewBox="0 0 20 20"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <m.path
                d="M5 10l3.5 3.5L15 7"
                strokeDasharray="16"
                initial={false}
                animate={{ strokeDashoffset: (todo.completed || justToggled || optimisticCompleted) ? 0 : 16 }}
                transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
              />
            </svg>
          </LazyMotion>
        </MotionConfig>
      </button>

      <Link
        href={`/todos/${todo.id}`}
        className={`flex-1 hover:underline transition-colors duration-200 ${
          (todo.completed || justToggled || optimisticCompleted) ? 'line-through text-text-muted' : 'font-medium'
        }`}
      >
        {todo.title}
      </Link>

      {todo.deadline !== null && (
        <DeadlineBadge deadline={todo.deadline} today={today} applyOverdueColor={applyOverdueColor} />
      )}
      <DeleteButton id={todo.id} />
    </li>
  )
}
