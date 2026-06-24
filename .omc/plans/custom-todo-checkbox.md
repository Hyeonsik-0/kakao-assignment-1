# Work Plan: Custom TodoCheckbox with SVG Stroke Animation

## Context

The Next.js Todo app (`/Users/hyeonsik/Desktop/my-project/week-04-오현식/frontend`) currently renders
a native `<input type="checkbox">` in `app/todos/TodoCheckbox.tsx`. We are replacing it with a
20x20 custom checkbox whose checkmark is drawn via an SVG `stroke-dashoffset` animation, and we are
adding optimistic UI so the checkbox **and** the sibling title strike-through transition together
instantly (before the server round-trip resolves).

### Codebase facts (verified, do not re-ask)
- **Tailwind v4** (CSS-first). No `tailwind.config.js`. Tokens live in `app/globals.css` under
  `:root` and are exposed as Tailwind colors via `@theme inline` (e.g. `bg-accent-primary`,
  `border-border-default`, `text-text-muted`, `border-border-focus`).
- **Component structure** (`app/todos/page.tsx`): inside each `<li className="group/item ...">`,
  `<TodoCheckbox />` and the title `<Link>` are **siblings**. `TodoItem` and `TodosPage` are
  **server** components; `TodoCheckbox` is the only client island. `DeleteButton` is also a client
  island sibling.
- Title strike-through today is driven by server state: `todo.completed ? 'line-through text-text-muted' : 'font-medium'`.
- Current mutation path: `TodoCheckbox` calls `fetch('/api/todos?id=...', { method: 'PUT' })`
  (route at `app/api/todos/route.ts`), then `router.refresh()`.
- A parallel mutation path exists in `app/actions.ts` (`'use server'`), currently with `getTodos` /
  `getTodoById` (no toggle action yet). `Todo` type is in `app/types.ts`.

### Confirmed decisions
- **D1 = B**: Optimistic UI — checkbox + title strike-through transition together instantly.
- **D2 = A**: Skip pure-CSS sibling coupling; title styling stays React/state-driven.
- **D3 = A**: Define `@keyframes` and checkbox classes in `app/globals.css`.
- **A11y**: Add `prefers-reduced-motion` fallback that disables the draw animation; add `aria-label`.

## Work Objectives
1. Replace the native checkbox with an accessible custom 20x20 checkbox + animated SVG checkmark.
2. Make checkbox state + sibling title strike-through update optimistically on toggle.
3. Keep animation/styles in `globals.css` with a reduced-motion fallback.

## Guardrails

### Must Have
- Real `<input type="checkbox">` retained but visually hidden with `sr-only`; custom UI is the visible
  control. Toggling the label/UI must toggle the real input (label association or wrapping `<label>`).
- 20x20 box. Unchecked: `border-border-default`, white background. Checked: `bg-accent-primary` +
  white SVG checkmark.
- Checkmark draws in via `stroke-dashoffset` over ~250ms.
- `:focus-visible` shows a `border-focus` ring on the custom box (driven by the hidden input's focus,
  e.g. `peer-focus-visible:` on the box). Keyboard toggle (Space) must work.
- `aria-label` present (e.g. derived from the todo title, passed as a prop).
- Optimistic update: on toggle, checkbox fills + title gets `line-through text-text-muted`
  immediately; reconciles with server result; **rolls back on failure**.
- `prefers-reduced-motion: reduce` disables the stroke draw animation (checkmark still shows, just no draw).

### Must NOT Have
- No pure-CSS sibling coupling (`:has()`/peer) to drive the title (decision D2=A).
- No `tailwind.config.js` (project is Tailwind v4 CSS-first).
- No new dependencies (framer-motion, etc.).
- No change to the backend API contract or the `/api/todos` route behavior.
- No redesign of `page.tsx` layout beyond what optimistic state-lifting requires.

## Task Flow

```
1. Add toggle server action (actions.ts) ──► 2. Lift state: make TodoItem a client
   component with useOptimistic                                │
                                                               ▼
3. Build custom TodoCheckbox (sr-only input + animated SVG)  ◄─┘
                                                               │
                                                               ▼
4. Add @keyframes + checkbox classes + reduced-motion to globals.css
                                                               │
                                                               ▼
5. Wire optimistic title strike-through + manual verify
```

## Detailed TODOs

### Step 1 — Add a toggle server action
- In `app/actions.ts`, add `export async function toggleTodo(id: number, completed: boolean)` that
  PUTs to the backend (mirror the existing `/api/todos` PUT semantics: body `{ completed }`) and calls
  `revalidatePath('/todos')`. Reuse `BACKEND_URL`.
- **Acceptance**: Calling the action updates the backend record and revalidates the list. No reliance
  on `router.refresh()` for the canonical update.

### Step 2 — Lift toggle state into a client `TodoItem`
- Convert `TodoItem` (currently in `page.tsx`, server) into a **client** component (new file
  `app/todos/TodoItem.tsx`, `'use client'`). `TodosPage` stays a server component and imports it.
- Use `useOptimistic(todo.completed)` + `useTransition`. On toggle: set optimistic `completed`,
  call `toggleTodo` inside `startTransition`; React auto-reverts optimistic value if the action throws.
- Pass `optimisticCompleted` + a `onToggle` handler down to `TodoCheckbox`. Derive the title's
  `line-through text-text-muted` vs `font-medium` from `optimisticCompleted` (not server prop).
- **Acceptance**: Clicking the checkbox flips both the box fill and the title strike-through with no
  perceived network delay; on a forced API error the UI rolls back.

### Step 3 — Rebuild `TodoCheckbox` as a custom control
- Replace `app/todos/TodoCheckbox.tsx`. Render a `<label>` wrapping: an `sr-only` real
  `<input type="checkbox" className="peer sr-only">` (controlled by `checked`, calling `onToggle` on
  change) and a custom `<span>` box containing an inline `<svg>` checkmark `<path>`.
- Props change from `{ id, completed }` to e.g. `{ checked, onToggle, label }` (the fetch/router
  logic moves up to Step 2's action). Add `aria-label={label}`.
- Focus ring: `peer-focus-visible:` ring using `border-focus` on the box span.
- **Acceptance**: Box is 20x20, correct colors per state, keyboard focus shows the ring, Space toggles,
  screen reader announces `aria-label`.

### Step 4 — Animation + classes in `globals.css`
- Add an `@keyframes` (e.g. `draw-check`) animating `stroke-dashoffset` from full length to 0
  (~250ms, ease-out). Set the checkmark `<path>` `stroke-dasharray`/`stroke-dashoffset` so it draws
  only when checked.
- Add a `@media (prefers-reduced-motion: reduce)` block that sets `animation: none` and
  `stroke-dashoffset: 0` (checkmark visible, no draw).
- Keep token usage via existing CSS vars (`--accent-primary`, `--border-default`, `--border-focus`).
- **Acceptance**: Checking animates the draw over ~250ms; with reduced motion enabled the checkmark
  appears instantly without animating.

### Step 5 — Verify end-to-end
- Manual verify in browser (active + completed lists, the `<details>` completed group, keyboard,
  reduced-motion via DevTools). Confirm no hydration warnings and no console errors.
- Confirm `DeleteButton`'s own `router.refresh()`/action path still works alongside the new optimistic flow.
- **Acceptance**: All Must-Have guardrails observable; list still revalidates correctly after toggle.

## Success Criteria
- Native checkbox replaced by accessible custom 20x20 control with animated SVG checkmark.
- Toggle updates checkbox + sibling title strike-through optimistically, reconciles with server,
  rolls back on error.
- `@keyframes` + reduced-motion fallback live in `globals.css`; `aria-label` and focus ring present.
- No new deps, no backend contract change, no `tailwind.config.js`.

## Handoff
Per project CLAUDE.md workflow: implement with `@executor`, then `@code-reviewer`, then `@verifier`.
Entry point: `/oh-my-claudecode:start-work custom-todo-checkbox`.
