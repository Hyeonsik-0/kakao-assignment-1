import { z } from 'zod'

export const TodoSchema = z.object({
  id: z.number(),
  text: z.string().min(1).max(100),
  completed: z.boolean(),
  date: z.string(), // ISO string (toISOString() 결과값)
})

export const TodoInputSchema = z
  .string()
  .min(1, '할 일을 입력해 주세요.')
  .max(100, '100자 이내로 입력해 주세요.')

// 스키마에서 타입 자동 생성 — 별도 interface 선언 불필요
export type Todo = z.infer<typeof TodoSchema>

export type Filter = 'all' | 'active' | 'completed'

export const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'active', label: '진행 중' },
  { value: 'completed', label: '완료' },
]
