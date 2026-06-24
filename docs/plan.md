# Todo 앱 구현 계획

Next.js(App Router) + FastAPI 구조의 Todo 앱.
FastAPI가 SQLite DB로 데이터를 관리하고, 프론트는 API를 통해 CRUD 수행.

**Todo 필드**: title(필수), completed(boolean), deadline(날짜, 선택)
**완료 토글**: 목록 페이지 체크박스에서 처리

---

## 프로젝트 구조

```
week-04-오현식/          ← 현재 루트
├── frontend/
│   ├── app/
│   │   ├── api/todos/route.ts        ← FastAPI 프록시
│   │   ├── todos/
│   │   │   ├── page.tsx              ← 목록
│   │   │   ├── new/page.tsx          ← 생성
│   │   │   ├── [todoId]/page.tsx     ← 수정
│   │   │   ├── error.tsx
│   │   │   └── loading.tsx
│   │   ├── actions.ts                ← Server Actions
│   │   └── layout.tsx / page.tsx
│   └── .env.local
└── backend/
    ├── main.py
    ├── pyproject.toml                ← uv 의존성 관리
    └── .env.local
```

---

## 0단계. 프로젝트 세팅

> 모든 명령어는 루트(`week-04-오현식/`) 기준으로 실행

### 프론트엔드
```bash
npx create-next-app@latest frontend \
  --typescript \
  --eslint \
  --tailwind \
  --no-src-dir \
  --app \
  --no-turbopack \
  --import-alias "@/*" \
  --use-npm \
  --yes
```

### 백엔드 (uv 사용)
```bash
mkdir backend
cd backend
uv init
uv add fastapi "uvicorn[standard]" sqlalchemy pydantic python-dotenv
```

### 서버 실행 (1단계 코드 작성 완료 후)
```bash
# 백엔드 (루트에서)
cd backend && uv run uvicorn main:app --reload --port 8000

# 프론트엔드 (루트에서)
cd frontend && npm run dev
```

---

## 1단계. 백엔드 — FastAPI (backend/main.py)

> **단일 파일(`backend/main.py`) 작성량이 많아 두 단계로 분리.**
> 1-1단계(데이터 계층) → 1-2단계(API 계층) 순서로 같은 파일에 누적 작성한다.
> 두 단계 모두 `backend/main.py` 한 파일에 들어간다.

---

### 1-1단계. 데이터 계층 — DB 설정 + 모델 + 스키마

#### 환경변수 로드 (파일 최상단)
```python
from dotenv import load_dotenv
load_dotenv(".env.local")   # python-dotenv는 .env 기본 로드 → .env.local 명시 필수
import os
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./todos.db")
```

#### DB 엔진 / 세션 설정 (SQLAlchemy 2.0)
- `engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})`
  - `check_same_thread=False`는 SQLite + FastAPI 멀티스레드에서 **필수**
- `SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)`
- `Base = declarative_base()`
- FastAPI 의존성 `get_db()`: 세션 yield 후 `finally`에서 `close()`

#### DB 모델 (SQLAlchemy ORM)
| 필드 | 타입 | 비고 |
|------|------|------|
| id | Integer | PK, auto-increment |
| title | String | NOT NULL |
| completed | Boolean | default=False, NOT NULL |
| deadline | String | nullable, ISO date (YYYY-MM-DD) |

- 모델 정의 후 `Base.metadata.create_all(bind=engine)`로 앱 시작 시 테이블 생성 (마이그레이션 미사용)

#### Pydantic 스키마 (pydantic 2.x)
- `TodoCreate`: title(str, 필수), deadline(str | None = None)
- `TodoUpdate`: title(str | None = None), completed(bool | None = None), deadline(str | None = None) — 부분 수정용 전 필드 선택
- `TodoResponse`: id, title, completed, deadline + `model_config = ConfigDict(from_attributes=True)`

**1-1단계 완료 기준**
- `backend/main.py` import 시 에러 없이 엔진/세션/Base/모델/스키마 정의 완료
- `todos.db` 파일이 생성되고 `todos` 테이블 존재 (앱 import 또는 실행 시점에 create_all 동작)

---

### 1-2단계. API 계층 — FastAPI 앱 + CORS + 엔드포인트

#### FastAPI 앱 / CORS 설정
- `app = FastAPI()`
- `CORSMiddleware` 추가:
  - `allow_origins=["http://localhost:3000"]`
  - `allow_methods=["*"]`, `allow_headers=["*"]`, `allow_credentials=True`

#### API 엔드포인트 (모두 `Depends(get_db)` 사용)
| Method | URL | 동작 | 비고 |
|--------|-----|------|------|
| GET | `/todos` | 전체 목록 반환 | `list[TodoResponse]` |
| GET | `/todos/{id}` | 단건 조회 | 없으면 404 (수정 페이지 `getTodoById`용) |
| POST | `/todos` | 새 Todo 생성 | `TodoCreate` → `TodoResponse`, 201 |
| PUT | `/todos/{id}` | 부분 수정 (title / completed / deadline) | `TodoUpdate`, `exclude_unset=True`로 전달된 필드만 갱신, 없으면 404 |
| DELETE | `/todos/{id}` | 삭제 | 없으면 404 |

- PUT 부분 수정: `update_data = payload.model_dump(exclude_unset=True)` 후 전달된 필드만 `setattr`
- 생성/수정 후 `db.commit()` → `db.refresh(obj)` → 객체 반환

**1-2단계 완료 기준**
- `cd backend && uv run uvicorn main:app --reload --port 8000` 정상 기동
- `localhost:8000/docs`에서 **5개** 엔드포인트(GET list, GET by id, POST, PUT, DELETE) 노출
- Swagger UI로 POST → GET → GET/{id} → PUT(부분) → DELETE 흐름 동작
- 존재하지 않는 id로 GET/{id}, PUT, DELETE 시 404 응답

---

## 2단계. 프론트엔드 — Next.js 16

> **환경**: Next.js 16.2.9 / React 19.2.4 / Tailwind CSS v4. AGENTS.md 경고("This is NOT the Next.js you know") 준수 — 코드 작성 전 `node_modules/next/dist/docs/` 확인.
> **Tailwind v4**: `tailwind.config.js` 없음. `app/globals.css`에서 `@import "tailwindcss";` 방식 사용.
> **파일 수가 많아 4개 세부 단계로 분리.** 각 단계는 executor 1회 실행에 적합한 분량이며, 의존성 있는 파일끼리 묶었다.

### 구현 순서와 의존성

```
2-1 데이터 액세스 계층  (actions.ts + route.ts)   ← 모든 페이지의 토대
        │
        ├──────────────┬──────────────┐
        ▼              ▼              ▼
2-2 목록 페이지     2-3 생성/수정 페이지   (2-4는 독립)
   (page.tsx +        (new/page.tsx +
    TodoCheckbox +     [todoId]/page.tsx +
    DeleteButton)      EditTodoForm)
        │              │
        └──────┬───────┘
               ▼
2-4 에러/로딩 UX  (error.tsx + loading.tsx)   ← 라우트 세그먼트 파일, 의존성 없음
```

| 단계 | 파일 | 의존성 | 파일 수 |
|------|------|--------|---------|
| 2-1 | `actions.ts`, `api/todos/route.ts` | 백엔드(1단계) | 2 |
| 2-2 | `todos/page.tsx`, `TodoCheckbox`, `DeleteButton` | 2-1 (읽기·쓰기 모두) | 3 |
| 2-3 | `todos/new/page.tsx`, `todos/[todoId]/page.tsx`, `EditTodoForm` | 2-1 (route.ts 쓰기) | 3 |
| 2-4 | `todos/error.tsx`, `todos/loading.tsx` | 없음 (2-2와 병행 가능) | 2 |

> 2-3과 2-4는 2-1 완료 후 2-2와 독립적으로 진행 가능. 단일 작업자는 2-1 → 2-2 → 2-3 → 2-4 순서 권장.

---

### 2-1단계. 데이터 액세스 계층 — Server Actions + 프록시 Route

#### app/actions.ts (Server Actions — 읽기 전용)
- 파일 최상단 `"use server"`
- `BACKEND_URL`(서버 전용 환경변수) 직접 호출. `fetch(..., { cache: 'no-store' })`로 항상 최신 데이터

| 함수 | 호출 | 설명 |
|------|------|------|
| `getTodos()` | `GET ${BACKEND_URL}/todos` | 목록 조회 (Server Component에서 호출) |
| `getTodoById(id)` | `GET ${BACKEND_URL}/todos/${id}` | 단일 조회 (수정 페이지에서 호출), 404 시 처리 |

- 읽기 전용. 쓰기는 Client Component → route.ts 경로로 처리

#### app/api/todos/route.ts (FastAPI 프록시 — 쓰기 전용)
- `NextRequest` 타입 사용. Client Component에서 `fetch('/api/todos', ...)`로 호출
- **GET은 불필요** — Server Component가 actions.ts로 BACKEND_URL 직접 호출

| Method | id 추출 방법 (Next.js 16) | 백엔드 호출 |
|--------|--------------------------|-------------|
| `POST` | 불필요 | body → `POST ${BACKEND_URL}/todos` |
| `PUT` | 쿼리스트링 `?id=` | `PUT ${BACKEND_URL}/todos/{id}` |
| `DELETE` | 쿼리스트링 `?id=` | `DELETE ${BACKEND_URL}/todos/{id}` |

**route.ts에서 id 추출 — Next.js 16 방식 (단일 `route.ts`, 동적 세그먼트 아님)**
- `/api/todos` 경로에는 `[id]` 동적 세그먼트가 없으므로 `params`로 받을 수 없다. 쿼리스트링으로 전달한다:
  ```ts
  import { NextRequest, NextResponse } from 'next/server'

  export async function PUT(request: NextRequest) {
    const id = request.nextUrl.searchParams.get('id')   // ← Next.js 16: nextUrl.searchParams
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    const body = await request.json()
    const res = await fetch(`${process.env.BACKEND_URL}/todos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    return NextResponse.json(await res.json(), { status: res.status })
  }

  export async function DELETE(request: NextRequest) {
    const id = request.nextUrl.searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    const res = await fetch(`${process.env.BACKEND_URL}/todos/${id}`, { method: 'DELETE' })
    // 백엔드 DELETE는 204 No Content → body 파싱 금지
    return new NextResponse(null, { status: res.status })
  }
  ```
  - 클라이언트 호출 예: `fetch('/api/todos?id=3', { method: 'PUT', body: ... })`, `fetch('/api/todos?id=3', { method: 'DELETE' })`
  - `new URL(request.url).searchParams`도 동일하게 동작하지만 `request.nextUrl.searchParams`가 권장
  - **DELETE 응답(204)은 `res.json()` 호출 금지** — body가 비어 있어 파싱 에러 발생

**2-1단계 완료 기준**
- `actions.ts` import 시 타입 에러 없음. `getTodos()` / `getTodoById(id)`가 BACKEND_URL로 fetch
- `route.ts`의 POST/PUT/DELETE가 쿼리스트링 id 추출 후 FastAPI로 프록시
- DELETE 핸들러가 204를 그대로 반환하며 body를 파싱하지 않음

---

### 2-2단계. 목록 페이지 — 조회 + 토글 + 삭제

#### app/todos/page.tsx — 목록 (Server Component)
- `getTodos()`(2-1)로 데이터 fetch
- 각 항목: title(링크 → `/todos/{id}` 수정 페이지), deadline(지난 날짜는 빨간색), 삭제 버튼
- "새 Todo 추가" 버튼 → `/todos/new`

#### TodoCheckbox (Client Component) — 완료 토글
- `"use client"` 필수
- 완료 토글 시 `fetch('/api/todos?id={id}', { method: 'PUT', body: JSON.stringify({ completed }) })` 호출 (completed만 수정)
- 성공 후 `router.refresh()`로 Server Component 데이터 갱신

#### DeleteButton (Client Component) — 삭제
- `"use client"` 필수
- `fetch('/api/todos?id={id}', { method: 'DELETE' })` 호출 (204 응답, body 파싱 금지)
- 성공 후 `router.refresh()`

**2-2단계 완료 기준**
- `/todos`에서 목록 렌더링, title 클릭 시 수정 페이지 이동
- 지난 deadline이 빨간색으로 표시
- 체크박스 토글 → PUT 후 화면 갱신, 삭제 → 목록에서 사라짐

---

### 2-3단계. 생성/수정 페이지 — 쓰기 폼

#### app/todos/new/page.tsx — 생성 (Client Component)
- `"use client"` 필수
- 입력: title(text, 필수), deadline(date, 선택)
- 생성 버튼: `fetch('/api/todos', { method: 'POST', body: ... })` → route.ts → FastAPI 후 `router.push('/todos')`
- 취소 버튼: `/todos` 이동

#### app/todos/[todoId]/page.tsx — 수정 (Server Component + Client Form)
- **`params`는 반드시 `await` 처리 (Next.js 16 필수)**
  ```ts
  export default async function Page({ params }: { params: Promise<{ todoId: string }> }) {
    const { todoId } = await params
    const todo = await getTodoById(todoId)
    // ...
  }
  ```
- `getTodoById(todoId)`(2-1) → BACKEND_URL 직접 fetch

#### EditTodoForm (Client Component) — 수정 폼
- `"use client"` 필수. props로 초기 todo 데이터 수신
- title, deadline 수정
- 저장: `fetch('/api/todos?id={todoId}', { method: 'PUT', body: ... })` → route.ts → FastAPI 후 `router.push('/todos')`

**2-3단계 완료 기준**
- `/todos/new`에서 생성 → `/todos`로 이동하며 목록에 신규 항목 표시
- `/todos/{id}`에서 기존 값이 폼에 채워지고, 수정 저장 시 반영

---

### 2-4단계. 에러/로딩 UX — 라우트 세그먼트 파일

#### app/todos/error.tsx
- `"use client"` 필수 (Next.js error boundary 요구사항)
- `{ error, reset }: { error: Error; reset: () => void }` props
- 에러 메시지 + `reset()` 버튼

#### app/todos/loading.tsx
- 로딩 중 표시 (스피너 또는 텍스트)

**2-4단계 완료 기준**
- 데이터 fetch 중 `loading.tsx` 노출
- 에러 발생 시 `error.tsx`의 메시지 + reset 버튼 노출, reset 클릭 시 재시도

---

## 3단계. 환경변수

### frontend/.env.local
```
BACKEND_URL=http://localhost:8000
```

> **변경**: `NEXT_PUBLIC_API_URL`은 제거한다. 클라이언트는 상대 경로(`/api/todos`)로
> 자기 자신(Next.js 서버)의 route.ts를 호출하므로 베이스 URL 환경변수가 필요 없다.
> (`new/page.tsx`, `TodoCheckbox`, `DeleteButton`, `EditTodoForm` 모두 `fetch('/api/todos...')` 사용)

### backend/.env.local
```
DATABASE_URL=sqlite:///./todos.db
```

- `BACKEND_URL`: 서버 사이드 전용 (actions.ts, route.ts). 둘 다 `process.env.BACKEND_URL`로 읽고,
  미설정 시 `throw new Error(...)`로 조기 실패 처리
- `.env.local` → `.gitignore`에 반드시 포함
- python-dotenv는 `.env`를 기본 로드 — `backend/main.py`에 아래처럼 명시 필요:
  ```python
  from dotenv import load_dotenv
  load_dotenv(".env.local")
  ```

### 구현 상태 평가 (2026-06-22)

| 항목 | 계획 | 실제 | 상태 |
|------|------|------|------|
| `backend/.env.local` | `DATABASE_URL=sqlite:///./todos.db` | 동일 | ✅ 완료 |
| `frontend/.env.local` `BACKEND_URL` | `http://localhost:8000` | 동일 | ✅ 완료 |
| `frontend/.env.local` `NEXT_PUBLIC_API_URL` | 존재 | 존재하나 **코드에서 미사용** | ⚠️ 불필요 → 제거 권장 |
| backend `load_dotenv(".env.local")` | 명시 | `main.py` 1-2행에서 사용 | ✅ 완료 |
| `os.getenv("DATABASE_URL", ...)` 폴백 | — | 기본값과 함께 사용 (line 15) | ✅ 완료 (계획보다 견고) |
| actions.ts `BACKEND_URL` 사용 | 서버 전용 | `process.env.BACKEND_URL` + 미설정 가드 | ✅ 완료 (계획보다 견고) |
| route.ts `BACKEND_URL` 사용 | — | `process.env.BACKEND_URL` + 미설정 가드 | ✅ 완료 |
| frontend `.gitignore` | `.env.local` 포함 | `.env*` 패턴으로 모든 env 무시 | ✅ 완료 |
| backend `.gitignore` | `.env.local` 포함 | `.env`, `.env.local`, `.env*.local` 명시 | ✅ 완료 |

**미흡/수정 필요 사항**
- `NEXT_PUBLIC_API_URL`은 어디에서도 참조되지 않는 죽은(dead) 변수다. 클라이언트가 상대 경로로
  호출하므로 베이스 URL이 불필요하다. `frontend/.env.local`에서 삭제할 것 (위 블록에 이미 반영).
- 계획에 없던 개선점이 실제 코드에 반영됨: (1) frontend의 `BACKEND_URL` 미설정 시 명시적 에러,
  (2) backend `DATABASE_URL`의 `os.getenv` 기본값 폴백. 둘 다 바람직하므로 유지.

---

## 검증 체크리스트

- [ ] `localhost:8000/docs` 에서 5개 엔드포인트 확인 (GET /todos, GET /todos/{id}, POST, PUT, DELETE)
- [ ] Swagger UI로 POST → GET → GET/{id} → PUT → DELETE 직접 테스트
- [ ] `localhost:3000/todos` 목록 페이지 렌더링 확인
- [ ] Todo 생성 → 목록 표시 → 체크박스 토글 → 수정 → 삭제 전 흐름 확인
- [ ] 브라우저 네트워크 탭에서 요청 경로 확인 (client → route.ts → FastAPI)
- [ ] 존재하지 않는 id로 PUT/DELETE 시 404 응답 확인
- [ ] `.env.local`이 `.gitignore`에 포함되어 있는지 확인
