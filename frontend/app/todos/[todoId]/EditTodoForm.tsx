'use client'

import type { Todo } from '@/app/types'
import TodoForm from '@/app/todos/TodoForm'

type Props = {
  todo: Todo
}

export default function EditTodoForm({ todo }: Props) {
  return <TodoForm mode="edit" todo={todo} />
}
