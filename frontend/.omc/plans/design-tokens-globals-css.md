# Plan: globals.css 디자인 토큰 시스템 도입

## Context

Next.js 16 (App Router) + Tailwind CSS v4.3.1 + TypeScript Todo 앱. `tailwind.config.js`가 없고
`globals.css`에서 `@import "tailwindcss"` + `@theme inline` 방식으로 테마를 구성한다.

현재 `app/globals.css`는 `--background` / `--foreground` 2개의 토큰과 `prefers-color-scheme: dark`
다크모드만 정의되어 있다. 컴포넌트들은 디자인 토큰 없이 Tailwind 컬러 리터럴(`bg-blue-500`,
`text-gray-500` 등)을 하드코딩하고 있다.

### 탐색 결과: 하드코딩된 컬러 리터럴 사용처 (전수 조사)

| 파일 | 사용 중인 리터럴 |
|------|------------------|
| `app/toast-provider.tsx` | `bg-red-600`, `text-white`, `shadow-lg`, `rounded` |
| `app/todos/page.tsx` | `text-gray-500`, `text-gray-400`, `text-red-500`, `border-gray-200`, `bg-blue-500`, `hover:bg-blue-600`, `text-white` |
| `app/todos/loading.tsx` | `bg-gray-200`, `border-gray-200` (스켈레톤) |
| `app/todos/error.tsx` | `text-red-600`, `text-gray-700`, `bg-blue-500`, `hover:bg-blue-600`, `text-white`, `border-gray-300`, `hover:bg-gray-50` |
| `app/todos/DeleteButton.tsx` | `text-gray-400`, `text-red-500` |
| `app/todos/new/page.tsx` | `border-gray-300`, `ring-blue-500`, `text-red-500`, `bg-blue-500`, `hover:bg-blue-600`, `text-white`, `bg-gray-100`, `hover:bg-gray-200`, `text-gray-700` |
| `app/todos/[todoId]/EditTodoForm.tsx` | `border-gray-300`, `ring-blue-500`, `text-red-500`, `bg-blue-500`, `hover:bg-blue-600`, `text-white`, `bg-gray-100`, `hover:bg-gray-200`, `text-gray-700` |

`app/page.tsx`는 redirect만 하므로 스타일 없음. `app/layout.tsx`는 Geist 폰트 변수
(`--font-geist-sans`, `--font-geist-mono`)를 주입하며 이는 기존 `@theme inline`과 연동됨.

### 핵심 기술 판단: Tailwind v4 `@theme`의 토큰 → 유틸리티 자동 생성

Tailwind v4에서는 `@theme` 블록 안에 **네임스페이스 규칙에 맞는 이름**으로 변수를 등록하면
대응하는 유틸리티 클래스가 자동 생성된다.

- `--color-accent-primary: ...` → `bg-accent-primary`, `text-accent-primary`, `border-accent-primary`, `ring-accent-primary` 자동 생성
- `--radius-card: ...` → `rounded-card` 자동 생성
- `--shadow-card: ...` → `shadow-card` 자동 생성

즉 컴포넌트에서 `text-[var(--accent-primary)]` 같은 arbitrary value 문법을 쓸 필요 없이,
토큰을 `--color-*` / `--radius-*` / `--shadow-*` 네임스페이스로 등록하면 깔끔한 유틸리티로 사용 가능하다.
이것이 권장 접근이며 본 계획의 기준이다.

> 주의: 디자이너가 제안한 토큰 이름은 `--surface-base`, `--accent-primary` 형태로 네임스페이스
> 접두어가 없다. 유틸리티 자동 생성을 받으려면 `@theme` 등록 시 `--color-surface-base`,
> `--color-accent-primary`처럼 `--color-` 접두어를 붙여야 한다. (transition은 color/radius/shadow
> 네임스페이스가 아니므로 유틸리티 자동생성 대상이 아님 → `:root` 일반 변수로 두고 필요 시
> arbitrary value로 사용.)

## Work Objectives

1. 디자이너가 제안한 디자인 토큰을 `globals.css`에 Tailwind v4 네임스페이스 규칙에 맞게 등록한다.
2. 컴포넌트들이 하드코딩한 컬러 리터럴을 토큰 기반 유틸리티로 치환할 수 있는 기반을 만든다.
3. 기존 `--background`/`--foreground` 및 다크모드 동작을 회귀 없이 유지한다.

## Guardrails

### Must Have
- 모든 신규 토큰은 `:root`에 원본 값으로 선언하고, `@theme inline`에서 `--color-*` / `--radius-*` / `--shadow-*` 네임스페이스로 매핑한다.
- 기존 `--background`, `--foreground`, 폰트 변수, `body` 스타일, 다크모드 미디어쿼리는 보존한다.
- `npm run build`(또는 dev 서버 컴파일)가 통과해야 한다.

### Must NOT Have
- `tailwind.config.js` 신규 생성 금지 (v4 CSS-first 방식 유지).
- 토큰 값 임의 변경 금지 (디자이너 제안값 그대로 사용).
- 컴포넌트 로직/구조 변경 금지 (className 치환만 허용).
- 다크모드용 신규 토큰 값 임의 추가 금지 (아래 Open Question 참조).

## Task Flow

```
Step 1 (globals.css 토큰 등록)
   └─> Step 2 (유틸리티 매핑 검증: dev 컴파일)
          └─> Step 3 (컴포넌트 className 치환 — 선택/단계적)
                 └─> Step 4 (빌드 검증 + 시각 회귀 확인)
```

Step 1~2는 필수, Step 3은 범위 결정에 따름(아래 Recommendation 참조).

## Detailed TODOs

### Step 1 — globals.css에 토큰 등록 (필수)
**파일:** `app/globals.css`

1. `:root` 블록에 디자이너 제안 토큰 18개를 원본 이름(`--surface-base` 등) 그대로 추가.
2. `@theme inline` 블록에 색상 토큰을 `--color-` 접두어로 매핑:
   - `--color-surface-base: var(--surface-base);` (card/muted 동일 패턴)
   - `--color-border-default`, `--color-border-focus`
   - `--color-text-primary`, `--color-text-secondary`, `--color-text-muted`
   - `--color-accent-primary`, `--color-accent-primary-hover`
   - `--color-accent-danger`, `--color-accent-danger-soft`
   - `--color-status-overdue`, `--color-status-dday`
3. radius/shadow 매핑: `--radius-card: var(--radius-card);`, `--shadow-card: var(--shadow-card);`
4. transition 토큰(`--transition-fast`, `--transition-base`)은 `:root`에만 두고 `@theme` 매핑 제외(유틸리티 네임스페이스 없음).

**Acceptance Criteria:**
- `:root`에 18개 토큰 모두 존재.
- `@theme inline`에 색상 12개 + radius 1 + shadow 1 = 14개 매핑 추가.
- 기존 `--background`/`--foreground`/폰트/`body`/다크모드 블록 변경 없이 그대로 유지.

### Step 2 — 유틸리티 자동 생성 검증 (필수)
1. dev 서버 컴파일 또는 `npm run build` 실행.
2. 임의 컴포넌트(예: `app/todos/page.tsx`)에 `bg-accent-primary` 한 줄을 시험 적용해 클래스가 실제 스타일을 내는지 확인 후 원복(또는 Step 3에서 정식 치환).

**Acceptance Criteria:**
- 컴파일 에러 없음.
- `bg-accent-primary` / `rounded-card` / `shadow-card`가 실제 CSS를 생성함을 확인.

### Step 3 — 컴포넌트 className 치환 (단계적, Recommendation 참조)
리터럴 → 토큰 유틸리티 매핑 가이드:

| 기존 리터럴 | 치환 유틸리티 |
|-------------|---------------|
| `bg-blue-500` | `bg-accent-primary` |
| `hover:bg-blue-600` | `hover:bg-accent-primary-hover` |
| `ring-blue-500` | `ring-border-focus` |
| `border-gray-300` / `border-gray-200` | `border-border-default` |
| `text-gray-700` | `text-text-secondary` |
| `text-gray-500` / `text-gray-400` | `text-text-secondary` / `text-text-muted` |
| `text-red-500` / `text-red-600` | `text-accent-danger` / `text-status-overdue` |
| `bg-red-600` (toast) | `bg-accent-danger` |
| `bg-gray-100` / `hover:bg-gray-200` | `bg-surface-muted` / `hover:bg-surface-muted` |
| `rounded` | `rounded-card` |

대상 파일: `toast-provider.tsx`, `todos/page.tsx`, `todos/error.tsx`, `todos/DeleteButton.tsx`, `todos/new/page.tsx`, `todos/[todoId]/EditTodoForm.tsx`. (`loading.tsx` 스켈레톤은 `bg-surface-muted`로 치환 가능, 선택.)

**Acceptance Criteria:**
- 치환 후 시각적 결과가 기존과 동등하거나 의도된 디자인 토큰 값으로 변경됨.
- 하드코딩 리터럴 검색(grep) 결과가 0건 또는 의도적으로 남긴 항목만 존재.

### Step 4 — 검증
1. `npm run build` 통과.
2. dev 서버에서 `/todos`, `/todos/new`, `/todos/[id]`, error/loading 상태 시각 확인.
3. (CLAUDE.md 워크플로우 준수) 구현 후 `@code-reviewer` → `@verifier` 순으로 점검.

**Acceptance Criteria:**
- 빌드 성공, 콘솔 에러 없음, 주요 화면 정상 렌더.

## Recommendation: 치환 범위

토큰 등록(Step 1~2)만으로는 디자인 토큰이 "도입"되지만 실제로 적용되지는 않는다. 본 계획은
**Step 1~2(토큰 등록)를 필수로 하고, Step 3(컴포넌트 치환)를 동일 PR에서 함께 수행**하는 것을
권장한다. 이유: 토큰만 등록하고 컴포넌트를 치환하지 않으면 미사용 토큰이 되어 회귀 위험과 무의미한
변경이 된다. 다만 사용자가 "토큰 기반만 먼저"를 원하면 Step 3을 별도 후속 작업으로 분리 가능.

## Success Criteria
- `globals.css`에 디자이너 제안 토큰 18개가 v4 네임스페이스 규칙으로 등록됨.
- 토큰이 Tailwind 유틸리티(`bg-accent-primary` 등)로 사용 가능함이 컴파일로 검증됨.
- 기존 다크모드/폰트/기본 색상 동작 회귀 없음.
- (Step 3 수행 시) 컴포넌트의 하드코딩 컬러가 토큰 유틸리티로 치환됨.
- 빌드 통과.

## Open Questions
- 다크모드: 신규 토큰들의 다크모드 값이 디자이너 제안에 없음. 현행 `prefers-color-scheme: dark`는
  `--background`/`--foreground`만 전환하므로, 신규 토큰은 라이트 값 고정 상태가 된다. 다크모드에서
  surface/text/border 토큰도 전환할지(=다크 팔레트 추가 필요) 결정 필요.
- `accent-danger-soft`(`#FEF2F2`)는 현재 컴포넌트에서 대응 리터럴 사용처가 없음 → 등록만 하고
  미사용으로 둘지, 특정 UI(에러 배경 등)에 적용할지 결정 필요.
