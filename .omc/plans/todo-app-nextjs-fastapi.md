# 실행 계획: Next.js + FastAPI Todo 앱

## Context

- 루트: `/Users/hyeonsik/Desktop/my-project/week-04-오현식/`
- 루트 바로 아래 `frontend/`, `backend/` 두 폴더로 구성 (별도 상위 프로젝트 폴더 없음)
- 백엔드: FastAPI + SQLAlchemy + SQLite, uv로 가상환경/의존성 관리
- 프론트엔드: Next.js App Router (TS, Tailwind, ESLint, src/ 없음)
- 데이터 흐름: 읽기는 Server Action에서 `BACKEND_URL` 직접 호출, 쓰기는 `/api/todos` 프록시 경유 → FastAPI
- 환경 확인됨: Node v24.12.0, uv 설치됨, 디렉토리 비어있음(frontend/backend 미존재)
- 원본 스펙: `docs/plan.md`

## Work Objectives

1. FastAPI 백엔드(CRUD + SQLite + CORS)를 동작 가능한 단일 `main.py`로 구현
2. Next.js 프론트엔드(목록/생성/수정 + 토글/삭제, error/loading)를 App Router로 구현
3. Server Action ↔ 프록시 라우트 ↔ FastAPI 3단 흐름을 정확한 URL 규약으로 연결
4. 환경변수 분리 및 .gitignore 처리
5. 전 흐름(생성→조회→토글→수정→삭제) 수동 검증

## Guardrails

### Must Have
- `backend/`, `frontend/`는 루트 바로 아래 생성 (중첩 프로젝트 폴더 금지)
- Pydantic v2 문법: `model_config = ConfigDict(from_attributes=True)`
- CORS `allow_origins=["http://localhost:3000"]` (와일드카드 금지 — credentials 안전)
- PUT은 부분 수정: 전달된 필드만 갱신(`exclude_unset=True`)
- `.env.local`은 양쪽 모두 `.gitignore`에 포함
- 쓰기 Server Action 후 `revalidatePath('/todos')`

### Must NOT Have
- 코드/구조의 과한 추상화(레이어 분리, 리포지토리 패턴 등) 금지 — 단일 `main.py` 유지
- 인증/사용자 개념 추가 금지 (스펙 외)
- DB 마이그레이션 도구(Alembic) 도입 금지 — `Base.metadata.create_all`로 충분
- 프론트에서 FastAPI를 클라이언트로부터 직접 호출 금지(쓰기는 반드시 프록시 경유)

## Task Flow (의존 순서)

```
T1 백엔드 세팅 ──► T2 백엔드 구현 ──► T3 백엔드 검증(Swagger)
                                          │
T4 프론트 세팅 ───────────────────────────┤ (T1과 병렬 가능)
                                          ▼
                          T5 환경변수/프록시/액션 ──► T6 페이지 구현 ──► T7 전 흐름 검증
```

- T1, T4는 서로 독립 → 병렬 실행 가능
- T5는 T3(백엔드 동작)과 T4(프론트 스캐폴드) 둘 다 완료 후 시작
- T7은 양쪽 서버를 동시에 띄워야 하므로 마지막

---

## Detailed TODOs

### T1. 백엔드 프로젝트 세팅 (uv)
- `cd /Users/hyeonsik/Desktop/my-project/week-04-오현식 && mkdir -p backend`
- `backend/`에서 `uv init` (또는 `uv init --bare`로 샘플 hello.py 생성 방지)
- 의존성: `uv add fastapi "uvicorn[standard]" sqlalchemy pydantic python-dotenv`
- **주의**: `uv init`이 만든 샘플 `hello.py` / `main.py`가 있으면 T2에서 덮어쓸 것. `[project]` 이름이 한글 폴더명 때문에 정규화되는데 문제 없음.
- **Acceptance**: `backend/pyproject.toml`에 4개 패키지 명시, `uv run python -c "import fastapi, sqlalchemy"` 성공

### T2. 백엔드 구현 — `backend/main.py`
- SQLAlchemy 모델 `Todo`: id(Integer PK), title(String NOT NULL), completed(Boolean default=False), deadline(String nullable)
- Engine: `DATABASE_URL` env 읽되 미설정 시 `sqlite:///./todos.db` 폴백. SQLite는 `connect_args={"check_same_thread": False}` 필수
- 앱 시작 시 `Base.metadata.create_all(bind=engine)`
- `get_db()` 의존성(yield 세션, finally close)
- Pydantic v2 스키마: `TodoCreate`, `TodoUpdate`(전 필드 Optional), `TodoResponse`(ConfigDict from_attributes)
- CORS 미들웨어: origins=`["http://localhost:3000"]`, methods/headers `["*"]`
- 엔드포인트:
  - `GET /todos` → 전체 리스트
  - `POST /todos` → 생성, 201 권장(또는 기본 200)
  - `PUT /todos/{id}` → 조회 후 없으면 404, `update.model_dump(exclude_unset=True)`로 부분 갱신
  - `DELETE /todos/{id}` → 없으면 404, 성공 시 204 또는 `{"ok": true}`
- **주의**:
  - `GET /todos/{id}`도 추가 권장 — 프론트 `getTodoById`가 BACKEND_URL 직접 호출하므로 **백엔드에 단건 조회 엔드포인트가 반드시 필요**. (원본 plan.md API 표에는 누락되어 있으나 actions.ts에서 사용하므로 추가할 것.)
  - `deadline`은 문자열(YYYY-MM-DD) 그대로 저장 — 날짜 파싱/검증 과하게 하지 말 것
- **Acceptance**: `uv run uvicorn main:app --reload` 실행 시 에러 없이 기동, `todos.db` 생성됨

### T3. 백엔드 검증 (Swagger)
- 백엔드 백그라운드 기동 후 `http://localhost:8000/docs` 접근
- POST→GET→GET/{id}→PUT→DELETE 순으로 호출, 404 케이스(없는 id) 확인
- **Acceptance**: 5개 엔드포인트 노출, CRUD 전부 200/204, 없는 id PUT/DELETE에서 404

### T4. 프론트엔드 세팅 (T1과 병렬)
- 루트에서 비대화형으로 생성 (Node 24 / 최신 CLI는 프롬프트가 뜨므로 플래그 명시 필수):
  ```
  npx create-next-app@latest frontend --ts --eslint --tailwind --app --no-src-dir --no-import-alias --use-npm
  ```
  Turbopack 프롬프트가 별도로 뜨면 `--no-turbopack`(또는 `--turbopack` 거부)로 처리. 대화형 입력 차단 위해 `--yes` 불가능하니 위 플래그 조합으로 완전 비대화형 유도.
- **주의**: 한글 디렉토리 경로에서 CLI가 멈추지 않는지 확인. 멈추면 stdin EOF 회피 위해 플래그 누락분 점검.
- **Acceptance**: `frontend/app/page.tsx`, `frontend/tailwind`(or `@import`), `frontend/package.json` 생성, `npm run build` 또는 `next lint` 통과

### T5. 환경변수 + 프록시 라우트 + Server Actions
- `frontend/.env.local`:
  ```
  NEXT_PUBLIC_API_URL=http://localhost:3000/api
  BACKEND_URL=http://localhost:8000
  ```
- `backend/.env.local`: `DATABASE_URL=sqlite:///./todos.db`
- 양쪽 `.gitignore`에 `.env.local` 포함 확인 (Next 기본 .gitignore엔 이미 포함; backend는 수동 추가)
- `frontend/app/actions.ts` (`"use server"`):
  - `getTodos()`, `getTodoById(id)` → `process.env.BACKEND_URL` 직접 fetch, `cache: 'no-store'`
  - `createTodo`/`updateTodo`/`deleteTodo` → 프록시 경유, 그 후 `revalidatePath('/todos')`
- `frontend/app/api/todos/route.ts`: POST/PUT/DELETE 핸들러, body·id를 받아 `BACKEND_URL`로 위임
- **핵심 주의 (잠재적 버그)**: Server Action은 서버에서 실행되므로 `/api/todos` 같은 **상대 경로 fetch가 동작하지 않음**(절대 origin 필요). 세 가지 중 택1로 명확히 할 것:
  1. (권장·단순) 쓰기 Server Action도 `BACKEND_URL`로 직접 호출하고 route.ts는 클라이언트 컴포넌트가 직접 부를 때만 사용
  2. Server Action에서 프록시를 꼭 거치려면 절대 URL(`http://localhost:3000/api/todos`)을 구성 — 단 SSR 자기호출은 권장되지 않음
  3. 클라이언트 컴포넌트에서 `NEXT_PUBLIC_API_URL`(=`/api`)로 fetch → route.ts → FastAPI (이 경우 상대경로 OK, revalidate는 router.refresh로 대체)
  **executor는 1안을 기본 채택**(서버 액션=BACKEND_URL 직접, 프록시 route.ts는 보존하되 클라이언트 직접호출용)하고, 원본 스펙의 "쓰기는 /api 경유" 의도는 주석으로 명시. → open-questions에 기록.
- **Acceptance**: actions.ts/route.ts 타입 에러 없음, env 로드 확인

### T6. 페이지 구현
- `app/todos/page.tsx` (Server Component): `getTodos()` 렌더, 항목별 title 링크(→`/todos/[id]`), deadline(지난 날짜 빨강), 삭제 버튼, "새 Todo" 버튼
- `TodoCheckbox` (Client Component): 토글 시 `updateTodo(id,{completed})` → revalidate
- 삭제 버튼: Client 컴포넌트 또는 `<form action={deleteTodo}>` 패턴
- `app/todos/new/page.tsx` (Client): title(required)+deadline(date), 생성 후 `/todos` 이동(`useRouter`)
- `app/todos/[todoId]/page.tsx` (Server) + `EditTodoForm`(Client): 단건 fetch 후 title/deadline 수정 저장
- `app/todos/error.tsx` (`"use client"`): 메시지 + `reset()`
- `app/todos/loading.tsx`: 로딩 표시
- **주의**: Next 15 동적 라우트에서 `params`는 await 대상(`const { todoId } = await params`) — Node24/Next 최신이면 적용. 빌드 경고로 검증.
- **Acceptance**: `/todos` 렌더, 링크/버튼 동작, 타입·lint 통과

### T7. 전 흐름 통합 검증
- 백엔드(`uv run uvicorn main:app --reload`) + 프론트(`npm run dev`) 동시 기동
- 생성→목록표시→체크박스 토글→수정→삭제 전 흐름
- 네트워크 탭에서 요청 경로 확인, 없는 id 404 확인
- **Acceptance**: `docs/plan.md`의 검증 체크리스트 7항목 전부 통과

---

## Success Criteria
- 백엔드 5개 엔드포인트(GET 목록/GET 단건/POST/PUT/DELETE) Swagger 통과, 404 처리 정상
- 프론트 목록/생성/수정/토글/삭제 전 흐름 브라우저에서 동작
- Server Action↔프록시↔FastAPI URL 규약이 일관되게 결정·구현됨(상대경로 SSR 버그 없음)
- `.env.local` 양쪽 gitignore 처리
- 한글 경로/Node24/Pydantic v2/Next15 관련 함정 회피

## 주요 잠재 문제 요약 (executor 필독)
1. **상대경로 SSR fetch 버그** — Server Action에서 `/api/todos` 직접 fetch 불가. T5 1안 채택.
2. **백엔드 단건 조회 누락** — `getTodoById`가 BACKEND_URL 직접 호출하므로 `GET /todos/{id}` 추가 필수(원본 표 누락).
3. **create-next-app 대화형 프롬프트** — Node24 최신 CLI는 인터랙티브. 플래그 완전 명시로 비대화형화.
4. **SQLite 스레드** — `check_same_thread: False` 누락 시 런타임 에러.
5. **Pydantic v2 / Next15 await params** — 구버전 문법 사용 시 에러.
6. **한글 디렉토리 경로** — uv 프로젝트명 정규화, CLI 멈춤 가능성 점검.
