# 코드 리뷰 수정 계획 (MAJOR 1 + MINOR 5)

## Context

코드 리뷰에서 발견된 이슈 6건(MAJOR 1, MINOR 5)을 수정한다. 백엔드 1건, 프론트엔드 5건이며, 일부 이슈는 `globals.css` 토큰 추가에 의존한다. 본 계획은 executor가 바로 실행할 수 있도록 파일별/라인별 변경을 명시한다.

코드베이스 검증 완료. 계획서의 라인 번호와 코드는 실제 파일과 대조 확인됨.

### 코드베이스 검증으로 확인된 사실 (이슈 목록 대비 차이점)
- **TodoCheckbox.tsx 는 showToast 를 사용하지 않음** → MINOR 4에서 변경 대상 아님 (이슈 목록의 "직접 확인할 것" 항목 결론).
- `text-white` 리터럴은 정확히 5곳: `app/toast-provider.tsx:31`, `app/todos/page.tsx:56`, `app/todos/error.tsx:26`, `app/todos/[todoId]/EditTodoForm.tsx:94`, `app/todos/new/page.tsx:90`. (이슈 목록의 `error.tsx`의 실제 경로는 `app/todos/error.tsx`이며, `toast-provider.tsx`도 포함됨.)
- MINOR 2 대상 `bg-surface-muted hover:bg-border-default` 는 2곳: `EditTodoForm.tsx:101`, `new/page.tsx:97`. (`error.tsx:32`는 `hover:bg-surface-muted`로 다른 패턴 → 범위 외.)
- 프론트엔드는 비표준 Next.js 빌드 사용 (`frontend/AGENTS.md` 참고). CSS 토큰 추가 시 Tailwind v4 `@theme inline` 구문(이미 사용 중)을 그대로 따른다.

---

## Work Objectives

1. 백엔드 PUT으로 마감일을 null로 삭제하는 경로 차단 (MAJOR)
2. 임박/D-DAY 마감일에 amber 컬러 토큰 적용 (MINOR 1)
3. 취소 버튼 hover 토큰 의미론 정리 (MINOR 2)
4. title 에러 클리어 버그 수정 (MINOR 3)
5. Toast success/error variant 지원 (MINOR 4)
6. `text-white` 리터럴 토큰화 (MINOR 5, 선택적)

---

## Guardrails

### Must Have
- 각 수정은 해당 이슈 범위 내로 한정한다.
- CSS 토큰 추가는 `:root`와 `@theme inline` 양쪽에 모두 매핑한다.
- 토큰 추가(MINOR 2, 5)는 이를 참조하는 클래스 치환보다 **먼저** 수행한다.

### Must NOT Have
- `TodoUpdate` 스키마 변경 금지 (체크박스 토글 PUT 유지, `exclude_unset=True` 유지).
- `TodoCheckbox.tsx`의 showToast 변경 금지 (사용처 없음).
- `error.tsx:32`의 `hover:bg-surface-muted` 변경 금지 (범위 외).
- 기존 호출부 시그니처를 깨는 변경 금지 (MINOR 4는 `type` 인자를 optional로 추가).

---

## Task Flow (의존성)

```
[1] globals.css 토큰 추가 (MINOR 2 + MINOR 5 공통 선행 작업)
        │
        ├──> [2] MINOR 2: 취소 버튼 hover 토큰 교체 (surface-hover 필요)
        │
        └──> [3] MINOR 5: text-white 토큰화 (text-on-accent 필요)

[4] MINOR 1: DeadlineBadge amber 적용     (독립)
[5] MINOR 3: title 에러 클리어 수정        (독립)
[6] MINOR 4: Toast variant 추가           (독립)
[7] MAJOR: 백엔드 deadline null 차단       (독립)
```

권장 실행 순서: **1 → (2, 3 병렬) → 4 → 5 → 6 → 7**
(2,3은 1 완료 후 가능. 4~7은 1과 무관하므로 어느 시점에든 가능.)

---

## Detailed TODOs

### TODO 1 — globals.css 토큰 추가 (선행 작업)
**파일:** `frontend/app/globals.css`

`:root` 블록에 추가 (line 18~19 부근, 기존 토큰 사이 적절한 위치):
- `--surface-hover: #ECECED;` (surface-muted #F4F4F5보다 약간 어두움 — MINOR 2용)
- `--text-on-accent: #FFFFFF;` (MINOR 5용)

`@theme inline` 블록에 매핑 추가:
- `--color-surface-hover: var(--surface-hover);`
- `--color-text-on-accent: var(--text-on-accent);`

**Acceptance:** 두 토큰이 `:root`와 `@theme inline` 양쪽에 존재. Tailwind에서 `bg-surface-hover`, `text-text-on-accent` 클래스가 인식됨.

---

### TODO 2 — MINOR 2: 취소 버튼 hover 토큰 교체 (TODO 1 의존)
**파일 / 라인:**
- `frontend/app/todos/[todoId]/EditTodoForm.tsx:101`
- `frontend/app/todos/new/page.tsx:97`

**변경:** 두 파일의 취소 버튼 className에서
`bg-surface-muted hover:bg-border-default` → `bg-surface-muted hover:bg-surface-hover`

**Acceptance:** 두 파일 모두 `hover:bg-border-default` 미존재. 취소 버튼 hover 시 #ECECED 적용.

---

### TODO 3 — MINOR 5: text-white 토큰화 (TODO 1 의존, 선택적/낮은 우선순위)
**파일 / 라인:**
- `frontend/app/toast-provider.tsx:31`
- `frontend/app/todos/page.tsx:56`
- `frontend/app/todos/error.tsx:26`
- `frontend/app/todos/[todoId]/EditTodoForm.tsx:94`
- `frontend/app/todos/new/page.tsx:90`

**변경:** 각 className의 `text-white` → `text-text-on-accent`

**Acceptance:** `grep -rn "text-white" frontend/app/` 결과 0건.

---

### TODO 4 — MINOR 1: DeadlineBadge amber 적용 (독립)
**파일:** `frontend/app/todos/page.tsx` (DeadlineBadge, line 8~20)

**`formatDeadline` 반환값 확인 결과** (`frontend/app/utils/formatDeadline.ts`):
- `diff === 0` → `dday === 'D-DAY'`
- `diff > 0` → `dday === 'D-{n}'` (미래, n일 남음)
- `diff < 0` → `dday === 'D+{n}'` (지남, isOverdue=true)

**분기 로직 정의 (executor 구현 지침):**
- 우선순위 1: 지남(overdue) + `applyOverdueColor` → `text-status-overdue` (기존 유지)
- 우선순위 2: 임박(D-DAY 또는 D-1~D-3, 즉 `diff` 0~3 사이) → `text-status-dday` (amber)
- 그 외 → `text-text-secondary` (기존)

**구현 가이드:** `formatDeadline`의 `dday` 문자열만으로는 D-3 이내 판정이 번거로우므로, `formatDeadline`이 노출하지 않는 `diff` 대신 `dday` 문자열을 파싱하거나, 더 깔끔하게는 `dday === 'D-DAY'` 또는 `dday` 가 `D-1`/`D-2`/`D-3` 중 하나인지로 판정한다. (executor 판단: 문자열 매칭이 가장 단순하며 의존성 변경 불필요.)
- `showOverdue` 가 false이면서 임박 조건 충족 시 amber 적용.
- 완료 항목(`applyOverdueColor=false`)에는 overdue 컬러는 적용 안 되지만, amber 임박 컬러를 적용할지는 결정 필요 → **Open Question 참고 (기본 권장: 완료 항목엔 amber도 미적용, 즉 임박 컬러도 `applyOverdueColor` 게이트 안에 둠).**

**Acceptance:** 진행 중 항목에서 D-DAY 및 D-1~D-3 마감일이 amber(`text-status-dday`)로 표시. overdue는 여전히 빨강. 4일 이상 남은 항목은 기존 secondary 컬러.

---

### TODO 5 — MINOR 3: title 에러 클리어 수정 (독립)
**파일 / 라인:**
- `frontend/app/todos/new/page.tsx:63`
- `frontend/app/todos/[todoId]/EditTodoForm.tsx:67`

**변경:** 두 파일의 title onChange에서
`if (errors.title) setErrors({})` → `if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }))`

**Acceptance:** title 수정 시 deadline 에러가 보존됨. deadline onChange(line 80/84)는 변경 없음.

---

### TODO 6 — MINOR 4: Toast variant 추가 (독립)
**파일:** `frontend/app/toast-provider.tsx`

**변경:**
1. `ToastContextType.showToast` 시그니처: `(message: string, type?: 'error' | 'success') => void` (line 6)
2. `showToast` useCallback: 두 번째 인자 `type` 받아 state에 함께 저장 (message + type을 묶어 관리). 기본값 `'error'`.
3. 렌더링 div(line 31)의 배경 클래스: `type === 'success'` → `bg-accent-primary`, 아니면(기본 'error') `bg-accent-danger`.

**호출부:** 변경 불필요 (기본값 'error'로 기존 동작 유지).
- 확인된 호출부: `new/page.tsx`(37,40), `EditTodoForm.tsx`(42,45), `DeleteButton.tsx`(19,21).
- `TodoCheckbox.tsx` → showToast 미사용, 변경 대상 아님.

**Acceptance:** `showToast(msg)`는 빨강, `showToast(msg, 'success')`는 인디고. 기존 호출부 모두 정상 동작(빨강).

---

### TODO 7 — MAJOR: 백엔드 deadline null 차단 (독립)
**파일:** `backend/main.py`, `update_todo` 함수 (line 114~126)

**변경:** `updates = payload.model_dump(exclude_unset=True)` 직후, 기존 deadline 정규화 블록(line 120~121) 처리 전에 가드 추가:
- `"deadline" in updates and updates["deadline"] is None` 이면 `raise HTTPException(status_code=422, detail="deadline cannot be null")`.
- 이후 기존 `str(...)` 정규화 로직은 유지 (이제 None 케이스가 위에서 차단되므로 사실상 항상 값이 있음).

**제약:** `TodoUpdate` 스키마는 변경하지 않음 (deadline 없이 토글 PUT 가능해야 함 — `exclude_unset=True`로 키 자체가 없으면 통과).

**Acceptance:**
- PUT `{"deadline": null}` → 422.
- PUT `{"completed": true}` (deadline 키 없음) → 정상 200, 마감일 유지.
- PUT `{"deadline": "2026-07-01"}` → 정상 200, 마감일 갱신.

---

## Success Criteria
- [ ] MAJOR: PUT deadline=null이 422로 차단, 토글/정상 갱신은 동작.
- [ ] MINOR 1: 임박/D-DAY 마감일 amber 표시.
- [ ] MINOR 2: 취소 버튼 hover가 `surface-hover` 토큰 사용, `bg-border-default` hover 제거.
- [ ] MINOR 3: title 에러 클리어가 deadline 에러를 보존.
- [ ] MINOR 4: Toast가 success/error variant 지원, 기존 호출부 무변경 동작.
- [ ] MINOR 5: `text-white` 리터럴 0건 (선택적).
- [ ] 프론트엔드 빌드/타입 체크 통과, 백엔드 정상 기동.

## Open Questions
- MINOR 1: 완료 항목(`applyOverdueColor=false`)에 amber 임박 컬러를 적용할지 여부. 기본 권장은 미적용(임박 컬러도 진행 중 항목에만). 다르게 원하면 알려줄 것.
