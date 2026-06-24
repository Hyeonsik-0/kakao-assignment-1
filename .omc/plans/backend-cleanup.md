# 계획: FastAPI 백엔드 정리 (3가지 수정)

## Context

작업 디렉터리: `/Users/hyeonsik/Desktop/my-project/week-04-오현식/backend`

대상: FastAPI + SQLite 기반 Todo API. 단일 파일(`main.py`)에 DB 설정, ORM 모델, Pydantic 스키마, CRUD 엔드포인트가 모두 들어 있다.

현재 상태 (읽어서 확인함):
- `.gitignore`: `*.db` 또는 `todos.db` 패턴 없음. DB 파일은 `sqlite:///./todos.db` (default)로 생성됨 → 커밋 위험.
- `main.py`: `get_todo`(94-99), `update_todo`(114-128), `delete_todo`(131-138) 3곳에서 동일한 404 조회 패턴 반복. 실제 코드는 `if todo is None:` 형태 (요청서의 `if not todo:`와 동작 동일).
- `README.md`: 빈 파일 (1줄, 내용 없음).
- `pyproject.toml`: `requires-python >=3.11`, deps = fastapi, pydantic, python-dotenv, sqlalchemy, uvicorn[standard]. 실행은 `uv` 기반.

## Work Objectives

3개의 독립적인 정리 작업. 기능 변경 없음. 동작은 그대로 유지하면서 리포지토리 위생(gitignore), 코드 중복(헬퍼), 문서(README)를 개선한다.

## Guardrails

**Must Have**
- 세 작업 모두 기존 API 동작(요청/응답/상태코드)을 그대로 유지.
- 헬퍼 추출 후 3개 엔드포인트의 404 응답 동작이 기존과 동일 (`status_code=404`, `detail="Todo not found"`).

**Must NOT Have**
- 새 라이브러리 추가 금지.
- 파일 분할/모듈화 등 구조 재설계 금지 (단일 파일 유지).
- `update_todo`의 deadline 검증 로직(120-123) 변경 금지 — 헬퍼는 404 조회 부분만 대체.
- README에 검증되지 않은 정보(존재하지 않는 스크립트/엔드포인트) 추가 금지.

## Task Flow

세 작업은 서로 독립적이므로 순서 무관. 권장 순서: (1) `.gitignore` → (2) `main.py` 헬퍼 → (3) `README.md`.

---

## TODO 1 — `.gitignore`에 SQLite DB 파일 추가

**파일:** `/Users/hyeonsik/Desktop/my-project/week-04-오현식/backend/.gitignore`

**변경:** 파일 끝(현재 16줄, `.env*.local` 다음)에 새 섹션을 추가한다.

추가할 내용:
```
# Database
*.db
```

`*.db`로 추가하면 `todos.db` 및 향후 다른 SQLite 파일까지 모두 커버되므로 `*.db` 사용.

**Acceptance Criteria:**
- `.gitignore`에 `*.db` 라인이 존재한다.
- 기존 라인은 그대로 보존된다 (추가만, 삭제/수정 없음).
- (선택 검증) `git check-ignore todos.db` 가 `todos.db`를 출력한다. (git repo가 아니면 생략)

---

## TODO 2 — `main.py` 404 헬퍼 추출 (중복 제거)

**파일:** `/Users/hyeonsik/Desktop/my-project/week-04-오현식/backend/main.py`

### 2-1. 헬퍼 함수 추가

`get_db` 의존성 정의(26-31줄) 직후, ORM 모델 섹션(34줄) 이전 위치에 헬퍼 함수를 추가한다.
(주의: 함수 본문에서 `Todo`와 `HTTPException`을 참조하지만, `Todo`는 37줄에 정의되고 `HTTPException`은 9줄에서 import되어 있다. 헬퍼는 호출 시점에 평가되므로 모듈 로드 순서상 문제 없음 — 함수 정의만 위에 두면 된다. 가독성을 위해 `Todo` 모델 정의 직후(46줄 `Base.metadata.create_all` 다음)에 배치해도 무방하며, 이 경우 정의 순서가 더 자연스럽다.)

**권장 배치:** `Base.metadata.create_all(bind=engine)` (46줄) 다음 줄에 추가.

추가할 함수:
```python
def get_todo_or_404(db: Session, todo_id: int) -> Todo:
    todo = db.query(Todo).filter(Todo.id == todo_id).first()
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")
    return todo
```

### 2-2. `get_todo` 교체 (현재 94-99줄)

기존:
```python
@app.get("/todos/{todo_id}", response_model=TodoResponse)
def get_todo(todo_id: int, db: Session = Depends(get_db)):
    todo = db.query(Todo).filter(Todo.id == todo_id).first()
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")
    return todo
```
교체 후:
```python
@app.get("/todos/{todo_id}", response_model=TodoResponse)
def get_todo(todo_id: int, db: Session = Depends(get_db)):
    return get_todo_or_404(db, todo_id)
```

### 2-3. `update_todo` 교체 (현재 114-128줄)

`todo` 조회 3줄(116-118)만 헬퍼 호출로 교체. **deadline 검증 및 업데이트 로직(119-128)은 그대로 유지.**

교체 후:
```python
@app.put("/todos/{todo_id}", response_model=TodoResponse)
def update_todo(todo_id: int, payload: TodoUpdate, db: Session = Depends(get_db)):
    todo = get_todo_or_404(db, todo_id)
    updates = payload.model_dump(exclude_unset=True)
    if "deadline" in updates and updates["deadline"] is None:
        raise HTTPException(status_code=422, detail="deadline cannot be removed")
    if "deadline" in updates:
        updates["deadline"] = str(updates["deadline"]) if updates["deadline"] else None
    for field, value in updates.items():
        setattr(todo, field, value)
    db.commit()
    db.refresh(todo)
    return todo
```

### 2-4. `delete_todo` 교체 (현재 131-138줄)

조회 3줄(133-135)만 헬퍼 호출로 교체.

교체 후:
```python
@app.delete("/todos/{todo_id}", status_code=204)
def delete_todo(todo_id: int, db: Session = Depends(get_db)):
    todo = get_todo_or_404(db, todo_id)
    db.delete(todo)
    db.commit()
```

**Acceptance Criteria:**
- `get_todo_or_404` 함수가 모듈 내에 1개 정의되어 있다.
- `db.query(Todo).filter(Todo.id == todo_id).first()` 패턴이 더 이상 3개 엔드포인트 본문에 직접 나타나지 않고, 헬퍼 안에만 존재한다 (총 1회).
- `raise HTTPException(status_code=404, detail="Todo not found")` 가 헬퍼 안에만 존재한다 (총 1회).
- `update_todo`의 422 deadline 검증 로직은 변경 없이 유지된다.
- 서버가 정상 import/기동된다: `cd backend && uv run python -c "import main"` 에러 없음.
- 동작 동일: 존재하지 않는 id로 GET/PUT/DELETE 시 404 + `{"detail":"Todo not found"}` 반환.

---

## TODO 3 — `README.md` 작성

**파일:** `/Users/hyeonsik/Desktop/my-project/week-04-오현식/backend/README.md`

현재 빈 파일. 아래 내용으로 작성한다. 엔드포인트 목록은 `main.py`에서 확인한 실제 라우트 기준(아래 표).

확인된 엔드포인트:
| Method | Path | 설명 | 상태코드 |
|---|---|---|---|
| GET | `/todos` | 전체 Todo 목록 | 200 |
| GET | `/todos/{id}` | 단일 Todo 조회 | 200 / 404 |
| POST | `/todos` | Todo 생성 | 201 |
| PUT | `/todos/{id}` | Todo 수정 | 200 / 404 / 422 |
| DELETE | `/todos/{id}` | Todo 삭제 | 204 / 404 |

작성할 README 내용 (간략):
```markdown
# Todo API

FastAPI + SQLite 기반의 간단한 Todo CRUD API.

## 기술 스택

- FastAPI
- SQLAlchemy + SQLite
- Pydantic v2
- uv (패키지 / 실행 관리)

## 실행 방법

```bash
# 의존성 설치
uv sync

# 개발 서버 실행
uv run uvicorn main:app --reload
```

서버 기동 후 http://localhost:8000 에서 접근 가능하며,
대화형 문서는 http://localhost:8000/docs 에서 확인할 수 있다.

CORS는 `http://localhost:3000` (프론트엔드) 기준으로 허용되어 있다.

## 환경 변수

`.env.local` 파일로 설정 (선택):

- `DATABASE_URL` — DB 연결 문자열 (기본값: `sqlite:///./todos.db`)

## 주요 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| GET    | `/todos`        | 전체 Todo 목록 조회 |
| GET    | `/todos/{id}`   | 단일 Todo 조회 |
| POST   | `/todos`        | Todo 생성 |
| PUT    | `/todos/{id}`   | Todo 수정 |
| DELETE | `/todos/{id}`   | Todo 삭제 |
```

**Acceptance Criteria:**
- `README.md`가 비어 있지 않다.
- 프로젝트 설명, 실행 방법(`uv` 기반), 주요 엔드포인트 목록 3가지를 모두 포함한다.
- 엔드포인트 목록이 `main.py`의 실제 라우트와 일치한다 (5개).
- 검증되지 않은 스크립트/명령/엔드포인트가 없다.

---

## Success Criteria

- [ ] `.gitignore`에 `*.db` 추가됨 (기존 내용 보존).
- [ ] `get_todo_or_404` 헬퍼 추출 완료, 3개 엔드포인트가 헬퍼 호출로 교체됨.
- [ ] 404 조회 중복 패턴이 코드베이스에서 1회(헬퍼)로 축소됨.
- [ ] `main.py` import/기동 정상, 모든 엔드포인트 동작 동일.
- [ ] `README.md` 작성 완료 (설명 + 실행법 + 엔드포인트).
- [ ] 신규 의존성/구조 변경 없음.

## Estimated Complexity

LOW — 단일 파일 내 국소 변경 + 2개 텍스트 파일. 기능 로직 변경 없음.
