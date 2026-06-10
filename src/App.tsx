import { useState } from 'react'
import { useLocalStorage } from './hooks/useLocalStorage'
import { getMonday, isSameDate } from './utils/dateUtils'
import { z } from 'zod'
import { TodoSchema, TodoInputSchema } from './schemas/todo'
import type { Todo, Filter } from './schemas/todo'
import DateNavigation from './components/DateNavigation'
import WeekView from './components/WeekView'
import TodoInput from './components/TodoInput'
import FilterTabs from './components/FilterTabs'
import TodoList from './components/TodoList'

const ITEMS_PER_PAGE = 5

export default function App() {
  const [todos, setTodos] = useLocalStorage<Todo[]>('ka2_todos', [], (raw) => {
    const result = z.array(TodoSchema).safeParse(raw)
    return result.success ? result.data : []
  })
  const [nextId, setNextId] = useLocalStorage<number>('ka2_nextId', 1)
  const [currentFilter, setCurrentFilter] = useState<Filter>('all')
  const [currentDate, setCurrentDate] = useState<Date>(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  })
  const [weekStart, setWeekStart] = useState<Date>(() => getMonday(new Date()))
  const [isEditingId, setIsEditingId] = useState<number | null>(null)
  const [currentPage, setCurrentPage] = useState<number>(1)

  // ── CRUD ──────────────────────────────────────────────────────────────────

  const addTodo = (text: string): string | null => {
    const result = TodoInputSchema.safeParse(text)
    if (!result.success) return result.error.issues[0].message

    const newTodo: Todo = {
      id: nextId,
      text: result.data,
      completed: false,
      date: currentDate.toISOString(),
    }
    setTodos((prev) => [...prev, newTodo])
    setNextId((prev) => prev + 1)
    return null
  }

  const deleteTodo = (id: number): void => {
    setTodos((prev) => prev.filter((t) => t.id !== id))
    setIsEditingId(null)
  }

  const toggleComplete = (id: number): void => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    )
  }

  const saveEdit = (id: number, text: string): void => {
    const trimmed = text.trim()
    if (!trimmed) return
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, text: trimmed } : t)),
    )
    setIsEditingId(null)
  }

  // ── 날짜 / 주 ─────────────────────────────────────────────────────────────

  const changeWeek = (dir: -1 | 1): void => {
    setWeekStart((prev) => {
      const d = new Date(prev)
      d.setDate(d.getDate() + dir * 7)
      return d
    })
  }

  const selectDate = (date: Date): void => {
    const d = new Date(date)
    d.setHours(0, 0, 0, 0)
    setCurrentDate(d)
    setIsEditingId(null)
    setCurrentPage(1)
  }

  // ── 필터 ──────────────────────────────────────────────────────────────────

  const handleSetFilter = (filter: Filter): void => {
    setCurrentFilter(filter)
    setIsEditingId(null)
    setCurrentPage(1)
  }

  // ── 파생 상태 ─────────────────────────────────────────────────────────────

  const filteredTodos = todos
    .filter((t) => isSameDate(new Date(t.date), currentDate))
    .filter((t) => {
      if (currentFilter === 'active') return !t.completed
      if (currentFilter === 'completed') return t.completed
      return true
    })

  // ── 렌더 ──────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#EDE8FF] flex justify-center py-[60px] px-4">
      <div className="w-full max-w-[560px]">
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <h1 className="text-[2rem] font-bold text-[#7711D2] mb-6 tracking-tight text-center">
            Todo List
          </h1>

          <DateNavigation weekStart={weekStart} onChangeWeek={changeWeek} />

          <WeekView
            weekStart={weekStart}
            currentDate={currentDate}
            todos={todos}
            onSelectDate={selectDate}
          />

          <TodoInput onAdd={addTodo} />

          <FilterTabs currentFilter={currentFilter} onSetFilter={handleSetFilter} />

          <TodoList
            todos={filteredTodos}
            currentPage={currentPage}
            itemsPerPage={ITEMS_PER_PAGE}
            onPageChange={setCurrentPage}
            isEditingId={isEditingId}
            onToggleComplete={toggleComplete}
            onStartEdit={(id: number) => setIsEditingId(id)}
            onSaveEdit={saveEdit}
            onDelete={deleteTodo}
          />
        </div>
      </div>
    </div>
  )
}
