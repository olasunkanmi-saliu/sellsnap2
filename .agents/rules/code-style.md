# Code Style

Style rules for the SellSnap codebase. The goal is a codebase that a new contributor can read top-to-bottom and understand without ceremony.

---

## 1. TypeScript

- **Strict mode is on.** `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true` in `tsconfig.json`.
- **No `any`.** If you truly need to escape the type system, use `unknown` and narrow, or write a comment justifying it.
- **No `@ts-ignore`.** Use `@ts-expect-error` with a comment if unavoidable.
- **No non-null assertion (`!`) on user input or DB results.** Handle the undefined case.
- **Prefer `type` over `interface`** for data shapes. Use `interface` only when declaration-merging is actually needed.
- **Infer return types for internal functions**, annotate return types for exported ones.
- **⚠️ Edge Runtime.** Some Node.js APIs don't work in Edge. See architecture.md §6 for DB access + Edge Runtime guidance on declaring `runtime = "nodejs"` when needed.

---

## 2. Naming

- **Files:** `kebab-case.ts` and `kebab-case.tsx` for everything except React components, which are `PascalCase.tsx` (e.g. `ProductCard.tsx`).
- **React components:** `PascalCase`.
- **Variables and functions:** `camelCase`.
- **Types and type aliases:** `PascalCase`.
- **Constants (true module-level constants, not config objects):** `SCREAMING_SNAKE_CASE`.
- **Booleans:** prefix with `is`, `has`, `should`, `can` — e.g. `isPaid`, `hasImage`, `canCheckout`.
- **Event handlers:** `handleX` inside a component, `onX` when passed as a prop.

Be specific. `data`, `item`, `thing`, `info`, `result` are banned at module scope. `order`, `pendingOrder`, `flutterwaveResponse` are fine.

---

## 3. File Organization

- One React component per file. The file is named after the component.
- Co-locate a component's CSS Module next to it: `ProductCard.tsx` + `ProductCard.module.css`.
- Utilities get their own file in `lib/utils/` named after what they do: `slugify.ts`, `format-currency.ts`, `verify-webhook.ts`.
- Each `lib/` subfolder exports through an `index.ts` barrel only if it improves imports meaningfully — don't create barrels reflexively.

---

## 4. Imports

Order, separated by blank lines:
1. Node / third-party (`next`, `react`, `zod`, ...)
2. Project aliases (`@/lib/...`, `@/components/...`)
3. Relative imports (`./`, `../`)
4. Type-only imports (`import type { ... }`)
5. CSS / assets (`import styles from './X.module.css'`)

Use the `@/` path alias for anything outside the current folder. Relative imports are for siblings and children only.

---

## 5. React

- **Functional components only.** No class components.
- **Hooks at the top of the component, in dependency order.** State before effects before derived values.
- **No inline object or array literals as props** when it will cause unnecessary re-renders. Lift them or `useMemo`.
- **Keys must be stable IDs**, never array indexes — our data comes from the DB, use `order.id` / `product.id`.
- **Server Components do not use hooks.** If you reach for `useState`, you need `"use client"` — and you should probably extract just that part.

---

## 6. CSS Modules

- Class names inside modules are `camelCase` (so you can write `styles.payNowButton`, not `styles['pay-now-button']`).
- **Design tokens (CSS custom properties) live in `app/globals.css`** under `:root`. Components consume them. See `.agents/rules/design-system.md`.
- **No magic numbers.** Colors, spacing, radii, and font sizes come from tokens. If you need a new token, add it intentionally.
- **Mobile-first.** Write the base styles for mobile, then layer `@media (min-width: ...)` for larger screens.
- **No `!important`.**

---

## 7. Async Code

- `async`/`await`, not `.then()` chains.
- Always `await` promises. Floating promises are a bug. If you genuinely want fire-and-forget (rare), mark it with `void`.
- Catch errors at the right layer — usually the API route or Server Component. Don't swallow errors in `lib/` with empty catch blocks.
- For Prisma, wrap multi-write operations in `prisma.$transaction([...])` (array form for independent writes) or `prisma.$transaction(async (tx) => { ... })` (callback form when reads depend on prior writes inside the transaction). See architecture.md §6 for details.

---

## 8. Validation

- **Every external input is validated with Zod** before use. This includes API route bodies, query params, form submissions, and webhook payloads.
- Zod schemas live in `lib/validation/` (or `lib/validation.ts`, `lib/validations.ts` — pick one pattern and be consistent). Name them after what they validate: `create-product-schema.ts`, `checkout-schema.ts`.
- On validation failure, API routes return a **discriminated envelope** following architecture.md §8:
  - Success: `{ ok: true, data: T }`
  - Failure: `{ ok: false, error: string, details?: unknown }`
  - Use `400` for validation errors, `401` for auth failures, `500` for server errors.

---

## 9. Comments

- **Comments explain *why*, not *what*.** The code shows what; the comment shows the reason.
- TODOs include an owner or a ticket: `// TODO(@handle): switch to background job when volume > X`.
- Deleted code is deleted, not commented out. Git remembers.

---

## 10. Formatting

- Prettier handles it. Do not argue with Prettier.
- 2-space indentation, double quotes in TS/TSX, single quotes in YAML / shell scripts, trailing commas where valid.
- Max line length: 100 characters (soft limit — readable wins).
- One blank line between logical blocks; never two.

---

## 11. Testing Style (when tests exist)

- Unit tests next to the file: `format-currency.ts` + `format-currency.test.ts`.
- Integration tests under `tests/integration/`.
- Test names read as sentences: `it("rejects a webhook with a missing signature header")`.
- Test the behavior, not the implementation. Don't assert on internal calls unless the contract is the call itself.

---

## 12. Accessibility

- **Accessibility is not optional.** This is a baseline requirement.
- **Semantic HTML first.** Use `<button>`, `<a>`, `<label>`, `<h1>`–`<h6>` for their intended purpose — not for styling.
- **Interactive elements must be keyboard accessible.** All buttons, links, and form controls must be focusable and operable with Tab / Enter / Space.
- **Images require alt text.** Decorative images use `alt=""` (empty) and are ignored by screen readers.
- **ARIA only when semantic HTML falls short.** Use it to augment, not replace, native semantics. Prefer `role="alert"` for messages over adding `aria-label` to `<div>`.
- **Focus indicators must be visible.** Never set `outline: none` without replacing it with a visible focus style.
- **Color is never the only indicator.** Pair color with icons or text (e.g., "₦500 — Paid" not just green text).

---

## 13. Git Commits

- Imperative mood, present tense: `add flutterwave webhook verifier`, not `added` or `adds`.
- Small, focused commits. One logical change per commit.
- Reference issues where relevant: `fix: prevent duplicate order on webhook replay (#42)`.
