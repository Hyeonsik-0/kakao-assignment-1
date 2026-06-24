# Work Plan: Motion(motion/react)으로 체크박스 SVG 애니메이션 수정

> Status: DRAFT — 사용자 확정 대기
> Date: 2026-06-23
> Scope: LOW–MEDIUM (3 파일 변경 + 1 패키지 설치)

---

## Context (배경)

Next.js 16 + React 19 + Tailwind v4 Todo 앱. 체크박스 토글 시 SVG 체크마크 그리기(`stroke-dashoffset`) 애니메이션이 작동하지 않고 최종값으로 스냅됨.

**근본 원인 (코드로 확인 완료):**
- `app/todos/page.tsx`는 active todo를 `<ul>` 하나에(L29-33), completed todo를 `CompletedSection.tsx`의 **별개 `<ul>`**(L49-53)에 렌더링한다.
- 토글 → server action `toggleTodo` → `revalidatePath('/todos')` → 서버 컴포넌트 재렌더 → todo가 active 리스트 ↔ completed 리스트 사이를 이동.
- 두 리스트는 서로 다른 DOM 서브트리이고 key는 리스트별로 스코프되므로, `TodoItem`이 **언마운트 → 리마운트**된다.
- CSS `transition: stroke-dashoffset`은 이전 DOM 값이 필요하므로 리마운트 시 발동하지 않음 → 스냅.

**해결 방향:**
- `motion/react`의 `initial`/`animate`는 라이브러리 자체 RAF 루프로 보간하므로 **마운트 시점에 항상 `initial → animate`를 실행**한다 → 리마운트되어도 그리기 애니메이션이 재생된다.
- 단, 이 "마운트마다 재생" 특성은 양날의 검이다 (아래 Guardrails / Open Questions 참조).

**환경 확인 완료:**
- `motion` 최신 = `12.40.0`. peerDependencies: `react: ^18 || ^19`, `react-dom: ^18 || ^19` → **React 19 공식 지원**.
- `@emotion/is-prop-valid` peer는 선택적(styled-components 연동 시에만 필요) → 본 작업 불필요.
- `TodoItem.tsx`는 이미 `'use client'` → 추가 client boundary 불필요.
- 레포 컨벤션: 모든 의존성을 **정확한 버전으로 핀** 고정(`next` `16.2.9`, `react` `19.2.4`). → motion도 핀 고정.
- `frontend/AGENTS.md` 경고: "This is NOT the Next.js you know. Read `node_modules/next/dist/docs/` before writing code." → executor는 client component 관련 caveat을 해당 문서에서 확인할 것.

---

## Work Objectives (작업 목표)

1. `frontend/`에 `motion` 설치 (정확한 버전 핀).
2. `TodoItem.tsx`의 체크마크 SVG를 `LazyMotion` + `domAnimation` + `m.path`로 전환하여 리마운트 시에도 그리기 애니메이션이 재생되게 한다.
3. 기존 CSS `transition` / 중복된 `prefers-reduced-motion` 규칙을 정리하되, **공유 규칙(`.toast-animated`)은 보존**한다.
4. reduced-motion, 페이지 최초 로드 시 pre-completed todo 동작을 명시적으로 올바르게 처리한다.

---

## Guardrails

### Must Have
- 체크마크 그리기 애니메이션이 **리마운트(active↔completed 이동) 시에도 재생**된다.
- 애니메이션 feel을 기존과 동일하게 유지: `duration 0.5s`, `ease: [0.4, 0, 0.2, 1]` (기존 CSS `500ms cubic-bezier(0.4,0,0.2,1)`와 일치).
- `LazyMotion` + `domAnimation` feature bundle만 사용 (전체 motion 번들 import 금지).
- `MotionConfig reducedMotion="user"` 적용 — Motion 기본값은 stroke/path 같은 non-transform 속성 애니메이션을 자동으로 끄지 **않으므로** 명시적 설정 필요.
- reduced-motion ON 시 체크마크가 **즉시 올바른 최종 상태**로 렌더(부분 그리기 없음).
- `role="checkbox"`, `aria-checked`, `aria-label`, focus ring 등 접근성 속성 그대로 유지.
- `motion` 버전 정확히 핀 고정(`"motion": "12.40.0"`).

### Must NOT Have
- `pathLength` API 사용 금지 — 기존 `strokeDasharray="16"`와 충돌(dash 수학 중복으로 길이 오류 발생). **`strokeDashoffset` 직접 제어 방식(Option B) 사용** (현재 동작과 동일, 가장 안전).
- `motion.*` 전역 컴포넌트 직접 import 금지 — `LazyMotion strict` 채택 시 런타임 throw. 본 작업 파일에서는 `m.*`만 사용.
- toast(`.toast-animated`), 아코디언(`grid-template-rows`), 셰브론 회전(`CompletedSection` L26) 등 **다른 애니메이션 마이그레이션 금지**. 이번 변경은 체크박스 SVG path **단 하나**만 건드린다.
- `globals.css`의 `@media (prefers-reduced-motion)` 블록을 통째로 삭제 금지 — `.toast-animated` 규칙(L76-77)은 반드시 보존.
- `LazyMotion`을 root `layout.tsx`에 전역 배치 금지 — TodoItem 스코프 내로 한정.

---

## Task Flow

```
1. motion 설치 (frontend/)
        ↓
2. TodoItem.tsx 전환 (LazyMotion + MotionConfig + m.path)
        ↓
3. globals.css 정리 (.checkbox-check-path 규칙 제거, 공유 규칙 보존)
        ↓
4. 검증 (빌드 + 수동 토글 + reduced-motion + pre-completed 로드)
```

---

## Detailed TODOs (executor용 파일별 구체 변경)

### TODO 1 — `motion` 설치

**파일:** `/Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend/package.json` (npm이 자동 갱신)

**명령:**
```bash
cd /Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend
npm install motion@12.40.0 --save-exact
```

**확인:** `package.json`의 `dependencies`에 `"motion": "12.40.0"`이 캐럿 없이 추가될 것.

**Acceptance:**
- `package.json`에 `"motion": "12.40.0"` (정확 버전, `^` 없음).
- `npm ls motion`이 단일 버전 트리로 해결됨.
- peer warning 없음 (react 19 지원 확인됨).

---

### TODO 2 — `TodoItem.tsx` 전환

**파일:** `/Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend/app/todos/TodoItem.tsx`

**2-1. import 추가** (L1~8 영역, 기존 import 아래):
```tsx
import { LazyMotion, domAnimation, MotionConfig, m } from 'motion/react'
```

**2-2. SVG 블록 교체** — 현재 L66-81:
```tsx
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 20 20"
          fill="none"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            className="checkbox-check-path"
            d="M5 10l3.5 3.5L15 7"
            strokeDasharray="16"
            strokeDashoffset={optimisticCompleted ? 0 : 16}
          />
        </svg>
```

**다음으로 교체:**
```tsx
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="user">
            <svg
              className="absolute inset-0 w-full h-full"
              viewBox="0 0 20 20"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <m.path
                d="M5 10l3.5 3.5L15 7"
                strokeDasharray="16"
                initial={{ strokeDashoffset: optimisticCompleted ? 16 : 0 }}
                animate={{ strokeDashoffset: optimisticCompleted ? 0 : 16 }}
                transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
              />
            </svg>
          </MotionConfig>
        </LazyMotion>
```

**핵심 설계 노트 (executor 필독):**
- `strokeDasharray="16"` 유지 + `strokeDashoffset`만 Motion으로 보간 = 기존 CSS 동작과 1:1 동일 (Option B). `pathLength` 미사용.
- `initial`을 "현재 상태의 반대값"으로 둔다:
  - completed 항목이 마운트되면 `initial: 16`(미그리기) → `animate: 0`(그리기) → **그리기 애니메이션 재생**. ← 버그 수정의 핵심.
  - active 항목이 마운트되면 `initial: 0` → `animate: 16` → 지우기 방향 재생.
- `reducedMotion="user"`로 OS reduce-motion이 켜지면 Motion이 즉시 `animate` 최종값으로 렌더(부분 그리기 없음).
- `LazyMotion features={domAnimation}` = ~약 5kb feature bundle. `strict`로 `motion.*` 직접 사용 차단.

> ⚠️ **Open Question 연결(아래 Q1):** 이 설계는 "모든 마운트에서 그리기가 재생"되므로, 페이지 **최초 로드 시 이미 completed인 todo들의 체크마크가 한 번 그려지는(draw-in)** 동작이 발생한다. 사용자가 이를 원치 않으면 대안 설계 필요 (Open Questions 참조). 본 플랜은 "토글 시 항상 애니메이션"을 우선하는 기본안을 채택했다.

**2-3. 변경 없음 확인:** L40-49 (optimistic 로직), L52-65 (배경 span), L84-97 (Link/badge/delete) 그대로.

**Acceptance:**
- `optimisticCompleted`를 false→true 토글 시 체크마크가 ~0.5s에 걸쳐 그려진다 (스냅 아님).
- active↔completed 리스트 이동(리마운트) 후에도 그리기 애니메이션이 재생된다.
- 빌드/타입 에러 없음 (`m.path`에 SVG props 정상 전달).
- console에 LazyMotion strict 위반 에러 없음.

---

### TODO 3 — `globals.css` 정리

**파일:** `/Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend/app/globals.css`

**3-1. 제거** — L58-60 (더 이상 CSS transition을 쓰지 않음):
```css
.checkbox-check-path {
  transition: stroke-dashoffset 500ms cubic-bezier(0.4, 0, 0.2, 1);
}
```

**3-2. `@media (prefers-reduced-motion: reduce)` 블록 부분 수정** — 현재 L72-79:
```css
@media (prefers-reduced-motion: reduce) {
  .checkbox-check-path {
    transition: none;
  }
  .toast-animated {
    animation: none !important;
  }
}
```

**다음으로 변경** (`.checkbox-check-path` 규칙만 제거, `.toast-animated`는 **보존**):
```css
@media (prefers-reduced-motion: reduce) {
  .toast-animated {
    animation: none !important;
  }
}
```

**노트:** 체크박스 reduced-motion은 이제 `MotionConfig reducedMotion="user"`가 담당. `.toast-animated`는 여전히 CSS이므로 해당 규칙 유지 필수.

**Acceptance:**
- `.checkbox-check-path` 셀렉터가 `globals.css`에서 완전히 사라짐 (L58-60 + media 내부 둘 다).
- `.toast-animated`의 reduced-motion 규칙은 그대로 존재.
- `@keyframes toast-enter/exit`(L62-69) 변경 없음.

---

### TODO 4 — 검증 (verifier 단계 전 self-check)

```bash
cd /Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend
npm run build   # 타입/빌드 통과 확인
npm run lint    # lint 통과
```

**수동 시나리오 (dev 서버):**
1. active todo 체크 → 체크마크가 ~0.5s 그려진다 (스냅 아님). ✅ 핵심 버그 수정 검증.
2. completed todo 언체크 → 박스가 깔끔히 비워진다 (이상한 역방향 그리기 없음 — 기본안에서는 지우기 방향 재생).
3. 페이지 새로고침 (completed todo 존재 상태) → completed 체크마크 동작 관찰 (Open Q1: draw-in 발생 가능, 사용자 확인 대상).
4. OS reduce-motion ON → 토글 시 체크마크가 즉시 최종 상태 (부분 그리기 없음).
5. toast / 아코디언 / 셰브론 애니메이션 회귀 없음 확인.

---

## Success Criteria

- [ ] active todo 체크 시 체크마크 그리기 애니메이션 재생 (리마운트에도 불구하고). **← 1차 목표**
- [ ] `npm run build` + `npm run lint` 통과.
- [ ] reduced-motion ON 시 즉시 올바른 최종 상태.
- [ ] toast/아코디언/셰브론 애니메이션 회귀 없음.
- [ ] `motion` 정확 버전 핀 고정.
- [ ] LazyMotion strict 위반 런타임 에러 없음.
- [ ] 변경 파일: `package.json`, `TodoItem.tsx`, `globals.css` 단 3개로 한정.

---

## 코드 작성 워크플로우 (프로젝트 CLAUDE.md 준수)

프로젝트 규칙상 4단계 에이전트 순차 실행:
1. **설계** — `@planner` (본 플랜) ✅
2. **구현** — `@executor` (본 플랜대로 구현)
3. **리뷰** — `@code-reviewer` (작성 코드 버그/품질 검사)
4. **검증** — `@verifier` (TODO 4 시나리오로 동작 확인)
