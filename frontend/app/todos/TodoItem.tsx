'use client'

import { useOptimistic, useTransition, useState, useRef } from 'react'
import Link from 'next/link'
import { LazyMotion, domAnimation, m, MotionConfig, useReducedMotion } from 'motion/react'
import DeleteButton from './DeleteButton'
import { toggleTodo } from '@/app/actions'
import { useToast } from '@/app/toast-provider'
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
  const [pendingTarget, setPendingTarget] = useState<boolean | null>(null)
  const displayChecked = pendingTarget ?? optimisticCompleted
  const [, startTransition] = useTransition()
  const prefersReducedMotion = useReducedMotion()
  const busyRef = useRef(false)
  const { showToast } = useToast()

  function handleToggle() {
    if (busyRef.current || pendingTarget !== null) return  // 처리 중 재클릭 무시

    const next = !todo.completed
    busyRef.current = true
    if (!prefersReducedMotion) {
      // 체크/언체크 모두 애니메이션 먼저 → onAnimationComplete에서 서버 호출
      // busyRef 해제는 onAnimationComplete의 finally에서 수행
      setPendingTarget(next)
    } else {
      // reduced-motion: 즉시 서버 호출
      startTransition(async () => {
        try {
          setOptimisticCompleted(next)
          await toggleTodo(todo.id, next)
        } catch {
          setOptimisticCompleted(!next)
          showToast('상태 변경에 실패했습니다.')
        } finally {
          busyRef.current = false
        }
      })
    }
  }

  return (
    <li className="group/item flex items-center gap-3 border-b border-border-default last:border-b-0 px-4 py-3 transition-colors hover:bg-surface-hover first:rounded-t-card last:rounded-b-card">
      <button
        type="button"
        role="checkbox"
        aria-checked={displayChecked}
        aria-label={todo.title}
        onClick={handleToggle}
        className="relative flex-shrink-0 w-5 h-5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        <span className={`absolute inset-0 rounded border-2 transition-colors duration-200 ${
          displayChecked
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
                animate={{ strokeDashoffset: displayChecked ? 0 : 16 }}
                transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
                onAnimationComplete={() => {
                  if (pendingTarget === null) return
                  const target = pendingTarget
                  setPendingTarget(null)
                  startTransition(async () => {
                    try {
                      setOptimisticCompleted(target)
                      await toggleTodo(todo.id, target)
                    } catch {
                      setOptimisticCompleted(!target)
                      showToast('상태 변경에 실패했습니다.')
                    } finally {
                      busyRef.current = false
                    }
                  })
                }}
              />
            </svg>
          </LazyMotion>
        </MotionConfig>
      </button>

      <Link
        href={`/todos/${todo.id}`}
        className={`flex-1 hover:underline transition-colors duration-200 ${
          displayChecked ? 'line-through text-text-muted' : 'font-medium'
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
