# 작업 계획: TodoForm 공유 컴포넌트로 폼 로직 중복 제거

## Context

`frontend/app/todos/new/page.tsx`(생성 폼)와 `frontend/app/todos/[todoId]/EditTodoForm.tsx`(수정 폼)는 폼 로직이 거의 완전히 중복되어 있다. state 관리, 검증 로직, 제출 핸들러, 마크업이 동일하며 차이는 소수다.

### 실제 코드에서 확인된 사실 (중요 — 사용자 제안 방향과 다른 부분 포함)
- **두 폼은 `app/actions.ts`의 server action을 쓰지 않는다.** `actions.ts`에는 `createTodo`/`updateTodo`가 **존재하지 않으며**(`getTodos`, `getTodoById`, `toggleTodo`만 있음), 두 폼 모두 클라이언트에서 직접 `fetch`를 호출한다.
  - 생성: `fetch('/api/todos', { method: 'POST', body: { title, deadline } })`
  - 수정: `fetch('/api/todos?id=${todo.id}', { method: 'PUT', body: { title, deadline } })`
  - **따라서 이번 작업은 server action 도입이 아니라 `fetch` 호출을 mode별로 분기하는 방식으로 진행한다.** (server action 전환은 별도 작업 — Open Questions 참고)
- `useToast().showToast(message, type?: 'error' | 'success')` — 기본값 `'error'`, 성공 시 `'success'` 명시.
- `Todo` 타입 (`app/types.ts`): `{ id: number; title: string; completed: boolean; deadline: string | null }`. `deadline`은 nullable이라 edit 폼은 `todo.deadline ?? ''`로 초기화한다.
- 수정 폼은 server component 래퍼 `app/todos/[todoId]/page.tsx`가 `getTodoById` 결과를 `todo: Todo` prop으로 넘겨준다. 이 래퍼는 **변경하지 않는다.**
- `frontend/AGENTS.md`: 이 프로젝트의 Next.js는 변경된 버전이다. **코드 작성 전 `node_modules/next/dist/docs/`의 관련 가이드를 반드시 읽어야 한다.** (특히 client component / `useRouter`(`next/navigation`) 사용 규약)

### 두 폼의 실제 차이점 (이것만 mode로 분기하면 됨)
| 항목 | create (`new/page.tsx`) | edit (`EditTodoForm.tsx`) |
|---|---|---|
| heading | `새 Todo 추가` | `Todo 수정` |
| 초기 title | `''` | `todo.title` |
| 초기 deadline | `''` | `todo.deadline ?? ''` |
| title input `placeholder` | `할 일을 입력하세요` | 없음 |
| fetch URL / method | `/api/todos` / `POST` | `/api/todos?id=${todo.id}` / `PUT` |
| 성공 토스트 | `Todo가 생성되었습니다.` | `Todo가 수정되었습니다.` |
| 실패 토스트 | `생성에 실패했습니다.` | `수정에 실패했습니다.` |
| 제출 버튼 라벨 | `생성` / `생성 중...` | `저장` / `저장 중...` |

그 외 (검증 로직, error state, input 스타일, 취소 버튼, 네트워크 오류 토스트, `router.refresh()` + `router.push('/todos')`)는 **완전히 동일**하다.

## Work Objectives
1. `frontend/app/todos/TodoForm.tsx` 공유 client component 신설.
2. `new/page.tsx`와 `EditTodoForm.tsx`를 `TodoForm`을 호출하는 얇은 래퍼로 축소.
3. 리팩터링 전후 동작(생성/수정/검증/토스트/리다이렉트)이 100% 동일하게 유지.

## Guardrails

### Must Have
- 기존 동작 완전 보존: 동일한 검증 메시지, 동일한 토스트 문구/타입, 동일한 `router.refresh()` 후 `router.push('/todos')` 순서.
- `TodoForm.tsx`는 `'use client'` 컴포넌트.
- 코드 작성 전 `node_modules/next/dist/docs/`의 client component / `next/navigation` 가이드 확인 (AGENTS.md 규약).
- 기존 className 문자열을 그대로 옮긴다 (디자인 토큰 `border-default`, `accent-primary` 등 변경 금지).

### Must NOT Have
- `app/actions.ts`에 `createTodo`/`updateTodo` server action 추가 금지 (이번 작업 범위 밖).
- `app/todos/[todoId]/page.tsx`(server 래퍼) 수정 금지.
- `app/types.ts` 수정 금지.
- 새 의존성 추가, fetch 방식을 server action으로 교체, API 엔드포인트 변경 금지.
- 폼 필드 추가/삭제, 검증 규칙 변경 금지.

## TodoForm.tsx 설계

### Props 인터페이스
```ts
type TodoFormProps =
  | { mode: 'create' }
  | { mode: 'edit'; todo: Todo }
```
discriminated union으로 `mode: 'edit'`일 때만 `todo`를 요구한다. (`mode: 'create'`에서 `todo` 접근을 타입 레벨로 차단)

### 컴포넌트 내부에서 mode로 분기할 값 (단일 진입점에서 계산)
- `heading`: `create` → `'새 Todo 추가'`, `edit` → `'Todo 수정'`
- `초기 title`: `create` → `''`, `edit` → `props.todo.title`
- `초기 deadline`: `create` → `''`, `edit` → `props.todo.deadline ?? ''`
- `submitLabel` / `submittingLabel`: `create` → `'생성'` / `'생성 중...'`, `edit` → `'저장'` / `'저장 중...'`
- `successMessage`: `create` → `'Todo가 생성되었습니다.'`, `edit` → `'Todo가 수정되었습니다.'`
- `failureMessage`: `create` → `'생성에 실패했습니다.'`, `edit` → `'수정에 실패했습니다.'`
- fetch 요청: `create` → `('/api/todos', 'POST')`, `edit` → `('/api/todos?id=${props.todo.id}', 'PUT')`
- title input `placeholder`: `create`만 `'할 일을 입력하세요'`, `edit`는 `undefined`(속성 생략과 동일)

### 공통으로 추출할 로직 (두 파일에서 동일하게 옮김)
1. state: `title`, `deadline`, `submitting`, `errors`(`{ title?; deadline? }`).
2. 검증: `!title.trim()` → 제목 에러, `!deadline` → 마감일 에러. 에러 있으면 `setErrors` 후 early return.
3. 제출 핸들러: `e.preventDefault()` → 검증 → `setSubmitting(true)` → `fetch`(headers `Content-Type: application/json`, body `JSON.stringify({ title, deadline })`) → `res.ok`이면 `showToast(successMessage, 'success')` + `router.refresh()` + `router.push('/todos')`, 아니면 `showToast(failureMessage)`; `catch` → `showToast('네트워크 오류가 발생했습니다.')`; `finally` → `setSubmitting(false)`.
4. 입력 onChange 시 해당 필드 에러 클리어 로직.
5. 마크업 전체: 바깥 `div`, heading `h1`, `form`, title/deadline input 블록(label + input + 에러 `p`), 제출/취소 버튼 블록. className은 기존 그대로.

## Task Flow
```
1. Next.js docs 확인 (AGENTS.md 규약)
2. TodoForm.tsx 작성 (공통 로직 + mode 분기)
3. new/page.tsx 를 <TodoForm mode="create" /> 래퍼로 축소
4. EditTodoForm.tsx 를 <TodoForm mode="edit" todo={todo} /> 래퍼로 축소
5. 타입체크/린트로 동작 동일성 검증
```

## Detailed TODOs

### TODO 1 — Next.js 가이드 확인
- `frontend/node_modules/next/dist/docs/`에서 client component 및 `next/navigation`(`useRouter`) 관련 가이드를 읽고 현 사용법(`'use client'`, `useRouter().push/refresh`)이 유효한지 확인.
- **Acceptance:** 사용 중인 `useRouter`/`'use client'` 패턴이 이 Next.js 버전에서 deprecate되지 않았음을 확인했고, 변경 필요 사항을 기록함.

### TODO 2 — `frontend/app/todos/TodoForm.tsx` 신설
- `'use client'` 선언, `import { useState } from 'react'`, `useRouter` from `next/navigation`, `useToast` from `@/app/toast-provider`, `type { Todo } from '@/app/types'`.
- 위 "TodoForm.tsx 설계"의 props union과 mode 분기 값, 공통 로직, 마크업을 그대로 구현.
- title input의 `placeholder`는 `mode === 'create' ? '할 일을 입력하세요' : undefined`.
- **Acceptance:**
  - `mode: 'create'`에서 `todo` prop 없이 컴파일됨, `mode: 'edit'`에서 `todo` 필수.
  - 8개 차이 항목이 모두 mode에 따라 올바른 값으로 렌더/요청됨.
  - 검증·토스트·리다이렉트 동작이 기존 두 파일과 문자열까지 동일.

### TODO 3 — `frontend/app/todos/new/page.tsx` 축소
- 폼 로직 전부 제거하고 `TodoForm`을 렌더하는 client 래퍼로 변경:
  ```tsx
  'use client'
  import TodoForm from '@/app/todos/TodoForm'
  export default function NewTodoPage() {
    return <TodoForm mode="create" />
  }
  ```
- **Acceptance:** `/todos/new` 라우트가 기존과 동일한 생성 폼을 렌더하고 생성 동작이 동일.

### TODO 4 — `frontend/app/todos/[todoId]/EditTodoForm.tsx` 축소
- `todo` prop을 받아 `TodoForm`에 전달하는 래퍼로 변경:
  ```tsx
  import type { Todo } from '@/app/types'
  import TodoForm from '@/app/todos/TodoForm'
  export default function EditTodoForm({ todo }: { todo: Todo }) {
    return <TodoForm mode="edit" todo={todo} />
  }
  ```
- `page.tsx` 래퍼의 `<EditTodoForm todo={todo} />` 호출 시그니처는 유지되므로 `page.tsx`는 무수정.
- **Acceptance:** `/todos/[todoId]` 라우트가 기존과 동일한 수정 폼을 렌더하고 수정 동작이 동일. `page.tsx` 변경 없음.

### TODO 5 — 검증
- `npm run lint` 및 타입체크(`npx tsc --noEmit` 또는 프로젝트 빌드)로 에러 0.
- 생성/수정 플로우 동작 동일성 점검(검증 메시지, 성공/실패/네트워크 토스트, 리다이렉트).
- **Acceptance:** 린트/타입 통과, create·edit 양쪽 동작이 리팩터링 전과 동일.

## 파일 구조 변경 요약
| 파일 | 변경 |
|---|---|
| `app/todos/TodoForm.tsx` | **신규 생성** |
| `app/todos/new/page.tsx` | 본문 축소 (래퍼화) |
| `app/todos/[todoId]/EditTodoForm.tsx` | 본문 축소 (래퍼화) |
| `app/todos/[todoId]/page.tsx` | 변경 없음 |
| `app/actions.ts`, `app/types.ts` | 변경 없음 |
- **삭제/이동 파일 없음.** `EditTodoForm.tsx`는 `page.tsx`가 import하므로 인라인 제거하지 않고 래퍼로 유지한다.

## Success Criteria
- `TodoForm.tsx` 하나에 폼 로직이 단일화되고, 두 래퍼는 각각 5줄 내외로 축소됨.
- create/edit 두 경로의 동작(검증·토스트 문구·타입·리다이렉트·API 요청)이 리팩터링 전과 바이트 단위로 동일.
- 린트·타입체크 통과, 삭제/이동된 파일 없음, 금지된 파일(`page.tsx` 래퍼, `actions.ts`, `types.ts`) 무변경.
