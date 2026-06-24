'use client'

import { useState } from 'react'
import TodoItem from './TodoItem'
import type { Todo } from '@/app/types'

type Props = {
  todos: Todo[]
  today: string
  defaultOpen: boolean
}

export default function CompletedSection({ todos, today, defaultOpen }: Props) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-1.5 cursor-pointer select-none text-sm text-text-secondary mb-3 hover:text-text-primary transition-colors"
        aria-expanded={isOpen}
        aria-controls="completed-section"
      >
        <svg
          className={`w-3.5 h-3.5 transition-transform duration-300 ${isOpen ? 'rotate-90' : ''}`}
          viewBox="0 0 12 12"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M4.5 2L9 6l-4.5 4V2z" />
        </svg>
        완료 ({todos.length})
      </button>

      {/* grid-template-rows 트랜지션으로 레이아웃 점프 없는 smooth 애니메이션 */}
      <div
        style={{
          display: 'grid',
          gridTemplateRows: isOpen ? '1fr' : '0fr',
          transition: 'grid-template-rows 300ms ease',
        }}
      >
        <div
          id="completed-section"
          style={{ overflow: 'hidden' }}
          {...(!isOpen ? { inert: true } : {})}
        >
          <ul className="bg-surface-card rounded-card shadow-card">
            {todos.map((todo) => (
              <TodoItem key={todo.id} todo={todo} today={today} applyOverdueColor={false} />
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
