import { notFound } from 'next/navigation'
import { getTodoById } from '@/app/actions'
import EditTodoForm from './EditTodoForm'

export default async function Page({
  params,
}: {
  params: Promise<{ todoId: string }>
}) {
  const { todoId } = await params
  const todo = await getTodoById(todoId)

  if (todo === null) {
    notFound()
  }

  return <EditTodoForm todo={todo} />
}
