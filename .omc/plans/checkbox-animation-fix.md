# 작업 계획: 체크박스 체크 애니메이션 속도 불일치 수정

**작성일:** 2026-06-23
**범위:** 제안 2만 구현 (제안 1 마감일 기본값은 보류)
**복잡도:** LOW

---

## Context

`frontend/app/todos/TodoItem.tsx`의 체크박스 체크 애니메이션이 네트워크 속도에 따라
다르게 동작한다(비결정적). 근본 원인:

- 체크 표시 SVG가 `{optimisticCompleted && (<svg>...)}`로 **조건부 렌더링**된다.
- 애니메이션(`@keyframes checkbox-check`, `globals.css:58`)이 path의 **마운트 시점**에 묶여 있다
  (`animation: checkbox-check 250ms ... forwards`, `TodoItem.tsx:81`).
- `toggleTodo` + `revalidatePath('/todos')` 응답이 빠르면 React가 base state(`todo.completed=true`)로
  re-render하면서 DOM을 재사용 → path가 unmount/remount 되지 않아 keyframe이 처음부터 재생되지 않는다.
- 응답이 느리면 optimistic state에서 마운트가 일어나 250ms 애니메이션이 온전히 재생된다.

결론: 네트워크 의존 비결정적 UI = 버그. 해결책은 **옵션 A** (path를 항상 렌더링하고
mount 의존 `animation` 대신 값 기반 CSS `transition` 사용).

`TodoItem`은 활성 목록(`page.tsx:31`)과 완료 섹션(`CompletedSection.tsx:51`)이 공유하는 단일
컴포넌트이므로 한 번 수정하면 두 화면 모두 적용된다.

---

## Work Objectives

체크 애니메이션을 mount/unmount 의존에서 분리하여, 네트워크 속도와 무관하게 항상 동일한
250ms 속도로 재생되도록 만든다. 접근성(`prefers-reduced-motion`) 처리를 유지한다.

---

## Guardrails

### Must Have
- 체크 애니메이션이 서버 응답 속도와 무관하게 매번 동일하게 재생된다.
- `prefers-reduced-motion: reduce` 환경에서 애니메이션이 비활성화되고 체크가 즉시 완성 상태로 표시된다.
- unchecked 상태에서 체크 표시가 시각적으로 보이지 않는다(현재 동작 유지).
- `optimisticCompleted` 기반 색상 전환(`TodoItem.tsx:61-65`)과 취소선(`:89-91`)은 그대로 유지.

### Must NOT Have
- 마감일 기본값 변경(제안 1) — 이번 범위 아님.
- `key`를 이용한 강제 리마운트(옵션 B) — 채택하지 않음.
- 새 라이브러리/의존성 추가.
- `toggleTodo` 액션, optimistic 토글 로직(`handleToggle`) 변경.

---

## Task Flow

1. `TodoItem.tsx` — SVG/path를 항상 렌더링 + transition 방식으로 교체.
2. `globals.css` — reduced-motion 규칙을 transition 기준으로 갱신, 미사용 keyframe 정리.
3. 검증 — 빠른 응답/느린 응답/reduced-motion 3가지 케이스에서 일관성 확인.

---

## Detailed TODOs

### TODO 1 — `frontend/app/todos/TodoItem.tsx` 수정

현재(`66-84`행):
```tsx
{optimisticCompleted && (
  <svg className="absolute inset-0 w-full h-full" viewBox="0 0 20 20" fill="none"
       stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path
      className="checkbox-check-path"
      d="M5 10l3.5 3.5L15 7"
      strokeDasharray="16"
      strokeDashoffset="16"
      style={{ animation: 'checkbox-check 250ms cubic-bezier(0.4, 0, 0.2, 1) forwards' }}
    />
  </svg>
)}
```

변경 후:
```tsx
<svg className="absolute inset-0 w-full h-full" viewBox="0 0 20 20" fill="none"
     stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
  <path
    className="checkbox-check-path"
    d="M5 10l3.5 3.5L15 7"
    strokeDasharray="16"
    strokeDashoffset={optimisticCompleted ? 0 : 16}
  />
</svg>
```

핵심 변경:
- `{optimisticCompleted && (...)}` 조건부 래퍼 제거 → svg/path 항상 렌더링.
- `strokeDashoffset`를 고정 `"16"`에서 동적 `{optimisticCompleted ? 0 : 16}`로 변경.
- 인라인 `style={{ animation: ... }}` 제거 (transition은 `.checkbox-check-path` 클래스로 이동).

**Acceptance criteria:**
- unchecked 시 `strokeDashoffset=16`으로 path가 길이 0 → 시각적으로 보이지 않음.
- checked 시 `strokeDashoffset`가 0으로 transition되며 체크 마크가 그려짐.
- 항상 마운트되어 있으므로 toggle 시 mount/unmount 없이 값 변화만으로 애니메이션 발생.
- 보너스: 체크 해제 시 역방향(0→16) 애니메이션도 동작.

### TODO 2 — `frontend/app/globals.css` 수정

현재(`58-81`행):
```css
@keyframes checkbox-check {
  from { stroke-dashoffset: 16; }
  to   { stroke-dashoffset: 0; }
}
/* ... */
@media (prefers-reduced-motion: reduce) {
  .checkbox-check-path {
    animation: none !important;
    stroke-dashoffset: 0;
  }
  .toast-animated { animation: none !important; }
}
```

변경:
- `.checkbox-check-path`에 transition 정의 추가:
  ```css
  .checkbox-check-path {
    transition: stroke-dashoffset 250ms cubic-bezier(0.4, 0, 0.2, 1);
  }
  ```
- `@keyframes checkbox-check` 블록 제거(더 이상 참조되지 않음).
- reduced-motion 블록의 `.checkbox-check-path`를 transition 기준으로 갱신:
  ```css
  @media (prefers-reduced-motion: reduce) {
    .checkbox-check-path {
      transition: none !important;
    }
    .toast-animated { animation: none !important; }
  }
  ```
  (`stroke-dashoffset`는 React가 prop으로 즉시 올바른 값을 주므로 reduced-motion에서 자동으로 즉시 완성 상태가 됨.)

**Acceptance criteria:**
- `.checkbox-check-path` transition이 250ms로 적용된다.
- 미사용 `@keyframes checkbox-check`가 남지 않는다.
- reduced-motion 환경에서 transition이 꺼지고 체크가 즉시 표시된다.
- `toast-animated` 규칙은 변경되지 않는다.

### TODO 3 — 검증

**Acceptance criteria:**
- 빠른 네트워크: 토글 시 체크 애니메이션이 매번 250ms로 재생됨(처음부터).
- 느린 네트워크(throttling): optimistic 단계에서 동일하게 250ms 재생.
- 두 경우의 시각적 동작이 구분되지 않음(불일치 해소).
- `prefers-reduced-motion: reduce`(OS 설정): 애니메이션 없이 즉시 체크 표시.
- 활성 목록과 완료 섹션(CompletedSection) 양쪽에서 동일하게 동작.
- lint/typecheck 통과.

---

## Success Criteria

- 체크 애니메이션이 네트워크 속도와 무관하게 결정적으로 동작한다.
- 접근성(reduced-motion) 처리가 유지된다.
- 변경 파일은 `TodoItem.tsx`, `globals.css` 단 2개.
- 제안 1(마감일 기본값)은 건드리지 않는다.

---

## 후속 워크플로우 (프로젝트 CLAUDE.md 규칙)

설계(planner) 완료 후 다음 순서로 진행:
1. **구현** — `@executor`로 위 변경 적용.
2. **리뷰** — `@code-reviewer`로 버그/품질 검사.
3. **검증** — `@verifier`로 3가지 케이스 동작 확인.
