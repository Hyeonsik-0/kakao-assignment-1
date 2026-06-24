# Todo API

FastAPI + SQLite 기반 Todo REST API

## 실행 방법

```bash
uv sync
uv run uvicorn main:app --reload
```

## 주요 엔드포인트

| Method | Endpoint        | 설명           |
|--------|-----------------|----------------|
| GET    | /todos          | 전체 목록 조회 |
| GET    | /todos/{id}     | 단건 조회      |
| POST   | /todos          | 생성           |
| PUT    | /todos/{id}     | 수정           |
| DELETE | /todos/{id}     | 삭제           |
