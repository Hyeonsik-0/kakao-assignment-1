# Work Plan: UI Polish 통합 (배경/카드/토스트/헤더)

## Context
Todo 앱 프론트엔드(`frontend/`)의 4가지 UI 개선을 하나의 배치로 처리한다. 모두 시각/접근성 관련 CSS·className 수준의 변경이며 로직 변경은 없다. 변경 대상은 4개 파일이다.

- `frontend/app/globals.css`
- `frontend/app/toast-provider.tsx`
- `frontend/app/todos/page.tsx`
- `frontend/app/todos/TodoItem.tsx`
- `frontend/app/todos/CompletedSection.tsx`

현재 파일 상태는 검증 완료 (라인 번호/className 모두 일치 확인됨).

## Work Objectives
1. 페이지 배경을 `#FAFAFA`로 바꿔 흰색 카드(`#FFFFFF`)가 배경 위에서 대비되어 보이게 한다.
2. `overflow-hidden` 제거 + `<li>` 모서리 처리로 focus ring이 잘리지 않으면서 hover 배경은 카드 모서리 안에 들어오게 한다.
3. Toast를 화면 상단으로 이동하고 애니메이션 방향을 위쪽 기준으로 맞춘다.
4. sticky 헤더 하단 여백을 늘려 toast/콘텐츠 겹침 여지를 줄인다.

## Guardrails
**Must Have**
- 변경은 CSS 변수, className, keyframes, 위치 클래스에 한정.
- 기존 토큰 변수(`--surface-base`, `--surface-card` 등)는 이미 정의되어 있으므로 그대로 사용.
- `bg-background`를 쓰는 sticky 헤더는 흰색(`#ffffff`) 유지 → 카드와 같은 톤으로 자연스럽게 떠 보이게 둔다.

**Must NOT Have**
- 컴포넌트 로직, props, 서버 액션, 데이터 흐름 변경 금지.
- 새 토큰/색상 추가 금지 (이미 존재하는 토큰만 사용).
- Tailwind 설정(@theme)이나 라우팅 변경 금지.

## Task Flow
배경(globals.css) → 카드/li(page.tsx, CompletedSection.tsx, TodoItem.tsx) → 토스트(toast-provider.tsx, globals.css) → 헤더 여백(page.tsx). 두 파일(globals.css, page.tsx)이 복수 수정에 걸치므로 파일 단위로 한 번에 편집해 충돌을 피한다.

---

## Detailed TODOs

### TODO 1 — 페이지 배경색 변경 (수정 1)
**파일:** `frontend/app/globals.css` (line 53-56)

`body` 규칙의 `background`를 `--surface-base`로 변경한다. (단일 소스, 컴포넌트 수정 불필요한 방식 채택)

```css
/* 변경 전 */
body {
  background: var(--background);
  color: var(--foreground);
}

/* 변경 후 */
body {
  background: var(--surface-base);
  color: var(--foreground);
}
```

**Acceptance Criteria**
- 페이지 배경이 `#FAFAFA`로 렌더링된다.
- 흰색 카드(`bg-surface-card` = `#FFFFFF`)가 배경과 시각적으로 구분된다.
- sticky 헤더(`bg-background` = `#ffffff`)는 그대로 흰색 유지.

---

### TODO 2 — overflow-hidden 제거 + li 모서리 처리 (수정 2)
**파일 A:** `frontend/app/todos/page.tsx` (line 29)
```tsx
/* 변경 전 */
<ul className="bg-surface-card rounded-card shadow-card overflow-hidden">
/* 변경 후 */
<ul className="bg-surface-card rounded-card shadow-card">
```

**파일 B:** `frontend/app/todos/CompletedSection.tsx` (line 49)
```tsx
/* 변경 전 */
<ul className="bg-surface-card rounded-card shadow-card overflow-hidden">
/* 변경 후 */
<ul className="bg-surface-card rounded-card shadow-card">
```

**파일 C:** `frontend/app/todos/TodoItem.tsx` (line 67)
```tsx
/* 변경 전 */
<li className="group/item flex items-center gap-3 border-b border-border-default last:border-b-0 px-4 py-3 transition-colors hover:bg-surface-hover">
/* 변경 후 */
<li className="group/item flex items-center gap-3 border-b border-border-default last:border-b-0 first:rounded-t-card last:rounded-b-card px-4 py-3 transition-colors hover:bg-surface-hover">
```

**Acceptance Criteria**
- `<ul>`에 `overflow-hidden`이 더 이상 없다 (두 파일 모두).
- 항목에 키보드 포커스 시 focus ring이 카드 경계에 잘리지 않는다.
- 첫/마지막 항목 hover 시 배경색이 카드 둥근 모서리 안에 들어온다 (모서리 밖으로 사각형이 삐져나오지 않음).

---

### TODO 3 — Toast 상단 이동 + 애니메이션 방향 (수정 3)
**파일 A:** `frontend/app/toast-provider.tsx` (line 54)
className의 `bottom-4` → `top-20`로 변경.
```tsx
/* 변경 전 */
className={`toast-animated fixed bottom-4 left-1/2 -translate-x-1/2 ...`}
/* 변경 후 */
className={`toast-animated fixed top-20 left-1/2 -translate-x-1/2 ...`}
```

**파일 B:** `frontend/app/globals.css` (line 59-67)
keyframes의 `translateY(10px)` → `translateY(-10px)`.
```css
/* 변경 후 */
@keyframes toast-enter {
  from { opacity: 0; transform: translateY(-10px); }
  to   { opacity: 1; transform: translateY(0); }
}

@keyframes toast-exit {
  from { opacity: 1; transform: translateY(0); }
  to   { opacity: 0; transform: translateY(-10px); }
}
```

**Acceptance Criteria**
- toast가 화면 상단(`top-20`)에 표시된다.
- enter 시 위에서 내려오는 방향, exit 시 위로 사라지는 방향으로 애니메이션된다.
- `-translate-x-1/2`로 가로 중앙 정렬은 유지된다.

---

### TODO 4 — 헤더 하단 여백 증가 (수정 4)
**파일:** `frontend/app/todos/page.tsx` (line 14)

sticky 헤더 div의 `mb-6` → `mb-8`.
```tsx
/* 변경 전 */
<div className="sticky top-0 z-40 bg-background border-b border-border-default -mx-4 px-4 py-4 mb-6 flex items-center justify-between">
/* 변경 후 */
<div className="sticky top-0 z-40 bg-background border-b border-border-default -mx-4 px-4 py-4 mb-8 flex items-center justify-between">
```

**Acceptance Criteria**
- 헤더와 첫 콘텐츠 사이 여백이 늘어난다 (`mb-8`).
- `top-20` toast가 sticky 헤더 영역과 겹치는 느낌이 줄어든다.

---

## Success Criteria
- 4개 수정 모두 반영, 4개 파일(globals.css, toast-provider.tsx, page.tsx, TodoItem.tsx, CompletedSection.tsx) 변경 완료.
- `next build` 또는 dev 서버에서 빌드 에러/타입 에러 없음.
- 페이지 배경 #FAFAFA, 흰 카드 대비 확인.
- 항목 포커스 시 focus ring 안 잘림, 첫/마지막 항목 hover 배경 모서리 처리 정상.
- toast 상단 표시 + 위쪽 방향 애니메이션 정상.

## Notes / Open Risks
- `frontend/AGENTS.md`: 이 프로젝트의 Next.js는 학습 데이터와 다를 수 있으니, 코드 작성 전 `node_modules/next/dist/docs/`의 관련 가이드를 확인하라는 지시가 있다. 단 본 변경은 순수 CSS/className 수준이라 Next API 영향 없음 — executor는 새 API 도입 시에만 해당 가이드 확인.
