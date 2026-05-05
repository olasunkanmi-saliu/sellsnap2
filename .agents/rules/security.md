# Security

SellSnap handles money. This document is non-negotiable. If a security rule conflicts with a shortcut, the rule wins.

---

## 1. Threat Model (Top Concerns)

1. **Price tampering.** A buyer modifies the checkout request to pay less than the listed price.
2. **Webhook spoofing.** An attacker posts a fake "payment successful" webhook to mark an order paid without paying.
3. **Replay attacks.** A legitimate webhook is replayed to double-credit an order.
4. **Credential theft.** Flutterwave secret keys, SMTP creds, or the `NEXTAUTH_SECRET` leak into a repo, log, or client bundle.
5. **Account takeover.** Weak passwords, leaked session tokens, missing CSRF protections on mutations.
6. **Injection.** SQL injection via raw queries, XSS via unescaped user content, SSRF via user-supplied URLs.
7. **Data exposure.** Orders or products belonging to another seller returned by a mis-authorized API call.

Every feature you build should be reviewed against this list.

---

## 2. Secrets Management

- **No secret ever enters the repo.** `.env.local` for dev, Vercel project env vars for production. `.env*` is in `.gitignore`.
- **Never prefix a secret with `NEXT_PUBLIC_`.** That prefix ships the value to the browser.
- **Secret naming:**
  - `FLW_SECRET_KEY` — server-only Flutterwave API key
  - `FLW_SECRET_HASH` — webhook verification secret (the `verif-hash` header value)
  - `FLW_ENCRYPTION_KEY` — if/when used for direct charge encryption
  - `NEXTAUTH_SECRET` — at least 32 random bytes
  - `DATABASE_URL` — PostgreSQL connection string
  - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- **Rotating a secret:** update in Vercel, redeploy, update in Flutterwave dashboard (for `FLW_SECRET_HASH`), revoke the old one.
- **Secrets in logs are a bug.** Never `console.log(process.env)`. Never log full request bodies for Flutterwave callbacks.

---

## 3. Authentication (NextAuth.js)

- **Password hashing:** bcrypt, cost factor ≥ 12. Never store plaintext. Never log the hash.
- **Password policy:** minimum 8 chars, at least one letter and one digit. No maximum (let password managers work).
- **Sessions:** JWT strategy, HTTP-only secure cookies, `SameSite=Lax`. 30-day expiry, refresh on activity.
- **Rate limiting login:** max 5 failed attempts per email per 15 minutes → temporary lockout with a clear message.
- **No password reset flow in v1 without a reviewed design.** (When added: single-use token, 30-minute expiry, sent via SMTP.)

Every server-side entry point that requires auth calls `requireSession()` from `lib/auth.ts`, which throws a 401 if there's no session.

---

## 4. Authorization

- **Every resource query is scoped to the current user.** A seller requesting `/api/products/:id` gets a 404 (not 403 — don't leak existence) if the product belongs to someone else.
- **Use Prisma's `where` clauses to enforce ownership**, not a post-query check:
  ```ts
  // Good
  const product = await prisma.product.findFirst({
    where: { id, userId: session.user.id },
  });
  // Bad — race condition & leaks info
  const product = await prisma.product.findUnique({ where: { id } });
  if (product.userId !== session.user.id) throw new Error("forbidden");
  ```
- **Public surfaces** (`/p/[slug]`, webhook endpoint) have no session but have their own invariants. See Payments section.

---

## 5. Input Validation

- **Every external input goes through Zod.** Route handlers, Server Actions, form submissions, webhook bodies.
- **Strip, don't trust.** Never pass user input directly into Prisma's raw query methods. Use parameterized Prisma queries.
- **File uploads:**
  - Accept only `image/jpeg`, `image/png`, `image/webp`.
  - Enforce 5MB max on the server (not just the client).
  - Re-encode through `sharp` before storage — strips EXIF and neutralizes malicious payloads.
  - Store under a random UUID filename. Never use the user-provided filename on disk.
- **HTML rendering:** React escapes by default. Do not use `dangerouslySetInnerHTML`. If you absolutely must, sanitize with `DOMPurify` first.

---

## 6. Payments — The Critical Path

### 6.1 Initiating a payment

- The client sends `{ productId }` to `/api/checkout`. **Nothing else.** No amount, no product name.
- The server:
  1. Looks up the product by id. 404 if not found or soft-deleted.
  2. Generates a unique `transaction_reference` (e.g. `ss_<cuid>`).
  3. Creates an Order with `status: 'pending'`, `amount` copied from the product's current DB price.
  4. Calls Flutterwave `/v3/payments` with the server-computed amount.
  5. Returns the Flutterwave `data.link` to the client for redirect.

**The amount never comes from the client. Ever.**

### 6.2 Handling the webhook

- Endpoint: `POST /api/webhooks/flutterwave`.
- Read the `verif-hash` request header. Compare, in **constant time**, against `process.env.FLW_SECRET_HASH`. On mismatch → `401 Unauthorized`.
- Parse the body with Zod. Invalid shape → `400 Bad Request`.
- Call Flutterwave's verify endpoint (`GET /v3/transactions/:id/verify`) using `FLW_SECRET_KEY`. **Do not trust the webhook body's status alone** — verify server-to-server.
- Within a Prisma transaction:
  1. Look up the Order by `transaction_reference`.
  2. If Order is already `paid`, return `200` and do nothing (idempotent replay handling).
  3. Re-check that the verified amount matches `Order.amount` and the currency matches. If not → mark Order as `failed`, log a security event, return `200` (don't leak details to the caller).
  4. Update Order to `paid`, write a Payment row, return `200`.
- Send the seller email **after** the transaction commits, not inside it.

See `skills/flutterwave-integration/SKILL.md` for the full procedure.

### 6.3 Idempotency

- `Order.transaction_reference` is `@unique` in Prisma. A duplicate insert throws — catch and return the existing order.
- The `pending → paid` transition uses a `where` clause: `{ transaction_reference, status: 'pending' }`. If that matches zero rows, the order is already settled — no-op.

---

## 7. HTTP Security Headers

Configure in `next.config.js` (or `middleware.ts`):

- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY` (the checkout page must not be iframable)
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy`: at minimum `default-src 'self'`, allow Flutterwave's checkout domain for redirects, allow the image CDN for product images. No `unsafe-inline` scripts.

Webhook endpoints skip CSP (they're server-to-server) but not HSTS.

---

## 8. CSRF

- NextAuth handles CSRF for auth flows.
- All mutation API routes accept `application/json` and require the session cookie. Because `SameSite=Lax` is set, classical CSRF is mitigated. For extra protection on sensitive mutations, require an `Origin` header match.
- Webhooks are not subject to CSRF (no cookie, no origin) — they use HMAC-style `verif-hash` verification instead.

---

## 9. Rate Limiting

At minimum in v1:
- Login attempts: 5 per email per 15 min.
- Signup: 3 per IP per hour.
- Checkout init: 20 per IP per minute.
- Webhook endpoint: unbounded (Flutterwave controls this side), but log and alert on abnormal volume.

Implement with an in-memory limiter for dev and a Vercel KV / Upstash-backed limiter in prod.

---

## 10. Logging & Monitoring

- **What to log:** request path, status code, user id (if authenticated), order id / transaction reference, latency.
- **What not to log:** passwords, password hashes, full webhook bodies, full API responses from Flutterwave, card data (we never see it), buyer emails in plain text beyond the minimum needed.
- **Payment events** (pending → paid → failed) emit structured log entries tagged `payment` with the transaction reference. These are the audit trail.
- Errors in the webhook handler must page someone — a silent webhook failure means lost money.

---

## 11. Data Protection

- Passwords: bcrypt hashed, never reversible.
- Buyer email (if collected): stored for order confirmation only; treat as PII.
- Backups: daily, encrypted at rest. Tested restore quarterly.
- Right to deletion: a seller can delete their account; we soft-delete products and retain order records for legal/tax purposes (note this in the privacy policy).

---

## 12. Dependencies

- Run `npm audit` on every PR. High-severity issues block merge.
- Use Dependabot or Renovate to keep dependencies current.
- New dependencies need a reason. Don't add a 300KB library to do what 20 lines of code can.

---

## 13. What to Do If Something Goes Wrong

1. **Suspected key leak:** rotate immediately (Flutterwave dashboard + Vercel env + redeploy), revoke sessions (`NEXTAUTH_SECRET` rotation forces this), audit recent orders.
2. **Suspected payment bug:** put the webhook handler behind a feature flag that forces `pending`, investigate, deploy fix, reconcile manually against Flutterwave dashboard.
3. **Suspected data breach:** disclose per local regulations, contact affected users, write a post-mortem.
