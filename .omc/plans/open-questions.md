## Todo 앱 (Next.js + FastAPI) - 2026-06-22

- [ ] 쓰기 데이터 흐름 결정 — Server Action에서 `/api/todos` 상대경로 fetch는 SSR에서 동작하지 않음. (A) Server Action이 BACKEND_URL 직접 호출[권장] vs (B) 클라이언트 컴포넌트가 NEXT_PUBLIC_API_URL로 route.ts 경유. 어느 쪽을 채택할지 — revalidate 방식과 프록시 라우트 존재 의의가 달라짐.
- [ ] `GET /todos/{id}` 백엔드 단건 조회 엔드포인트 추가 확정 — 원본 plan.md API 표에는 없지만 actions.ts의 getTodoById가 필요로 함. 추가 진행 가정.
- [ ] DELETE 응답 형식 — 204 No Content vs `{"ok": true}` 중 프론트 프록시 파싱과 맞출 형식 선택.
- [ ] deadline 검증 강도 — 백엔드에서 YYYY-MM-DD 형식 검증을 둘지, 문자열 그대로 저장만 할지.

## deadline 필수화 (Option B) - 2026-06-23
- [ ] 과거 날짜 deadline 허용 여부 — 필수화 이후에도 과거 날짜를 막지 않음. min 날짜 제약을 둘지 결정 필요 (현재 계획은 제약 없음).
- [ ] 기존 null deadline todo 사용자 안내 — 수정 진입 시 빈 deadline을 채워야만 저장 가능. 별도 안내 문구/배지 필요 여부 — UX 영향.

## Code Review Fixes (MAJOR 1 + MINOR 5) - 2026-06-23
- [ ] MINOR 1: 완료 항목(applyOverdueColor=false)에 amber 임박 컬러를 적용할지 여부 — 진행 중 항목에만 적용할지 결정 필요. 기본 권장은 미적용. UI 일관성 영향.

## Custom TodoCheckbox (SVG stroke 애니메이션) - 2026-06-23
- [ ] 토글 경로 정리 — 새 `toggleTodo` 서버 액션이 기존 `/api/todos` PUT을 완전히 대체할지, 공존할지. — 추후 `app/api/todos/route.ts`의 PUT 분기 제거 가능 여부에 영향.
- [ ] `aria-label` 문구 확정 — 예: "완료로 표시" / "'{title}' 완료 처리". UI 카피가 한국어이므로 일관성 필요. — 스크린리더 UX / i18n 영향.
- [ ] 낙관적 롤백 UX — API 실패 시 상태 되돌리기 외에 에러 토스트/메시지를 노출할지. 현재는 `console.error`만 함. — 체감 신뢰도 영향.
- [ ] 애니메이션 타이밍 토큰 — 스펙 ~250ms. 현재 토큰 중 250ms 매칭 없음(`--transition-base` 200ms이 최근접). 새 토큰 추가 vs 인라인 duration 사용 결정. — globals.css 토큰 일관성 영향.

## todo-ui-toast-sticky-header - 2026-06-23
- [ ] 헤더 배경 색상: `bg-background`(#FFFFFF) vs `bg-surface-base`(#FAFAFA) — 본문이 흰색이라 구분감을 줄지 결정 필요. 시각적 확인 후 선택.
- [ ] Full-bleed(viewport 전체 폭) 헤더가 필요한지 — 현재는 contained sticky 채택. 풀폭이 필요하면 sticky 바를 `max-w-2xl` 컨테이너 밖으로 재배치해야 함 (구조 변경 범위 증가).

## Toast 상단 이동 + 카드 겹침 방지 - 2026-06-24
- [ ] 겹침 방지 방식: sticky 헤더 `mb-6`→`mb-8` vs 목록 래퍼 `pt-2` 중 어느 쪽? — 기본은 `mb-8` 채택, 육안 확인 후 확정. 시각적 선호 영향.
- [ ] new/edit 페이지 상단 여백 추가 적용 여부 — 현 분석상 불필요(sticky 헤더 없음, `py-10` 보유)하나 toast 표시 시점 육안 검증 필요. 일관성 vs 최소 변경 트레이드오프.

## Motion Checkbox Animation - 2026-06-23
- [ ] 페이지 최초 로드 시 pre-completed todo의 draw-in 동작 허용 여부 — 기본안(`initial`을 현재 상태의 반대값)은 마운트마다 애니메이션을 재생하므로 새로고침/내비게이션 시 완료 todo 체크마크가 한 번씩 그려짐. 원치 않으면 "최초 마운트 즉시 최종값, 토글 리마운트만 애니메이션" 분기 로직 필요. — `initial` 설계를 좌우.
- [ ] 언체크(completed→active) 방향 애니메이션 필요 여부 — 기본안은 양방향 재생(체크=그리기, 언체크=지우기). 언체크가 어색하면 즉시 처리로 분기 필요. — UX 영향.
- [ ] 무의존성 대안(active+completed 단일 `<ul>` 병합) 검토 여부 — 단일 리스트 + 안정 key로 두면 노드 마운트 유지되어 기존 CSS transition 작동, motion 추가 불필요. 단 완료 섹션 접기/펼치기 UI 변경 필요. 본 플랜은 2-리스트 유지+motion 채택. — 구조 변경 허용 시 더 가벼운 해법 존재.
- [ ] 깨진 프레임이 revalidation 리마운트인지 optimistic in-place 단계인지 DevTools 확정 — optimistic 단계만 깨졌다면 motion 없이 해결 가능성. (코드상 리마운트가 원인으로 추정.)
- [ ] 번들 증가 허용치 — `domAnimation` 기준 약 5kb 예상. 빌드 산출물 실제 delta 측정 필요(문서 수치 맹신 금지). — 번들 예산 영향.

## Toast 겹침 해결 (toast-overlap-fix) - 2026-06-24
- [ ] Toast 하단 위치 선택 — 권장은 하단 중앙(`bottom-6 left-1/2 -translate-x-1/2`, 기존 중앙 정렬 유지). 대안: 하단 우측(`bottom-6 right-6`, translate 제거)으로 콘텐츠 침범 최소화하나 중앙 정렬 시각 언어 깨짐. 취향/UX 결정 — 기본은 하단 중앙으로 진행.

## 날짜 기반 필터링 (date-filtering) - 2026-06-24
- [ ] 상태 탭 [전체/진행중/완료] 후속 도입 시 아코디언 처리 — 이번 iteration은 제외(아코디언 유지). 도입한다면 CompletedSection 아코디언을 status 탭으로 대체할지(layout 재설계) 결정 필요. 두 모델 공존 불가. — 후속 layout 작업 범위 결정.
- [ ] "이번 주 마감" overdue-this-week 포함 여부 — 현재 계획은 그 주(월~일) 범위 내면 포함(이번 주 초 마감 지난 항목 포함). 진행 중 항목만 의미 있게 보고 싶으면 별도 처리 필요. — week 필터 시맨틱.
- [ ] 완료 아코디언 카운트 배지 — 필터링된 개수 vs 전체 개수 표시. 현재 계획은 필터링된 집합 기준으로 렌더하므로 배지도 필터링 개수 반영 가정. — 필터로 섹션이 비었을 때 사용자 피드백 영향.
- [ ] 정렬 내림차순 토글 필요 여부 — 현재 오름차순 고정. 마감 임박/먼 순 전환 수요 있으면 후속 추가. — 정렬 UI 확장.

## TodoForm 중복 제거 (todoform-dedup) - 2026-06-24
- [ ] 폼을 직접 `fetch` 대신 server action(`createTodo`/`updateTodo`)으로 전환할지 — 사용자 제안 방향에는 server action 호출이 언급됐으나 현재 코드에는 두 action이 존재하지 않고 client fetch만 사용 중. 이번 계획은 fetch 유지로 진행. server action 전환은 별도 작업으로 분리할지 결정 필요.
- [ ] `deadline`의 `string | null` 처리 — 현재 edit 폼은 `?? ''`로 빈 문자열 변환. 추후 null 마감일 허용 정책이 바뀌면 검증 로직(현재 deadline 필수) 재검토 필요.
