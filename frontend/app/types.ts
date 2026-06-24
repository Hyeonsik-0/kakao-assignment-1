export type Todo = {
  id: number
  title: string
  completed: boolean
  deadline: string | null  // ISO date YYYY-MM-DD (FastAPI date → JSON string)
}
