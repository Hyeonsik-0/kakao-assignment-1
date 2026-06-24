'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useToast } from '@/app/toast-provider'

export default function DeleteButton({ id }: { id: number }) {
  const router = useRouter()
  const { showToast } = useToast()
  const [deleting, setDeleting] = useState(false)

  async function handleClick() {
    if (deleting) return
    if (!window.confirm('정말 삭제하시겠습니까?')) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/todos?id=${id}`, { method: 'DELETE' })
      if (res.ok) {
        showToast('Todo가 삭제되었습니다.', 'success')
        router.refresh()
      } else {
        showToast('삭제에 실패했습니다.')
      }
    } catch {
      showToast('네트워크 오류가 발생했습니다.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={deleting}
      aria-label="삭제"
      className="opacity-60 text-text-muted group-hover/item:opacity-100 group-hover/item:text-accent-danger focus-visible:opacity-100 focus-visible:text-accent-danger transition disabled:opacity-30 disabled:cursor-not-allowed disabled:text-text-muted"
    >
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
      </svg>
    </button>
  )
}
