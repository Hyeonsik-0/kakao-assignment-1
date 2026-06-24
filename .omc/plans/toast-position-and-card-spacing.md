# Work Plan: Toast 상단 이동 + 컨테이너 카드 겹침 방지 여백

## Context

Todo 앱 frontend(Next.js, Tailwind CSS v4)에서 두 가지 UI 조정을 수행한다.

1. **Toast 위치 이동**: 현재 화면 하단(`bottom-4`)에 뜨는 toast를 상단(`top-20`)으로 옮기고, 등장/퇴장 애니메이션 방향을 상단 기준으로 뒤집는다.
2. **카드 겹침 방지**: toast가 상단으로 올라오면 `/todos` 페이지의 sticky 헤더 아래 카드 컨테이너와 시각적으로 겹칠 수 있으므로 상단 여백을 조정한다.

### 현재 코드 상태 (확인 완료)

- `frontend/app/toast-provider.tsx` (line 54): toast 컨테이너 className에 `fixed bottom-4 left-1/2 -translate-x-1/2 ... z-50`. `style.animation`이 `toast-enter`/`toast-exit` keyframes를 ease forwards로 적용.
- `frontend/app/globals.css` (line 59-67): `toast-enter`는 `translateY(10px)→0`, `toast-exit`는 `0→translateY(10px)` (하단 기준).
- `frontend/app/todos/page.tsx` (line 13-14): 컨테이너 `max-w-2xl mx-auto pb-10 px-4`, sticky 헤더 `sticky top-0 z-40 ... py-4 mb-6`, 목록 래퍼 `space-y-6` (line 27).
- `frontend/app/todos/new/page.tsx` (line 48), `frontend/app/todos/[todoId]/EditTodoForm.tsx` (line 53): 두 페이지 모두 `max-w-2xl mx-auto py-10 px-4`. **sticky 헤더가 없고** 상단 `py-10`(40px) 여백이 이미 있어 toast(`top-20`=80px)와 겹치지 않음.

### 핵심 발견 / 설계 판단

- `top-20` = 5rem = **80px** (Tailwind 스케일). sticky 헤더 실제 높이는 `py-4`(상하 16px씩) + h1 1줄(약 32px) ≈ **64px**. 따라서 80px는 헤더를 약 16px 여유로 클리어한다. 사용자 계산과 일치.
- **new/edit 페이지는 추가 조정 불필요**: sticky 헤더가 없고 `py-10`(40px) + h1 영역으로 콘텐츠 시작점이 toast 80px 라인 근처/아래이지만, 폼 페이지는 스크롤 상단에서 toast가 헤더 영역(빈 여백)에 겹치는 정도라 카드 콘텐츠와 충돌하지 않는다. 단 일관성/안전을 위해 검증 단계에서 육안 확인한다 (아래 Open Question 참조).
- 겹침 방지 방식 선택: `/todos`에서 sticky 헤더의 `mb-6`(24px) → `mb-8`(32px)로 늘리는 대신, **목록 래퍼(`space-y-6` div)에 `pt-2`를 추가**하는 방식이 헤더 레이아웃을 건드리지 않아 더 안전. 다만 toast는 `position: fixed`라 문서 흐름과 무관하게 뜨므로, "겹침"은 시각적 오버레이 문제이며 여백으로 카드를 밀어내면 해소된다. **기본 채택: sticky 헤더 `mb-6` → `mb-8`** (헤더 바로 아래 콘텐츠를 toast 라인 밖으로 밀어냄, 변경 최소).

## Work Objectives

1. Toast를 화면 상단(`top-20`)에 표시하고 애니메이션 방향을 상단 기준으로 전환한다.
2. `z-50` 유지로 sticky 헤더(`z-40`) 위에 항상 표시되도록 보장한다.
3. `/todos` 페이지에서 toast와 카드 컨테이너가 시각적으로 겹치지 않도록 상단 여백을 조정한다.
4. new/edit 페이지의 추가 조정 필요 여부를 검증 단계에서 확정한다.

## Guardrails

### Must Have
- toast `top-20`, `z-50` 유지, `left-1/2 -translate-x-1/2` 가로 중앙 정렬 유지.
- `toast-enter`/`toast-exit` keyframes를 상단 기준(`-10px`)으로 전환 — 위에서 슬라이드 인/아웃.
- `prefers-reduced-motion` 미디어쿼리 블록 유지.
- success/error 색상, 아이콘, role/aria-live 등 toast의 다른 동작 전부 보존.

### Must NOT Have
- toast의 JS 로직(타이머, exit 상태 관리) 변경 금지.
- `-translate-x-1/2`와 충돌하는 transform 추가 금지 (애니메이션은 `translateY`만 사용하므로 keyframe과 정렬 transform이 분리됨 — 현재 구조 유지).
- 색상 토큰, 카드 스타일(`rounded-card`, `shadow-card`) 변경 금지.
- 불필요한 리팩터링/스타일 정리 금지. 범위는 위치/여백 한정.

## Task Flow

```
Step 1 (globals.css keyframes 방향 전환)
        ↓
Step 2 (toast-provider.tsx 위치 bottom-4 → top-20)
        ↓
Step 3 (todos/page.tsx 상단 여백 조정)
        ↓
Step 4 (new/edit 페이지 검증 및 필요 시 조정)
```

## Detailed TODOs

### Step 1 — globals.css: keyframes 방향 상단 기준으로 전환
**File:** `frontend/app/globals.css` (line 59-67)
- `toast-enter`: `from { transform: translateY(10px); }` → `translateY(-10px)`.
- `toast-exit`: `to { transform: translateY(10px); }` → `translateY(-10px)`.
- (opacity 부분은 그대로 유지.)

**Acceptance:** keyframes가 상단에서 내려오며 등장, 위로 사라지는 방향. `to`/`from`의 `translateY(0)` 지점은 변경 없음.

### Step 2 — toast-provider.tsx: 위치를 하단 → 상단으로
**File:** `frontend/app/toast-provider.tsx` (line 54)
- className의 `bottom-4` → `top-20`.
- `left-1/2 -translate-x-1/2 ... z-50` 그대로 유지.

**Acceptance:** toast가 화면 상단 80px 지점에 가로 중앙 정렬로 표시됨. `z-50`로 sticky 헤더 위에 렌더.

### Step 3 — todos/page.tsx: 카드 겹침 방지 여백
**File:** `frontend/app/todos/page.tsx` (line 14)
- sticky 헤더 div의 `mb-6` → `mb-8` (24px → 32px)로 헤더 아래 첫 콘텐츠를 toast 라인 밖으로 밀어냄.
- (대안: line 27의 목록 래퍼 `space-y-6` → `space-y-6 pt-2`. 둘 중 하나만 적용하고 육안 확인. 기본은 `mb-8`.)

**Acceptance:** 스크롤하지 않은 초기 상태에서 toast가 떴을 때 카드 컨테이너 상단과 시각적으로 겹치지 않음. sticky 헤더는 여전히 `top-0`에 고정.

### Step 4 — new/edit 페이지 검증
**Files:** `frontend/app/todos/new/page.tsx` (line 48), `frontend/app/todos/[todoId]/EditTodoForm.tsx` (line 53)
- 두 페이지는 sticky 헤더가 없고 `py-10`(40px) 상단 여백 보유. toast 생성/수정 성공 메시지가 뜰 때(실제로는 직후 `/todos`로 이동) 폼 콘텐츠와 겹치는지 육안 확인.
- 겹침이 확인되면 컨테이너 `py-10` → `pt-20 pb-10` 등으로 상단만 toast 라인 밖으로 조정. 겹침 없으면 변경하지 않음 (불필요 변경 금지 가드레일).

**Acceptance:** new/edit 페이지에서 toast가 폼 제목/입력 필드와 겹치지 않음. 변경이 필요 없다면 "변경 없음"을 명시적으로 확인.

## Success Criteria

- `/todos`에서 toast가 상단 중앙(`top-20`)에 위에서 내려오는 애니메이션으로 표시되고, 사라질 때 위로 슬라이드 아웃.
- toast가 sticky 헤더 위(`z-50` > `z-40`)에 렌더되어 가려지지 않음.
- 스크롤 최상단 상태에서 toast와 카드 컨테이너가 겹치지 않음.
- new/edit 페이지에서 toast 겹침 없음 (조정 또는 불필요 확인 완료).
- `prefers-reduced-motion` 동작, 색상/아이콘/접근성 속성 등 기존 동작 전부 보존.
- 빌드/타입 에러 없음 (`npm run build` 또는 `next build` 통과).

## Estimated Complexity

LOW — 4개 파일, CSS/className 한정 변경, 로직 변경 없음.
```
