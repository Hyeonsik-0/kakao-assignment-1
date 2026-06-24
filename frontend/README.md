# Todo App — Frontend

Next.js 기반 Todo 웹 앱. FastAPI 백엔드(`../backend`)와 연동

## 기술 스택

- Next.js 16 (App Router) + TypeScript
- Tailwind CSS v4
- motion/react (체크박스 애니메이션)

## 설정

`.env.local` 파일에 백엔드 URL을 설정

```
BACKEND_URL=http://localhost:8000
```

## 실행

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 접속.

> 백엔드 서버가 먼저 실행되어 있어야 함

## 주요 기능

| 기능 | 설명 |
|---|---|
| Todo 목록 조회 | 진행 중 / 완료 섹션 분리 표시 |
| Todo 추가 | 제목 + 마감일 입력 |
| Todo 수정 | 제목 · 마감일 수정 |
| Todo 삭제 | 항목 삭제 |
| 완료 체크 | 체크박스 애니메이션 + optimistic UI |
| 날짜 필터 | 전체 / 이번 주 / 날짜 선택 |
| 마감일순 정렬 | 마감일 기준 오름차순 |
| 마감일 상태 표시 | D-day · 지연 색상 구분 |

## 빌드

```bash
npm run build
npm run start
```
