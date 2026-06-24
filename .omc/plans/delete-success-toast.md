# 작업 계획: 삭제 성공 토스트 추가

## Context
Todo 앱에서 생성/수정 시에는 성공 토스트가 표시되지만, 삭제 시에는 성공 토스트가 표시되지 않는 일관성 문제가 있다. `DeleteButton.tsx`의 성공 경로(`if (res.ok) router.refresh()`)에만 성공 토스트 호출이 누락되어 있다. `useToast`와 `showToast`는 이미 해당 파일에 import 및 사용 중이므로 추가 import는 불필요하다.

- 대상 파일: `/Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend/app/todos/DeleteButton.tsx`
- 복잡도: LOW (1줄 변경)

## Work Objective
삭제 성공 시 `showToast('Todo가 삭제되었습니다.', 'success')`를 호출하여 생성/수정과 동일한 UX 일관성을 확보한다.

## Guardrails
- Must Have: 성공 시에만 success 토스트 표시, `router.refresh()` 호출 유지
- Must NOT Have: 실패/네트워크 오류 경로 변경, 새 import 추가, 다른 파일 수정, Next.js API 변경

## Task Flow

### Step 1: 성공 경로에 토스트 추가
`DeleteButton.tsx`의 18번째 줄을 단일 라인에서 블록으로 변경하여 토스트 호출을 추가한다.

변경 전:
```tsx
if (res.ok) router.refresh()
else showToast('삭제에 실패했습니다.')
```

변경 후:
```tsx
if (res.ok) {
  showToast('Todo가 삭제되었습니다.', 'success')
  router.refresh()
} else {
  showToast('삭제에 실패했습니다.')
}
```

**Acceptance Criteria:**
- 성공 시 `showToast('Todo가 삭제되었습니다.', 'success')`가 `router.refresh()` 이전에 호출된다
- 실패 경로(`else`)와 `catch` 블록은 기존과 동일하게 유지된다
- 새로운 import가 추가되지 않는다 (`useToast`는 이미 line 5에 존재)
- 타입 에러 없이 컴파일된다

## Success Criteria
- 삭제 동작 시 "Todo가 삭제되었습니다." success 토스트가 표시된다
- 생성/수정/삭제 세 동작 모두 성공 토스트 UX가 일관된다
- 기존 실패 처리 동작에 회귀가 없다
