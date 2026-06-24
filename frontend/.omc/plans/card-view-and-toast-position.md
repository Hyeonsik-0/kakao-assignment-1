# Work Plan: 카드 뷰 도입 + Toast 위치 변경 (상단)

## Context

Next.js 16 App Router + TypeScript + Tailwind CSS v4 (`@import "tailwindcss"` + `@theme inline`) 기반 Todo 앱. 두 가지 독립적인 UI 작업:

1. **카드 뷰**: `TodoItem`의 `<li>`를 단순 border 스타일에서 shadow/background/hover를 갖춘 카드형으로 강화. 디자인 토큰(`--surface-card`, `--radius-card`, `--shadow-card`)은 이미 `globals.css`의 `:root`와 `@theme inline`에 정의되어 있음.
2. **Toast 위치**: 현재 화면 하단(`bottom-4`)에 뜨는 토스트를 상단으로 이동하되, todos 페이지의 sticky 헤더(높이 약 64px)와 겹치지 않게 조정. 애니메이션 방향도 복구.

검증된 코드베이스 사실:
- `globals.css`에 `--shadow-card`가 `:root`(L23)와 `@theme inline`(L48: `--shadow-card: var(--shadow-card)`)에 **이미 등록됨** → Tailwind v4가 `shadow-card` 유틸리티를 자동 생성함. 따라서 className에 `shadow-card`를 바로 사용 가능하며 인라인 style 불필요.
- 단, `@theme inline`에서 shadow 유틸리티 생성에는 `--shadow-*` 네임스페이스가 필요. 현재 변수명이 `--shadow-card`이므로 namespace 충족 → `shadow-card` 클래스 생성됨. (만약 빌드 후 `shadow-card`가 미적용이면 인라인 style fallback 사용 — 아래 Step 1 참고.)
- `--surface-card`는 `@theme inline`에 `--color-surface-card`로 등록(L32) → `bg-surface-card` 유틸리티 사용 가능.
- `--surface-hover`는 `--color-surface-hover`로 등록(L45) → `hover:bg-surface-hover` 사용 가능.
- `--radius-card`는 `@theme inline`에 `--radius-card`로 등록(L47) → `rounded-card` 유틸리티 사용 가능.
- Toast 컴포넌트(`toast-provider.tsx`)는 전역 layout에 위치 → todos/new/edit 모든 페이지 공통. sticky 헤더는 todos 페이지에만 존재.

## Work Objectives

- TodoItem이 시각적으로 분리된 카드로 보이게 한다 (배경 + 그림자 + 라운드 + hover).
- Toast를 화면 상단으로 이동하고 sticky 헤더와 겹치지 않게 한다.
- Toast enter/exit 애니메이션 방향을 상단형(위에서 아래로 진입)으로 복구한다.
- 모든 변경은 className / CSS 토큰 활용으로 처리. Next.js API는 건드리지 않음.

## Guardrails

**Must Have**
- 이미 정의된 디자인 토큰(`--surface-card`, `--radius-card`, `--shadow-card`, `--surface-hover`)을 활용 (하드코딩 색상/그림자 금지).
- Toast는 new/edit 페이지에서도 자연스러워야 함 (페이지별 분기 없이 단일 className으로 해결).
- 기존 기능(체크박스 토글 애니메이션, 삭제 버튼 hover, 마감일 뱃지, line-through)은 그대로 유지.
- `prefers-reduced-motion` 대응 유지.

**Must NOT Have**
- 새 디자인 토큰을 만들 필요 없음 (기존 토큰으로 충분).
- Next.js 라우팅/서버액션/데이터 페칭 로직 변경 금지.
- 토스트를 페이지별로 다르게 렌더링하는 조건부 분기 추가 금지 (전역 단일 위치 유지).
- 대규모 리팩토링/컴포넌트 구조 변경 금지.

## Task Flow

```
Step 1 (카드 뷰)  ──┐
                     ├─ 독립적, 병렬 가능
Step 2 (Toast 위치) ─┤
Step 3 (애니메이션) ─┘  (Step 2와 같은 작업의 일부 — CSS keyframes)
Step 4 (검증)     ──── 두 작업 완료 후
```

---

## Detailed TODOs

### Step 1 — TodoItem 카드 스타일 적용

**파일:** `/Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend/app/todos/TodoItem.tsx`

**변경 (L67):**

기존:
```tsx
    <li className="group/item flex items-center gap-3 rounded border border-border-default px-4 py-3">
```

변경 후:
```tsx
    <li className="group/item flex items-center gap-3 rounded-card border border-border-default bg-surface-card px-4 py-3 shadow-card transition-shadow duration-200 hover:shadow-md hover:border-border-focus/40">
```

변경 내용 설명:
- `rounded` → `rounded-card`: 디자인 토큰 `--radius-card`(0.5rem) 사용.
- `bg-surface-card` 추가: 카드 배경(`--surface-card` = #FFFFFF) 명시.
- `shadow-card` 추가: 디자인 토큰 `--shadow-card` 그림자.
- `transition-shadow duration-200 hover:shadow-md`: hover 시 그림자 강화로 입체감.
- `hover:border-border-focus/40`: hover 시 테두리 강조 (선택적, 은은한 포커스 색).

**Acceptance Criteria:**
- 각 TodoItem이 흰 배경 + 그림자 + 둥근 모서리를 가진 카드로 렌더링된다.
- 마우스 hover 시 그림자가 살짝 강해지고 테두리 색이 변한다.
- `npm run build` (또는 dev 서버)에서 `shadow-card` 클래스가 실제 `box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.07)` 로 적용된다.

**Fallback (만약 `shadow-card` 유틸리티가 빌드에서 생성되지 않을 경우):**
className에서 `shadow-card`를 제거하고 `<li>`에 인라인 style 추가:
```tsx
    <li
      className="group/item flex items-center gap-3 rounded-card border border-border-default bg-surface-card px-4 py-3 transition-shadow duration-200 hover:shadow-md hover:border-border-focus/40"
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
```
(우선 className 방식으로 시도하고, dev 서버에서 그림자 미적용 확인 시에만 fallback 적용.)

**참고:** `page.tsx`의 `<ul className="space-y-3">`는 카드 간 간격으로 적절하므로 변경 불필요.

---

### Step 2 — Toast 위치 상단으로 이동

**파일:** `/Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend/app/toast-provider.tsx`

**변경 (L54):**

기존:
```tsx
          className={`toast-animated fixed bottom-4 left-1/2 -translate-x-1/2 text-text-on-accent px-4 py-2 rounded shadow-lg z-50 flex items-center gap-2 ${
```

변경 후:
```tsx
          className={`toast-animated fixed top-20 left-1/2 -translate-x-1/2 text-text-on-accent px-4 py-2 rounded shadow-lg z-50 flex items-center gap-2 ${
```

변경 내용 설명:
- `bottom-4` → `top-20` (80px): sticky 헤더(약 64px)보다 아래에 위치하여 todos 페이지에서 겹치지 않음. new/edit 페이지에서는 상단에서 80px 떨어진 자연스러운 위치.
- `z-50` 유지: sticky 헤더(`z-40`)보다 위 → 혹시 겹쳐도 토스트가 가려지지 않음.

**Acceptance Criteria:**
- todos 페이지에서 토스트가 sticky 헤더 아래쪽, 화면 상단 영역에 뜬다 (헤더와 겹치지 않음).
- new/edit 페이지에서도 토스트가 화면 상단 자연스러운 위치에 뜬다.
- 성공/에러 토스트 색상(`bg-accent-primary`/`bg-accent-danger`)과 아이콘은 그대로 동작.

---

### Step 3 — Toast 애니메이션 방향 복구 (상단형)

**파일:** `/Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend/app/globals.css`

**변경 (L59-67):**

기존:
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

변경 후:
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

변경 내용 설명:
- enter: 위(`-10px`)에서 제자리로 내려오는 진입 (상단 토스트에 자연스러움).
- exit: 제자리에서 위(`-10px`)로 사라짐.

**주의:** `toast-provider.tsx` L54의 className에 `-translate-x-1/2`가 있음. keyframes의 `transform: translateY(...)`는 inline `animation`으로 적용되며 className의 transform과 충돌 가능성이 있으나, **현재 코드가 이미 이 구조로 동작 중**(기존에도 className에 `-translate-x-1/2`, keyframes에 translateY 공존)이므로 동작 방식은 동일하게 유지된다. 별도 수정 불필요.

**Acceptance Criteria:**
- 토스트가 나타날 때 위에서 살짝 내려오며 페이드인.
- 사라질 때 위로 살짝 올라가며 페이드아웃.
- `prefers-reduced-motion: reduce` 환경에서는 애니메이션 없음 (기존 `.toast-animated { animation: none }` 유지).

---

### Step 4 — 검증

**담당:** `@verifier`

- `cd /Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend && npm run dev` 후 `/todos` 접속.
- 카드: 각 TodoItem이 그림자+배경+라운드 카드로 보이고 hover 효과 동작 확인.
- Toast: 상단(헤더 아래)에 뜨고 위→아래 진입 애니메이션 확인. new/edit 페이지에서도 자연스러운지 확인.
- `npm run build` 무에러 (TypeScript/Tailwind 컴파일 통과).
- 기존 기능(체크 토글 애니메이션, 삭제, 마감일 뱃지) 회귀 없음.

---

## Success Criteria

- [ ] TodoItem이 카드 스타일(배경/그림자/라운드/hover)로 렌더링됨
- [ ] `shadow-card` 유틸리티(또는 fallback inline style)로 `--shadow-card` 토큰 적용 확인
- [ ] Toast가 화면 상단(`top-20`)에 표시되고 sticky 헤더와 겹치지 않음
- [ ] Toast가 new/edit 페이지에서도 자연스러운 상단 위치에 표시됨
- [ ] Toast enter/exit 애니메이션이 상단형(translateY -10px)으로 동작
- [ ] `npm run build` 통과, 기존 기능 회귀 없음

---

## 변경 파일 요약 (executor 핸드오프용)

| 파일 | 변경 위치 | 내용 |
|------|----------|------|
| `app/todos/TodoItem.tsx` | L67 `<li>` className | 카드 스타일 클래스 추가 |
| `app/toast-provider.tsx` | L54 className | `bottom-4` → `top-20` |
| `app/globals.css` | L59-67 keyframes | translateY 부호 반전 (10px → -10px) |

---

## 오픈 퀘스천

- Toast 위치 방식으로 옵션 A(`top-20`, 80px 고정)를 채택함. 사용자가 옵션 B(헤더 높이 CSS 변수화) 또는 C(페이지 최상단 + 헤더 패딩)를 선호하면 Step 2를 조정. **권장: A** — 단일 페이지에만 sticky 헤더가 있고 헤더 높이가 고정적이라 변수화는 과한 추상화. 80px는 약 64px 헤더에 16px 여유를 줌.
- 카드 hover 시 `hover:shadow-md`(Tailwind 기본)와 `hover:border-border-focus/40`는 디자인 취향. 더 절제된 효과를 원하면 hover 부분만 제거 가능.
