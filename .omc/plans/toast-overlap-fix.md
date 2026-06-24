# Work Plan: Toast가 첫 번째 Todo 카드와 겹치는 문제 해결

## Context

Todo 앱 frontend(Next.js, Tailwind CSS)에서 toast(`top-20` = 80px, 높이 약 40px → 점유 범위 80~120px)가
`/todos` 페이지 sticky 헤더 아래 첫 번째 카드(시작점 약 96px)와 약 24px 겹친다.

### 확인된 코드 상태 (검증 완료)

- `frontend/app/toast-provider.tsx` (line 54): toast 컨테이너 className `toast-animated fixed top-20 left-1/2 -translate-x-1/2 ... rounded shadow-lg z-50 flex items-center gap-2`. **`position: fixed`** — 뷰포트 기준 고정.
- `frontend/app/todos/page.tsx` (line 14): sticky 헤더 `sticky top-0 z-40 ... py-4 mb-8`. (line 13) 컨테이너 `max-w-2xl mx-auto pb-10 px-4`. (line 27) 목록 래퍼 `space-y-6`.
- `frontend/app/layout.tsx` (line 31): `<ToastProvider>`가 전역 래핑 → toast는 모든 페이지에서 동일 위치.
- sticky 헤더는 **`/todos` 페이지에만 존재.** new/edit/detail 페이지(`frontend/app/todos/new/page.tsx` line 48, `frontend/app/todos/[todoId]/EditTodoForm.tsx` line 53)는 sticky 없이 `max-w-2xl mx-auto py-10 px-4`.

### 사용자 제안 평가 (냉정한 분석)

> 제안: "헤더와 todo list 사이 빈 공간을 넓히고, 그 공간에 toast 위치"

**결론: 기각.** 근거:

1. **toast는 `position: fixed`** — 뷰포트에 고정되어 문서 흐름과 무관하다. `mb-*`를 늘리면 **카드만** 스크롤 흐름 안에서 내려갈 뿐, toast는 여전히 viewport `top-20`(80px)에 그대로 머문다. 최상단 스크롤 상태에서만 우연히 통할 뿐, **스크롤하는 순간** sticky 헤더(`top-0`, 64px)와 toast(80px)가 같은 밴드에서 다시 겹치고, 헤더 아래로 들어온 카드와도 겹친다. 여백 트릭은 스크롤 시 무효.

2. **선례 증거**: 직전 plan(`.omc/plans/toast-position-and-card-spacing.md`)이 이미 `mb-6 → mb-8`(여백 확대) 방식으로 겹침을 막으려 했고, **그 결과가 현재 버그 상태다.** 여백 확대는 이미 시도되어 실패했다.

3. **영구 레이아웃 비용**: 3초만 떴다 사라지는(자주 표시조차 안 되는) toast를 위해 `mb-14`(56px) 이상의 영구 dead space를 모든 방문에 부과 — 일시적 결함을 영구적 결함으로 맞바꾸는 나쁜 거래.

4. **근본 원인은 toast의 수직 밴드 vs sticky 헤더/카드 밴드 충돌**이지 카드 여백이 아니다.

### 대안 비교

| 옵션 | 내용 | 장점 | 단점 |
|---|---|---|---|
| A. 여백 확대 (사용자안) | `mb-8 → mb-14+` | 익숙함 | 스크롤 시 무효, 영구 dead space, 이미 실패한 접근 |
| B. toast `top` 값만 증가 | `top-20 → top-24` | 변경 최소 | sticky 헤더 아래로 스크롤된 카드와 여전히 겹침. 충돌을 이동시킬 뿐 |
| **C. toast를 하단 고정 (`bottom-6`)** | 상단/헤더 밴드에서 완전히 탈출 | 스크롤 무관, 관례적 toast UX, 레이아웃 비용 0, 단일 전역 변경, 전 페이지 일괄 해결 | toast가 헤더 근처가 아닌 하단에 위치 (의도된 변경) |

**채택: 옵션 C — 하단 중앙 고정 toast.** toast는 일시적 피드백이며, 하단 고정이 sticky 상단 chrome과 절대 충돌하지 않아 업계 표준이다. 전역 provider의 className 한 줄 변경으로 스크롤에 강하고, 레이아웃 공간을 차지하지 않으며, new/edit 페이지의 잠재적 엣지 케이스도 함께 해결한다. 카드 여백/`mb-8`은 손대지 않는다.

## Work Objectives

1. toast를 뷰포트 하단 중앙(`bottom-6`)으로 이동시켜 sticky 헤더 및 카드와의 수직 밴드 충돌을 원천 제거한다.
2. 등장/퇴장 애니메이션 방향을 하단 기준으로 정렬한다 (아래에서 슬라이드 인, 아래로 슬라이드 아웃).
3. `/todos`의 `mb-8`, 카드, sticky 헤더 등 다른 레이아웃은 변경하지 않는다.

## Guardrails

### Must Have
- toast `fixed bottom-6 left-1/2 -translate-x-1/2`, `z-50` 유지 (헤더 `z-40` 위에 렌더).
- 애니메이션 keyframes를 하단 기준으로 정렬: 등장은 아래에서 위로 미끄러져 들어오고(`translateY(10px) → 0`), 퇴장은 아래로(`0 → translateY(10px)`). globals.css의 `toast-enter`/`toast-exit` 현재 방향이 이미 하단 기준이면 변경 불필요 — Step 1에서 먼저 확인.
- success/error 색상, 아이콘, `role="status"`, `aria-live="polite"` 등 toast의 다른 동작 전부 보존.
- `prefers-reduced-motion` 블록이 있으면 유지.

### Must NOT Have
- toast의 JS 로직(타이머, exit 상태 관리, id 관리) 변경 금지.
- `/todos/page.tsx`의 `mb-8`, sticky 헤더, 카드 스타일(`rounded-card`, `shadow-card`) 변경 금지 — 사용자 제안(여백 확대)은 채택하지 않으므로 여백을 다시 건드리지 않는다.
- 색상 토큰 변경 금지.
- 범위 외 리팩터링/스타일 정리 금지. 범위는 toast 위치 + 애니메이션 방향 한정.

## Task Flow

```
Step 1 (globals.css keyframes 방향 확인/정렬 — 하단 기준)
        ↓
Step 2 (toast-provider.tsx 위치 top-20 → bottom-6)
        ↓
Step 3 (검증: /todos 겹침 해소 + 스크롤 시에도 충돌 없음 + 빌드)
```

## Detailed TODOs

### Step 1 — globals.css: keyframes 방향을 하단 기준으로 정렬
**File:** `frontend/app/globals.css` (`toast-enter` / `toast-exit` keyframes)
- 현재 keyframes의 `translateY` 방향을 먼저 읽어 확인한다.
- 하단 고정에 맞춰: `toast-enter`는 `from { transform: translateY(10px); }` (아래→0), `toast-exit`는 `to { transform: translateY(10px); }` (0→아래)가 되도록 한다.
- 이미 이 방향이면 **변경하지 않고 "변경 없음"을 명시.** (직전 plan이 상단 기준 `-10px`로 바꿨다면 `+10px`로 되돌린다.)

**Acceptance:** toast가 화면 하단에서 위로 미끄러져 들어오고, 사라질 때 아래로 미끄러져 나간다. `translateY(0)` 정착 지점은 불변. opacity 부분 불변.

### Step 2 — toast-provider.tsx: 위치 상단 → 하단 중앙
**File:** `frontend/app/toast-provider.tsx` (line 54)
- className의 `top-20` → `bottom-6`.
- `fixed left-1/2 -translate-x-1/2 ... z-50` 그대로 유지.

**Acceptance:** toast가 뷰포트 하단(약 24px 위) 가로 중앙에 표시됨. `z-50`로 모든 콘텐츠 위에 렌더.

### Step 3 — 검증
**Files:** `frontend/app/todos/page.tsx` (변경 없음 확인), 전 페이지
- `/todos` 최상단에서 toast 표시 시 첫 카드와 겹치지 않음.
- **스크롤한 상태**에서 toast가 sticky 헤더/카드와 겹치지 않음 (하단 고정이므로 구조적으로 불가능함을 확인).
- new/edit 페이지에서 toast가 폼 콘텐츠와 겹치지 않음.
- `npm run build`(또는 `next build`) 타입/빌드 에러 없음.

**Acceptance:** 위 4개 모두 통과. `/todos/page.tsx`는 변경되지 않았음을 명시.

## Success Criteria

- `/todos`에서 toast가 하단 중앙에 표시되고 첫 번째 카드와 겹치지 않음.
- 스크롤 상태에서도 toast가 sticky 헤더 또는 어떤 카드와도 겹치지 않음 (구조적 보장).
- toast가 `z-50`로 모든 콘텐츠 위에 렌더.
- new/edit 페이지에서도 겹침 없음.
- 애니메이션이 하단 기준으로 자연스럽게 동작, 색상/아이콘/접근성 속성 전부 보존.
- 빌드/타입 에러 없음.

## Estimated Complexity

LOW — 1~2개 파일(toast-provider.tsx 필수, globals.css 조건부), className/CSS 한정, 로직 변경 없음.

## Supersedes

이 plan은 `.omc/plans/toast-position-and-card-spacing.md`의 "여백 확대로 겹침 방지" 접근을 대체한다. 그 접근(`mb-6→mb-8`)이 현재 겹침 버그의 직접 원인이다.
