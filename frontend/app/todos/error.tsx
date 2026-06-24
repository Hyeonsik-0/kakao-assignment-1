'use client'

import { useEffect } from 'react'

export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string }
  unstable_retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="max-w-2xl mx-auto py-10 px-4">
      <h2 className="text-xl font-bold text-accent-danger mb-4">오류가 발생했습니다</h2>
      <p className="text-text-primary mb-6">
        {error.message || '문제가 발생했습니다.'}
      </p>
      <div className="flex gap-4">
        <button
          onClick={() => unstable_retry()}
          className="rounded px-4 py-2 text-sm text-text-on-accent bg-accent-primary hover:bg-accent-primary-hover transition-colors"
        >
          다시 시도
        </button>
        <a
          href="/todos"
          className="rounded px-4 py-2 text-sm text-text-primary border border-border-default hover:bg-surface-muted transition-colors"
        >
          Todo 목록으로 돌아가기
        </a>
      </div>
    </div>
  )
}
