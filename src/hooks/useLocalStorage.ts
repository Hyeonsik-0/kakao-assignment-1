import { useState, useEffect } from 'react'

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  parse?: (raw: unknown) => T,
): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = localStorage.getItem(key)
      if (item === null) return initialValue
      const raw = JSON.parse(item) as unknown
      return parse ? parse(raw) : (raw as T)
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(storedValue))
    } catch {
      // 저장 실패 시 무시 (private 모드 등)
    }
  }, [key, storedValue])

  return [storedValue, setStoredValue]
}
