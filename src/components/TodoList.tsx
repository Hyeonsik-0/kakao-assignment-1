import type { Todo } from '../schemas/todo'
import TodoItem from './TodoItem'

interface Props {
  todos: Todo[]
  currentPage: number
  itemsPerPage: number
  onPageChange: (page: number) => void
  isEditingId: number | null
  onToggleComplete: (id: number) => void
  onStartEdit: (id: number) => void
  onSaveEdit: (id: number, text: string) => void
  onDelete: (id: number) => void
}

export default function TodoList({
  todos,
  currentPage,
  itemsPerPage,
  onPageChange,
  isEditingId,
  onToggleComplete,
  onStartEdit,
  onSaveEdit,
  onDelete,
}: Props) {
  const totalPages = Math.max(1, Math.ceil(todos.length / itemsPerPage))
  const safePage = Math.min(currentPage, totalPages)
  const visibleTodos = todos.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage)

  return (
    <div className="mt-5 flex flex-col">
      <ul className="flex flex-col gap-2 min-h-[320px]">
        {todos.length === 0 ? (
          <li className="flex items-center justify-center h-full">
            <p className="text-center text-gray-300 text-[0.95rem]">
              등록된 할 일이 없습니다.
            </p>
          </li>
        ) : (
          visibleTodos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              isEditing={isEditingId === todo.id}
              onToggle={onToggleComplete}
              onStartEdit={onStartEdit}
              onSaveEdit={onSaveEdit}
              onDelete={onDelete}
            />
          ))
        )}
      </ul>

      <div className="flex justify-center gap-2 mt-4 min-h-[36px]">
        {totalPages > 1 &&
          Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => onPageChange(page)}
              className={`w-9 h-9 rounded-lg text-sm font-semibold transition-colors ${
                safePage === page
                  ? 'bg-[#7711D2] text-white'
                  : 'bg-[#7711D2]/10 text-[#7711D2] hover:bg-[#7711D2]/20'
              }`}
            >
              {page}
            </button>
          ))}
      </div>
    </div>
  )
}
