---
name: api-route-scaffolder
description: Use this skill when creating a new App Router API route handler under `app/api/` — for products, orders, checkout, auth callbacks, or any server endpoint SellSnap needs. Triggers include "add an API route", "new endpoint", "create /api/...", or requests to expose a new server operation over HTTP. Do NOT use this for small edits to existing routes or for webhooks (webhooks have their own stricter skill: `flutterwave-integration`).
---

# API Route Scaffolder Skill

How to create a new API route in SellSnap's Next.js App Router. Use this every time you add a new `route.ts` under `app/api/`.

---

## 1. Before You Start

Answer these:

1. **What does the endpoint do?** One sentence.
2. **What's the path?** Follow REST conventions: `/api/products` for the collection, `/api/products/[id]` for a single resource.
3. **What HTTP methods does it support?** GET for reads, POST for create, PATCH for partial updates, DELETE for removal.
4. **Who can call it?** Public, authenticated seller, or internal-only?
5. **What does it validate?** Write the Zod schema first.
6. **What does it return?** JSON shape on success, JSON shape on error.

If any answer is unclear, stop and clarify before coding.

---

## 2. File Layout

```
app/api/
├── products/
│   ├── route.ts             ← GET (list), POST (create)
│   └── [id]/
│       └── route.ts         ← GET, PATCH, DELETE for one product
├── checkout/
│   └── route.ts             ← POST only
└── webhooks/
    └── flutterwave/
        └── route.ts         ← see flutterwave-integration skill
```

Every file exports one or more named async functions — `GET`, `POST`, `PATCH`, `DELETE`. Never a default export.

---

## 3. The Standard Response Shape

**Success:**
```ts
{ ok: true, data: T }
```

**Error:**
```ts
{ ok: false, error: string, details?: unknown }
```

Status codes:
- `200` — success (GET, PATCH, DELETE)
- `201` — resource created (POST)
- `400` — validation failed, malformed input
- `401` — not authenticated
- `403` — authenticated but not allowed
- `404` — resource not found *or* forbidden (do not leak existence)
- `409` — conflict (e.g. duplicate slug)
- `429` — rate limited
- `500` — server error

---

## 4. Template (Authenticated POST)

```ts
// app/api/products/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";

import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/utils/slugify";
import { createId } from "@/lib/utils/id";
import { logger } from "@/lib/utils/logger";

const createProductSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).optional().default(""),
  price: z.number().int().positive().max(10_000_000), // kobo, i.e. NGN * 100
  imageUrl: z.string().url(),
});

export async function POST(request: Request): Promise<NextResponse> {
  // 1. Auth
  const session = await requireSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "unauthorized" },
      { status: 401 },
    );
  }

  // 2. Parse + validate
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "invalid json" },
      { status: 400 },
    );
  }

  const parsed = createProductSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "validation failed",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  // 3. Business logic — delegate to lib/
  try {
    const slug = `${slugify(parsed.data.name)}-${createId(6)}`;
    const product = await prisma.product.create({
      data: {
        ...parsed.data,
        slug,
        userId: session.user.id,
      },
    });
    return NextResponse.json({ ok: true, data: product }, { status: 201 });
  } catch (err) {
    logger.error("products.create_failed", {
      userId: session.user.id,
      error: String(err),
    });
    return NextResponse.json(
      { ok: false, error: "internal error" },
      { status: 500 },
    );
  }
}
```

## 5. Template (Authenticated GET of Owned Resource)

```ts
// app/api/products/[id]/route.ts
import { NextResponse } from "next/server";

import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
): Promise<NextResponse> {
  const session = await requireSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  // Always scope to the current user's data in the WHERE clause itself —
  // never fetch then filter in JS.
  const product = await prisma.product.findFirst({
    where: { id: params.id, userId: session.user.id },
  });

  if (!product) {
    // 404 — don't distinguish between "doesn't exist" and "not yours".
    return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, data: product });
}
```

## 6. Template (Public POST — e.g. checkout)

```ts
// app/api/checkout/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";

import { createCheckoutSession } from "@/lib/checkout";
import { logger } from "@/lib/utils/logger";

const schema = z.object({
  productId: z.string().min(1),
  buyerEmail: z.string().email().optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const { checkoutUrl, orderId } = await createCheckoutSession(
      parsed.data.productId,
      parsed.data.buyerEmail,
    );
    return NextResponse.json({ ok: true, data: { checkoutUrl, orderId } });
  } catch (err) {
    logger.error("checkout.failed", { error: String(err) });
    return NextResponse.json(
      { ok: false, error: "could not initiate checkout" },
      { status: 500 },
    );
  }
}
```

---

## 7. Rules

1. **Thin handler, thick `lib/`.** Validate, authenticate, delegate. If the route handler has business logic longer than 10 lines, move it to `lib/`.
2. **No `try/catch` that swallows.** Either handle the error meaningfully or let it bubble. `logger.error` + return 500 is acceptable; `catch {}` is never.
3. **Always validate with Zod** before touching the data.
4. **Always scope queries to the current user** in the Prisma `where` clause.
5. **Never trust client-supplied money values** — re-derive prices from the DB.
6. **Return consistent shapes** — `{ ok: true, data }` or `{ ok: false, error }`.
7. **Log failures with context** but never log secrets, tokens, or full request bodies.
8. **No raw SQL** unless there's a documented reason.

---

## 8. Checklist Before You Ship

- [ ] Handler is a named export (`GET`, `POST`, etc.), not a default export.
- [ ] Request body is validated with Zod; validation failures return 400 with `details`.
- [ ] Auth check is present for non-public routes (`requireSession`).
- [ ] Every query scopes by `userId` in the `where` clause.
- [ ] Response shape is `{ ok: true, data }` or `{ ok: false, error }`.
- [ ] Status codes are correct (201 for POST creates, 404 for missing/forbidden).
- [ ] Errors are logged with context but not with secrets.
- [ ] No business logic longer than ~10 lines — extracted to `lib/`.
- [ ] TypeScript: no `any`, no `@ts-ignore`.
- [ ] The route works when tested with `curl` or a REST client.

---

## 9. Related

- For webhook endpoints, do **not** use this skill. Use `skills/flutterwave-integration/SKILL.md`.
- For DB schema changes triggered by a new route, see `skills/db-migration-runner/SKILL.md`.
