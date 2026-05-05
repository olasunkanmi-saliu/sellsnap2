# Workflow: Adding a New API Route

End-to-end procedure for adding a new server endpoint to SellSnap. This stitches together the relevant rules and skills so you don't re-derive the order of operations.

Use this whenever the task is *"add an endpoint"*, *"expose X as an API"*, *"new route under /api"*, or when a new UI feature needs a server operation it can POST to.

**Note:** This workflow is for *normal* API routes. For Flutterwave webhook handlers, skip this and use `skills/flutterwave-integration/SKILL.md` — those have stricter rules.

---

## Phase 1 — Clarify (before any code)

1. **Read `AGENTS.md`** to refresh product context.
2. **Answer these:**
   - What operation does the route perform, in one sentence?
   - What's the HTTP path? Follow REST: `/api/products` (collection), `/api/products/[id]` (resource).
   - What methods? `GET`, `POST`, `PATCH`, `DELETE`.
   - Who can call it? Public, authenticated seller, internal?
   - What's the request body shape? Write the Zod schema in your head first.
   - What does success return? What does failure return?
   - Does this touch money? If yes, re-read `.agents/rules/security.md` section 6.
   - Does this require a schema change? If yes, add the DB migration step below.

If any of the above is unclear, **stop and ask**. Ambiguous contracts become bugs.

---

## Phase 2 — Consult the Rules

Read, in this order:

1. **`.agents/rules/architecture.md`** — how routes fit into the app, thin-handler/thick-`lib` principle, data flow.
2. **`.agents/rules/security.md`** — auth, authorization, input validation, payments. Non-negotiable for anything touching money or user data.
3. **`.agents/rules/code-style.md`** — TS, naming, imports, async patterns.

Extract the rules that apply. Keep them in mind while building.

---

## Phase 3 — (If needed) Evolve the Schema

If this route requires new columns or tables:

1. Follow **`skills/db-migration-runner/SKILL.md`** to make the schema change.
2. Create the migration, verify the generated SQL, apply locally.
3. Commit the schema change **before** starting the route code, so the Prisma client is ready.

---

## Phase 4 — Build the `lib/` Function First

Route handlers are thin. The actual work lives in `lib/`.

1. Create or extend the relevant `lib/` module — e.g. `lib/products.ts`, `lib/orders.ts`, `lib/checkout.ts`.
2. Write a typed, exported function that does the work:
   ```ts
   export async function createProduct(
     userId: string,
     input: CreateProductInput,
   ): Promise<Product> { ... }
   ```
3. Keep the function focused. If it grows past ~40 lines, split.
4. This function is where Prisma queries live, where business rules are enforced, and where transactions are wrapped.

---

## Phase 5 — Scaffold the Route

Follow **`skills/api-route-scaffolder/SKILL.md`** step-by-step.

Concretely:

1. Create `app/api/<path>/route.ts`.
2. Define the Zod schema at the top of the file (or import from `lib/validation/` if it's reused).
3. Export named handlers: `export async function POST(request: Request) { ... }`.
4. The handler:
   - Authenticates (if required) via `requireSession()`.
   - Parses the JSON body in a try/catch.
   - Validates with `schema.safeParse(json)`.
   - Calls the `lib/` function.
   - Wraps errors and returns the standard `{ ok: true, data }` / `{ ok: false, error }` shape.
5. Match status codes to outcomes: 201 for creates, 400 for validation, 401 unauth, 404 missing/forbidden, 500 server error.

---

## Phase 6 — Wire Up the Client (if there is one)

If a UI component will call this route:

1. Use `fetch` with `credentials: "same-origin"` (the default).
2. Handle the three states: loading, error, success. No blank screens.
3. Show user-friendly error messages — not raw server errors.
4. For mutations, disable the submit control during the request.
5. Reference `workflows/new-component.md` if you're building the client component fresh.

Example client call:

```ts
async function submit(): Promise<void> {
  setIsLoading(true);
  setError(null);
  try {
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const body = await res.json();
    if (!res.ok || !body.ok) {
      setError(body.error ?? "Something went wrong");
      return;
    }
    onSuccess(body.data);
  } catch {
    setError("Network error. Please try again.");
  } finally {
    setIsLoading(false);
  }
}
```

---

## Phase 7 — Verify

Before declaring done, check:

- [ ] Route is reachable: `curl -X POST localhost:3000/api/...` returns the expected shape.
- [ ] Unauthenticated requests return 401 (if auth is required).
- [ ] Invalid JSON returns 400.
- [ ] Validation failures return 400 with `details`.
- [ ] Requests for another user's resources return 404 (tested with two accounts).
- [ ] Success path returns the right status code and shape.
- [ ] Errors are logged with context but without secrets.
- [ ] No `any`, no `@ts-ignore`, no unawaited promises.
- [ ] Business logic is in `lib/`, not in the handler.
- [ ] If it touches money, server re-derives amounts — never trusts the client.
- [ ] `npm run typecheck` passes.
- [ ] `npm run lint` passes.

---

## Phase 8 — Commit

If the work spans schema + lib + route + client:

- Commit the schema migration alone first.
- Commit the lib + route together.
- Commit the client wiring last.

Imperative present tense:

```
add POST /api/products route

- validates body with createProductSchema (Zod)
- requires authenticated seller session
- scopes to session.user.id, writes via lib/products.createProduct
- returns { ok, data: Product } on 201
```

---

## Common Mistakes to Avoid

- ❌ Business logic stuffed into the route handler.
- ❌ Forgetting to scope queries to `session.user.id` in the `where` clause.
- ❌ Using `findUnique` then checking ownership in JS (use `findFirst` with combined `where`).
- ❌ Returning 403 when the resource isn't yours — use 404 to avoid leaking existence.
- ❌ Trusting client-supplied amounts, prices, or ownership claims.
- ❌ Returning inconsistent shapes across routes.
- ❌ Logging request bodies that may contain sensitive data.
- ❌ Catching errors silently with empty `catch {}`.

---

## Related Documents

- `skills/api-route-scaffolder/SKILL.md` — scaffolding templates
- `skills/db-migration-runner/SKILL.md` — if a schema change is needed
- `skills/flutterwave-integration/SKILL.md` — for webhook endpoints (use instead of this workflow)
- `.agents/rules/architecture.md` — data flow and layering
- `.agents/rules/security.md` — auth, inputs, payments
- `workflows/new-component.md` — for wiring up the client side
