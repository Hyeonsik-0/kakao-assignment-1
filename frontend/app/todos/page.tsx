import { Suspense } from 'react'
import Link from 'next/link'
import { getTodos } from '@/app/actions'
import TodoItem from './TodoItem'
import CompletedSection from './CompletedSection'
import FilterControls from './FilterControls'
import EmptyState from './EmptyState'
import { normalizeParams, applyFilter, applySort } from '@/app/utils/filterTodos'

export default async function TodosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const todos = await getTodos()
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' })

  const { filter, sort, date, dateWasInvalid } = normalizeParams(sp)
  const filtered = applySort(applyFilter(todos, filter, today, date), sort)

  const active = filtered.filter((t) => !t.completed)
  const completed = filtered.filter((t) => t.completed)

  return (
    <div className="max-w-2xl mx-auto pb-10 px-4">
      <div className="sticky top-0 z-40 bg-background border-b border-border-default -mx-4 px-4 py-4 mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Todo 목록</h1>
        <Link
          href="/todos/new"
          className="rounded px-4 py-2 text-sm text-text-on-accent bg-accent-primary hover:bg-accent-primary-hover transition-colors"
        >
          새 Todo 추가
        </Link>
      </div>

      <Suspense>
        <FilterControls
          currentFilter={filter}
          currentSort={sort}
          currentDate={date}
          today={today}
          dateWasInvalid={dateWasInvalid}
        />
      </Suspense>

      {todos.length === 0 ? (
        <EmptyState
          icon={
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10">
              <circle cx="10" cy="10" r="8" />
              <line x1="10" y1="6" x2="10" y2="14" />
              <line x1="6" y1="10" x2="14" y2="10" />
            </svg>
          }
          title="아직 할 일이 없어요"
          description="첫 번째 Todo를 추가해보세요"
          ctaLabel="새 Todo 추가"
          ctaHref="/todos/new"
        />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 space-y-2">
          <p className="text-text-secondary">조건에 맞는 Todo가 없습니다.</p>
          <p className="text-sm text-text-secondary">
            필터를 해제하면 모든 항목을 볼 수 있습니다.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {active.length > 0 ? (
            <ul className="bg-surface-card rounded-card shadow-card">
              {active.map((todo) => (
                <TodoItem key={todo.id} todo={todo} today={today} applyOverdueColor={true} />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10">
                  <circle cx="10" cy="10" r="8" />
                  <path d="M6.5 10.5l2.5 2.5 4.5-4.5" />
                </svg>
              }
              title="모든 할 일을 완료했어요!"
              description="오늘도 수고하셨습니다"
            />
          )}

          {completed.length > 0 && (
            <CompletedSection
              todos={completed}
              today={today}
              defaultOpen={active.length === 0}
            />
          )}
        </div>
      )}
    </div>
  )
}
