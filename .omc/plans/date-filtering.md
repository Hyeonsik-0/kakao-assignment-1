# Work Plan: Todo 날짜 기반 필터링 + 정렬

## Context

`frontend/app/todos/page.tsx`(Server Component)에 날짜 기반 필터링과 정렬을 추가한다.
요구사항 출처: `docs/ui-ux-improvement.md` ("이번 주 마감", "마감일순", "특정 날짜").

현재 구조:
- `page.tsx`는 async Server Component. `getTodos()`로 전체 fetch 후 `today`(Asia/Seoul, en-CA `YYYY-MM-DD`) 계산, active/completed 분리 렌더.
- active는 flat `<ul>`, completed는 `CompletedSection`(client 아코디언, 기본 접힘).
- `TodoItem`(client)이 `DeadlineBadge` 렌더. `deadline`은 `string | null`(null이면 배지 미표시).
- `formatDeadline(deadline, today)`가 `Date.UTC` day-diff로 D-day/`isOverdue` 계산.
- 백엔드(FastAPI+SQLite) 필터링 API 없음 → 전부 RSC/클라이언트에서 처리.

스택: Next.js **16.2.9** (App Router), React 19, TypeScript, Tailwind CSS v4.

## 확정된 설계 결정

| # | 결정 | 값 |
|---|---|---|
| Q1 | 필터/정렬 구성 | 분리형 (필터 그룹 + 정렬 토글 독립) |
| Q2 | 상태 관리 | URL searchParams (`?filter=&sort=&date=`) |
| Q3 | "특정 날짜" 입력 | `input[type=date]` (네이티브, 의존성 없음) |
| Q4 | 적용 범위 | active + completed 둘 다 |
| Q5 | deadline 필수화 | 범위 밖. `deadline===null`은 `전체`에만 표시 |
| D1 | 상태 탭 [전체/진행중/완료] | **제외** (아코디언 유지, 후속 작업으로 보류) |
| D2 | "이번 주 마감" 윈도우 | **캘린더 주 월~일 (Mon-Sun)** |
| D3 | "특정 날짜" 비교 | **정확히 그 날짜 (`deadline === date`)** |
| D4 | "마감일순" 방향 | **오름차순 고정 (가까운 마감 먼저), null 맨 뒤** |

## Work Objectives

1. URL searchParams를 단일 진실 공급원으로 하는 날짜 필터(`전체`/`이번 주 마감`/`특정 날짜`) + 정렬(`마감일순` 토글) 추가.
2. 필터/정렬을 active·completed 분리 **이전**에 적용해 두 리스트 모두 일관 처리.
3. 필터 컨트롤만 작은 Client Component로 분리. `page.tsx`는 Server Component 유지.
4. 빈 결과·잘못된 파라미터·null deadline 엣지 케이스 안전 처리.

## Guardrails

### Must Have
- `page.tsx`는 Server Component로 유지. `searchParams`는 **Promise이므로 `await` 필수** (Next 16): `const sp = await searchParams`.
- 필터/정렬 컨트롤은 별도 Client Component (`useRouter`/`usePathname`/`useSearchParams`로 URL push). 페이지를 client로 전환하지 말 것.
- 모든 날짜 비교는 기존 Asia/Seoul `today`(en-CA `YYYY-MM-DD`)와 `Date.UTC` day-diff 방식 재사용. `new Date(deadline)` 로컬 파싱 금지 (off-by-one 위험).
- 필터링/정렬을 active/completed split **전에** 적용. `CompletedSection`의 `completed.length > 0` 체크와 `defaultOpen={active.length===0}`는 **필터링된 집합** 기준으로 재계산.
- searchParams 정규화: `filter ∈ {all, week, date}`, `sort ∈ {none, deadline}`. 미지/잘못된 값 → 기본값(`all`/`none`)으로 폴백, throw 금지. 배열 파라미터(`?filter=a&filter=b`)는 첫 값 사용.
- `filter=date`인데 `date` 값 없거나 형식 불량(`YYYY-MM-DD` 아님) → `전체`로 폴백.
- 정렬 시 `deadline===null` 항목은 항상 맨 뒤.
- 빈 결과 → 명시적 empty state 표시(빈 리스트 금지). 기존 카피 "진행 중인 항목이 없습니다." 재사용.

### Must NOT Have
- 상태 탭 [전체/진행중/완료] 추가 금지 (이번 iteration 범위 밖).
- 백엔드 필터링 API / `getTodos()` 쿼리 파라미터 추가 금지 (RSC/클라이언트 처리 유지).
- deadline 필수화·스키마 변경 금지.
- 새 date picker 라이브러리 의존성 추가 금지 (`input[type=date]`만).
- `formatDeadline.ts`의 표시 로직 변경 금지 (재사용만).

## Task Flow

```
1. 필터/정렬 순수 함수 (utils)  ──┐
                                  ├─→ 2. page.tsx 통합 (searchParams await + 적용)
2.5 CompletedSection props 조정 ──┘
3. FilterControls Client Component (URL push)
4. Empty state + 엣지 케이스 마감
5. 수동 검증 (URL 시나리오)
```

## Detailed TODOs

### Step 1 — 필터/정렬 순수 함수 작성
`frontend/app/utils/filterTodos.ts` (신규) 작성.
- `getWeekRange(today: string): { start: string; end: string }` — `today` 기준 그 주 월요일~일요일 (en-CA `YYYY-MM-DD`). `Date.UTC` day-diff로 계산 (요일: UTC getUTCDay, 월요일 시작 보정).
- `normalizeParams(sp)` — `{ filter: 'all'|'week'|'date', sort: 'none'|'deadline', date: string|null }`로 정규화. 배열은 첫 값, 미지값/불량 date → 폴백.
- `applyDateFilter(todos, params, today)` — `week`: 마감일이 그 주 범위 내(`start <= deadline <= end`)인 non-null만. `date`: `deadline === params.date`인 non-null만. `all`: 전부(null 포함).
- `applySort(todos, sort)` — `deadline`: 오름차순(문자열 `YYYY-MM-DD` 사전식 = 날짜순), null 맨 뒤. `none`: 입력 순서 유지(안정 정렬).

**Acceptance:** 각 함수가 순수 함수로 export됨. week 범위가 월~일이고 KST `today` 기준. null deadline이 week/date에서 제외되고 sort에서 맨 뒤로. 잘못된 date는 정규화 단계에서 폴백.

### Step 2 — page.tsx에 필터/정렬 적용
`frontend/app/todos/page.tsx` 수정.
- 시그니처를 `{ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }`로 변경, `const sp = await searchParams`.
- `normalizeParams` → `applyDateFilter` → `applySort`를 **active/completed split 전에** 전체 `todos`에 적용.
- 필터링된 결과로 active/completed 분리. `CompletedSection` 렌더 조건과 `defaultOpen`을 **필터링된 집합** 기준으로 재계산.
- `<FilterControls>`를 sticky 헤더 아래에 렌더, 현재 정규화된 파라미터를 초기값으로 전달.

**Acceptance:** `?filter=week`/`?filter=date&date=...`/`?sort=deadline` 조합이 active·completed 양쪽에 반영. 파라미터 없으면 기존 동작과 동일(전체, 정렬 없음). 페이지는 여전히 Server Component(`'use client'` 없음).

### Step 3 — FilterControls Client Component
`frontend/app/todos/FilterControls.tsx` (신규, `'use client'`).
- Props: 정규화된 `{ filter, sort, date }` 초기값.
- 필터 세그먼트: `전체` / `이번 주 마감` / `특정 날짜`. `특정 날짜` 선택 시 `input[type=date]` 노출.
- 정렬 토글: `마감일순` on/off.
- 변경 시 `useRouter().replace(`${pathname}?${new URLSearchParams(...)}`, { scroll: false })`로 URL 갱신. 기본값(`all`/`none`/빈 date)인 키는 URL에서 생략해 깔끔하게.
- 필터와 정렬은 독립: 하나 바꿔도 다른 하나는 URL에 보존.
- 기존 Tailwind 디자인 토큰(`bg-surface-card`, `text-text-secondary`, `accent-primary` 등) 사용.

**Acceptance:** 컨트롤 조작 시 URL이 갱신되고 새로고침/뒤로가기 시 동일 뷰 재현. 필터+정렬 동시 적용 시 URL에 둘 다 유지. 페이지 스크롤 점프 없음.

### Step 4 — Empty state + 엣지 케이스
- 필터 후 active 비면 "진행 중인 항목이 없습니다." (기존 카피). completed 비면 `CompletedSection` 미렌더(필터링된 집합 기준).
- 전체 결과가 0개(active+completed 모두 비고 원본은 있음)일 때 "조건에 맞는 Todo가 없습니다." 안내 + 필터 해제 힌트.
- 잘못된 파라미터에서 에러 없이 기본 뷰 렌더 확인.

**Acceptance:** 8개 검증 시나리오(아래 Success Criteria) 모두 통과. 어떤 파라미터 조합에서도 런타임 에러 없음.

### Step 5 — 수동 검증
`/oh-my-claudecode:verify`로 다음 URL 시나리오 확인:
- `/todos`, `/todos?filter=week`, `/todos?filter=date&date=2026-06-24`, `/todos?sort=deadline`, `/todos?filter=week&sort=deadline`, `/todos?filter=xyz`, `/todos?filter=date&date=bad`.

## Success Criteria (testable)

1. `?filter=week`: non-null deadline이 그 주(월~일) 범위인 todo만 active·completed 양쪽에 표시. null deadline 미표시.
2. `?filter=all`(또는 없음): null 포함 전체 표시.
3. `?filter=date&date=2026-06-24`: `deadline === '2026-06-24'`인 항목만, null 미표시.
4. `?sort=deadline`: 가까운 마감 먼저, null 맨 뒤. 토글 해제 시 원래 순서 복원.
5. 필터·정렬 독립: `?filter=week&sort=deadline`이 둘 다 적용, 하나 변경 시 다른 하나 URL 보존.
6. 새로고침/뒤로·앞으로 시 URL의 필터+정렬 뷰 정확히 재현.
7. 잘못된 파라미터(`?filter=xyz`, `?date=bad`)에서 에러 없이 기본 뷰.
8. 필터 결과 0개일 때 빈 리스트 대신 명시적 empty state.

## Out of Scope (후속 작업 후보)
- 상태 탭 [전체/진행중/완료] (아코디언과 모델 충돌 → 별도 layout 작업으로 재검토).
- deadline 필수화 / 스키마 변경.
- 백엔드 필터링 API.
- 정렬 내림차순 토글.

## Affected Files
- 신규: `frontend/app/utils/filterTodos.ts`
- 신규: `frontend/app/todos/FilterControls.tsx`
- 수정: `frontend/app/todos/page.tsx`
- (조건부) 수정: `frontend/app/todos/CompletedSection.tsx` — `defaultOpen`을 필터링된 active 기준으로 받도록 props 확인 (현재 prop으로 주입되므로 page.tsx에서 처리 가능, 컴포넌트 변경 불필요할 가능성 높음)
