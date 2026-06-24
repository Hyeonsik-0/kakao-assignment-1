# Work Plan: 공통 EmptyState 컴포넌트 + 시나리오 A·C 적용

## Context

`frontend/app/todos/page.tsx`는 현재 빈 상태를 인라인 `<p>` 텍스트로만 처리하고 있다.
- **시나리오 A** (line 46-47): `todos.length === 0` → `<p>등록된 Todo가 없습니다.</p>` (신규 사용자, 전체 없음)
- **시나리오 C** (line 63-65): `active.length === 0` → `<p>진행 중인 항목이 없습니다.</p>` (모두 완료)
- 시나리오 B (line 48-54, 필터 결과 없음)와 D (완료 섹션 빈 상태)는 **이번 범위 외** — 건드리지 않는다.

목표는 아이콘 + 제목 + 설명 + 선택적 CTA로 구성된 재사용 가능한 `EmptyState` Server Component를 만들고, 시나리오 A와 C의 인라인 텍스트를 이 컴포넌트로 교체하는 것이다.

### 확인된 코드베이스 사실
- **Stack**: Next.js App Router (커스텀 빌드 — AGENTS.md 경고 참조), TypeScript, Tailwind CSS v4.
- **디자인 토큰** (`app/globals.css`, `@theme inline`으로 Tailwind 유틸 매핑됨):
  - 텍스트: `text-text-primary` (#09090B), `text-text-secondary` (#71717A), `text-text-muted` (#A1A1AA)
  - 표면: `bg-surface-card`, `bg-surface-muted` (#F4F4F5), `bg-surface-base`
  - 액센트: `bg-accent-primary` (#5B5FED), `hover:bg-accent-primary-hover`, `text-text-on-accent`
  - 보더/포커스: `border-border-default`, `ring-border-focus`
  - 라운드/섀도: `rounded-card`, `shadow-card`
- **SVG 아이콘 스타일** (`app/todos/TodoItem.tsx` line 83-91 참고): `viewBox="0 0 20 20"`, `fill="none"`, `stroke="currentColor"`(또는 명시색), `strokeWidth="2.5"`, `strokeLinecap/Linejoin="round"`. 인라인 `<svg>` + `<path>` 방식, 외부 아이콘 라이브러리 없음.
- **CTA 패턴** (`page.tsx` line 28-33 "새 Todo 추가" 버튼): `next/link`의 `<Link href>` + `rounded px-4 py-2 text-sm text-text-on-accent bg-accent-primary hover:bg-accent-primary-hover transition-colors`. 신규 추가 경로는 `/todos/new`.
- **기존 중앙정렬 빈상태 패턴** (시나리오 B, line 49): `text-center py-12 space-y-2` — EmptyState 컨테이너에 같은 톤을 재사용하면 시각적 일관성 확보.

## Work Objectives

1. `app/todos/EmptyState.tsx`에 재사용 가능한 Server Component 작성 (아이콘 + 제목 + 설명 + 선택적 CTA).
2. 시나리오 A·C 전용 인라인 SVG 아이콘 2종 정의 (온보딩용 / 성취용).
3. `page.tsx`의 시나리오 A·C 분기를 EmptyState 사용으로 교체. B·D는 미변경.

## Guardrails

### Must Have
- `EmptyState.tsx`는 `'use client'` 없는 **Server Component**여야 한다 (상호작용 없음, CTA는 `<Link>`로 충분).
- Props 인터페이스: `icon: ReactNode`, `title: string`, `description: string`, `ctaLabel?: string`, `ctaHref?: string`.
- CTA는 `ctaLabel`과 `ctaHref`가 **둘 다 존재할 때만** 렌더 (옵셔널 체이닝/조건 렌더).
- 시나리오 C는 CTA 없음 (성취 톤, "모든 할 일을 완료했어요!").
- 모든 색상은 기존 디자인 토큰 클래스만 사용. 하드코딩 hex/임의 색상 금지.
- 코드 작성 전 `node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md` 확인 (AGENTS.md 강제 규칙 — 이 Next.js는 기존 지식과 다를 수 있음).

### Must NOT Have
- 시나리오 B(line 48-54)와 시나리오 D(`CompletedSection`) 로직 변경 금지.
- 외부 아이콘 라이브러리 추가 금지 (인라인 SVG만).
- `page.tsx`의 필터/정렬 로직(line 18-22), sticky 헤더(line 26-34), `FilterControls`(line 36-44) 변경 금지.
- 새 디자인 토큰을 `globals.css`에 추가하지 말 것 (기존 토큰으로 충분).
- 클라이언트 상태/이벤트 핸들러 추가 금지.

## Task Flow

```
1. Next.js Server Component 가이드 확인 (AGENTS.md 강제)
        ↓
2. EmptyState.tsx 작성 (Props + 레이아웃 + CTA 조건 렌더)
        ↓
3. 시나리오 A·C 아이콘 SVG 정의 (page.tsx 내 또는 EmptyState 호출부)
        ↓
4. page.tsx 분기 2곳 교체 (line 46-47, line 63-65)
        ↓
5. 타입체크 + 빌드 검증
```

## Detailed TODOs

### TODO 1 — Next.js 가이드 확인 (선행 필수)
- `node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`를 읽어 이 빌드에서 Server Component 작성 규칙·deprecation을 확인한다.
- **Acceptance**: Server Component가 `'use client'` 없이 작성되어야 함을 확인했고, `next/link` 사용법에 변경점이 없음을 확인.

### TODO 2 — `app/todos/EmptyState.tsx` 작성
- 파일 위치: `/Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend/app/todos/EmptyState.tsx`
- Server Component (상단 `'use client'` 없음).
- `import Link from 'next/link'`, `import type { ReactNode } from 'react'`.
- Props 인터페이스:
  ```
  type EmptyStateProps = {
    icon: ReactNode
    title: string
    description: string
    ctaLabel?: string
    ctaHref?: string
  }
  ```
- 레이아웃 (기존 빈상태 톤 `text-center py-12` 재사용):
  - 외곽: `<div className="text-center py-12 flex flex-col items-center gap-3">`
  - 아이콘 래퍼: `bg-surface-muted` 원형 배경에 아이콘 중앙 배치. 예: `<div className="flex items-center justify-center w-12 h-12 rounded-full bg-surface-muted text-text-muted">{icon}</div>`
  - 제목: `<h2 className="text-base font-semibold text-text-primary">{title}</h2>`
  - 설명: `<p className="text-sm text-text-secondary max-w-xs">{description}</p>`
  - CTA (조건 렌더): `ctaLabel && ctaHref` 일 때만
    ```
    <Link href={ctaHref} className="mt-2 rounded px-4 py-2 text-sm text-text-on-accent bg-accent-primary hover:bg-accent-primary-hover transition-colors">
      {ctaLabel}
    </Link>
    ```
- **Acceptance**:
  - Server Component이며 props 5개(2개 옵셔널) 모두 타입 정의됨.
  - `ctaLabel` 또는 `ctaHref` 중 하나라도 없으면 CTA 미렌더.
  - 색상은 토큰 클래스만 사용 (하드코딩 색 없음).

### TODO 3 — 시나리오별 인라인 SVG 아이콘 정의
- `TodoItem.tsx` 스타일 규약 따름: `viewBox="0 0 20 20"`, `fill="none"`, `stroke="currentColor"`, `strokeWidth="2"` (또는 시각 균형상 1.75), `strokeLinecap/Linejoin="round"`, 크기 `className="w-6 h-6"`. 색은 부모(`text-text-muted`)에서 상속받도록 `stroke="currentColor"`.
- **시나리오 A 아이콘 (온보딩 톤)**: "추가/시작"을 암시하는 아이콘 권장.
  - 1순위: **플러스가 있는 문서/리스트 아이콘** 또는 단순 **plus-circle** — "새로 추가" 행동을 직관적으로 전달. 예 plus-circle path: 원(`<circle cx="10" cy="10" r="7"/>`) + 십자(`<path d="M10 7v6M7 10h6"/>`).
  - 대안: 빈 클립보드/리스트 아이콘.
- **시나리오 C 아이콘 (성취 톤)**: "완료/성취"를 암시.
  - 1순위: **체크 서클** — `TodoItem`의 체크 path(`M5 10l3.5 3.5L15 7`)를 원 안에 배치하면 기존 체크 애니메이션과 시각적 일관성. 예: `<circle cx="10" cy="10" r="7"/>` + `<path d="M7 10l2 2 4-4"/>`.
  - 대안: 별/트로피 — 단 미니멀 톤 유지 위해 체크 서클 권장.
- 아이콘은 `page.tsx`에서 JSX로 인라인 정의해 `icon` prop으로 전달하거나, `EmptyState.tsx`와 같은 폴더에 작은 아이콘 컴포넌트로 분리 가능 (executor 재량, 단 외부 라이브러리 금지).
- **Acceptance**: 두 아이콘 모두 `stroke="currentColor"`로 부모 색 상속, `viewBox="0 0 20 20"`, 미니멀 라인 스타일.

### TODO 4 — `page.tsx` 분기 교체
- 파일: `/Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend/app/todos/page.tsx`
- `import EmptyState from './EmptyState'` 추가 (line 5 부근, 다른 로컬 컴포넌트 import 옆).
- **시나리오 A** — line 46-47 교체:
  - 기존: `<p className="text-text-secondary">등록된 Todo가 없습니다.</p>`
  - 변경: 
    ```
    <EmptyState
      icon={<온보딩 아이콘 SVG />}
      title="첫 Todo를 추가해 보세요"
      description="아직 등록된 할 일이 없어요. 새 Todo를 추가하고 하루를 계획해 보세요."
      ctaLabel="새 Todo 추가"
      ctaHref="/todos/new"
    />
    ```
  - (문구는 온보딩 톤 가이드 — executor가 다듬어도 됨. CTA는 line 29의 `/todos/new`와 일치해야 함.)
- **시나리오 C** — line 63-65 교체:
  - 기존: `<p className="text-text-secondary">진행 중인 항목이 없습니다.</p>`
  - 변경:
    ```
    <EmptyState
      icon={<체크 서클 아이콘 SVG />}
      title="모든 할 일을 완료했어요!"
      description="진행 중인 항목이 없습니다. 잘하고 있어요."
    />
    ```
  - **CTA 없음** (성취 톤). `ctaLabel`/`ctaHref` 미전달.
- **Acceptance**:
  - line 46-47, line 63-65 두 분기만 변경됨.
  - 시나리오 B(line 48-54), 완료 섹션(line 67-73), 그 외 모든 로직 무변경.
  - 시나리오 C에는 CTA가 렌더되지 않음.

### TODO 5 — 검증
- `cd frontend && npx tsc --noEmit` (또는 프로젝트 타입체크 스크립트) 통과.
- `npm run build` 또는 `npm run lint` 통과 (스크립트 존재 시).
- 수동 확인 (가능 시): Todo 0개 → 시나리오 A(아이콘+제목+설명+CTA) 표시 / 모든 Todo 완료 → 시나리오 C(아이콘+제목+설명, CTA 없음) 표시.
- **Acceptance**: 타입 오류 0, 빌드/린트 통과, 두 시나리오 시각 확인.

## Success Criteria
- [ ] `app/todos/EmptyState.tsx`가 Server Component로 존재하며 props 5개(2 옵셔널) 정의.
- [ ] CTA는 `ctaLabel` + `ctaHref` 동시 존재 시에만 렌더.
- [ ] 시나리오 A: 온보딩 톤 + "새 Todo 추가" CTA(`/todos/new`) 표시.
- [ ] 시나리오 C: 성취 톤 + CTA 없음.
- [ ] 시나리오 B·D 및 기타 로직 무변경.
- [ ] 디자인 토큰 클래스만 사용, 외부 아이콘 라이브러리 미추가.
- [ ] 타입체크 + 빌드/린트 통과.

## Handoff
이 계획은 executor가 추가 질문 없이 구현할 수 있도록 작성됨.
구현은 `@executor` → 이후 `@code-reviewer` → `@verifier` 순서로 진행 (프로젝트 CLAUDE.md 워크플로우 준수).
