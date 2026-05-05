---
name: db-migration-runner
description: Use this skill any time the Prisma schema or PostgreSQL database needs to change for SellSnap — adding a model, adding or renaming a column, changing a type, adding an index or unique constraint, writing a data backfill, or setting up reference-data seeds for dev/staging. Triggers include "add a table", "add a column", "change schema", "rename field", "prisma migrate", "backfill", "seed data", or any request that modifies `prisma/schema.prisma`. For seeding: use §13 for reproducible reference data in dev/staging; use §5 (backfills) for one-off production data fixes. Do NOT use for read-only query work — that doesn't require a migration.
---

# DB Migration Runner Skill

How to safely evolve the SellSnap schema. Follow this end-to-end any time `prisma/schema.prisma` needs to change.

---

## 1. Guiding Principles

1. **The schema is additive by default.** Adding columns and tables is safe. Renaming and dropping is dangerous.
2. **Migrations are reviewed like code.** Never edit a migration SQL file after it's merged.
3. **Every schema change has a purpose.** No speculative columns — add what the feature needs now.
4. **Backups before prod migrations.** Managed Postgres providers run automated backups, but *verify* one from the last 24h exists before any destructive migration. A missing backup turns a recoverable incident into data loss. Provider checkpoints:
   - **Vercel Postgres / Neon:** Dashboard → your project → *Backups* (Neon) or *Storage → backups* (Vercel). Confirm the latest point-in-time-restore point is recent.
   - **Supabase:** Dashboard → *Database → Backups*.
   - **Railway:** Dashboard → service → *Backups*.
   - **Self-managed:** confirm the most recent `pg_dump` completed (check your backup cron logs).
5. **Zero-downtime deploys.** Next.js on Vercel deploys atomically, but the DB is shared across versions briefly. Every migration must leave the previous deploy's code still working during the rollout. For the mechanism (lock timeouts, CONCURRENTLY indexes), see §10.

---

## 2. Schema Source of Truth

> **⚠️ Never treat this file as authoritative about the schema.** This skill does not include a baseline snapshot. Always read the current state of `prisma/schema.prisma` (or pull the live DB) before planning a change.

To inspect the live schema:

```bash
npx prisma db pull --print   # print current DB schema to stdout
npx prisma studio            # interactive DB viewer
```

The domain covers four models — `User`, `Product`, `Order`, `Payment` — plus the `OrderStatus` enum.

**Prerequisites:** This skill assumes Prisma is already initialised in the repo (`prisma/schema.prisma` exists, `DATABASE_URL` is set, `@prisma/client` is installed). If `prisma/` is absent, start with `npx prisma init` and configure the datasource before returning here.

### Detecting schema drift

Drift happens when the DB is modified outside of Prisma (provider dashboard, manual SQL, another service) and Prisma loses track of the true state. Symptoms: `migrate deploy` fails with "the database might be in an unexpected state", or Prisma generates unexpected SQL for a seemingly safe change.

**Always run `npx prisma db pull --print` before investigating unexplained migration failures.** Compare the output against `prisma/schema.prisma`. If they differ, drift is the cause.

To resolve drift:
1. Compare the drift (DB has `X`, schema expects `Y`).
2. Decide whether the DB change is intentional or accidental.
3. If intentional: update `schema.prisma` to match the DB using `npx prisma db pull`, then run `prisma migrate dev --name resolve_drift` to capture the change as a proper migration.
4. If accidental: treat it as a production incident — do not overwrite the DB state, assess data impact, and involve the team before proceeding.
5. Never run `prisma migrate reset` on a production or shared staging DB — it destroys all data and Prisma's migration history.

---

## 3. The Workflow

### 3.1 Local development

1. Edit `prisma/schema.prisma`.
2. Create and apply a migration:
   ```bash
   npx prisma migrate dev --name describe_the_change
   ```
   Example names: `add_product_currency`, `index_orders_created_at`, `add_seller_phone`.

   **Shadow database:** If this command fails with "permission denied to create database", your managed Postgres provider (Vercel Postgres, Neon, Railway) doesn't allow Prisma to create a shadow DB on the fly. Set `SHADOW_DATABASE_URL` in `.env` to a local Postgres instance and retry. Without this, `migrate dev` is blocked on most cloud providers.

   If you don't have Postgres installed locally, the fastest path:
   ```bash
   docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=shadow -e POSTGRES_DB=shadow postgres:16
   # then set SHADOW_DATABASE_URL=postgresql://postgres:shadow@localhost:5432/shadow
   ```
   Keep the shadow container running; `migrate dev` connects to it on every run.
3. Prisma writes SQL to `prisma/migrations/<timestamp>_describe_the_change/migration.sql` — **read it before committing**. Check the generated SQL is what you expected.
4. Format the schema:
   ```bash
   npx prisma format
   ```
   Auto-fixes indentation and ordering in `schema.prisma`. Run before every commit to prevent diff noise in migration files.
5. Validate the schema:
   ```bash
   npx prisma validate
   ```
   This catches syntax errors before they're committed. Do not skip this step.
6. Update any TypeScript code that depends on the schema. This includes:
   - Any Zod validation schemas in `lib/validations/` — search the codebase for imports from `lib/validations/` (or files under that directory) and sync them to match the new field names and types. A schema change reflected in the DB but not in Zod will silently accept stale or invalid input at the API layer.
   - Any `$queryRaw` or `$executeRaw` queries that reference the affected table or column (see §4 Raw SQL block).
   - Type imports from `@prisma/client`.
7. Regenerate the Prisma client:
   ```bash
   npx prisma generate
   ```
   Without this, TypeScript types and the client stay stale — queries silently use the old schema. Must run after every schema change.
8. Run the app locally; confirm it still starts and basic flows work.
9. Commit schema + migration + code together in one commit.

**One feature = one migration.** Never split a feature's schema changes into two or more independently-committable migrations. Prisma applies all pending migrations in filename-timestamp order. If migration B depends on a column created in migration A but A hasn't been applied yet, B will run against a broken intermediate state. Every schema change required by a single feature must live in a single migration file.

### 3.2 Staging / Production

- CI runs `npx prisma migrate deploy` before the app starts. This applies pending migrations non-interactively. Never run `migrate dev` in CI.
- Vercel: the build script must invoke `prisma migrate deploy` — see §7 for the exact `package.json` wiring.

---

## 4. Safe vs Unsafe Changes

### ✅ Safe (drop-in, no coordination needed)

- Adding a new nullable column.
- Adding a new column with a default value.
- Adding a new table.
- Adding a new non-unique index.
- Adding a new enum value **at the end** of the enum.

### ⚠️ Requires coordination

- **Adding a non-null column without a default:** first add nullable, backfill, then tighten to non-null in a second migration.
- **Adding a unique constraint to existing data:** verify uniqueness first with a query, then add.
- **Renaming a column:** prefer a two-step — add new, backfill, switch reads, stop writing old, drop old. For SellSnap's scale this is usually overkill; `prisma migrate dev` will `ALTER TABLE ... RENAME COLUMN`, which works if the app is updated in the same deploy. But understand the risk during rollout.
- **Changing a column's type:** almost always a two-step. Postgres can implicitly cast if existing values fit the new type (e.g. `int → bigint`). If it can't — or if you're unsure — add `USING <expr>` to the `ALTER COLUMN TYPE` statement so Postgres knows how to convert the data: `ALTER TABLE orders ALTER COLUMN price TYPE bigint USING price::bigint`. If the cast fails on existing data, the migration will reject at deploy time; fix the data first.
- **Adding an enum value in the middle:** Postgres enum reordering is awkward. Always append.
- **Renaming an enum value:** Do not let Prisma recreate the enum type. Use a raw SQL migration instead: `ALTER TYPE order_status RENAME VALUE 'paid' TO 'completed'`. Prisma's generated migration for enum renames drops and recreates the type, which fails if any rows use the old value.
- **Referential actions:** When adding a new relation, always define `onDelete` explicitly. Never leave it at the SQL default (`NO ACTION`, which behaves like `RESTRICT` in effect but is deferrable) without intent. The SellSnap hierarchy (User → Product → Order) means: Product.userId should have `onDelete: Cascade` (deleting a seller removes their products), and Order.productId should have `onDelete: SetNull` or `onDelete: Restrict` depending on whether orders should survive product deletion. Pick deliberately and document the choice.

### ❌ Destructive (requires human approval every time)

- Dropping a column.
- Dropping a table.
- Dropping an index that's in use.
- Removing an enum value.
- Any operation that is irreversible without the backup.

If the AI agent is about to generate any of these, **stop and ask the human directly** — do not generate the migration. Explain the risk, the reason it is destructive, and what the correct forward-only alternative is (e.g. deprecate the column instead of dropping it).

### ⚠️ Raw SQL queries must be checked before any schema change

Prisma's type system only covers queries made through the Prisma client. Raw SQL (`prisma.$queryRaw`, `prisma.$executeRaw`, or direct `pg` calls) silently bypasses it. Before any column rename, type change, or drop:

1. Search the entire codebase for `$queryRaw`, `$executeRaw`, `sql`, and raw SQL strings referencing the affected table or column name.
2. Update any raw query that touches the column being changed.
3. Test the migration on staging with real data before shipping.

A type-check passes even if a raw query will break at runtime. This is the most common way a "safe-looking" migration silently breaks production.

---

## 5. Data Backfills

When a schema change requires data migration (e.g. computing a new column from existing rows):

1. Add the new column as nullable in migration A.
2. Write a backfill script in `prisma/scripts/`. Always include error handling — a silently-failing backfill leaves the column null and breaks the next deploy:
   ```ts
   // prisma/scripts/backfill-currency.ts
   // Uses the `@/` alias from tsconfig.json. If the alias doesn't resolve
   // when running via tsx/ts-node, either add `tsconfig-paths/register` to
   // the invocation or fall back to a relative import (e.g. `../../src/lib/db`).
   import { prisma } from "@/lib/db";

   async function main() {
     const batchSize = 500;
     let total = 0;

     // The WHERE filter itself drives iteration: updated rows no longer match
     // `currency: null`, so each pass finds the next slice of unprocessed rows.
     // No cursor needed.
     while (true) {
       const rows = await prisma.order.findMany({
         where: { currency: null },
         take: batchSize,
         orderBy: { id: "asc" },
         select: { id: true },
       });
       if (rows.length === 0) break;

       try {
         await prisma.$transaction(
           rows.map((r) =>
             prisma.order.update({ where: { id: r.id }, data: { currency: "NGN" } }),
           ),
         );
         total += rows.length;
         console.log(`Backfilled ${total} rows so far…`);
       } catch (err) {
         console.error(`Batch failed at total=${total}:`, err);
         process.exit(1);
       }
     }
     console.log(`Backfill complete. Total: ${total} rows.`);
   }

   main()
     .then(() => process.exit(0))
     .catch((err) => {
       console.error(err);
       process.exit(1);
     });
   ```
   Always exit with `process.exit(1)` on error so CI and cron jobs treat failures as failures.

   **Batch-size trade-off.** Wrapping each batch in `$transaction` holds row locks on every `UPDATE` in the batch until commit. 500 is fine for orders-sized tables at low traffic; on a hot table under real load, drop to 50–100 per batch, or switch to per-row commits (`for (const r of rows) await prisma.order.update(...)`) so each write commits immediately.
3. Run it against staging first, verify, then prod during low-traffic hours.
4. Once the backfill is complete, write migration B to tighten the column to `NOT NULL`. Two variants:
   - **Backfill covers every existing row AND future inserts always provide a value:** add `NOT NULL` with no default.
   - **Future inserts may omit the value:** add `NOT NULL DEFAULT <value>`. The default is for *new* rows — the backfill is what made the existing rows non-null. Do not rely on the default to retroactively populate old rows; Postgres does not apply a newly-added default to pre-existing rows when the column is already non-null after backfill.

   **Lock hazard when tightening to NOT NULL.** `ALTER TABLE ... ALTER COLUMN ... SET NOT NULL` does a full-table scan under an exclusive lock. On a large table, this blocks writes for the duration of the scan. For Postgres 12+, use the low-lock pattern instead:
   ```sql
   -- 1. Add a NOT VALID check constraint (instant — no table scan)
   ALTER TABLE orders ADD CONSTRAINT orders_currency_not_null CHECK (currency IS NOT NULL) NOT VALID;
   -- 2. Validate the constraint (scans the table, but does NOT block readers)
   ALTER TABLE orders VALIDATE CONSTRAINT orders_currency_not_null;
   -- 3. SET NOT NULL is now instant — the check constraint already guarantees it
   ALTER TABLE orders ALTER COLUMN currency SET NOT NULL;
   ```
   If the table is small or the lock window is acceptable, `SET NOT NULL` directly is fine. Use the constraint pattern on any table that serves active writes.

---

## 6. Indexes

Add an index when:
- A column is used in a `WHERE` clause on a table with > 10k rows.
- A column is used to order results and the query is slow.
- A foreign key is queried without the parent (e.g. listing orders by `productId`).

Don't add indexes speculatively — every index is write overhead. When in doubt, measure.

To see current indexes: run `npx prisma db pull --print` and search the output for `@@index` (use the Grep tool on Windows; `grep @@index` only works on Unix shells).

---

## 7. Handling the Production Migration

1. Merge the schema change to `main`.
2. Vercel builds. Pre-start, `npx prisma migrate deploy` runs.
3. If the migration fails, Vercel deploy fails, old version stays live. **Do not retry blindly** — read the error, fix the migration, ship again.
4. If the migration succeeds but the app breaks, rollback the deploy via the Vercel dashboard (*Deployments → Rollback*). This restores the previous deployment's code — the DB stays migrated, so ensure the old code tolerates the new schema (which it will if you followed the additive rule).

**Wiring `migrate deploy` into the Vercel build.** `prisma migrate deploy` is not automatic; you must invoke it from the `build` script so Vercel runs it once per deploy, before `next build`:

```json
{
  "scripts": {
    "build": "prisma migrate deploy && next build",
    "postinstall": "prisma generate"
  }
}
```

- `prisma migrate deploy` applies any pending migrations.
- `prisma generate` regenerates the client against the latest schema.
- `postinstall` also runs `prisma generate` so local `npm install` produces a working client out of the box — no need to also run it in `build` (that would be redundant).

---

## 8. Edge Runtime Compatibility (Pre-flight Check)

Runs *before* a migration, not after — this is a code-location constraint, not a migration step. Verify on every schema change that the affected tables aren't queried from Edge-runtime code.

SellSnap runs on Vercel, which uses the Edge Runtime for Middleware. `@prisma/client` does not run on the Edge — it requires the Prisma Accelerate Data Proxy or an edge-compatible query client. Scan for `PrismaClient` imports in files that run on the Edge:

- `middleware.ts` (the single middleware file at the project root — there is no `app/middleware/` directory in App Router)
- `next.config.js` if it references `runtime: 'edge'` or edge-configured routes
- Any route with `export const runtime = 'edge'`

Search the codebase for `prisma` and `PrismaClient` imports across `.ts`/`.js` files (use the Grep tool — `grep -r` is not always available on Windows shells). If `PrismaClient` is found in any edge context, do not use `@prisma/client` there — configure Prisma Accelerate, or restructure the query to run in a Server Component / API Route instead. A DB call added to an edge file will break the build silently.

---

## 9. Rollback Strategy

- **Forward-only.** Don't use `migrate down`. Roll forward with a new migration that corrects the issue.
- If a migration adds a column and the app crashes, ship a hotfix that handles the new column gracefully. Don't try to drop it.
- Keep a tested restore procedure for the DB. If a migration truly corrupts data, restore the most recent backup, then replay safe writes.

---

## 10. Serverless & Lock Contention

Vercel serverless functions have a request timeout that varies by plan (Hobby, Pro, Fluid Compute). The build step also has its own timeout. **Check current limits at [vercel.com/docs](https://vercel.com/docs) before relying on specific numbers** — tiers change. As a conservative baseline: do not assume any single migration step exceeds the build step timeout on your plan. Measure on staging first.

**Migration runs in the build step, not in a request handler.** On Vercel, invoke `prisma migrate deploy` from the `build` script in `package.json` (see §7 for the exact wiring) or from a one-off cron job / background function. An API route that runs `migrate deploy` on cold start is the anti-pattern: it can time out mid-DDL, leave the schema half-applied, and race with concurrent invocations.

**Always check migration duration on staging first.** A migration that takes 5s locally can take minutes on a production DB with millions of rows. Vercel's build step has a much longer timeout than a request, but even there, a multi-minute `ALTER TABLE` on a hot table will pile up blocked writes and cause user-visible incidents.

**Postgres table locks.** `ALTER TABLE` statements in Postgres take an exclusive lock by default. On large tables this blocks all reads and writes for the duration of the operation.

**"Large table" means > 100k rows** under active write traffic — the threshold where a lock lasting more than 2s becomes a production incident. For small, read-mostly, or low-traffic tables, the lock is usually acceptable.

**Set `lock_timeout` in any migration touching a large table.** Put it at the top of the migration SQL file; it's session-scoped, so it only affects this migration:

```sql
-- prisma/migrations/<timestamp>_add_user_id_to_orders/migration.sql
SET lock_timeout = '2s';

ALTER TABLE orders ADD COLUMN user_id uuid;
```

This makes the migration fail fast instead of queuing writes indefinitely behind a held lock.

**`CREATE INDEX CONCURRENTLY` has a critical caveat.** Prisma wraps every migration file in a single transaction. `CREATE INDEX CONCURRENTLY` **cannot run inside a transaction block** — Postgres rejects it with `ERROR: CREATE INDEX CONCURRENTLY cannot run inside a transaction block`. So you cannot simply drop a `CONCURRENTLY` statement into a standard migration file.

Two workable patterns:

1. **Out-of-band index.** Apply the index manually via `psql` against production during a low-traffic window, then capture it into the schema with `npx prisma db pull` and mark the migration as already applied with `npx prisma migrate resolve --applied <name>`. This is the only pattern currently supported by Prisma migrate. Workflow:
   - Write a migration that adds the index via `prisma migrate dev --name add_concurrent_index`.
   - Edit the generated migration SQL: remove the Prisma-generated `CREATE INDEX` statement entirely.
   - Run `psql $DATABASE_URL -c "CREATE INDEX CONCURRENTLY ..."` against production manually.
   - Run `npx prisma db pull` to sync the index into `schema.prisma`.
   - Run `npx prisma migrate resolve --applied <migration_name>` to mark the Prisma migration as done without re-running anything.

2. **Isolated migration file (Prisma 5+ experimental).** Some Prisma 5+ versions accept `-- @prisma-migrations-no-transaction` as the first line of a migration file to skip the transaction wrapper — but this is a moving target and not guaranteed across all Prisma 5 releases. Verify against the current Prisma changelog before using. If in doubt, use pattern 1 above, which is stable.

---

## 11. Checklist Before You Ship a Schema Change

- [ ] **Specific feature** — The change serves a named feature, not "we might need this later". (§14)
- [ ] **SQL reviewed** — The migration SQL in `prisma/migrations/` has been read and matches expectations. (§3.1 step 3)
- [ ] **Schema formatted** — `npx prisma format` has been run to prevent diff noise in migration files. (§3.1 step 4)
- [ ] **Schema valid** — `npx prisma validate` passes cleanly. (§3.1 step 5)
- [ ] **Zod schemas synced** — Any Zod validation schemas in `lib/validations/` that reference the affected table/column have been updated to match the new field names and types. (§3.1 step 6)
- [ ] **Client regenerated** — `npx prisma generate` has been run; client is up to date. (§3.1 step 7)
- [ ] **Edge-runtime safe** — No `PrismaClient` imports leak into `middleware.ts` or any `runtime: 'edge'` route touching the affected tables. (§8)
- [ ] **Additive or approved** — The change is additive, OR a human has explicitly approved the destructive operation. (§4)
- [ ] **Raw SQL checked** — All `$queryRaw`, `$executeRaw`, and raw SQL strings referencing the affected table/column have been found and updated. (§4)
- [ ] **Referential actions defined** — All new relations have explicit `onDelete` actions (Cascade, SetNull, Restrict). The choice is deliberate and documented. Existing relations being reviewed. (§4)
- [ ] **Backfill planned** — Non-null columns have defaults, or a backfill plan (see §5) is in place.
- [ ] **Uniqueness verified** — New unique constraints are pre-verified against existing data. (§4)
- [ ] **Shadow DB configured** — If running `migrate dev` against a cloud Postgres (Vercel, Neon, Railway), `SHADOW_DATABASE_URL` is set; Docker one-liner in §3.1 step 2 if Postgres is not installed locally. (§3.1 step 2)
- [ ] **No drift** — Before investigating unexpected migration failures, ran `npx prisma db pull --print` and verified the DB state matches `schema.prisma`. (§2)
- [ ] **Tested on staging** — Migration runs cleanly on a copy of staging data. (§3.2)
- [ ] **Code updated** — App code that reads/writes the affected tables has been updated. (§3.1 step 6)
- [ ] **Indexes deliberate** — Indexes on live tables (> 100k rows under write traffic) use one of the two patterns from §10 (out-of-band psql + migrate resolve, or verified Prisma 5+ no-transaction pragma). `CONCURRENTLY` is not a one-line decision; it requires its own migration file or out-of-band application.
- [ ] **Lock timeout set** — `lock_timeout` is set for any migration touching large tables (> 100k rows). (§10)
- [ ] **Serverless-safe** — Migration duration was measured on staging; it won't exceed 60s in a serverless context. (§10)
- [ ] **One feature, one migration** — All schema changes for the feature live in a single migration file; nothing is split across independent commits. (§3.1)
- [ ] **One commit** — Migration + schema + code changes are in one reviewable commit. (§16)

**Debugging a stuck deploy:** If `prisma migrate deploy` appears to run but nothing changed, check the `_prisma_migrations` table in the DB directly (`npx prisma studio` → select the table). Prisma records every applied migration there. If a migration is missing its `finished_at` timestamp, it was interrupted mid-run.

**Post-interrupt retry protocol:**

1. Fix the broken migration SQL — never manually edit `_prisma_migrations`.
2. If the old app is still live (old deploy is serving traffic), deploy the app fix separately first so the old code tolerates the schema as-is.
3. Re-run `prisma migrate deploy` — it will retry only the failed migration.
4. If the migration was partially applied (data was written but the commit didn't record), use `npx prisma migrate resolve --applied <migration_name>` after fixing the SQL to mark it done without re-running it. Only use this when you are certain the SQL changes were already applied to the data.
5. Verify `_prisma_migrations.finished_at` is now set for the migration before proceeding with the next deploy.

---

## 12. Commands Cheat Sheet

| Task                              | Command                                   |
| --------------------------------- | ----------------------------------------- |
| New migration (dev)               | `npx prisma migrate dev --name <name>`    |
| Format the schema                  | `npx prisma format`                       |
| Validate schema syntax            | `npx prisma validate`                     |
| Check pending migrations          | `npx prisma migrate status`                |
| Resolve a failed migration         | `npx prisma migrate resolve --applied <name>` |
| Apply pending migrations (prod)   | `npx prisma migrate deploy`               |
| Reset local DB (destroys data)    | `npx prisma migrate reset`                |
| Regenerate the Prisma client      | `npx prisma generate`                     |
| Inspect the DB                    | `npx prisma studio`                       |
| Pull current DB schema into file  | `npx prisma db pull`                      |
| Push schema without migration     | `npx prisma db push` ← **dev only**       |
| Run the seed script               | `npx prisma db seed`                      |

**`db push` is only for prototyping.** It doesn't produce a migration file. Never use it on anything with real data.

---

## 13. Seeding

Seeds are for *reproducible reference data*, not for production data fixes. Use them to populate dev and staging DBs with the minimum set of rows needed for the app to function (e.g. an admin user, a canonical product category list).

Setup:

1. Install the TS runner as a devDependency:
   ```bash
   npm install -D tsx
   ```
   (Or use `ts-node --transpile-only` if the project already depends on ts-node.)
2. Add a seed entry to `package.json` at the **top level** (not inside `scripts`):
   ```json
   {
     "name": "sellsnap",
     "scripts": { ... },
     "prisma": {
       "seed": "tsx prisma/seed.ts"
     }
   }
   ```
   Placing it inside `scripts` instead of at the top level is a common mistake — Prisma reads it from the root `prisma` key specifically.
3. Write `prisma/seed.ts` using `prisma.*.upsert` (not `create`) so re-running the seed is idempotent — destroys nothing, adds or updates.
4. Run with `npx prisma db seed`. It is invoked automatically by `npx prisma migrate reset`.

**Do not** use the seed script to backfill production data. Backfills are one-off scripts (§5) with batched writes, error handling, and process-exit codes. Seeds are for disposable environments only.

---

## 14. What NOT to Add

- ❌ Speculative columns ("we might need this later").
- ❌ Columns not required by a current feature — add only what the feature needs now.
- ❌ Non-null columns without a default or a planned backfill.
- ❌ Unique constraints without verifying existing data first.

When a request lands that adds a column not tied to a named feature, stop and ask.

---

## 15. Related Documents

- `.agents/rules/security.md` — input validation, no client-side amounts; relevant when modifying payment-related models
- `.agents/skills/flutterwave-integration/SKILL.md` — Flutterwave webhook flow; Order and Payment models are coupled with it
- `.agents/rules/design-system.md` — tokens, breakpoints, visual rules
- `.agents/rules/code-style.md` — TS, naming, imports, async
- `.agents/rules/architecture.md` — server vs client, data flow

---

## 16. Commit

One focused commit. Imperative present tense:

```
add uniqueSlug to Product

- unique constraint prevents duplicate product links
- prisma migrate dev --name add_product_unique_slug
```

Always commit the migration + schema + any dependent code together in one reviewable commit. Never edit a migration file after it's merged.
