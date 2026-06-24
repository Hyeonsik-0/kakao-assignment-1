# Open Questions

## design-tokens-globals-css - 2026-06-23
- [ ] 다크모드에서 신규 토큰(surface/text/border 등)도 전환할지 — 디자이너 제안에 다크 팔레트 값이 없어, 현행대로면 라이트 값 고정됨. 다크모드 시각 일관성에 영향.
- [ ] `--accent-danger-soft`(#FEF2F2) 적용 대상 — 현재 대응하는 하드코딩 리터럴 사용처가 없음. 등록만 하고 미사용으로 둘지 결정 필요.
- [ ] 치환 범위 — 토큰 등록(Step 1~2)만 할지, 컴포넌트 className 치환(Step 3)까지 같은 작업에서 할지. (계획 권장: 함께 수행)

## card-view-and-toast-position - 2026-06-23
- [ ] Toast 위치 방식 (A: top-20 고정 / B: 헤더 높이 CSS 변수화 / C: 페이지 최상단+헤더 패딩) — 현재 A 채택. sticky 헤더가 todos 페이지에만 있어 변수화는 과한 추상화로 판단. 사용자 선호 다르면 toast-provider.tsx L54 조정 필요.
- [ ] 카드 hover 효과 강도 (hover:shadow-md + hover:border-border-focus/40) — 디자인 취향. 더 절제된 효과 원하면 hover 클래스 제거 가능.
- [ ] `shadow-card` Tailwind v4 유틸리티 생성 여부 — 빌드 후 확인 필요. 미생성 시 인라인 style fallback 적용 (plan Step 1 참고).
