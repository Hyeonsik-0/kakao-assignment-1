'use client'

import { createContext, useContext, useState, useCallback, useRef, ReactNode } from 'react'

const TOAST_SHOW_MS = 3000
const TOAST_EXIT_MS = 200

type ToastContextType = {
  showToast: (message: string, type?: 'error' | 'success') => void
}

type ToastState = { id: number; message: string; type: 'error' | 'success' }

const ToastContext = createContext<ToastContextType | null>(null)

export function useToast(): ToastContextType {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null)
  const [isExiting, setIsExiting] = useState(false)
  const showTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const idRef = useRef(0)

  const showToast = useCallback((msg: string, type: 'error' | 'success' = 'error') => {
    if (showTimerRef.current) clearTimeout(showTimerRef.current)
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current)

    idRef.current += 1
    setIsExiting(false)
    setToast({ id: idRef.current, message: msg, type })

    showTimerRef.current = setTimeout(() => {
      setIsExiting(true)
      exitTimerRef.current = setTimeout(() => {
        setToast(null)
        setIsExiting(false)
      }, TOAST_EXIT_MS)
    }, TOAST_SHOW_MS)
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`toast-animated fixed top-20 left-1/2 -translate-x-1/2 text-text-on-accent px-4 py-2 rounded shadow-lg z-50 flex items-center gap-2 ${
            toast.type === 'success' ? 'bg-accent-primary' : 'bg-accent-danger'
          }`}
          style={{
            animation: isExiting
              ? `toast-exit ${TOAST_EXIT_MS}ms ease forwards`
              : `toast-enter ${TOAST_EXIT_MS}ms ease forwards`,
          }}
        >
          {toast.type === 'success' ? (
            <svg
              className="w-4 h-4 flex-shrink-0"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 8l3.5 3.5L13 5" />
            </svg>
          ) : (
            <svg
              className="w-4 h-4 flex-shrink-0"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          )}
          {toast.message}
        </div>
      )}
    </ToastContext.Provider>
  )
}
