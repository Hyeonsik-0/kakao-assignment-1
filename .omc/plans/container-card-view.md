# 계획: Todo 카드 뷰 — 컨테이너 카드 + 항목 border-bottom 구분

## Context

현재 Todo 리스트는 개별 `<li>`마다 `rounded border` + `space-y-3` gap으로 카드가 따로 떨어져 보인다.
목표는 **리스트 전체를 하나의 컨테이너 카드**로 묶고, 개별 항목은 `border-b`로만 구분하는 디자인이다.

```
┌─────────────────────────────────┐  ← 컨테이너 카드 (shadow + rounded + bg)
│  □  할 일 A          D-1       │
│─────────────────────────────────│  ← border-bottom으로 항목 구분
│  □  할 일 B          D-3       │
│─────────────────────────────────│
│  □  할 일 C          D-7       │
└─────────────────────────────────┘
```

디자인 토큰(`--surface-card`, `--radius-card`, `--shadow-card`, `--border-default`)은
`globals.css`의 `@theme inline`에 이미 등록되어 있어 `bg-surface-card`, `rounded-card`,
`shadow-card`, `border-border-default` 유틸리티를 그대로 사용 가능 (확인 완료).

## 확정된 설계 결정 (사용자 승인)

- **Q1**: active 리스트 → `<ul>`에 직접 카드 스타일 적용 (감싸는 `<div>` 추가 안 함)
- **Q2**: CompletedSection 토글 버튼은 카드 **밖**, 펼치면 카드가 나타나는 방식
- **Q3**: TodoItem hover → `hover:bg-surface-hover` 배경 변경 적용

## Work Objectives

1. active `<ul>`을 컨테이너 카드로 전환
2. completed `<ul>`도 동일한 컨테이너 카드로 전환 (토글 버튼은 카드 밖 유지)
3. `TodoItem <li>`를 카드 항목 스타일(border-bottom 구분 + hover 배경)로 변경

## Guardrails

### Must Have
- 컨테이너: `bg-surface-card rounded-card shadow-card overflow-hidden`
- 항목 구분: `border-b border-border-default last:border-b-0`
- 항목 hover: `hover:bg-surface-hover`
- `overflow-hidden`으로 첫/마지막 항목이 카드 라운드 안에 깔끔히 클립됨
- 기존 토글 애니메이션(체크 SVG), 아코디언 grid 0fr↔1fr 트랜지션, optimistic 동작 그대로 유지
- 아코디언 접힘/펼침 시 카드 모서리가 어색하게 잘리지 않음

### Must NOT Have
- `<li>`에 개별 `rounded`/`border`(full) 잔존 금지 → border-bottom만
- 컨테이너 `<ul>`을 감싸는 불필요한 `<div>` 추가 금지 (Q1)
- 토글 버튼을 카드 안으로 이동 금지 (Q2)
- 항목 간 `space-y-3` gap 잔존 금지 (카드 내부는 gap 없이 border로 구분)
- 새 디자인 토큰/globals.css 추가 금지 (기존 토큰으로 충분)
- 기능 로직(actions, toggle, optimistic, motion) 변경 금지 — 순수 스타일 변경

## Task Flow

```
1. TodoItem.tsx  (li 스타일 변경 — 다른 두 파일의 기반)
        │
        ├──> 2. page.tsx           (active ul → 컨테이너 카드)
        └──> 3. CompletedSection.tsx (completed ul → 컨테이너 카드)
                                    │
                                4. 빌드/시각 검증
```

---

## Detailed TODOs (파일별 구체 변경)

### TODO 1 — `frontend/app/todos/TodoItem.tsx`

**대상**: line 67 `<li>` className

**Before**
```tsx
<li className="group/item flex items-center gap-3 rounded border border-border-default px-4 py-3">
```

**After**
```tsx
<li className="group/item flex items-center gap-3 border-b border-border-default last:border-b-0 px-4 py-3 transition-colors hover:bg-surface-hover">
```

**변경 요약**
- `rounded` 제거 (컨테이너가 라운드 담당)
- `border border-border-default` → `border-b border-border-default last:border-b-0`
- `hover:bg-surface-hover transition-colors` 추가 (Q3)
- `group/item`, `flex items-center gap-3`, `px-4 py-3` 유지

**Acceptance Criteria**
- `<li>`에 full `border`/`rounded` 클래스 없음
- 마지막 항목에 `border-b`가 렌더되지 않음 (`last:border-b-0`)
- 항목에 마우스 올리면 배경이 `--surface-hover`(#ECECED)로 부드럽게 변함
- 체크박스 토글/SVG 애니메이션/링크/DeleteButton 동작 변화 없음

---

### TODO 2 — `frontend/app/todos/page.tsx`

**대상**: line 29 active `<ul>` className

**Before**
```tsx
<ul className="space-y-3">
```

**After**
```tsx
<ul className="bg-surface-card rounded-card shadow-card overflow-hidden">
```

**변경 요약**
- `space-y-3` 제거 (항목 간 gap 없앰 — border로 구분)
- `bg-surface-card rounded-card shadow-card overflow-hidden` 추가
- `<ul>`을 감싸는 `<div>` 추가하지 않음 (Q1)
- line 27 `<div className="space-y-6">`(active/completed 섹션 간 간격)는 유지

**Acceptance Criteria**
- active 항목들이 하나의 카드 컨테이너 안에 묶여 보임
- 항목 사이가 border-bottom 한 줄로만 구분됨 (gap 없음)
- 카드에 shadow + rounded 적용, 첫/마지막 항목이 라운드 안으로 클립됨
- active 항목 0개일 때 기존 안내 문구("진행 중인 항목이 없습니다") 그대로 표시

---

### TODO 3 — `frontend/app/todos/CompletedSection.tsx`

**대상**: line 49 completed `<ul>` className. 토글 버튼(line 18-34)과 grid 트랜지션 래퍼(line 37-48)는 구조 유지.

**Before**
```tsx
<ul className="space-y-3 pb-1">
```

**After**
```tsx
<ul className="bg-surface-card rounded-card shadow-card overflow-hidden">
```

**변경 요약**
- `space-y-3 pb-1` 제거
- `bg-surface-card rounded-card shadow-card overflow-hidden` 추가
- 토글 버튼(`완료 (N)`)은 카드 밖에 그대로 둠 (Q2)
- grid `0fr↔1fr` 트랜지션 래퍼와 내부 `overflow:hidden` div 구조 변경 없음

**아코디언 + 카드 상호작용 주의**
- 외부 collapse 래퍼는 `overflow:hidden`(inline style)으로 높이를 자른다.
- 안쪽 `<ul>`의 `overflow-hidden` + `rounded-card`가 항목을 카드 라운드 안에 클립한다.
- 펼침 애니메이션(300ms) 중에는 `<ul>` 카드 전체가 위→아래로 드러나며, shadow가
  collapse 래퍼 밖으로 새지 않는지 시각 확인 필요. shadow 클리핑이 어색하면
  카드 상하에 미세한 여백(예: collapse 내부 div에 `pb-1`)을 다시 줄 수 있으나,
  먼저 여백 없이 확인 후 필요 시에만 추가 (over-engineering 방지).

**Acceptance Criteria**
- 토글 버튼은 카드 위(밖)에 위치, 클릭 시 카드가 나타남/사라짐
- 펼친 상태에서 completed 항목들이 active와 동일한 컨테이너 카드 스타일
- 아코디언 펼침/접힘 300ms 트랜지션이 끊김 없이 동작 (레이아웃 점프 없음)
- 접힌 상태에서 카드/항목이 보이지 않고 `inert` 동작 유지

---

### TODO 4 — 빌드 및 시각 검증

**대상**: 변경 후 검증 (executor → code-reviewer → verifier 순서는 프로젝트 워크플로우 따름)

**작업**
- `cd frontend && npm run build` (또는 `lint`) 통과 확인
- dev 서버 실행 후 `/todos` 화면에서:
  - active 카드가 단일 컨테이너 + border-bottom 구분으로 보임
  - 항목 hover 배경 변경 동작
  - 완료 섹션 토글 펼침/접힘 + 카드 표시 동작
  - 첫/마지막 항목 라운드 클립 확인

**Acceptance Criteria**
- 빌드/타입체크 에러 없음
- 위 시각 항목 4가지 모두 의도대로 렌더링

---

## Success Criteria (전체)

- [ ] `<li>`가 border-bottom으로만 구분 (full border/rounded 제거)
- [ ] active/completed 두 리스트 모두 단일 컨테이너 카드 (`bg-surface-card rounded-card shadow-card overflow-hidden`)
- [ ] 항목 hover 시 `bg-surface-hover` 적용
- [ ] 완료 토글 버튼이 카드 밖에 유지되고 아코디언 동작 정상
- [ ] 기능 로직(toggle/optimistic/motion/actions) 무변경, 빌드 통과

## Estimated Complexity

**LOW** — 3개 파일, className 변경만(로직 변경 없음). 유일한 주의점은 아코디언 + 카드 overflow 시각 확인.

## Open Questions

없음 (Q1/Q2/Q3 모두 사용자 승인 완료). 단 TODO 3의 아코디언 shadow 클리핑은 시각 확인 후 미세 조정 여지 있음 — 기능에 영향 없는 마감 디테일.
