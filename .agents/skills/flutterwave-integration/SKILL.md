---
name: flutterwave-integration
description: Use this skill any time you are working on the SellSnap payment path with Flutterwave — initiating a transaction at /api/checkout, handling the redirect back from Flutterwave, verifying a transaction reference, building or fixing the webhook handler, or debugging a payment that didn't land in an Order. Triggers include "checkout", "pay now", "flutterwave", "webhook", "charge.completed", "verif-hash", "FLW_SECRET_KEY", "/v3/payments", "tx_ref", "/api/checkout", and "/api/webhooks/flutterwave". Do NOT use this skill for non-payment work or for any gateway other than Flutterwave.
---

# Flutterwave Integration Skill — SellSnap

The authoritative procedure for wiring Flutterwave into SellSnap. Read this end-to-end before touching any payment code. If this conflicts with `.agents/rules/security.md`, security wins.

This skill maps to PRD §4.4 (Payment Processing) and §4.3 (Link-Based Checkout). It assumes the architectural decisions in `AGENTS.md` and the locked-in form pattern from `skills/component-builder/SKILL.md` (Server Actions for forms; the `PayNowButton` is a client component that POSTs to `/api/checkout` and does a full-page redirect).

---

## 1. Why v3 Standard, Not v4 (Important — Read First)

Flutterwave currently offers two API versions:

- **v3 (stable, GA, fully supported).** Has a "Standard" flow: you POST to `/v3/payments` from your server, Flutterwave returns a `data.link` to a Flutterwave-hosted checkout page, you redirect the buyer there, and Flutterwave redirects them back to your `redirect_url` after payment.
- **v4 (public beta).** Removed the hosted page. You manage `customer` and `payment_method` entities yourself, build your own card forms (which puts you in PCI scope), use OAuth 2.0 with 10-minute access tokens, and authorize charges with `next_action` flows. Per Flutterwave's own docs as of late 2025: *"v4 is still in public beta… No immediate plans to deprecate v3."*

**SellSnap uses v3 Standard.** The PRD's whole premise is a frictionless, link-based flow where the seller never thinks about checkout UX and the buyer never enters card details on a SellSnap page. v3 Standard is built for exactly that. v4 would force us to build and certify our own checkout — that's a different product.

If/when Flutterwave announces v3 deprecation, plan a migration. Until then, do not silently switch to v4 endpoints.

**Throughout this skill, "Flutterwave" means Flutterwave v3 Standard.** All endpoint paths begin with `/v3/`.

---

## 2. How Flutterwave v3 Works (Mental Model)

The v3 Standard flow has three server-side touch points SellSnap must implement:

1. **Initiate** — `POST https://api.flutterwave.com/v3/payments`. You send a unique `tx_ref`, the amount, the currency, customer info, and a `redirect_url`. Flutterwave returns a hosted checkout `link`. You redirect the buyer there.
2. **Verify** — `GET https://api.flutterwave.com/v3/transactions/:id/verify`. After the webhook fires (or the buyer is redirected back), you call this with the Flutterwave-provided transaction `id` and trust only what it returns. Never trust the redirect query params for state changes.
3. **Webhook** — Flutterwave POSTs `charge.completed` events to your endpoint, with the `verif-hash` header set to the static secret hash you configured in their dashboard. The webhook is the source of truth for asynchronous channels (bank transfer, USSD, mobile money) that may settle long after the buyer has closed the tab.

**Key invariants:**
- All Flutterwave API calls happen from the server. The secret key never reaches the browser.
- Amounts are sent in **major units** for Flutterwave (`7500` for ₦7,500), but SellSnap stores prices in **kobo** (`750000`). Convert at the API boundary — see §9.
- Responses wrap data in `{ status: "success" | "error", message: string, data: {...} }`. The top-level `status` says the *API call* succeeded; the *transaction* status lives inside `data.status` and uses values like `"successful"` (note the spelling — this differs from v4's `"succeeded"`).
- Webhook signature uses a **static-string compare** in v3 (not HMAC). Compare the `verif-hash` header byte-for-byte against `FLW_SECRET_HASH`. (v4 uses HMAC-SHA256 with the `flutterwave-signature` header — different, do not mix.)
- Webhooks must return `200` within 60 seconds. With retries enabled in the dashboard, Flutterwave retries 3 times at 30-minute intervals on non-200 responses.

---

## 3. Environment Variables

Set in `.env.local` (dev) and Vercel project settings (prod):

```
FLW_PUBLIC_KEY=FLWPUBK_TEST-xxxxxxxx-X       # public key — server-only in our usage
FLW_SECRET_KEY=FLWSECK_TEST-xxxxxxxx-X       # NEVER ship to the client
FLW_SECRET_HASH=a-long-random-string         # set the same value in the FLW dashboard webhook config
FLW_BASE_URL=https://api.flutterwave.com
```

Notes:
- Test keys are prefixed `FLWPUBK_TEST` / `FLWSECK_TEST`; live keys are `FLWPUBK_LIVE` / `FLWSECK_LIVE`. Never run live keys against staging.
- `FLW_SECRET_HASH` is **user-defined**. Generate a long random string (at least 32 random characters), put it in `.env.local`, and paste the *same value* into the Flutterwave dashboard at **Settings → Webhooks → Secret Hash**. If the two don't match, every webhook will be rejected as 401.
- **Never** prefix any of these with `NEXT_PUBLIC_`.
- Test and live can use different secret hashes — set both per environment.
- **FLW_ENCRYPTION_KEY** is reserved for v4 direct-charge if we ever add it. v3 Standard doesn't use it — no need to set it.

---

## 4. The API Client (`lib/flutterwave/client.ts`)

A thin typed wrapper. It does two things:

1. `initiatePayment(input)` → calls `POST /v3/payments`, returns the hosted checkout link.
2. `verifyTransaction(transactionId)` → calls `GET /v3/transactions/:id/verify`, returns the normalized transaction details.

```ts
// lib/flutterwave/client.ts
import { env } from "@/lib/env";
import type {
  InitiatePaymentInput,
  InitiatePaymentResponse,
  VerifyTransactionResponse,
} from "./types";

const BASE = env.FLW_BASE_URL;

async function flwFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.FLW_SECRET_KEY}`,
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000), // 10s timeout — protects 60s webhook budget
  });

  const body = (await res.json()) as { status: "success" | "error"; message: string; data: unknown };
  if (!res.ok || body.status !== "success") {
    throw new Error(`Flutterwave ${path} failed: ${res.status} ${body.message ?? ""}`);
  }
  return body as T;
}

export async function initiatePayment(
  input: InitiatePaymentInput,
): Promise<InitiatePaymentResponse> {
  return flwFetch<InitiatePaymentResponse>("/v3/payments", {
    method: "POST",
    body: JSON.stringify({
      tx_ref: input.txRef,
      amount: input.amount,                // major units (e.g. 7500 for ₦7,500)
      currency: input.currency,            // "NGN"
      redirect_url: input.redirectUrl,
      customer: input.customer,            // { email, name, phonenumber? }
      customizations: input.customizations, // { title, description?, logo? }
      meta: input.meta,
      payment_options: input.paymentOptions ?? "card,banktransfer,ussd",
    }),
  });
}

export async function verifyTransaction(
  transactionId: number,
): Promise<VerifyTransactionResponse> {
  return flwFetch<VerifyTransactionResponse>(
    `/v3/transactions/${transactionId}/verify`,
  );
}
```

Types (`lib/flutterwave/types.ts`):

```ts
export type InitiatePaymentInput = {
  txRef: string;
  amount: number;                   // major units of currency
  currency: "NGN";
  redirectUrl: string;
  customer: {
    email: string;
    name?: string;
    phonenumber?: string;
  };
  customizations?: {
    title?: string;
    description?: string;
    logo?: string;
  };
  meta?: Record<string, unknown>;
  paymentOptions?: string;          // comma-separated, e.g. "card,banktransfer,ussd"
};

export type InitiatePaymentResponse = {
  status: "success";
  message: string;
  data: {
    link: string;                   // the hosted checkout URL
  };
};

export type VerifyTransactionResponse = {
  status: "success";
  message: string;
  data: {
    id: number;
    tx_ref: string;
    flw_ref: string;
    amount: number;                 // major units
    currency: string;
    charged_amount: number;
    status: "successful" | "failed" | "pending";
    payment_type: string;
    created_at: string;
    customer: {
      id: number;
      email: string;
      name: string;
      phone_number: string | null;
    };
    // ...many more fields; add as needed
  };
};
```

---

## 5. Initiating a Payment

**Endpoint:** `POST /api/checkout`
**Request body (client sends):** `{ productId: string, buyerEmail?: string }` — **nothing else**. No amount. No product name.

This matches the contract `PayNowButton` already implements (see `skills/component-builder/SKILL.md` §8.1).

Procedure:

1. Validate body with Zod. Reject extra fields.
2. Look up the product in PostgreSQL. 404 if missing or soft-deleted.
3. Generate a unique `txRef` with a stable prefix: `ss_<cuid>`. This becomes `Order.transactionReference` (`@unique` in Prisma).
4. Flutterwave requires a customer email on `/v3/payments`. If the buyer didn't supply one, use a synthetic placeholder — but prefer collecting it on the product page (see `BuyerEmailField` in the component catalog), it improves dispute resolution.
5. In a single Prisma write, create the Order with `status: 'pending'` and `amount` copied from the product (in kobo).
6. Call `initiatePayment` with the **major-unit** amount (kobo ÷ 100) and currency `"NGN"`.
7. Return `{ checkoutUrl: response.data.link }` to the client.
8. Client does `window.location.href = checkoutUrl` (full-page redirect — works inside WhatsApp's in-app browser, where popups don't).

```ts
// lib/checkout.ts
import { createId } from "@paralleldrive/cuid2";

import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { initiatePayment } from "@/lib/flutterwave/client";
import { koboToMajor } from "@/lib/utils/format-currency";
import { NotFoundError } from "@/lib/utils/errors";

export async function createCheckoutSession(
  productId: string,
  buyerEmail?: string,
) {
  const product = await prisma.product.findFirst({
    where: { id: productId },
    include: { user: true },
  });
  if (!product) throw new NotFoundError("product");

  const txRef = `ss_${createId()}`;
  const email = buyerEmail ?? `buyer-${txRef}@sellsnap.dev`;

  const order = await prisma.order.create({
    data: {
      productId: product.id,
      amount: product.price,
      status: "pending",
      transactionReference: txRef,
      buyerEmail: buyerEmail ?? null,
    },
  });

  const flw = await initiatePayment({
    txRef,
    amount: koboToMajor(product.price),
    currency: "NGN",
    redirectUrl: `${env.APP_URL}/p/${product.uniqueSlug}/confirm`,
    customer: {
      email,
      name: product.user.businessName,
    },
    customizations: {
      title: product.user.businessName,
      description: product.name,
    },
    meta: {
      orderId: order.id,
      productId: product.id,
      sellerId: product.userId,
    },
  });

  return {
    checkoutUrl: flw.data.link,
    orderId: order.id,
  };
}
```

**The amount never comes from the client. Ever.** This is enforced both by the API contract (the route only accepts `productId`) and by `lib/checkout.ts` reading `product.price` from the DB.

---

## 6. Handling the Redirect (UX only)

After payment, Flutterwave redirects to the `redirect_url` with query params: `?status=<successful|cancelled|failed>&tx_ref=<your-ref>&transaction_id=<flw-id>`.

At `/p/[uniqueSlug]/confirm`:

- **Do not trust the query params for state changes.** They can be tampered with, and the buyer may never arrive here (slow network, closed tab, in-app browser quirks, async payment methods).
- Look up the Order by `tx_ref`. Render its current status using the `PaymentResult` component (see component-builder catalog):
  - `paid` → "Payment confirmed. The seller has been notified."
  - `pending` → "We're confirming your payment…" — `CheckoutStatusPoll` polls `GET /api/orders/by-reference/:txRef` every 2s, max 30s.
  - `failed` → "Payment didn't go through. You can try again."
- The real status transition happens in the webhook handler (see §7). The confirm page is purely reflective.

**Optional belt-and-braces:** on first load of the confirm page for a `pending` order with a `transaction_id` in the query, call `verifyTransaction(transactionId)` server-side once and update the order if the verified status is `successful`. This shortcuts the webhook for buyers who sit on the confirm page. Keep the webhook as the authoritative path — don't remove it.

---

## 7. Verifying and Handling the Webhook

**This is the only place we trust payment state.** The webhook handler below is the complete reference implementation — copy it into `app/api/webhooks/flutterwave/route.ts`.

### 7.1 Signature verification (v3-specific)

v3 webhooks include a `verif-hash` header containing the **literal value** of the secret hash you configured in the Flutterwave dashboard. Verification is a constant-time string comparison against `FLW_SECRET_HASH`.

```ts
import { timingSafeEqual } from "node:crypto";

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) {
    timingSafeEqual(ab, Buffer.alloc(ab.length));
    return false;
  }
  return timingSafeEqual(ab, bb);
}
```

This is **simpler and weaker than HMAC-based schemes** (Paystack, Stripe, v4 Flutterwave all use HMAC). The v3 secret hash is essentially a shared password sent in the header. Treat it as a credential — rotate periodically, never commit, never log.

⚠️ **Edge Runtime:** `node:crypto` requires `export const runtime = "nodejs"` in the route file. See architecture.md §6.

### 7.2 Webhook events SellSnap handles

| Event              | `data.status`   | Action                                                         |
| ------------------ | --------------- | -------------------------------------------------------------- |
| `charge.completed` | `successful`    | Verify server-to-server, then mark Order `paid`, email seller. |
| `charge.completed` | `failed`        | Mark Order `failed` (only if still `pending`).                 |
| `charge.completed` | `pending`       | 200 no-op — async payment (bank transfer, USSD). Await follow-up `charge.completed` with `successful`. |

Ignore other events (transfers, refunds) in v1. Still return `200` for them so Flutterwave doesn't retry.

### 7.3 Handler procedure

1. Read the `verif-hash` request header. Compare in constant time against `process.env.FLW_SECRET_HASH`. Mismatch → `401`.
2. Parse body as JSON. Validate shape with Zod:

```ts
import { z } from "zod";

const flutterwaveWebhookSchema = z.object({
  event: z.literal("charge.completed"),
  data: z.object({
    id: z.number(),
    tx_ref: z.string(),
    flw_ref: z.string().optional(),
    amount: z.number(),
    currency: z.string(),
    status: z.enum(["successful", "failed", "pending"]),
    payment_type: z.string(),
    created_at: z.string(),
    customer: z.object({
      email: z.string().email(),
      name: z.string().optional(),
    }),
    meta: z.record(z.unknown()).optional(),
  }),
});

type FlutterwaveWebhook = z.infer<typeof flutterwaveWebhookSchema>;
```

If parsing fails, log and return `200` (so Flutterwave stops retrying — we have nothing to do).

Zod schemas follow code-style.md §8 — they live in `lib/validation/` (or `lib/validation.ts`, `lib/validations.ts` — pick one pattern).
3. If `event` isn't `charge.completed` → `200`, no-op.
4. Look up the Order by `data.tx_ref`. If unknown → log + `200`.
5. If `data.status === "failed"` → mark Order `failed` (only if still `pending`), `200`.
6. If `data.status === "successful"`:
   - If Order is already `paid` → idempotent replay, `200` no-op. (Check before calling verifyTransaction — saves an RTT.)
   - Call `verifyTransaction(data.id)` — **server-to-server check**. Do not trust the webhook body alone.
   - If the `verifyTransaction` call fails (network error, rate limit, 5xx from Flutterwave), return **non-200** (e.g., `500`) so Flutterwave retries later. Do not mark the order as paid on a failed verification call.
   - Confirm `verified.data.status === "successful"` AND `verified.data.currency === order.currency`.
   - Compare amount in kobo space to avoid float drift: `Math.round(verified.data.amount * 100) === order.amount`. (SellSnap v1 prices are whole-naira integers, so this is reliable.)
   - Optionally validate `meta?.orderId === order.id` as defense in depth (reject if mismatched).
   - The full update + Payment write is atomic — wrapped in `prisma.$transaction()` (see architecture.md §6 for callback form):
     ```ts
     await prisma.$transaction(async (tx) => {
       await tx.order.updateMany({ where: { transactionReference, status: 'pending' }, data: { status: 'paid' } });
       await tx.payment.create({ data: { orderId: order.id, gatewayReference: String(verified.data.id), status: 'successful', paidAt: new Date(verified.data.created_at) } });
     });
     ```
7. **After commit**, send the seller email. Don't send inside the transaction — keeps webhook fast and avoids holding DB locks during SMTP I/O.
8. Return `200`.

Always return `200` for webhooks you've accepted — even replays — so Flutterwave doesn't keep retrying for hours.

### 7.4 The 60-second budget

Flutterwave times out webhooks after 60 seconds. SellSnap's handler is fast (one DB lookup, one HTTP call to verify, one DB transaction, one email enqueue) so the budget is plenty. But: **do not block on email delivery**. Wrap `sendOrderPaidEmail` in try/catch and never let it propagate — the order is already paid by the time we send.

---

## 8. Webhook URL Setup (operational, not code)

1. Log into the Flutterwave dashboard (test mode first, then live).
2. Go to **Settings → Webhooks**.
3. Set the URL to `https://<yourdomain>/api/webhooks/flutterwave`.
4. Set the **Secret Hash** to the same value as `FLW_SECRET_HASH` in your env.
5. **Enable retries.** Without retries, a single transient failure on our side means a lost order notification. With retries, Flutterwave retries 3 times at 30-minute intervals.
6. Save. Test with a sandbox transaction.

---

## 9. Amounts: Kobo Storage, Major-Unit Wire

This is the most common source of bugs. Get it right once and document it.

- **Storage (DB):** integer kobo. `Product.price` and `Order.amount` are `Int`. ₦100.00 = `10000`.
- **Display:** convert kobo to naira at the UI layer via `formatCurrency(kobo)` in `lib/utils/format-currency.ts`. Output: `"₦100.00"` or `"₦100"`.
- **Flutterwave wire format:** **major units**. Pass `7500` (number) for ₦7,500. So when calling `initiatePayment`, divide kobo by 100: `koboToMajor(product.price)`.
- **Verify response:** Flutterwave returns `data.amount` in **major units**. When comparing against the Order, convert to kobo space to avoid float drift: `Math.round(verified.data.amount * 100) === order.amount`.
- **Never use floats for money internally.** Kobo as `Int` everywhere. Conversion to major units at the API boundary only.

The `koboToMajor` helper:

```ts
// lib/utils/format-currency.ts
export function koboToMajor(kobo: number): number {
  return Math.round(kobo) / 100;
}
```

A unit test for this is non-negotiable. Write it.

---

## 10. Currencies

V1 supports `NGN` only. The check is enforced in two places:
1. `Product` schema has no currency column yet — defaulted to NGN at the application layer.
2. `lib/checkout.ts` always passes `currency: "NGN"` to Flutterwave.

If/when adding `GHS`, `KES`, `ZAR`, or `USD`:
- Confirm the currency is enabled on your Flutterwave account.
- Add a `currency` column to `Product` (default `NGN`).
- Pass the product's currency through `createCheckoutSession`.
- The webhook handler already compares currencies — no changes needed.

---

## 11. Testing

- **Local development:** use test keys (`FLWPUBK_TEST-...` / `FLWSECK_TEST-...`). Test cards are documented at `https://developer.flutterwave.com/docs/test-cards`. The canonical success card for NGN is `5531 8866 5214 2950`, CVV `564`, expiry `09/32`, PIN `3310`, OTP `12345`.
- **Webhook testing locally:** Flutterwave can't POST to `localhost`. Use `ngrok http 3000`, then set the dashboard webhook URL to the ngrok HTTPS URL for the test session. Switch back to your production URL afterward.
- **Idempotency test:** fire the same `charge.completed` payload twice. Second call must be a no-op (no second email, no second Payment row).
- **Amount-tampering test:** post a webhook where `data.amount` differs from the Order's kobo amount. Handler must mark Order `failed`, not `paid`, even though the webhook body claims `successful`. The server-to-server `verifyTransaction` call is what catches this.
- **Signature-tampering test:** post a webhook with `verif-hash: wrong`. Must return 401.
- **Async-channel test:** simulate a bank-transfer payment (test mode supports this). The buyer is redirected back with `status=pending`; the webhook arrives minutes later. Verify the Order transitions correctly when the webhook fires, not on the redirect.

---

## 12. Common Mistakes (Avoid)

- ❌ Trusting the webhook body's `data.status` without calling `verifyTransaction`.
- ❌ Sending major-unit amounts to the Flutterwave API but storing them in kobo without converting (or vice versa).
- ❌ Marking the Order `paid` on the redirect back from Flutterwave.
- ❌ Storing `FLW_SECRET_KEY` in a `NEXT_PUBLIC_` variable or calling `/v3/payments` from the browser.
- ❌ Computing HMAC-SHA256 for v3 webhook verification — that's v4. For v3, it's a static-string compare on `verif-hash`.
- ❌ Catching and silently swallowing webhook errors.
- ❌ Sending the seller email inside the Prisma transaction.
- ❌ Omitting the `@unique` constraint on `Order.transactionReference`.
- ❌ Returning a non-200 status for valid webhooks you're choosing to ignore — Flutterwave will retry.
- ❌ Using a `tx_ref` that isn't unique per integration. Reusing one is undefined behavior.
- ❌ Relying on the `redirect_url` to fire — buyers using bank transfer or USSD often never see it.

---

## 13. Debugging Checklist

When a payment "went through" but the Order isn't `paid`:

1. **Does the webhook endpoint show a log entry for this `tx_ref`?**
   - No → check Flutterwave dashboard → **Settings → Webhooks → Logs** for delivery attempts to your URL. Did Flutterwave try? What response did it get?
2. **401 on signature check?** The `FLW_SECRET_HASH` in your deployed env doesn't match the dashboard. Compare both, redeploy.
3. **Did `verifyTransaction` return `data.status === "successful"`?** If not, the payment didn't actually complete — could be abandoned or failed.
4. **Did amount match?** Check logs for `flutterwave.webhook.amount_mismatch`. The most common cause is a kobo/major-unit conversion bug — assert `Math.round(verified.data.amount * 100) === order.amount` (compare in kobo space).
5. **Was the Order already `paid`?** Then the webhook was a legitimate replay and the no-op is correct.
6. **Was the buyer paying via bank transfer / USSD?** These settle asynchronously — the webhook can arrive minutes to hours later. This is normal; reassure the buyer on the confirm page.

If the Order *is* `paid` but the seller email didn't arrive: the webhook committed before the email step failed. Check the SMTP provider logs; the `Payment` row proves the money is settled.

---

## 14. Security Cross-References

This skill enforces invariants documented in `.agents/rules/security.md`. The most critical:

- **Server-side price enforcement** (security.md §6.1): `/api/checkout` accepts only `productId`, never an amount.
- **Webhook signature verification** (security.md §6.2): every Flutterwave webhook compared against `FLW_SECRET_HASH` in constant time.
- **Idempotent settlement** (security.md §6.3): `Order.transactionReference` is `@unique`; the `pending → paid` transition uses `updateMany` with a status filter so concurrent or replayed webhooks no-op.
- **No secrets in client code** (security.md §2): `FLW_SECRET_KEY` and `FLW_SECRET_HASH` never appear in any file under `app/` outside `app/api/`.

If any of those invariants is unclear, stop and re-read the security rule before continuing.

---

## 15. Reference

- Flutterwave v3 docs: https://developer.flutterwave.com/v3.0/docs/quickstart
- Flutterwave v3 Standard flow: https://developer.flutterwave.com/v3.0/docs/flutterwave-standard-1
- Flutterwave v3 webhooks: https://developer.flutterwave.com/v3.0/docs/webhooks
- Flutterwave v3 transaction verification: https://developer.flutterwave.com/v3.0/docs/transaction-verification
- v4 docs (do not use for SellSnap v1): https://developer.flutterwave.com/docs/getting-started
