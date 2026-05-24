# SellSnap Payment Workflow — Security Audit

**Date:** 2026-05-12
**Scope:** End-to-end payment flow — from buyer clicking "Pay Now" to webhook settlement and seller notification.

---

## Files Audited

| File | Role |
|---|---|
| [PayNowButton.tsx](file:///c:/Users/olaco/Desktop/sellsnap2/components/checkout/PayNowButton.tsx) | Client — initiates checkout |
| [checkout validation](file:///c:/Users/olaco/Desktop/sellsnap2/lib/validation/checkout.ts) | Zod schema for `/api/checkout` |
| [checkout route](file:///c:/Users/olaco/Desktop/sellsnap2/app/api/checkout/route.ts) | API — creates checkout session |
| [checkout.ts](file:///c:/Users/olaco/Desktop/sellsnap2/lib/checkout.ts) | Business logic — order + Flutterwave initiation |
| [flutterwave/client.ts](file:///c:/Users/olaco/Desktop/sellsnap2/lib/flutterwave/client.ts) | Flutterwave API wrapper |
| [flutterwave/types.ts](file:///c:/Users/olaco/Desktop/sellsnap2/lib/flutterwave/types.ts) | Type definitions |
| [verify-webhook.ts](file:///c:/Users/olaco/Desktop/sellsnap2/lib/flutterwave/verify-webhook.ts) | Constant-time signature comparison |
| [webhook route](file:///c:/Users/olaco/Desktop/sellsnap2/app/api/webhooks/flutterwave/route.ts) | Webhook handler |
| [webhook validation](file:///c:/Users/olaco/Desktop/sellsnap2/lib/validation/webhook.ts) | Zod schema for webhook body |
| [orders.ts](file:///c:/Users/olaco/Desktop/sellsnap2/lib/orders.ts) | Order CRUD + settlement |
| [confirm page](file:///c:/Users/olaco/Desktop/sellsnap2/app/p/%5Bslug%5D/confirm/page.tsx) | Post-payment redirect page |
| [CheckoutStatusPoll.tsx](file:///c:/Users/olaco/Desktop/sellsnap2/components/checkout/CheckoutStatusPoll.tsx) | Client polling for order status |
| [order by-reference route](file:///c:/Users/olaco/Desktop/sellsnap2/app/api/orders/by-reference/%5BtxRef%5D/route.ts) | Public order status lookup |
| [env.ts](file:///c:/Users/olaco/Desktop/sellsnap2/lib/env.ts) | Zod-validated environment config |
| [rate-limit.ts](file:///c:/Users/olaco/Desktop/sellsnap2/lib/rate-limit.ts) | In-memory rate limiter |
| [email.ts](file:///c:/Users/olaco/Desktop/sellsnap2/lib/email.ts) | Seller notification emails |
| [payment-log.ts](file:///c:/Users/olaco/Desktop/sellsnap2/lib/payment-log.ts) | Payment event audit trail |
| [schema.prisma](file:///c:/Users/olaco/Desktop/sellsnap2/prisma/schema.prisma) | Database schema |
| [.env](file:///c:/Users/olaco/Desktop/sellsnap2/.env) | Environment variables |

---

## Overall Rating

### 🟢 7.5 / 10 — Good, with addressable gaps

The payment workflow gets the critical things right — server-side price enforcement, webhook signature verification with constant-time comparison, server-to-server transaction verification, idempotent settlement, and atomic database updates. These are the invariants that prevent money loss, and they're solid.

However, there are several medium-severity gaps (no rate limiting on checkout, unauthenticated order status endpoint, missing `OrderStatus` enum) and a few low-severity issues that should be addressed before going to production.

---

## ✅ What's Done Right

### 1. Server-Side Price Enforcement
The `PayNowButton` sends only `{ productId, buyerEmail }` — **never an amount**. The checkout route reads `product.price` from the database. This is the single most important security property in any payment system.

> **Files:** [PayNowButton.tsx:30](file:///c:/Users/olaco/Desktop/sellsnap2/components/checkout/PayNowButton.tsx#L30), [checkout.ts:33](file:///c:/Users/olaco/Desktop/sellsnap2/lib/checkout.ts#L33)

### 2. Webhook Signature Verification (Constant-Time)
The `safeEqual()` function uses `node:crypto.timingSafeEqual` and handles the length-mismatch case correctly (compares against `Buffer.alloc` to prevent timing leaks on short-circuit).

> **File:** [verify-webhook.ts](file:///c:/Users/olaco/Desktop/sellsnap2/lib/flutterwave/verify-webhook.ts)

### 3. Server-to-Server Transaction Verification
The webhook handler doesn't trust the webhook body's `data.status` alone — it calls `verifyTransaction(data.id)` to get the authoritative status from Flutterwave's API. This prevents a crafted webhook body from marking a fake order as paid.

> **File:** [webhook route:63](file:///c:/Users/olaco/Desktop/sellsnap2/app/api/webhooks/flutterwave/route.ts#L63)

### 4. Idempotent Settlement
`markOrderPaid()` uses `updateMany` with a `status: "pending"` filter. If the order is already `paid`, the update count is 0 and no duplicate `Payment` row is created. This is safe against webhook replays.

> **File:** [orders.ts:28-35](file:///c:/Users/olaco/Desktop/sellsnap2/lib/orders.ts#L28-L35)

### 5. Atomic Transaction for Order + Payment
The `pending → paid` transition and `Payment` creation are wrapped in `prisma.$transaction()` (callback form). No partial writes.

> **File:** [orders.ts:28-53](file:///c:/Users/olaco/Desktop/sellsnap2/lib/orders.ts#L28-L53)

### 6. Amount Verification in Kobo Space
Both the webhook handler and confirm page compare `Math.round(verified.data.amount * 100)` against `order.amount`. This avoids float drift when comparing major-unit API responses to kobo-stored amounts.

> **Files:** [webhook route:65](file:///c:/Users/olaco/Desktop/sellsnap2/app/api/webhooks/flutterwave/route.ts#L65), [confirm page:71](file:///c:/Users/olaco/Desktop/sellsnap2/app/p/%5Bslug%5D/confirm/page.tsx#L71)

### 7. Secrets Not Exposed to Client
`FLW_SECRET_KEY` and `FLW_SECRET_HASH` are only used in server-side code (`lib/flutterwave/client.ts` and `app/api/webhooks/`). No `NEXT_PUBLIC_` prefix found. ✅

### 8. Email Sent Outside Transaction
`sendOrderPaidEmail()` is called after the database transaction commits, wrapped in try/catch. This keeps the webhook fast and avoids holding DB locks during SMTP I/O.

> **File:** [webhook route:111-128](file:///c:/Users/olaco/Desktop/sellsnap2/app/api/webhooks/flutterwave/route.ts#L111-L128)

### 9. Environment Validation at Boot
`lib/env.ts` uses Zod to validate all required env vars at module load. Missing or malformed env crashes at boot, not at first request.

### 10. Payment Audit Trail
`logPaymentEvent()` records every state transition (`checkout.initiated`, `webhook.received`, `verification.passed`, `order.paid`, etc.) to a `PaymentLog` table with timestamps. This is excellent for debugging and reconciliation.

---

## 🔴 Vulnerabilities Found

### CRITICAL — None found

---

### HIGH Severity

#### H1. No Rate Limiting on `/api/checkout`

> [!WARNING]
> The checkout endpoint has **no rate limiting**. An attacker can spam POST requests to create thousands of pending orders, flooding the database and potentially hitting Flutterwave's API rate limits.

**Where:** [checkout route](file:///c:/Users/olaco/Desktop/sellsnap2/app/api/checkout/route.ts) — no `rateLimit()` call.
**Contrast:** Auth routes (`signup`, `forgot-password`, `reset-password`) all use `rateLimit()` correctly.

**Impact:** Database flooding with orphaned `pending` orders, Flutterwave API abuse, potential cost implications.

**Fix:**
```typescript
// In app/api/checkout/route.ts
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

// Add to RATE_LIMITS in lib/rate-limit.ts:
checkout: { key: "checkout", max: 10, windowMs: 60_000 },

// At the top of POST handler:
const limited = rateLimit(request, RATE_LIMITS.checkout);
if (limited) return limited;
```

---

#### H2. Unauthenticated Order Status Endpoint — Information Disclosure

> [!WARNING]
> `GET /api/orders/by-reference/[txRef]` is **completely unauthenticated** and returns order `id`, `status`, and `amount`. Anyone who guesses or intercepts a `tx_ref` can poll order status and learn payment amounts.

**Where:** [by-reference route](file:///c:/Users/olaco/Desktop/sellsnap2/app/api/orders/by-reference/%5BtxRef%5D/route.ts) — no auth check.

**Impact:** Information disclosure. While `tx_ref` values use CUID2 (hard to guess), they are visible in Flutterwave redirect URLs and browser history. A buyer's session URL leaks the `tx_ref`.

**Mitigations (pick one or combine):**
1. **Rate-limit** this endpoint aggressively (e.g., 20 req/min per IP).
2. **Limit response fields** — return only `{ status }`, not `id` or `amount`.
3. **Add a short-lived token** — generate a poll token at checkout, require it as a query param.

---

### MEDIUM Severity

#### M1. `Order.status` Is a Free-Form String, Not an Enum

> [!IMPORTANT]
> The PRD specifies `OrderStatus` as an enum (`pending | paid | failed`), but `schema.prisma` declares `status` as `String @default("pending")`. There is **no database-level constraint** preventing invalid status values like `"paid "` (trailing space), `"PAID"`, or `"refunded"`.

**Where:** [schema.prisma:42](file:///c:/Users/olaco/Desktop/sellsnap2/prisma/schema.prisma#L42)

**Impact:** A bug in application code could write an invalid status, silently corrupting order state. The `updateMany` filter `status: "pending"` wouldn't catch `"Pending"` or `" pending"`.

**Fix:**
```prisma
enum OrderStatus {
  pending
  paid
  failed
}

model Order {
  status OrderStatus @default(pending)
}
```

---

#### M2. Webhook Uses `process.env.FLW_SECRET_HASH` Directly Instead of `env` Module

> [!IMPORTANT]
> The webhook handler reads `process.env.FLW_SECRET_HASH` on line 15 instead of using the validated `env` import from `lib/env.ts`. This bypasses Zod validation and could silently be `undefined` if the env var is missing.

**Where:** [webhook route:15](file:///c:/Users/olaco/Desktop/sellsnap2/app/api/webhooks/flutterwave/route.ts#L15)

**Current code:**
```typescript
const secretHash = process.env.FLW_SECRET_HASH;
```

**Fix:**
```typescript
import { env } from "@/lib/env";
// ...
const secretHash = env.FLW_SECRET_HASH;
```

This ensures the hash is validated at boot and a missing value crashes immediately rather than silently accepting all webhooks (since `!secretHash` currently returns 401, this is safe but inconsistent).

---

#### M3. Confirm Page Verifies with User-Supplied `transaction_id` — Potential Abuse Vector

> [!IMPORTANT]
> The confirm page at `/p/[slug]/confirm` takes `transaction_id` from query params and passes it to `verifyTransaction(Number(transaction_id))`. A buyer could supply a **different valid transaction ID** (from another order they made) to trick the confirm page into marking a different order as paid.

**Where:** [confirm page:67](file:///c:/Users/olaco/Desktop/sellsnap2/app/p/%5Bslug%5D/confirm/page.tsx#L67)

**Why it's partially mitigated:** The amount and currency checks at line 71 would catch most mismatches. But if two products have the **same price**, a buyer could use one successful transaction to verify a different order.

**Fix:** After verification, also check `verification.data.tx_ref === tx_ref`:
```typescript
if (
  verification.data.status === "successful" &&
  verification.data.tx_ref === tx_ref &&        // ← ADD THIS
  Math.round(verification.data.amount * 100) >= order.amount &&
  verification.data.currency === "NGN"
)
```

---

#### M4. No Stale Order Cleanup

Pending orders created when `initiatePayment` succeeds but the buyer abandons checkout will pile up indefinitely. There's no mechanism to expire or clean them up.

**Impact:** Database bloat, inaccurate dashboard stats (total orders includes abandoned checkouts).

**Recommendation:** Add a periodic cleanup job or a `expiresAt` column on `Order` that marks stale pending orders as `expired` after 24 hours.

---

### LOW Severity

#### L1. Checkout Validation Doesn't Use `.strict()` — Extra Fields Accepted

**Where:** [checkout validation](file:///c:/Users/olaco/Desktop/sellsnap2/lib/validation/checkout.ts)

The `checkoutSchema` uses `z.object()` without `.strict()`. Extra fields in the request body (e.g., `amount`, `price`) are silently stripped by Zod, so they can't affect behavior — but using `.strict()` is defense-in-depth:

```typescript
export const checkoutSchema = z.object({
  productId: z.string().min(1),
  buyerEmail: z.string().email().optional(),
}).strict();
```

---

#### L2. `flw_ref` Fallback to Empty String

**Where:** [webhook route:100](file:///c:/Users/olaco/Desktop/sellsnap2/app/api/webhooks/flutterwave/route.ts#L100)

```typescript
verification.data.flw_ref ?? ""
```

If `flw_ref` is missing, the `Payment.gatewayReference` is set to `""`. This makes reconciliation with Flutterwave harder. Consider logging a warning when `flw_ref` is absent.

---

#### L3. `.env` File Contains Real-Looking Test Keys

**Where:** [.env](file:///c:/Users/olaco/Desktop/sellsnap2/.env)

The `.env` file contains what appear to be actual Flutterwave test keys (not just placeholders). While test keys can't move real money, they should still be treated as credentials. Ensure `.env` is in `.gitignore`.

---

#### L4. `FLW_SECRET_HASH` Is Weak

**Where:** [.env:12](file:///c:/Users/olaco/Desktop/sellsnap2/.env#L12)

```
FLW_SECRET_HASH="my_secret_hash_2026"
```

This is only 20 characters of low-entropy text. The skill recommends "at least 32 random characters". For production, generate a proper secret:
```bash
openssl rand -base64 48
```

---

#### L5. Email HTML Template Has Potential XSS via `sellerName` / `productName`

**Where:** [email.ts:34-38](file:///c:/Users/olaco/Desktop/sellsnap2/lib/email.ts#L34-L38)

```typescript
html: `<p>Hi ${sellerName},</p>`
```

If `sellerName` or `productName` contains HTML (e.g., `<script>`), it gets injected into the email body. Most email clients strip scripts, but it's still best practice to escape HTML entities.

---

#### L6. `verifyTransaction` Passes `transactionId` Directly into URL Path

**Where:** [flutterwave/client.ts:60](file:///c:/Users/olaco/Desktop/sellsnap2/lib/flutterwave/client.ts#L60)

```typescript
`/v3/transactions/${transactionId}/verify`
```

The `transactionId` is typed as `number`, so injection is not possible. ✅ But if the type ever changes to `string`, this would be a path traversal risk. The current implementation is safe.

---

## 📊 Security Scorecard

| Category | Score | Notes |
|---|:---:|---|
| **Price Integrity** | 10/10 | Server-side only, never from client |
| **Webhook Authentication** | 9/10 | Constant-time compare, but uses `process.env` directly (M2) |
| **Transaction Verification** | 8/10 | Server-to-server verify, but confirm page doesn't cross-check `tx_ref` (M3) |
| **Idempotency** | 10/10 | `updateMany` with status filter, `@unique` on `transactionReference` |
| **Secret Management** | 8/10 | No client exposure, but weak dev hash (L4), env inconsistency (M2) |
| **Rate Limiting** | 4/10 | Missing on checkout (H1) and order status (H2) |
| **Data Integrity** | 7/10 | No enum on `Order.status` (M1), no stale order cleanup (M4) |
| **Input Validation** | 8/10 | Zod on all inputs, but no `.strict()` (L1) |
| **Audit Trail** | 9/10 | `PaymentLog` captures full lifecycle |
| **Error Handling** | 9/10 | Non-200 on verification failure triggers FLW retry; email errors caught |

---

## 🎯 Priority Fix Order

1. **H1** — Add rate limiting to `/api/checkout` *(15 min fix)*
2. **H2** — Restrict `/api/orders/by-reference/[txRef]` response + rate limit *(20 min fix)*
3. **M3** — Add `tx_ref` cross-check on confirm page verification *(5 min fix)*
4. **M2** — Use `env.FLW_SECRET_HASH` instead of `process.env` *(2 min fix)*
5. **M1** — Add `OrderStatus` enum to Prisma schema *(migration required)*
6. **M4** — Plan stale order cleanup strategy *(design decision)*
7. **L1–L6** — Low-severity hardening *(batch in a hardening sprint)*

---

## Summary

The SellSnap payment workflow is **architecturally sound**. The critical money-safety invariants — server-side pricing, webhook signature verification, server-to-server verification, and idempotent settlement — are all correctly implemented. The two high-severity findings (missing checkout rate limit and unauthenticated order status endpoint) are straightforward fixes that don't require architectural changes. The medium-severity items (missing enum, `process.env` bypass, `tx_ref` cross-check) are important for production hardening but don't represent exploitable attack vectors in the current state.
