# Work Plan: Todo UI 개선 — 토스트 위치 이동 + Sticky 헤더

## Context

Next.js 16.2.9 + Tailwind CSS v4 (`@import "tailwindcss"` + `@theme inline`, no `tailwind.config.js`) Todo 앱의 두 가지 UI 문제를 해결한다.

1. **토스트가 헤더와 겹침**: 토스트가 `fixed top-4 left-1/2 -translate-x-1/2`로 화면 상단에 떠서 페이지 헤더("Todo 목록" h1 + "새 Todo 추가" 버튼)를 가린다.
2. **헤더가 sticky하지 않음**: 스크롤하면 헤더가 사라진다.

두 작업 모두 순수 CSS/JSX 변경(Tailwind 클래스 + keyframes)이며 Next.js API를 건드리지 않는다. 따라서 `frontend/AGENTS.md`의 "이 버전 Next.js는 breaking change가 있을 수 있으니 docs를 먼저 읽으라"는 경고는 이 작업 범위에는 영향을 주지 않는다.

### 관련 레이아웃 사실 (sticky 동작에 중요)
- `app/layout.tsx`: `<html class="h-full">`, `<body class="min-h-full flex flex-col">`. 별도의 overflow 스크롤 컨테이너가 없으므로 **스크롤 컨테이너는 viewport(문서 루트)**다 → `sticky top-0`이 정상 동작한다.
- `ToastProvider`는 `body` 최상단에 마운트되어 `children` 전체를 감싼다. 토스트는 `fixed`라 viewport 기준으로 위치한다.
- 헤더는 `page.tsx`의 `max-w-2xl mx-auto py-10 px-4` 컨테이너 안에 있다.

### 대상 파일 (3개)
- `frontend/app/toast-provider.tsx` — 토스트 위치 클래스
- `frontend/app/globals.css` — 토스트 enter/exit keyframes
- `frontend/app/todos/page.tsx` — 헤더 div를 sticky로

## Work Objectives

1. 토스트를 화면 **하단**으로 이동시키고 애니메이션 방향을 아래→위로 뒤집어 헤더와 겹치지 않게 한다.
2. Todo 목록 페이지 헤더를 **sticky**로 만들어 스크롤해도 항상 보이게 한다.

## Guardrails

### Must Have
- 토스트: `top-4` → `bottom-4`로 변경. 가로 중앙 정렬(`left-1/2 -translate-x-1/2`)과 그 외 스타일(색상/패딩/그림자/z-index/아이콘)은 그대로 유지.
- 토스트 애니메이션: enter는 `translateY(+10px) → 0`, exit는 `0 → translateY(+10px)` (하단에서 올라오고 하단으로 내려감).
- 헤더: `sticky top-0 z-40` + 배경색(`bg-surface-base` 또는 `bg-background`) + `border-b border-border-default` 추가.
- 헤더 배경이 불투명해서 sticky 시 아래 콘텐츠가 비쳐 보이지 않아야 함.
- `max-w-2xl mx-auto`의 콘텐츠 너비 정렬은 유지.
- `prefers-reduced-motion` 분기(`@media`)는 기존대로 동작 유지 — `.toast-animated` 애니메이션 비활성화 규칙을 깨뜨리지 않는다.

### Must NOT Have
- 토스트의 `z-50`을 헤더 `z-40`보다 낮추지 말 것 (토스트가 헤더 위에 떠야 함).
- `app/layout.tsx`의 `html`/`body` 구조 변경 금지 (sticky 동작의 기준이 viewport임을 유지).
- 토스트 표시/타이머 로직(`TOAST_SHOW_MS`, `TOAST_EXIT_MS`, `showToast`) 변경 금지 — 위치/애니메이션만.
- 새 디자인 토큰 추가 금지 — 기존 `globals.css` 변수만 사용.
- 코드 파일 외 동작 변경 금지 (API, server action 등 무관).

## Task Flow

```
1. 토스트 위치 변경 (toast-provider.tsx)
        |
2. 토스트 애니메이션 방향 반전 (globals.css)   ← 1,2는 같은 기능, 함께 검증
        |
3. Sticky 헤더 적용 (page.tsx)
        |
4. 검증 (code-reviewer → verifier)
```

## Detailed TODOs

### TODO 1 — 토스트 위치를 하단으로 이동
**파일**: `frontend/app/toast-provider.tsx` (line 54)

`className`의 `top-4` → `bottom-4`로 변경. 나머지 토큰은 그대로.

변경 전:
```tsx
className={`toast-animated fixed top-4 left-1/2 -translate-x-1/2 text-text-on-accent px-4 py-2 rounded shadow-lg z-50 flex items-center gap-2 ${
```
변경 후:
```tsx
className={`toast-animated fixed bottom-4 left-1/2 -translate-x-1/2 text-text-on-accent px-4 py-2 rounded shadow-lg z-50 flex items-center gap-2 ${
```

**Acceptance Criteria**:
- 토스트가 화면 하단 중앙에 나타난다.
- `z-50` 유지, 색상/아이콘/패딩 변화 없음.

### TODO 2 — 토스트 애니메이션 방향 반전
**파일**: `frontend/app/globals.css` (lines 63–71)

하단에서 올라오도록 keyframes의 `translateY` 부호를 `-10px` → `+10px`로 변경.

변경 전:
```css
@keyframes toast-enter {
  from { opacity: 0; transform: translateY(-10px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes toast-exit {
  from { opacity: 1; transform: translateY(0); }
  to   { opacity: 0; transform: translateY(-10px); }
}
```
변경 후:
```css
@keyframes toast-enter {
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes toast-exit {
  from { opacity: 1; transform: translateY(0); }
  to   { opacity: 0; transform: translateY(10px); }
}
```

**Acceptance Criteria**:
- 토스트 등장 시 아래에서 위로 슬라이드 인.
- 토스트 사라질 때 아래로 슬라이드 아웃.
- `@media (prefers-reduced-motion: reduce)`의 `.toast-animated { animation: none !important; }` 규칙은 수정하지 않음 (lines 73–81 그대로).

### TODO 3 — Todo 목록 헤더를 sticky로
**파일**: `frontend/app/todos/page.tsx` (lines 13–22)

헤더 div에 `sticky top-0 z-40` + 불투명 배경 + 하단 보더를 추가한다. 기존 `mb-6`(콘텐츠와의 간격)은 유지하고, sticky 바가 콘텐츠 위에 딱 붙도록 음수 마진 트릭 대신 컨테이너 내부에서 자연스러운 패딩을 사용한다.

**기본 채택 방식 (contained sticky — 권장)**: 헤더를 기존 `max-w-2xl` 컨테이너 안에 둔 채 sticky 적용. 배경은 페이지 배경(`--background: #ffffff` / body) 위에 떠야 하므로 불투명 배경 클래스 필요.

변경 전:
```tsx
    <div className="max-w-2xl mx-auto py-10 px-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Todo 목록</h1>
        <Link
          href="/todos/new"
          className="rounded px-4 py-2 text-sm text-text-on-accent bg-accent-primary hover:bg-accent-primary-hover transition-colors"
        >
          새 Todo 추가
        </Link>
      </div>
```
변경 후:
```tsx
    <div className="max-w-2xl mx-auto px-4 pb-10">
      <div className="sticky top-0 z-40 -mx-4 px-4 py-4 mb-6 flex items-center justify-between bg-background border-b border-border-default">
        <h1 className="text-2xl font-bold">Todo 목록</h1>
        <Link
          href="/todos/new"
          className="rounded px-4 py-2 text-sm text-text-on-accent bg-accent-primary hover:bg-accent-primary-hover transition-colors"
        >
          새 Todo 추가
        </Link>
      </div>
```

변경 설명:
- 바깥 컨테이너의 `py-10` → `pb-10`으로 변경. 상단 패딩을 제거해야 헤더가 `top-0`에 정확히 붙는다 (상단 `pt-10`이 남아 있으면 sticky가 10rem 아래에서 멈춤).
- 헤더 div에 `sticky top-0 z-40` 추가.
- `-mx-4 px-4`: 헤더 배경/보더가 `px-4` gutter까지 채워 sticky 시 양옆에 빈 틈 없이 보이도록 (컨테이너 폭은 유지, 배경만 컨테이너 좌우 끝까지).
- `py-4`: sticky 바 자체의 상하 여백.
- `bg-background`: 불투명 배경 (토큰 `--color-background` 매핑됨). `bg-surface-base`(#FAFAFA)도 대안.
- `border-b border-border-default`: 스크롤 시 구분선.
- `z-40`: 토스트(`z-50`)보다 낮게 유지.

**Acceptance Criteria**:
- 페이지를 스크롤해도 헤더("Todo 목록" + "새 Todo 추가" 버튼)가 상단에 고정된다.
- 헤더 콘텐츠가 `max-w-2xl` 폭 안에서 기존과 동일하게 좌/우 정렬된다.
- sticky 상태에서 아래 Todo 항목이 헤더 뒤로 비쳐 보이지 않는다 (불투명 배경 확인).
- 토스트가 헤더 위에 표시된다 (z-index 충돌 없음).
- 헤더와 첫 Todo 항목 사이 간격이 부자연스럽지 않다.

## Success Criteria

- [ ] 토스트가 화면 하단 중앙에 나타나고 헤더와 겹치지 않는다.
- [ ] 토스트 애니메이션이 아래→위(enter), 위→아래(exit) 방향이다.
- [ ] `prefers-reduced-motion` 환경에서 토스트 애니메이션이 비활성화된다.
- [ ] 헤더가 스크롤 시 상단에 고정된다.
- [ ] 헤더 배경이 불투명하고 하단 보더가 보인다.
- [ ] 콘텐츠 폭(`max-w-2xl`) 정렬이 유지된다.
- [ ] z-index 순서: 토스트(50) > 헤더(40).
- [ ] `npm run build` / lint 통과, 콘솔 에러 없음.

## Open Questions

- **헤더 배경 색상**: `bg-background`(#FFFFFF, 본문 배경과 동일) vs `bg-surface-base`(#FAFAFA). 본문이 흰색이므로 기본은 `bg-background`로 두되, 미묘한 구분을 원하면 `bg-surface-base`. → 시각적으로 확인 후 결정.
- **Full-bleed 헤더 대안 (미채택)**: 헤더 배경/보더가 viewport 전체 폭을 채우려면 sticky 바를 `max-w-2xl` 컨테이너 밖(예: `page.tsx` 최상위 또는 `layout.tsx`)으로 빼서 `<header class="sticky top-0 ..."><div class="max-w-2xl mx-auto ...">...</div></header>` 구조로 재배치해야 한다. 현재는 contained 방식이 변경 범위가 작고 카드형 레이아웃에 어울려 채택. 풀폭 헤더가 꼭 필요하면 이 방식으로 전환.
