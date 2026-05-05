---
trigger: always_on
---

# Architecture

This rule file defines how SellSnap code is organized and how its pieces fit together. Read this before creating new files, new routes, or new modules.

---

## 1. Architectural Philosophy

- **Monolithic Next.js app, server-first.** The App Router is the backbone; React Server Components are the default. Client components are opt-in with `"use client"` and only when interactivity demands it.
- **Thin API layer, thick server functions.** Business logic lives in `lib/`, not in route handlers. Route handlers orchestrate; they do not decide.
- **The database is the source of truth.** The client never computes prices, order status, or anything else that affects money. The server re-derives it from Prisma on every request.
- **Webhooks are the only trustworthy payment signal.** A redirect from Flutterwave back to SellSnap is UX, not state. The `Order.status = 'paid'` transition only happens on a verified webhook.

---

## 2. Folder Layout

```
middleware.ts                    ← security headers + lightweight checks (Edge runtime)

app/
├── (marketing)/                 ← public landing, about, etc.
├── (auth)/
│   ├── login/
│   └── signup/
├── (dashboard)/                 ← seller-authenticated area
│   ├── layout.tsx
│   ├── page.tsx                 ← dashboard home
│   ├── products/
│   │   ├── page.tsx             ← product list
│   │   └── new/page.tsx         ← create product
│   └── orders/page.tsx
├── p/[uniqueSlug]/
│   ├── page.tsx                 ← public product page (the shareable link)
│   └── confirm/page.tsx         ← payment confirmation page
├── api/
│   ├── auth/[...nextauth]/
│   ├── products/route.ts
│   ├── products/[id]/route.ts
│   ├── orders/route.ts           ← list/create orders
│   ├── orders/by-reference/[txRef]/route.ts  ← lookup by transactionReference
│   ├── uploads/route.ts          ← image upload (if implemented)
│   ├── checkout/route.ts         ← initiates Flutterwave payment (if using payments)
│   └── webhooks/flutterwave/route.ts
├── error.tsx                    ← root error boundary
├── not-found.tsx                ← 404 page
└── layout.tsx

components/
├── ui/                          ← primitives: Button, Input, Card, etc.
├── product/                     ← ProductCard, ProductForm, etc.
├── checkout/                    ← PayNowButton, CheckoutStatus
└── dashboard/                   ← StatsPanel, OrderRow, etc.

lib/
├── db.ts                        ← Prisma client singleton
├── env.ts                       ← Zod-validated process.env, loaded at boot (if using env validation)
├── auth.ts                      ← NextAuth config + helpers (incl. requireSession)
├── flutterwave/                 ← payment integration (if using Flutterwave)
│   ├── client.ts
│   ├── verify-webhook.ts
│   └── types.ts
├── email/                       ← email integration (if implemented)
│   ├── client.ts
│   └── templates/
├── validation/                  ← Zod schemas (or validation.ts, or validations.ts — pick one pattern)
└── utils/

prisma/
├── schema.prisma
└── migrations/

tests/                         ← test files (unit tests next to source, integration tests in tests/ if present)
```

Every secret or external URL should be read through `lib/env.ts` (or equivalent env module), never `process.env` directly. If using Zod validation, the env module validates required keys at module load — missing or malformed env crashes the process at boot, not at first request.

---

## 3. Server vs Client Components

**Default to Server Components.** Reach for `"use client"` only when you need one of: `useState`, `useEffect`, event handlers, browser APIs, or a third-party lib that requires them.

When a page is mostly static but has one interactive island (e.g. the Pay Now button), keep the page a Server Component and extract the interactive part into a small client component. Do not mark an entire page as `"use client"` because one button needs `onClick`.

---

## 4. Data Flow

**Reads:**
- Server Component → `lib/db.ts` (Prisma) → PostgreSQL.
- No client-side fetching from the database. The client receives data as props from the server.

**Writes (mutations):**
- Client form → `fetch` POST to `/api/...` → route handler validates (Zod) → calls a function in `lib/` → Prisma write → returns JSON.
- Prefer Server Actions for internal dashboard mutations where appropriate; use API routes for anything a third party calls (webhooks) or anything that needs explicit HTTP semantics.

**Payment flow:**
1. Buyer clicks Pay Now on `/p/[uniqueSlug]`.
2. Client POSTs to `/api/checkout` with `{ productId }` — **not** the price.
3. Server looks up the product, creates a `pending` Order, calls Flutterwave to create a payment, returns the hosted checkout URL.
4. Buyer completes payment on Flutterwave.
5. Flutterwave POSTs to `/api/webhooks/flutterwave`.
6. Server verifies signature, looks up Order by `transactionReference`, updates status to `paid`, triggers email.

See `skills/flutterwave-integration/SKILL.md` for the full procedure.

**Auth flow:**
- Login and signup go through NextAuth at `/api/auth/[...nextauth]`. NextAuth handles CSRF, JWT session cookies, and password verification (bcrypt cost ≥ 12 — see `.agents/rules/security.md` §3).
- Server-side session checks call `requireSession()` from `lib/auth.ts`, which throws on missing session.

**Upload flow:**
- Image uploads POST `multipart/form-data` to `/api/uploads`. The handler validates MIME and size, re-encodes through `sharp` (strips EXIF), stores under a random UUID filename, and returns the URL. Constraints in `.agents/rules/security.md` §5.

**Caching:**
- Prisma reads in Server Components are not subject to Next.js's `fetch` cache; they execute on every render. Don't memoize money-touching queries with `cache()`.
- Server-side `fetch` calls to external services declare `cache` explicitly. Any auth, money, or webhook-related call uses `cache: "no-store"`. The implicit cache is a footgun for stateful APIs.

---

## 5. The `lib/` Layer

All business logic lives here. A route handler should read like a menu: validate input, call one or two lib functions, return a response. If a route handler has a 40-line function in it, that function belongs in `lib/`.

Each `lib/` module exports typed functions, not classes (unless there's a clear reason for state). Example:

```ts
// lib/orders.ts
export async function createPendingOrder(
  productId: string,
  buyerEmail?: string,
): Promise<Order> { ... }

export async function markOrderPaid(
  transactionReference: string,
): Promise<Order> { ... }
```

**Types:** lib functions return Prisma-generated types (`Order`, `Product`, etc.) when the shape is the row. When projecting a subset or merging multiple rows, define a domain type in the same module and return that — don't leak Prisma's `Prisma.OrderGetPayload<...>` to callers.

---

## 6. Database Access

- **One Prisma client singleton**, exported from `lib/db.ts`. Never `new PrismaClient()` anywhere else — this breaks hot reload in dev and leaks connections in prod.
- **No raw SQL** unless there's a specific reason (e.g. a performance-critical query) and a comment explaining it.
- **Transactions for multi-step writes.** Two forms:
  - `prisma.$transaction([...])` — array form, for independent writes that don't read each other's results.
  - `prisma.$transaction(async (tx) => { ... })` — callback form, when a later write depends on a prior read inside the transaction. Use this for the webhook handler's `pending → paid` transition (see `skills/flutterwave-integration/SKILL.md` §7.3).
- **Indexes live in `schema.prisma`.** `transactionReference` on Order must be `@unique`. `uniqueSlug` on Product must be `@unique`. `userId` on Product and Order must be indexed.
- **⚠️ Edge Runtime incompatibility.** `@prisma/client` does not run in Edge Runtime (middleware, edge routes). Never import `PrismaClient` or use Prisma in `middleware.ts` or any route with `export const runtime = 'edge'`. Use Server Components and API routes instead.

---

## 7. Public vs Private Surfaces

- **Public-anonymous:** `/`, `/p/[uniqueSlug]`, `/p/[uniqueSlug]/confirm`, `/login`, `/signup`. No auth of any kind.
- **Public-but-signature-authenticated:** `/api/webhooks/flutterwave`. No session, but every request is authenticated by the `verif-hash` header (see `skills/flutterwave-integration/SKILL.md` §7.1). Treat as authenticated, not as truly public.
- **Session-authenticated:** everything under `(dashboard)/` and every `/api/` route except auth and webhooks.

Every session-authenticated API route starts with a session check. There is a helper `requireSession()` in `lib/auth.ts` — use it.

**Runtime:**
- Webhook routes use `node:crypto` for signature verification, so they must declare `export const runtime = "nodejs"`. Same for any route that imports `@prisma/client` — Prisma is incompatible with Edge (see §6).
- `middleware.ts` runs on Edge by default. Keep it free of Prisma and Node-only crypto; use it for security headers and lightweight checks only.

**Rate limiting:** Public endpoints that create resources (e.g. `/api/checkout`) should be rate-limited. Use a simple in-memory or Redis-based limiter. For v1, a per-IP limit of 10 requests/minute on `/api/checkout` is sufficient.

---

## 8. Error Handling

- API routes return a discriminated envelope: `{ ok: true, data: T }` on success, `{ ok: false, error: string, details?: unknown }` on failure. Never leak stack traces. See `skills/api-route-scaffolder/SKILL.md` §3 for the full status-code table and conventions.
- Server Components throw — they are caught by `error.tsx` boundaries.
- Flutterwave and SMTP failures are logged with enough context to debug (transaction reference, order id) but never with the buyer's full card data or secret keys.

---

## 9. What Does Not Belong Here

- No GraphQL. REST + Server Actions only.
- No Redux or Zustand in v1. Use React state and URL state.
- No separate backend service. The Next.js app is the backend.
- No microservices, no queues, no workers. Webhooks are handled synchronously and fast.
- No retry queue for post-commit side effects. The seller email after a paid order runs *after* the response is committed; if it fails, log it and rely on manual reconciliation against the Flutterwave dashboard. The `Payment` row is the source of truth that money settled.
