# 작업 계획: 버그 2건 + UX 개선 1건 수정

## Context

- 프로젝트: Next.js App Router, TypeScript, Tailwind CSS v4
- Next.js 버전: **16.2.9** (비표준/최신 버전 — `node_modules/next/dist/docs/` 기준으로 검증함)
- 작업 디렉터리: `/Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend`
- 세 이슈 모두 서로 독립적이며 변경 범위가 작아 executor에게 바로 위임 가능

### 사전 조사 결과 (확인 완료)

1. **에러 페이지 경로 확정**: `app/todos/error.tsx` (유일한 error.tsx, `app/error.tsx`는 없음)
2. **에러 페이지 현재 상태**: `'use client'`, `next/link`의 `Link`로 `/todos` 이동, 버튼 문구는 `"/todos로 돌아가기"` (34행). `unstable_retry` API 사용 중 — Next 16.2 기준 올바른 최신 API이므로 그대로 둠.
3. **버그 코드 위치 확정**: `app/utils/filterTodos.ts`의 `isValidDate` (73-77행). 문제 라인은 76행 `return parsed.toISOString().slice(0, 10) === d`.

## Work Objectives

1. 불가능한 날짜(`?date=2026-06-33`)로 인한 서버 렌더 크래시 제거 (이슈 1)
2. 에러 경계 내 "돌아가기" 버튼이 실제로 페이지를 이동시키도록 수정 (이슈 2)
3. 버튼 문구를 사용자 친화적으로 변경 (이슈 3)

## Guardrails

### Must Have
- 이슈 1 수정 후 `?date=2026-06-33`, `?date=2026-13-45` 등 형식만 맞는 불가능 날짜에서 크래시 없이 `filter=all`로 폴백
- 이슈 2 수정 후 "돌아가기" 클릭 시 실제로 `/todos`로 페이지 이동
- `unstable_retry` 기반 "다시 시도" 버튼은 그대로 유지

### Must NOT Have
- 새 라이브러리 도입 금지
- `unstable_retry` → `reset` 같은 API 다운그레이드 금지 (Next 16.2에서 `unstable_retry`가 권장)
- 정상 날짜(`2026-06-23`) 동작 회귀 금지
- 에러 페이지의 스타일/레이아웃 변경 금지 (문구만 변경)

## Task Flow

이슈 1 (filterTodos.ts) → 이슈 2 (error.tsx 내비게이션) → 이슈 3 (error.tsx 문구). 이슈 2와 3은 같은 파일이므로 한 번에 처리.

## Detailed TODOs

### TODO 1: isValidDate RangeError 가드 추가
**파일**: `app/utils/filterTodos.ts` (76행)

현재:
```ts
const isValidDate = (d: string | undefined): boolean => {
  if (!d?.match(/^\d{4}-\d{2}-\d{2}$/)) return false
  const parsed = new Date(`${d}T00:00:00Z`)
  return parsed.toISOString().slice(0, 10) === d
}
```

변경 후:
```ts
const isValidDate = (d: string | undefined): boolean => {
  if (!d?.match(/^\d{4}-\d{2}-\d{2}$/)) return false
  const parsed = new Date(`${d}T00:00:00Z`)
  if (isNaN(parsed.getTime())) return false
  return parsed.toISOString().slice(0, 10) === d
}
```

**핵심**: `parsed`가 `Invalid Date`일 때 `parsed.getTime()`은 `NaN`을 반환하므로, `.toISOString()` 호출 전에 `isNaN(parsed.getTime())` 가드로 차단. 이후 round-trip 체크는 `2026-02-30`처럼 `Date`가 자동 보정(rollover)하는 케이스를 잡는 2차 방어선으로 유지.

**Acceptance Criteria**:
- `isValidDate('2026-06-33')` → `false` (throw 없음)
- `isValidDate('2026-13-45')` → `false`
- `isValidDate('2026-02-30')` → `false` (round-trip 체크가 잡음)
- `isValidDate('2026-06-23')` → `true`
- `?date=2026-06-33` 요청 시 서버 렌더 크래시 없이 `filter=all` 폴백

### TODO 2: 에러 페이지 하드 내비게이션으로 전환
**파일**: `app/todos/error.tsx` (4행 import, 30-35행 Link)

현재 (30-35행):
```tsx
<Link
  href="/todos"
  className="rounded px-4 py-2 text-sm text-text-primary border border-border-default hover:bg-surface-muted transition-colors"
>
  /todos로 돌아가기
</Link>
```

변경 후:
```tsx
<a
  href="/todos"
  className="rounded px-4 py-2 text-sm text-text-primary border border-border-default hover:bg-surface-muted transition-colors"
>
  Todo 목록으로 돌아가기
</a>
```

추가 변경: 4행 `import Link from 'next/link'` 제거 (더 이상 사용 안 함).

**핵심**: 에러 경계 내에서는 클라이언트 라우터 상태가 오염되어 `Link`/`router.push`가 정상 동작하지 않을 수 있음. `<a href>` 하드 내비게이션은 전체 페이지 리로드를 강제하여 라우터 상태를 깨끗하게 초기화함. (이 변경에 TODO 3 문구 변경도 함께 적용 — 같은 요소)

**Acceptance Criteria**:
- 에러 발생 후 "Todo 목록으로 돌아가기" 클릭 시 `/todos`로 실제 페이지 이동 (전체 리로드)
- `next/link` import가 남아있지 않음 (lint/TS unused import 경고 없음)
- className 등 스타일 그대로 유지

### TODO 3: UX 문구 변경
**파일**: `app/todos/error.tsx`

`"/todos로 돌아가기"` → `"Todo 목록으로 돌아가기"`

> 주의: TODO 2의 코드 변경에 이 문구 변경이 이미 포함됨. 별도 작업이 아니라 같은 줄에서 동시 처리.

**Acceptance Criteria**:
- 에러 페이지 버튼 텍스트가 정확히 `"Todo 목록으로 돌아가기"`

## Success Criteria

- [ ] `tsc`/빌드 타입 에러 없음, 미사용 import 없음
- [ ] `?date=2026-06-33` 접근 시 크래시 없이 전체 목록 표시
- [ ] 정상 날짜 필터(`?date=2026-06-23`) 동작 회귀 없음
- [ ] 에러 페이지에서 "Todo 목록으로 돌아가기" 클릭 시 실제 `/todos` 이동
- [ ] "다시 시도"(`unstable_retry`) 버튼 정상 유지

## 검증 메모 (verifier 단계 참고)

- 이슈 1은 단위 검증 가능: `isValidDate`에 위 4개 입력값을 넣어 결과 확인.
- 이슈 2는 런타임 검증 필요: 의도적으로 에러를 발생시킨 뒤(예: 잘못된 요청) 버튼 클릭으로 `/todos` 이동 확인.
- 프로젝트 워크플로우상 구현은 `@executor`, 리뷰는 `@code-reviewer`, 검증은 `@verifier`로 진행.
