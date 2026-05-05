# Workflow: Adding a New Component

End-to-end procedure for introducing a new UI component to SellSnap. This stitches together the relevant rules and skills so you don't have to re-derive the order of operations each time.

Use this whenever the task is *"add a component"*, *"build a new UI piece"*, or *"create X component"*.

---

## Phase 1 — Clarify (before any code)

1. **Read `AGENTS.md`** if you haven't in the current session, to make sure you hold the product context.
2. **Answer these questions out loud (to yourself, or to the human if unsure):**
   - What does the component do, in one sentence?
   - Which folder does it belong in? (`components/ui/`, `components/product/`, `components/checkout/`, `components/dashboard/`)
   - Is it a Server Component or a Client Component? Default is Server.
   - What are its props?
   - Does a similar primitive already exist? (Grep `components/ui/` before building another button.)
   - What page or component will use it?

If any of those is unclear, **stop and ask**. Do not guess.

---

## Phase 2 — Consult the Rules

Read, in this order:

1. **`.agents/rules/design-system.md`** — tokens, breakpoints, component patterns, copy rules.
2. **`.agents/rules/code-style.md`** — naming, imports, TS conventions.
3. **`.agents/rules/architecture.md`** — only if the component has non-trivial data needs or calls an API.

Extract the rules that apply to *this* component. Keep them in mind while building.

---

## Phase 3 — Scaffold

Follow **`skills/component-builder/SKILL.md`** step-by-step.

Concretely:

1. Create the file at `components/<folder>/<PascalCaseName>.tsx`.
2. Create the co-located CSS Module at `components/<folder>/<PascalCaseName>.module.css`.
3. Write the `Props` type first, then the JSX, then the styles.
4. Start from the templates in the component-builder skill; don't copy from memory.

---

## Phase 4 — Wire It Up

1. Import the component where it's used. Use the `@/` alias: `import { ProductCard } from "@/components/product/ProductCard";`.
2. If the component needs data, pass it as props from a Server Component. Do not fetch inside a Client Component unless the data is user-initiated (e.g. after a button click).
3. If this is a client-side interactive component that talks to an API, reference the API route's shape and handle loading/error states.

---

## Phase 5 — Verify

Before declaring done, check:

- [ ] Component renders correctly at 375px viewport (mobile).
- [ ] Component renders correctly at 768px and 1024px (tablet, laptop).
- [ ] All styling uses `var(--token-*)` — no hardcoded hex, px for design values, or font sizes.
- [ ] No `any`, no `@ts-ignore`, no `@ts-expect-error` without a comment.
- [ ] `"use client"` is present only if genuinely needed.
- [ ] Accessibility: labels, alt text, focus states, ARIA roles where appropriate.
- [ ] Loading and error states are handled; no blank screens.
- [ ] Images use `next/image` with proper `sizes`.
- [ ] Interactive elements are 44×44px minimum on mobile.
- [ ] `npm run typecheck` passes.
- [ ] `npm run lint` passes.

---

## Phase 6 — Commit

One focused commit. Imperative present tense:

```
add ProductCard component for product list

- server component, no client-side state
- consumes design tokens from globals.css
- used by (dashboard)/products/page.tsx
```

---

## Common Mistakes to Avoid

- ❌ Marking the whole component `"use client"` because one child needs an `onClick`. Extract the interactive part.
- ❌ Hardcoding colors or spacing instead of using tokens.
- ❌ Default-exporting the component. Use named exports.
- ❌ Inlining a new primitive when `components/ui/Button` already covers the case.
- ❌ Passing `Product` from Prisma directly as a prop — pick the fields you need with `Pick<Product, ...>` to keep the component contract tight.
- ❌ Skipping `alt` text on images.

---

## Related Documents

- `skills/component-builder/SKILL.md` — scaffolding templates
- `.agents/rules/design-system.md` — tokens and visual rules
- `.agents/rules/code-style.md` — TS and naming conventions
- `workflows/new-api-route.md` — if this component also needs a backend route
