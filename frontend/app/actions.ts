'use server'

import { revalidatePath } from 'next/cache'
import type { Todo } from './types'

const BACKEND_URL = process.env.BACKEND_URL
if (!BACKEND_URL) throw new Error('BACKEND_URL environment variable is not set')

export async function getTodos(): Promise<Todo[]> {
  const res = await fetch(`${BACKEND_URL}/todos`, { cache: 'no-store' })
  if (!res.ok) throw new Error(`Failed to fetch todos: ${res.status}`)
  return res.json() as Promise<Todo[]>
}

export async function getTodoById(id: string): Promise<Todo | null> {
  const res = await fetch(`${BACKEND_URL}/todos/${id}`, { cache: 'no-store' })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Failed to fetch todo: ${res.status}`)
  return res.json() as Promise<Todo>
}

export async function toggleTodo(id: number, completed: boolean): Promise<void> {
  const res = await fetch(`${BACKEND_URL}/todos/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed }),
  })
  if (!res.ok) throw new Error(`Failed to toggle todo: ${res.status}`)
  revalidatePath('/todos')
}
