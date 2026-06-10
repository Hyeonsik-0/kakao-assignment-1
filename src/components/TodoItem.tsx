import { useState, useEffect, useRef } from 'react'
import type { Todo } from '../schemas/todo'

interface Props {
  todo: Todo
  isEditing: boolean
  onToggle: (id: number) => void
  onStartEdit: (id: number) => void
  onSaveEdit: (id: number, text: string) => void
  onDelete: (id: number) => void
}

export default function TodoItem({
  todo,
  isEditing,
  onToggle,
  onStartEdit,
  onSaveEdit,
  onDelete,
}: Props) {
  const [editText, setEditText] = useState(todo.text)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isEditing) {
      setEditText(todo.text)
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [isEditing, todo.text])

  return (
    <li
      className={`flex items-center gap-3 rounded-xl px-4 py-3.5 transition-all ${
        todo.completed
          ? 'bg-[#7711D2]/5 shadow-sm'
          : 'bg-white shadow-sm hover:shadow-md'
      }`}
    >
      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          value={editText}
          onChange={(e) => setEditText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && onSaveEdit(todo.id, editText)}
          maxLength={100}
          className="flex-1 text-base px-2.5 py-1 rounded-md outline-none bg-[#7711D2]/10 focus:ring-2 focus:ring-[#7711D2]/50"
        />
      ) : (
        <span
          className={`flex-1 text-base break-words ${
            todo.completed ? 'line-through text-gray-400' : 'text-[#302D33]'
          }`}
        >
          {todo.text}
        </span>
      )}

      <div className="flex gap-1.5 flex-shrink-0">
        <button
          onClick={() => onToggle(todo.id)}
          disabled={isEditing}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
            todo.completed
              ? 'bg-[#51336B] text-white hover:bg-[#302638]'
              : 'bg-[#7711D2] text-white hover:bg-[#692C9E]'
          }`}
        >
          {todo.completed ? '취소' : '완료'}
        </button>

        <button
          onClick={() => (isEditing ? onSaveEdit(todo.id, editText) : onStartEdit(todo.id))}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
            isEditing
              ? 'bg-[#7711D2] text-white hover:bg-[#692C9E]'
              : 'bg-[#7711D2]/10 text-[#7711D2] hover:bg-[#7711D2]/20'
          }`}
        >
          {isEditing ? '저장' : '수정'}
        </button>

        <button
          onClick={() => onDelete(todo.id)}
          className="px-3 py-1.5 text-xs font-semibold rounded-md bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
        >
          삭제
        </button>
      </div>
    </li>
  )
}
