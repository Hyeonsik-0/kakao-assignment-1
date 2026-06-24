# 작업 계획: 마감일(deadline) 필수화

## Context

Todo 앱에서 `deadline`을 선택 항목에서 **필수 항목**으로 변경한다.
호환성 정책은 **Option B (Tolerant Response)** 로 확정됨:

- 신규 생성(`POST`) 및 수정(`PUT`) 시에만 deadline 필수 적용
- `TodoResponse.deadline`은 `date | None` 유지 → 기존 null 데이터도 정상 직렬화
- DB 마이그레이션 / 데이터 백필 없음 (기존 null deadline todo는 그대로 표시)

### 관련 파일 (검증 완료)
- 프론트 생성: `frontend/app/todos/new/page.tsx`
- 프론트 수정: `frontend/app/todos/[todoId]/EditTodoForm.tsx`
- 프론트 프록시: `frontend/app/api/todos/route.ts` → **변경 불필요** (body를 투명하게 전달만 함)
- 프론트 타입: `frontend/app/types.ts` → `Todo.deadline: string | null` (변경 불필요, 응답은 null 허용 유지)
- 백엔드: `backend/main.py` (ORM 모델 + Pydantic 스키마 + 엔드포인트)

## Work Objectives
1. 백엔드 `TodoCreate`에서 deadline을 필수 필드로 변경
2. `TodoUpdate`는 부분 수정용이므로 optional 유지, `TodoResponse`는 `date | None` 유지
3. 프론트 생성 폼에서 deadline 필수 입력 강제 (HTML required + 제출 검증 + label/직렬화)
4. 프론트 수정 폼에서 deadline 필수 입력 강제 (동일)
5. 기존 데이터 호환성 보장 (null deadline todo가 GET에서 깨지지 않음 확인)

## Guardrails

### Must Have
- `TodoCreate.deadline`: 필수 (`date`, default 제거)
- 두 프론트 폼: `<input>`에 `required` 추가, label `(선택)` → `(필수)`, 제출 시 빈 값 차단 + 에러 메시지, body 직렬화에서 `deadline: deadline` (`|| null` 제거)
- `errors` state 타입에 `deadline?` 추가
- `GET /todos`가 기존 null deadline 행에서 500을 내지 않아야 함

### Must NOT Have
- `TodoUpdate.deadline`을 필수로 바꾸지 말 것 (부분 수정 의미 깨짐 — completed만 토글하는 경우 등)
- `TodoResponse.deadline`을 `date`로 좁히지 말 것 (기존 null 행 직렬화 시 500 발생)
- ORM 모델 `nullable=True` → `nullable=False` 변경 금지 (SQLite + `create_all`은 기존 테이블 미수정 → 무의미하고 마이그레이션 혼선만 유발. Option B 범위 밖)
- `frontend/app/api/todos/route.ts` 변경 금지
- DB 데이터 백필/마이그레이션 금지

## Task Flow
```
1. 백엔드 스키마 변경 (main.py)
   → 2. 프론트 생성 폼 (new/page.tsx)
   → 3. 프론트 수정 폼 (EditTodoForm.tsx)
   → 4. 호환성/동작 확인
```
2와 3은 독립적이므로 병렬 가능.

## Detailed TODOs

### TODO 1 — 백엔드 `TodoCreate` deadline 필수화
**파일:** `backend/main.py`
- `TodoCreate.deadline: date | None = None` → `deadline: date` 로 변경 (default 제거하여 필수화)
- `TodoUpdate.deadline`: 변경 없음 (optional 유지)
- `TodoResponse.deadline`: 변경 없음 (`date | None = None` 유지)
- `create_todo`의 `deadline=str(payload.deadline) if payload.deadline else None`: payload.deadline이 이제 항상 존재하므로 `deadline=str(payload.deadline)`로 단순화 가능 (선택적 정리)

**Acceptance Criteria:**
- deadline 없이 `POST /todos` 호출 시 422 응답
- deadline 포함 `POST /todos` 호출 시 201 + 정상 생성
- `PUT /todos/{id}`에 deadline 없이 `{"completed": true}`만 보내도 정상 동작 (부분 수정 유지)
- `GET /todos`가 기존 null deadline 행 포함 200 정상 응답

### TODO 2 — 생성 폼 deadline 필수화
**파일:** `frontend/app/todos/new/page.tsx`
- `errors` 타입: `{ title?: string }` → `{ title?: string; deadline?: string }`
- `handleSubmit`: title 검증 다음에 deadline 빈 값 검증 추가 (`if (!deadline) { setErrors({ deadline: '마감일을 선택해주세요.' }); return }`)
- body: `deadline: deadline || null` → `deadline` (또는 `deadline: deadline`)
- label: `마감일 (선택)` → `마감일`
- `<input id="deadline">`에 `required` 추가
- deadline input 아래에 `errors.deadline` 에러 메시지 표시 (title 패턴과 동일)
- onChange에서 `errors.deadline` 초기화 처리

**Acceptance Criteria:**
- 마감일 미입력 후 제출 시 폼이 전송되지 않고 에러 메시지 표시
- 마감일 입력 후 정상 생성 → `/todos` 이동

### TODO 3 — 수정 폼 deadline 필수화
**파일:** `frontend/app/todos/[todoId]/EditTodoForm.tsx`
- TODO 2와 동일한 변경 (errors 타입, handleSubmit 검증, body 직렬화, label, required, 에러 표시, onChange 초기화)
- 주의: 기존 null deadline todo를 수정 진입하면 `todo.deadline ?? ''` 로 빈 값 상태 → 저장하려면 사용자가 deadline을 반드시 채워야 함 (Option B 의도와 일치, 정상)

**Acceptance Criteria:**
- 마감일 미입력 후 저장 시 폼이 전송되지 않고 에러 메시지 표시
- 기존 deadline 있는 todo: 값이 채워진 채 진입, 저장 정상
- 기존 deadline null todo: 빈 상태 진입, deadline 채우지 않으면 저장 차단

### TODO 4 — 호환성 및 동작 확인
- 백엔드 서버 기동 후 `GET /todos`로 기존 null deadline 행 직렬화 확인 (500 없음)
- create/update/partial-update 시나리오 수동 확인
- 프론트 빌드/타입체크 통과 (`errors.deadline` 타입 반영 확인)

**Acceptance Criteria:**
- 위 모든 시나리오 통과, 기존 데이터 깨짐 없음

## Success Criteria
- [ ] deadline 없이 todo 생성/수정 불가 (프론트 + 백엔드 양쪽 차단)
- [ ] `TodoUpdate` 부분 수정(completed 토글 등) 정상 동작 유지
- [ ] 기존 null deadline todo가 목록/조회에서 정상 표시 (500 없음)
- [ ] 프론트 타입체크/빌드 통과
- [ ] label `(필수)` 반영, 빈 값 제출 시 에러 메시지 노출

## Notes for Executor
- 프로젝트 워크플로우(CLAUDE.md): 구현은 `@executor`, 리뷰는 `@code-reviewer`, 검증은 `@verifier` 순서로 진행.
- 프론트엔드는 Next.js App Router 사용. 클라이언트 컴포넌트 패턴(`'use client'`) 유지.
