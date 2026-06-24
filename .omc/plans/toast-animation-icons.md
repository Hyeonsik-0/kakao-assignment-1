# Work Plan: Toast 슬라이드 애니메이션 + success/error 아이콘

## Context

`frontend/app/toast-provider.tsx`의 토스트에 (1) 슬라이드 진입 애니메이션, (2) 인라인 SVG 아이콘, (3) 퇴장 애니메이션을 추가한다.

확인된 코드베이스 사실:
- 대상 파일: `frontend/app/toast-provider.tsx` (client component, `'use client'`)
- 스타일: `frontend/app/globals.css` — Tailwind v4 (`@import "tailwindcss"` + `@theme inline`)
- 기존 keyframe `checkbox-check` 와 `@media (prefers-reduced-motion: reduce)` 블록이 이미 존재 → 동일 패턴 재사용
- 스택: Next 16.2.9 / React 19.2.4
- 사용 가능 토큰: `--accent-primary`(success), `--accent-danger`(error), `--text-on-accent`, `--transition-base: 200ms cubic-bezier(0.4,0,0.2,1)`

확정된 결정 (사용자):
- Q1 = B: 진입 + 퇴장 애니메이션 모두 추가
- Q2 = A: 단순 인라인 SVG (success=체크마크, error=X), 라이브러리 없음, `currentColor` 사용
- Q3 = 예: `prefers-reduced-motion` 대응 포함

## Work Objectives

1. 토스트 등장 시 위→아래 슬라이드 + 페이드인
2. 토스트 사라질 때 페이드아웃 + 위로 슬라이드 (DOM 즉시 제거 방지)
3. type별 인라인 SVG 아이콘 표시 (success=체크, error=X)
4. reduced-motion 환경에서 애니메이션 비활성화, 즉시 표시/제거

## Guardrails

### Must Have
- 애니메이션 keyframe은 `globals.css`에 정의 (기존 `checkbox-check` 패턴과 동일 위치)
- 기존 토큰/Tailwind 유틸 재사용 (`bg-accent-primary`, `bg-accent-danger`, `text-text-on-accent`)
- 퇴장 애니메이션은 unmount 전 exit 단계를 두고, 애니메이션 길이와 delay 일치
- 연속 `showToast` 호출 시 타이머/상태 정리가 깨지지 않을 것 (모든 ref 타이머 cleanup)
- reduced-motion에서 enter/exit 모두 즉시 처리
- 아이콘은 인라인 SVG, 외부 패키지 추가 금지, `aria-hidden` 처리

### Must NOT Have
- 외부 애니메이션/아이콘 라이브러리 추가 금지 (framer-motion, lucide 등)
- 토스트 큐잉/스택 기능 추가 금지 (현재 단일 토스트 동작 유지)
- `showToast` 시그니처/Context API 변경 금지 (호출부 영향 없게)
- 새 npm 의존성 추가 금지

## Task Flow

1. globals.css에 keyframe + reduced-motion 추가
2. toast-provider.tsx 상태 모델을 exit 단계까지 확장
3. 아이콘 컴포넌트/마크업 추가 및 렌더 통합
4. reduced-motion 및 연속 호출 동작 확인

## Detailed TODOs

### Step 1 — globals.css: keyframe 정의
**파일:** `frontend/app/globals.css`
- `@keyframes toast-enter` 추가: `from { opacity:0; transform: translate(-50%, -8px) } to { opacity:1; transform: translate(-50%, 0) }`
- `@keyframes toast-exit` 추가: enter의 역방향 (`to { opacity:0; transform: translate(-50%, -8px) }`)
- `.toast-enter` / `.toast-exit` 유틸 클래스: 각각 위 keyframe을 `200ms cubic-bezier(0.4,0,0.2,1)` (= `--transition-base` 값과 일치)로 적용, `forwards` fill-mode
- 기존 `@media (prefers-reduced-motion: reduce)` 블록에 `.toast-enter, .toast-exit { animation: none !important; }` 추가 (transform은 클래스 없이도 Tailwind `-translate-x-1/2`로 중앙 정렬 유지되는지 확인)

**Acceptance:** globals.css에 toast-enter/toast-exit keyframe과 두 유틸 클래스, reduced-motion 비활성화 규칙이 존재. `npm run build` 통과.

### Step 2 — toast-provider.tsx: exit 단계 상태 모델
**파일:** `frontend/app/toast-provider.tsx`
- 토스트 상태에 표시/퇴장 단계를 구분하는 필드 추가 (예: `phase: 'enter' | 'exit'` 또는 별도 `isExiting` state)
- `showToast`: 기존처럼 3000ms 후 즉시 `setToast(null)` 하지 말고, 먼저 exit 단계로 전환 → 애니메이션 길이(200ms) 후 unmount하도록 2단계 타이머 처리
- 모든 타이머를 ref로 관리하고, 새 `showToast` 호출/언마운트 시 전부 `clearTimeout` (display 타이머 + exit 타이머)
- 연속 호출 시: 진행 중이던 exit이 있더라도 새 토스트가 enter 단계로 정상 재시작될 것

**Acceptance:** 토스트가 3초 표시 후 exit 애니메이션을 거쳐 사라짐. 연속으로 showToast를 호출해도 토스트가 끊기거나 멈추지 않음. `showToast` 시그니처와 Context 타입은 변경 없음.

### Step 3 — toast-provider.tsx: 아이콘 + 애니메이션 클래스 통합
**파일:** `frontend/app/toast-provider.tsx`
- 인라인 SVG 아이콘 2종 정의 (컴포넌트 또는 인라인 JSX):
  - success: 체크마크 path, `stroke="currentColor"` 또는 `fill="currentColor"`, 약 16~20px
  - error: X path, 동일 컬러 규칙
  - 둘 다 `aria-hidden="true"` (메시지 텍스트가 의미 전달)
- 토스트 div: 기존 className 유지 + `gap-2`, 아이콘을 메시지 왼쪽에 배치
- 현재 phase에 따라 `toast-enter` / `toast-exit` 클래스 토글
- 토스트 div에 `role="status"` / `aria-live="polite"` 부여 (스크린리더 알림) — 선택적이나 권장

**Acceptance:** success 토스트에 체크 아이콘, error 토스트에 X 아이콘이 메시지 왼쪽에 표시됨. 아이콘 색상은 `text-on-accent`(흰색)와 조화. 진입 시 toast-enter 애니메이션 적용.

### Step 4 — 동작 확인
- `npm run build` (또는 lint) 통과 확인
- 브라우저에서 success/error 토스트 트리거하여:
  - 위→아래 슬라이드+페이드인 진입
  - 3초 후 페이드아웃+위로 슬라이드 퇴장 후 DOM 제거
  - 아이콘이 type별로 올바르게 표시
  - OS reduced-motion 설정 시 애니메이션 없이 즉시 표시/제거
- 연속 호출(빠르게 2번) 시 토스트가 정상 갱신되는지 확인

**Acceptance:** 위 4개 시나리오 모두 의도대로 동작. 콘솔 에러 없음.

## Success Criteria
- [ ] 진입 슬라이드+페이드인 애니메이션 동작
- [ ] 퇴장 페이드아웃+슬라이드 애니메이션 후 DOM 제거
- [ ] success=체크, error=X 인라인 SVG 아이콘 표시 (라이브러리 무사용)
- [ ] prefers-reduced-motion 환경에서 애니메이션 비활성화
- [ ] showToast 시그니처/Context API 불변, 연속 호출 안정 동작
- [ ] 새 의존성 없음, build/lint 통과

## Notes for Executor
- Next 16은 breaking change가 있을 수 있음 → 불확실하면 `frontend/node_modules/next/dist/docs/` 로컬 문서 참고. 단 이 작업은 client component 내부 state/CSS 변경이라 Next 버전 영향은 적음.
- exit 애니메이션 길이(CSS)와 unmount delay(JS timer)는 반드시 동일 값(200ms)으로 맞출 것. 불일치 시 깜빡임 발생.
