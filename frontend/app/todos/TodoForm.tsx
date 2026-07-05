'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Todo } from '@/app/types'
import { useToast } from '@/app/toast-provider'

type Props =
  | { mode: 'create' }
  | { mode: 'edit'; todo: Todo }

export default function TodoForm(props: Props) {
  const { mode } = props
  const router = useRouter()
  const { showToast } = useToast()

  const [title, setTitle] = useState(mode === 'edit' ? props.todo.title : '')
  const todayStr = new Date().toISOString().split('T')[0]
  const [deadline, setDeadline] = useState(mode === 'edit' ? (props.todo.deadline ?? '') : todayStr)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<{ title?: string; deadline?: string }>({})

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const newErrors: { title?: string; deadline?: string } = {}
    if (!title.trim()) newErrors.title = '제목을 입력해주세요.'
    if (!deadline) newErrors.deadline = '마감일을 입력해주세요.'
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setSubmitting(true)
    try {
      const res =
        mode === 'create'
          ? await fetch('/api/todos', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ title, deadline }),
            })
          : await fetch(`/api/todos?id=${props.todo.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ title, deadline }),
            })

      if (res.ok) {
        if (mode === 'create') {
          showToast('Todo가 추가되었습니다.', 'success')
          router.push('/todos')
        } else {
          showToast('Todo가 수정되었습니다.', 'success')
          router.refresh()
          router.push('/todos')
        }
      } else {
        showToast(mode === 'create' ? '생성에 실패했습니다.' : '수정에 실패했습니다.')
      }
    } catch {
      showToast('네트워크 오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto py-10 px-4">
      <h1 className="text-2xl font-bold mb-6">{mode === 'create' ? 'Todo 추가' : 'Todo 수정'}</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="title">
            제목
          </label>
          <input
            id="title"
            type="text"
            required
            maxLength={255}
            placeholder={mode === 'create' ? '할 일을 입력하세요' : undefined}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }))
            }}
            className="w-full rounded border border-border-default px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-border-focus"
          />
          {errors.title && <p className="mt-1 text-sm text-accent-danger">{errors.title}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="deadline">
            마감일
          </label>
          <input
            id="deadline"
            type="date"
            required
            value={deadline}
            onChange={(e) => {
              setDeadline(e.target.value)
              if (errors.deadline) setErrors((prev) => ({ ...prev, deadline: undefined }))
            }}
            className="w-full rounded border border-border-default px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-border-focus"
          />
          {errors.deadline && <p className="mt-1 text-sm text-accent-danger">{errors.deadline}</p>}
        </div>
        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded px-4 py-2 text-sm text-text-on-accent bg-accent-primary hover:bg-accent-primary-hover transition-colors disabled:opacity-50"
          >
            {mode === 'create'
              ? submitting ? '생성 중...' : '생성'
              : submitting ? '저장 중...' : '저장'}
          </button>
          <button
            type="button"
            onClick={() => router.push('/todos')}
            className="rounded px-4 py-2 text-sm text-text-primary bg-surface-muted hover:bg-surface-hover transition-colors"
          >
            취소
          </button>
        </div>
      </form>
    </div>
  )
}
