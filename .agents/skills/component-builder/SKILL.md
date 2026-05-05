---
name: component-builder
description: Use this skill when scaffolding a new React component for SellSnap — UI primitives (Button, Input, Card, Toast), product components (ProductCard, ProductForm, ImageUploader), checkout components (PayNowButton, ProductShowcase, PaymentResult), dashboard components (StatsPanel, OrderRow, ShareLinkCard), auth components (LoginForm, SignupForm), or any `.tsx` file under `components/`. Triggers include "add a component", "create Button", "new ProductCard", "build the share screen", "Pay Now button", or any request to build new UI for SellSnap. Do NOT use this for small edits to existing components; use it for net-new components where scaffolding and PRD alignment matter.
---

# Component Builder Skill — SellSnap

How to scaffold a new React component in the SellSnap codebase, *tailored to what the PRD actually says the product needs*. Follow this every time you create a new `.tsx` file under `components/`.

Read `.agents/rules/design-system.md` alongside this skill — tokens, breakpoints, and visual rules live there. This skill tells you *what* to build; the design-system rule tells you *how it should look*.

---

## 1. The SellSnap Component Philosophy

SellSnap's value proposition is **"sell anything in seconds using just a link."** Every component you build should honor four non-negotiables:

1. **One primary action per screen.** The PRD's core loop is upload → link → share → pay. A component that adds a secondary CTA competing with the primary one is wrong.
2. **Mobile-first, thumb-reachable.** Primary actions live in the lower half of the screen. Minimum 44×44px tap targets. Sticky CTAs on forms and checkout.
3. **WhatsApp in-app browser friendly.** Many buyers will open links inside WhatsApp's embedded browser. Avoid anything that relies on popups, third-party cookies, or modern CSS that Android WebView doesn't handle well.
4. **Fast on mid-range Android over spotty 4G.** Skeleton states on every data-driven view. No blank pages. Compress images. Keep client bundles tiny.
5. **SEO & A11y as a Growth Engine.** Accessibility isn't just compliance; it's how Google indexes the store. Strict semantic HTML, descriptive CTAs, and proper heading hierarchy are mandatory.

If a component choice conflicts with any of the five above, the choice is wrong.

---

## 2. Before You Start

Answer these first. If any answer is "I don't know", stop and ask.

1. **What PRD feature does this serve?** Name it: account, product creation, link-based checkout, payment processing, notifications, or order management. If it doesn't map to one of those, it probably doesn't belong in v1.
2. **What does the component do, in one sentence?**
3. **Where does it live?** See Section 3 below for the folder map.
4. **Is it a Server Component or a Client Component?** Default is Server. Reach for `"use client"` only when you need `useState`, `useEffect`, event handlers, or a browser-only API.
5. **What are the props?** Write the `Props` type first, before any JSX.
6. **Does a primitive already cover this?** If you're about to reinvent `Button`, stop and reuse it.
7. **Which screen will this render on?** Name the route: `/p/[slug]`, `(dashboard)/products/new`, etc. The constraints of that screen shape the component.

---

## 3. Folder Map and the SellSnap Component Catalog

The PRD implies a finite set of components for v1. Here's the **planned catalog** — these files don't exist yet. When in doubt whether to build something new, check this list first.

```
components/
├── ui/                 ← primitives, no business logic
│   ├── Button.tsx
│   ├── Input.tsx
│   ├── Textarea.tsx
│   ├── Label.tsx
│   ├── Card.tsx
│   ├── Toast.tsx
│   ├── Spinner.tsx
│   ├── Skeleton.tsx
│   ├── EmptyState.tsx
│   └── CopyToClipboard.tsx
│
├── auth/               ← PRD §4.1 User Account System
│   ├── SignupForm.tsx
│   ├── LoginForm.tsx
│   └── AuthCardLayout.tsx
│
├── product/            ← PRD §4.2 Product Creation + product display
│   ├── ProductForm.tsx         ← create/edit product
│   ├── ImageUploader.tsx       ← drag/drop or tap to upload, client compression
│   ├── PriceInput.tsx          ← naira input with kobo storage
│   ├── ProductCard.tsx         ← list item on dashboard
│   ├── ProductShowcase.tsx     ← the big product block on /p/[slug]
│   └── ShareLinkCard.tsx       ← post-create screen with copy + WhatsApp share
│
├── checkout/           ← PRD §4.3 Link-Based Checkout + §4.4 Payment
│   ├── PayNowButton.tsx        ← initiates POST /api/checkout, full-width sticky
│   ├── BuyerEmailField.tsx     ← optional, pre-checkout
│   ├── CheckoutStatusPoll.tsx  ← on /p/[slug]/confirm while polling
│   └── PaymentResult.tsx       ← paid / failed / pending screens
│
├── dashboard/          ← PRD §4.5 Notifications + §4.6 Order Management
│   ├── DashboardShell.tsx      ← sidebar (desktop) / bottom tabs (mobile)
│   ├── StatsPanel.tsx          ← KPI tiles for the seller
│   ├── ProductList.tsx         ← grid/list of seller's products
│   ├── OrderRow.tsx            ← single order in the orders table
│   ├── OrderStatusBadge.tsx    ← pill: pending / paid / failed
│   ├── NotificationBell.tsx    ← new order indicator
│   └── CreateProductFab.tsx    ← floating action button (mobile)
│
└── marketing/          ← landing page
    ├── Hero.tsx
    └── HowItWorks.tsx
```

**If your proposed component isn't in this list, stop and ask** whether it's really v1 scope or whether it belongs to a later version. The PRD is deliberately narrow.

---

## 4. Component-to-PRD Mapping (Do This Before Coding)

Every component maps to a specific PRD section. Before you write code, name the mapping out loud. This prevents scope creep.

| Component                     | PRD section       | User flow step it serves                     |
| ----------------------------- | ----------------- | -------------------------------------------- |
| `SignupForm` / `LoginForm`    | §4.1              | Seller Flow step 1 — sign up / log in         |
| `DashboardShell`              | §4.1 / §5.1       | Seller Flow step 2 — access dashboard         |
| `ProductForm`                 | §4.2              | Seller Flow step 3 — create product           |
| `ImageUploader`               | §4.2              | Product creation — upload product image       |
| `PriceInput`                  | §4.2              | Product creation — price field                |
| `ShareLinkCard`               | §4.2 / §5.1       | Seller Flow steps 4–5 — generate & share link |
| `ProductShowcase`             | §4.3              | Customer Flow step 2 — view product card      |
| `PayNowButton`                | §4.3 / §4.4       | Customer Flow step 3 — click "Pay Now"        |
| `CheckoutStatusPoll`          | §5.3              | Post-Payment Flow — waiting for confirmation |
| `PaymentResult`               | §5.2 / §5.3       | Customer Flow step 5 — receive confirmation   |
| `StatsPanel`                  | §4.5 / §13 (KPIs) | Dashboard — surface KPIs                     |
| `OrderRow` / `OrderStatusBadge` | §4.6            | Order Management — view & track orders        |
| `NotificationBell`            | §4.5              | Notifications — dashboard updates            |

If you can't fill in the right two columns for your component, it probably doesn't belong.

---

## 5. File Layout

Every component is one file plus one CSS Module, co-located:

```
components/checkout/
├── PayNowButton.tsx
└── PayNowButton.module.css
```

**Naming:**
- Component file: `PascalCase.tsx`
- CSS Module: `PascalCase.module.css` (matching name)
- Named exports only, never default exports

---

## 6. Server vs Client Decision

Default to Server Components. Use `"use client"` only when you genuinely need:
- `useState`, `useReducer`, `useEffect`
- Event handlers (`onClick`, `onChange`, etc.)
- Browser APIs (`navigator.share`, `navigator.clipboard`, `window.location`, `IntersectionObserver`)
- A third-party library that requires the browser

**SellSnap-specific classification:**

Server Components (no `"use client"`):
- `ProductShowcase` — renders server-fetched product data
- `ProductCard` — pure display
- `OrderRow` — pure display
- `OrderStatusBadge` — pure display
- `DashboardShell` (the layout wrapper itself; individual interactive children go client)
- `Hero`, `HowItWorks` — static marketing
- `AuthCardLayout` — pure layout
- `EmptyState` — pure display

Client Components (`"use client"` required):
- `PayNowButton` — fetches `/api/checkout`, redirects
- `CheckoutStatusPoll` — uses `useEffect` + `setInterval`
- `ProductForm`, `SignupForm`, `LoginForm` — form state
- `ImageUploader` — file input + client-side compression
- `ShareLinkCard` — `navigator.clipboard` + `navigator.share`
- `CopyToClipboard` — `navigator.clipboard`
- `Toast` — auto-dismiss timer
- `NotificationBell` — polling / realtime

When a screen is mostly static but has one interactive island (e.g. the `/p/[slug]` page is 95% static with a `PayNowButton`), keep the page a Server Component and extract only the interactive part into a client component.

---

## 7. State Management

Prefer the simplest mechanism that works. In order of preference:

| Need                        | Mechanism                                              |
| ----------------------------| ------------------------------------------------------ |
| Props from server           | Server Component props                                 |
| URL state (filters, tabs)   | `searchParams` + server re-render                     |
| Ephemeral UI state          | `useState` in a Client Component                      |
| Form state                  | Local `useState` in the form component; submit via Server Action |
| Cross-component shared state | Lift to parent Server Component or URL state         |

Avoid bringing in a state library (Zustand, Jotai, Redux) unless you hit a genuine case where the above can't scale. For v1, they are not needed.

---

## 8. Server Actions vs API Routes

Both live in `app/api/` or as `action` exports in Server Components. Use this decision tree:

**Use a Server Action when:**
- The trigger is a form submission (`<form action={...}>`)
- The operation is mutating server data (create/update/delete)
- No external webhook or third-party callback is involved

**Critical Rule for Actions:** Every action that mutates data MUST call `revalidatePath()` or `revalidateTag()` before redirecting. Without this, the dashboard will show stale data.

```ts
// Example: app/api/products/actions.ts
export async function createProduct(formData: FormData) {
  // ... create logic ...
  revalidatePath("/dashboard/products"); // Clear cache for the list view
  redirect("/dashboard/products");
}
```

**Use an API Route when:**
- A third party (Flutterwave) calls back via webhook
- The client needs fine-grained control over request/response (polling, custom headers)
- The endpoint is public and not tied to a user session

For `PayNowButton` and checkout flow, use an API Route (`POST /api/checkout`). For product creation forms and order status updates, prefer Server Actions.

---

## 9. Loading & Skeleton States

Every data-driven view must show a skeleton, spinner, or placeholder while loading. Never render a blank screen. Add skeleton variants to the UI catalog:

```tsx
// components/ui/Skeleton.tsx
import styles from "./Skeleton.module.css";

type SkeletonProps = {
  width?: string;
  height?: string;
  className?: string;
};

export function Skeleton({ width, height, className }: SkeletonProps) {
  return (
    <div
      className={`${styles.skeleton} ${className ?? ""}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
```

```css
/* components/ui/Skeleton.module.css */
.skeleton {
  background: linear-gradient(
    90deg,
    var(--color-ink-100) 25%,
    var(--color-ink-50) 50%,
    var(--color-ink-100) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: var(--radius-md);
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
```

Use skeletons inside components while data is loading. For full-page loading, use a spinner centered on the page.

---

## 10. Input Validation with Zod

All form inputs and API payloads use Zod for validation. Define the schema close to where it's used.

**Form validation example (`ProductForm`):**

```ts
// lib/validations/product.ts
import { z } from "zod";

export const productSchema = z.object({
  name: z.string().min(1, "Product name is required").max(100),
  description: z.string().max(500).optional(),
  price: z
    .number()
    .int("Price must be in kobo")
    .min(10000, "Minimum price is ₦100")
    .max(10_000_000, "Maximum price is ₦100,000"),
  imageUrl: z.string().url("Invalid image URL"),
  // Note: currency is not a product field. All products are NGN-only in v1.
  // The server hardcodes currency at checkout time.
});

export type ProductInput = z.infer<typeof productSchema>;
```

**API payload validation example:**

```ts
// inside your Server Action or API Route
import { productSchema } from "@/lib/validations/product";

// In a Server Action:
export async function createProduct(prevState: unknown, formData: FormData) {
  const raw = Object.fromEntries(formData);
  const result = productSchema.safeParse({
    ...raw,
    price: Number(raw.price) * 100, // convert naira → kobo
  });

  if (!result.success) {
    return { errors: result.error.flatten().fieldErrors };
  }
  // result.data is typed as ProductInput, proceed with create
}
```

Parse early, reject early. Never let invalid data reach the database.

---

## 11. Templates

### 11.1 Server Component template (ProductShowcase)

```tsx
// components/product/ProductShowcase.tsx
import Image from "next/image";

import { formatCurrency } from "@/lib/utils/format-currency"; // TODO: create this utility before using

import type { Product, User } from "@prisma/client";

import styles from "./ProductShowcase.module.css";

type ProductShowcaseProps = {
  product: Pick<Product, "id" | "name" | "price" | "description" | "imageUrl">;
  seller: Pick<User, "businessName">;
};

export function ProductShowcase({
  product,
  seller,
}: ProductShowcaseProps): React.ReactElement {
  return (
    <article className={styles.showcase}>
      <div className={styles.imageWrap}>
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="(min-width: 480px) 480px, 100vw"
          priority
          className={styles.image}
        />
      </div>
      <div className={styles.body}>
        <p className={styles.seller}>Sold by {seller.businessName}</p>
        <h1 className={styles.name}>{product.name}</h1>
        <p className={styles.price}>{formatCurrency(product.price)}</p>
        {product.description && (
          <p className={styles.description}>{product.description}</p>
        )}
      </div>
    </article>
  );
}
```

### 11.2 Client Component template (PayNowButton)

```tsx
// components/checkout/PayNowButton.tsx
"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";

import styles from "./PayNowButton.module.css";

type PayNowButtonProps = {
  productId: string;
  buyerEmail?: string;
};

export function PayNowButton({
  productId,
  buyerEmail,
}: PayNowButtonProps): React.ReactElement {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick(): Promise<void> {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, buyerEmail }),
      });
      const body = (await res.json()) as
        | { ok: true; data: { checkoutUrl: string } }
        | { ok: false; error: string };

      if (!res.ok || !body.ok) {
        setError("Something went wrong. Please try again.");
        setIsLoading(false);
        return;
      }
      // Full-page redirect — works inside WhatsApp's in-app browser.
      // Do NOT window.open() — popups are blocked there.
      window.location.href = body.data.checkoutUrl;
    } catch {
      setError("Network error. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <span aria-live="polite" aria-atomic="true" className={styles.srOnly}>
        {isLoading ? "Processing payment, please wait…" : null}
      </span>
      <Button
        variant="primary"
        size="lg"
        fullWidth
        onClick={handleClick}
        isLoading={isLoading}
      >
        Pay Now
      </Button>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
```

### 11.3 CSS Module template

```css
/* components/product/ProductShowcase.module.css */
.showcase {
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
}

.imageWrap {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  background: var(--color-ink-100);
}

.image {
  object-fit: cover;
}

.body {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-5);
}

.seller {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--color-ink-500);
}

.name {
  margin: 0;
  font-size: var(--text-2xl);
  font-weight: var(--weight-semibold);
  color: var(--color-ink-900);
  line-height: var(--leading-tight);
}

.price {
  margin: 0;
  font-size: var(--text-3xl);
  font-weight: var(--weight-bold);
  color: var(--color-ink-900);
}

.description {
  margin: 0;
  font-size: var(--text-base);
  color: var(--color-ink-700);
  line-height: var(--leading-normal);
  white-space: pre-wrap;
}

@media (min-width: 480px) {
  .showcase {
    max-width: 480px;
    margin: 0 auto;
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-md);
    overflow: hidden;
  }
}

.srOnly {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

**Non-negotiable CSS rules:**
- Every color, spacing, radius, and font-size is `var(--token-*)`. No hex values. No raw pixels for design values.
- Class names are `camelCase` inside modules.
- Mobile-first: base styles are mobile; `@media (min-width: ...)` adds larger breakpoints.
- No `!important`.

---

## 12. Required `lib/` Utilities

Before building any component that uses `formatCurrency` or `relativeTime`, create these utilities first. They are used across multiple components and must be consistent.

### 12.1 `formatCurrency`

Converts kobo (integer) to a formatted NGN display string. Used in `ProductShowcase`, `OrderRow`, `StatsPanel`, and the ship checklist.

```ts
// lib/utils/format-currency.ts
export function formatCurrency(kobo: number): string {
  const naira = kobo / 100;
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(naira);
}
```

Output examples: `formatCurrency(125000)` → `"₦1,250"`, `formatCurrency(10000)` → `"₦100"`.
Never format currency with manual string concatenation — use `Intl.NumberFormat`.

### 12.2 `relativeTime`

Converts a `Date` or ISO string to a human-readable relative string. Used in `OrderRow`.

```ts
// lib/utils/relative-time.ts
export function relativeTime(date: Date | string): string {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(date));
}
```

Output examples: `"2h ago"`, `"3d ago"`, `"Jan 15, 2026"`.

**Hydration Warning:** Because `relativeTime` depends on the current time, it can cause hydration mismatches (server vs. client). When using this in a Client Component, add `suppressHydrationWarning` to the parent element:

```tsx
<time dateTime={date.toISOString()} suppressHydrationWarning>
  {relativeTime(date)}
</time>
```

---

## 13. PRD-Driven Component Guidance

Specific rules for the non-trivial components in the catalog. Read the relevant section before building.

### 8.1 `PayNowButton` — the single most important component

- Full-width, `size="lg"` (min 52px tall). Sticky at the bottom of the viewport on mobile.
- Disabled + shows spinner while the `/api/checkout` request is in flight.
- Never uses `window.open()`. Always `window.location.href = checkoutUrl`. WhatsApp's in-app browser blocks popups.
- Never passes an `amount` in the request. Only `{ productId, buyerEmail? }`. Server derives the amount. This is both a design-system rule and a security rule (see `.agents/rules/security.md` §6).
- Error state is a readable, non-technical line: "Something went wrong. Please try again." — not a stack trace.
- On success, the button stays in its loading state until redirect completes — do not flash back to idle.

**Mobile accessibility:**
- The loading state (button disabled + spinner) must be announced to screen readers. Add a visually hidden live region:
```tsx
<span aria-live="polite" aria-atomic="true" className={styles.srOnly}>
  {isLoading && "Processing payment, please wait…"}
</span>
```
- The spinner icon is `aria-hidden="true"` — it is decorative. The live text is what TalkBack/VoiceOver announces.
- The error message uses `role="alert"` (already in the template) — it announces immediately when inserted into the DOM.

### 8.2 `ProductShowcase` — what buyers see on `/p/[slug]`

Order (top to bottom), enforced by the PRD §4.3:
1. Product image (square or 16:9, full-width, lazy-loaded with placeholder)
2. Seller business name (small, above or below product name — keeps trust visible)
3. Product name (`--text-2xl`, semibold)
4. Price (`--text-3xl`, bold, most prominent text on the page)
5. Description (preserves line breaks with `white-space: pre-wrap`)
6. `<PayNowButton />` (sticky at bottom on mobile, inline on desktop)

Constraints:
- Single column, max-width 480px on desktop (the page is meant to feel mobile-native).
- No header, footer, or navigation links. This is a checkout page — don't compete with the CTA.
- Use `next/image` with `priority` since it's the LCP element.
- The page must render under 1.5s on a mid-range Android over 4G. If you add anything that slows this, remove it.

### 8.3 `ImageUploader` — product image upload

- Accept only `image/jpeg`, `image/png`, `image/webp`. Enforce in the `<input accept>` attribute AND with a JS check, AND server-side (see `.agents/rules/security.md` §5).
- Max 5MB before client compression; target ≤800KB after.
- Compress client-side before upload using `createImageBitmap` + `<canvas>` or `browser-image-compression`. Resize long edge to max 1600px.
- Show an inline preview immediately after selection (`URL.createObjectURL`, then `revokeObjectURL` on unmount).
- Progress indicator during upload.
- Graceful degradation: if the File API is missing (very old browsers), fall back to a basic `<input type="file">`.

**Mobile accessibility:**
- The file input and all tap targets must be ≥44×44px (mobile thumb).
- The `<input type="file">` itself is not reliably accessible on TalkBack — wrap it with a `<label htmlFor>` that visually shows the upload area, and hide the native input visually with `.srOnly`. This ensures keyboard and screen reader users can always trigger the upload:
```tsx
<input
  id="product-image"
  type="file"
  accept="image/jpeg,image/png,image/webp"
  onChange={handleFile}
  className={styles.srOnly}
  aria-describedby="image-upload-hint"
/>
<label htmlFor="product-image" className={styles.uploadArea}>
  {/* visual upload UI */}
</label>
<p id="image-upload-hint" className={styles.srOnly}>
  Upload a product photo. Accepted formats: JPEG, PNG, WebP. Maximum size: 5MB.
</p>
```
- Any progress or error message uses `role="status"` or `role="alert"` respectively.

### 8.4 `PriceInput` — naira input, kobo storage

- Display in naira with the ₦ symbol and comma separators ("₦12,500").
- Store as integer kobo (price × 100) in the form state. Emit kobo to the parent form.
- Block decimal input beyond 2 places. Strip non-numeric characters on paste.
- On mobile, use `inputMode="decimal"` so the numeric keypad opens.
- Minimum value: ₦100 (10000 kobo). Flutterwave enforces minimums; reject below this client-side with a friendly message.

### 8.5 `ShareLinkCard` — the "you just created a product" screen

This component is a conversion lever. The PRD's whole premise is that sellers share links; don't bury the share action.

- Large, obvious product link displayed in a read-only input field.
- Primary action: **"Share on WhatsApp"** button that opens `https://wa.me/?text=<encoded message>` with a pre-filled message:
  > Check out *{product name}* for {formatted price} → {link}
- Secondary action: **"Copy link"** button. On click: `navigator.clipboard.writeText(link)`, then show a toast "Link copied". Fallback for unsupported browsers: select the text.
- Tertiary: Web Share API button (`navigator.share`) for native share sheet on mobile. Feature-detect; hide if unavailable.
- QR code of the link (use `qrcode.react` or an SVG QR library) for in-person sharing. Nice-to-have, not required for v1.
- Below the share controls: a preview of how the product link looks (mini `ProductCard`).

### 8.6 `CheckoutStatusPoll` — `/p/[slug]/confirm` screen

- Reads `reference` from the URL query (or is passed as a prop from the page).
- Polls `GET /api/orders/:id` every 2 seconds, max 30 seconds (15 polls). The order `id` is returned from `/api/checkout`. Pass it to `CheckoutStatusPoll` as a prop; do not pass it via URL query where it leaks to logs.
- While polling: show a friendly message — "We're confirming your payment…" — with a spinner.
- On `paid` status → render `<PaymentResult status="paid" />`.
- On `failed` status → render `<PaymentResult status="failed" />`.
- On 30-second timeout with still `pending` → render `<PaymentResult status="pending" />` with a softer message: "This can take a few minutes for bank transfers. We'll email you." (Bank transfer payments on Flutterwave can settle async.)
- Clean up the interval on unmount. No memory leaks.

**Mobile accessibility:**
- Always render the live region text — never conditionally hide it (empty live regions don't activate on TalkBack/VoiceOver). Show the current step, not a blank screen:
```tsx
<div role="status" aria-live="polite" className={styles.status}>
  {status === "paid"    ? "Payment confirmed!"          :
   status === "failed"  ? "Payment didn't go through."   :
                          "Still confirming your payment…"}
</div>
```
- The spinner is `aria-hidden="true"` — decorative. The live text is the announcement mechanism.
- Never rely on CSS `visibility` or `opacity` changes alone — the text node must update to trigger announcement.

### 8.7 `PaymentResult` — paid / failed / pending confirmation screens

Rendered by `CheckoutStatusPoll` once a status is resolved. Also used standalone on the redirect page when the order status is already known.

Props:

```ts
type PaymentResultProps = {
  status: "paid" | "failed" | "pending";
  productName?: string;    // shown in the paid success message
  orderId?: string;       // shown in the order summary for reference
  retryUrl?: string;      // link back to /p/[slug] for failed payments; omit for paid
};
```

Layout — single column, max-width 480px:

| Status    | Heading                    | Body copy                                                                      | Icon        | Action                       |
| --------- | -------------------------- | ------------------------------------------------------------------------------ | ----------- | ---------------------------- |
| `paid`    | "Payment confirmed!"       | "Your payment went through. The seller has been notified and will reach out." | checkmark   | "Back to shop" (optional)    |
| `failed`  | "Payment didn't go through" | "No money was taken. You can try again now or come back later."               | X (red)     | "Try again" button → retryUrl |
| `pending` | "We're confirming your payment…" | "Bank transfers can take a few minutes. We'll email you once confirmed." | spinner     | none                         |

Rules:
- Use semantic colors: `paid` → `--color-success-500`, `failed` → `--color-danger-500`, `pending` → `--color-warning-500`.
- Never show raw error codes or stack traces.
- The `paid` screen must feel like a celebration moment — use the green success color prominently.
- This is a Client Component (needs `useState` only if you add a dismissible toast after "Try again"; otherwise it's pure display and could be a Server Component with the status passed as a prop from the page).

### 8.8 `OrderRow` + `OrderStatusBadge` — dashboard orders list

Columns (mobile stacks them; desktop shows as a table row):
- Product name (with tiny product thumbnail)
- Amount (`formatCurrency`)
- Status badge (`pending` / `paid` / `failed`)
- Buyer email (truncated)
- Created at (relative: "2 hours ago")

Status badge colors come from semantic tokens:
- `paid` → `--color-success-500` on `--color-success-50`
- `pending` → `--color-warning-500` on `--color-warning-50`
- `failed` → `--color-danger-500` on `--color-danger-50`

Never use color alone for the status — pair with text.

### 8.9 `DashboardShell` — navigation wrapper

- Desktop (`min-width: 1024px`): left sidebar with links to Products, Orders, Profile. Logo at top. Business name at bottom.
- Mobile (`< 1024px`): bottom tab bar with three icons (Products, Orders, Profile). 64px tall. Safe-area inset padding for iOS notch.
- The shell itself is a Server Component; the nav item that tracks the active route can be a small client component or use CSS via `aria-current`.
- Floating action button (`CreateProductFab`) on mobile only, positioned bottom-right, visible on the Products tab.

### 8.10 `StatsPanel` — KPIs from PRD §13

The PRD lists five KPIs; surface the ones a seller cares about most prominently:
- **Total paid orders** (count, today / 7d / 30d)
- **Total revenue** (sum of `paid` order amounts)
- **Link-to-payment conversion rate** (paid orders ÷ unique product views — needs an analytics hook; if not wired yet, hide the tile until it is)
- **Daily active status** — implicit, don't surface

Tiles: 2-up on mobile, 4-up on desktop. Each tile is a `<Card>` with a label, a big number, and (optional) a small delta vs previous period.

### 8.11 `SignupForm` / `LoginForm` — auth

Fields per the User schema in PRD §6:
- Signup: name, email, business name, password
- Login: email, password

Rules:
- Email input: `type="email"`, `autoComplete="email"`, `inputMode="email"`.
- Password: `type="password"`, `autoComplete="new-password"` on signup, `"current-password"` on login. Include a show/hide toggle — mobile users need it.
- Submit button is full-width, `size="lg"`, disabled while submitting, shows spinner.
- Errors inline under the field that caused them, plus a general error bar above the submit button for API-level failures.
- Link to the other form at the bottom ("Already have an account? Log in").

---

## 14. Performance & Bundle Size

SellSnap is used on mid-range Android over spotty 4G. Every component decision has a performance cost. Break these rules only with a benchmark.

**Bundle rules:**
- Never import a third-party library for a feature that 20 lines of code can replace.
- Use Next.js dynamic imports for any component that is not in the initial render path (e.g. the share dialog, the QR code renderer, `NotificationBell`).
- Keep the JavaScript shipped to `/p/[slug]` under 100KB gzipped. The `PayNowButton` is the only client component on that page.
- Use `next/dynamic` with `ssr: false` for any Client Component that doesn't need to render on the server:
```tsx
import dynamic from "next/dynamic";
const ShareLinkCard = dynamic(() => import("@/components/product/ShareLinkCard"), {
  ssr: false,
});
```

**Image rules (enforced everywhere):**
- All product images are served through `next/image` with `sizes` set correctly. Never use a raw `<img>` tag for user content.
- Resize the long edge to ≤1600px client-side before upload. Target ≤800KB after compression.
- Use WebP format where the browser supports it (`next/image` handles this automatically).
- Always provide a `width` and `height` (or `fill`) on `next/image` to prevent layout shift. Never use `layout: "responsive"` for product images.

**Render budget for `/p/[slug]`:**
- Must render a meaningful first paint (product image + name + price) under 1.5s on a mid-range Android over 4G (Lighthouse score ≥90 on mobile).
- Use `priority` on the hero product image (LCP element).
- Server Components are the default — they add zero JS to the client bundle.

**Skeleton requirements (non-negotiable):**
- Every data-fetching component must render a skeleton while loading. No blank screens. No spinners for content areas — skeletons only.
- Skeletons use CSS animations (not JS-driven), so they don't block the main thread.

---

## 15. Social Sharing (Open Graph) & SEO

Since SellSnap relies on link sharing via WhatsApp, Instagram, and Twitter, every product page (`/p/[slug]`) MUST implement high-quality Open Graph (OG) metadata.

### 15.1 Implementation Rule
Use the Next.js `generateMetadata` function in the product page to fetch product data and map it to social tags.

### 15.2 Metadata Mapping Logic

| Property | Value Mapping | Why? |
|---|---|---|
| `title` | `{product.name} — Sold by {seller.businessName}` | Establishes trust and brand immediately. |
| `description` | `{product.description}` (truncated to 160 chars) | Provides context in the preview card. |
| `openGraph.images` | `[product.imageUrl]` | Shows the product photo in the WhatsApp/Twitter card. |
| `openGraph.type` | `website` | Ensures standard social rendering. |
| `twitter.card` | `summary_large_image` | Uses the "big image" format on Twitter/X. |

### 15.3 WhatsApp-Specific Rule
WhatsApp is picky about image sizes.
- Use a square or 16:9 aspect ratio image.
- Ensure the image URL is absolute (Next.js `metadataBase` helps with this).
- Include the price in the description if it's not already visible: `Buy {product.name} for {formatCurrency(product.price)}`.

---

## 16. What NOT to Build in v1

These are out of scope per the PRD. Do not build them even if they feel like good ideas:

- ❌ Product variants (sizes, colors). Each variant is a separate SellSnap product.
- ❌ Shopping cart / multi-product checkout. One link = one product.
- ❌ Product categories or collections. Sellers don't need them for the share-a-link model.
- ❌ Storefront pages that list all of a seller's products publicly. The share link is the storefront.
- ❌ Customer accounts. Buyers are anonymous — optional email at checkout only.
- ❌ Reviews, ratings, wishlists.
- ❌ Inventory / stock counts.
- ❌ Discount codes.
- ❌ Dark mode.
- ❌ Internationalization. English + NGN for v1.

When a request lands that touches any of the above, escalate instead of building.

---

## 17. Ship Checklist

Before declaring the component done:

- [ ] It maps to a specific PRD section (§4.x or §5.x). You can name the mapping.
- [ ] File is `PascalCase.tsx`, named export, CSS Module co-located.
- [ ] `Props` type is defined above the component.
- [ ] `"use client"` is present if — and only if — the component genuinely needs it.
- [ ] All styling uses design tokens. No hardcoded hex, px for design values, or font sizes.
- [ ] Images use `next/image` with `alt` text and correct `sizes`.
- [ ] Mobile-first: renders correctly at 375px. Tested at 480, 768, 1024 if layout changes.
- [ ] Tap targets ≥44×44px on mobile. Primary CTAs are ≥52px.
- [ ] Interactive elements have visible `:focus-visible` states.
- [ ] Loading state is a skeleton or spinner — never a blank screen.
- [ ] Error state shows a readable, non-technical message.
- [ ] If it calls an API: never sends amounts; only sends IDs. (See `security.md` §6.)
- [ ] If it's the `PayNowButton` or any checkout component: uses full-page redirect, not `window.open`.
- [ ] **SEO: Heading Hierarchy.** Exactly one `<h1>` per page. Component uses `<h2>` through `<h6>` in strict order (no skipping levels).
- [ ] **A11y: Explicit Labeling.** All inputs have a `<label>` with a matching `htmlFor`. No orphan inputs.
- [ ] **SEO/A11y: Descriptive CTAs.** No "Click here" or "Pay". Use descriptive text like "Pay for {Product Name}" or "View Orders".
- [ ] Accessibility: alt text, semantic HTML (`<button>` not `<div onClick>`), color isn't the only signal.
- [ ] Copy is friendly, short, second-person. Currency formatted as "₦12,500" via `formatCurrency`.
- [ ] No business logic inside the component — fetches go through API routes; display helpers go through `lib/utils`.
- [ ] `npm run typecheck` and `npm run lint` pass.

---

## 18. Commit

One focused commit. Imperative present tense:

```
add ProductShowcase for /p/[slug]

- server component, consumes product + seller from page props
- single column max-w 480 on desktop, full-bleed on mobile
- LCP image uses priority; matches PRD §4.3 product page order
```

---

## 19. When to Extract a Primitive

If you find yourself writing a button, input, or card pattern more than twice, stop and extract it to `components/ui/`. Primitives should:

- Accept `variant` and `size` props where sensible.
- Forward `ref` when they wrap a native element.
- Spread `...rest` onto the root native element for flexibility.
- Have zero business logic. A `<Button>` never knows about checkout. A `<Card>` never knows about products.
- Be accessible by default. Example `Toast` contract:

```ts
type ToastProps = {
  message: string;
  variant: "success" | "error" | "info";
  onDismiss: () => void;
  // Always render role="alert" for errors so screen readers announce them immediately.
  // Success and info toasts use role="status" (polite) so they don't interrupt.
};
```

```tsx
<div
  role={variant === "error" ? "alert" : "status"}
  aria-live={variant === "error" ? "assertive" : "polite"}
  className={styles.toast}
>
  {message}
  <button onClick={onDismiss} aria-label="Dismiss">
    ×
  </button>
</div>
```

Example `Button` contract:

```ts
type ButtonProps = {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  fullWidth?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

// The Button must handle the loading spinner internally:
// - When isLoading is true, render the spinner icon with aria-hidden="true"
// - When isLoading is true, set aria-disabled="true" and aria-busy="true" on the button element
// - Never render the spinner outside the button — the spinner is decorative; the live region in the parent announces the state change to screen readers
```

---

## 20. Related Documents

- `.agents/rules/design-system.md` — tokens, breakpoints, visual rules
- `.agents/rules/code-style.md` — TS, naming, imports, async
- `.agents/rules/architecture.md` — server vs client, data flow
- `.agents/rules/security.md` — input validation, no client-side amounts
- `skills/flutterwave-integration/SKILL.md` — if your component talks to the checkout flow