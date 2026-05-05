# Design System

Rules for the look, feel, and UX of SellSnap. The product's value prop is *speed and simplicity*; the UI must reflect that. This document is prescriptive — deviate from it only with a reason.

---

## 1. Design Principles

1. **One thing per screen.** Every page has a primary action. The "Pay Now" button is the primary action on a product page. "Create Product" is the primary action on the dashboard. Don't compete for attention.
2. **Thumb-reachable.** Primary actions sit in the lower half of the screen on mobile. Forms are scrollable; the CTA is sticky at the bottom.
3. **Fast perceived performance.** Skeleton states on every data-driven screen. No blank pages while things load.
4. **Nigerian mobile context.** Assume slow networks. Compress images aggressively. Keep JS bundles small.
5. **Trust through clarity.** Buyers are paying strangers. Show the seller's business name, the product image, and the exact amount in large type. No hidden fees.

---

## 2. Design Tokens

All tokens live in `app/globals.css` as CSS custom properties on `:root`. Components consume tokens via `var(--token-name)`. **Do not hard-code colors, spacing, or font sizes in component CSS.**

### Colors

```css
:root {
  /* Brand */
  --color-brand-50:  #eef7ff;
  --color-brand-100: #d9ecff;
  --color-brand-500: #2b7fff; /* primary action */
  --color-brand-600: #1e6ae0;
  --color-brand-700: #1858bf;

  /* Neutrals */
  --color-ink-900: #0d1117; /* primary text */
  --color-ink-700: #2c3340;
  --color-ink-500: #5a6472;
  --color-ink-300: #a6adbb;
  --color-ink-100: #e4e7ec;
  --color-surface:   #ffffff;
  --color-canvas:    #f7f8fa; /* page bg */

  /* Semantic */
  --color-success-500: #12a150;
  --color-success-50:  #e8f7ee;
  --color-danger-500:  #d92d20;
  --color-danger-50:   #fdecea;
  --color-warning-500: #dc6803;
  --color-warning-50:  #fef4e6;
}
```

### Spacing (4px base)

```css
--space-1: 0.25rem;  /* 4px  */
--space-2: 0.5rem;   /* 8px  */
--space-3: 0.75rem;  /* 12px */
--space-4: 1rem;     /* 16px */
--space-5: 1.5rem;   /* 24px */
--space-6: 2rem;     /* 32px */
--space-8: 3rem;     /* 48px */
--space-10: 4rem;    /* 64px */
```

### Typography

```css
--font-sans: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
--font-mono: ui-monospace, "SF Mono", Menlo, monospace;

--text-xs:   0.75rem;   /* 12px */
--text-sm:   0.875rem;  /* 14px */
--text-base: 1rem;      /* 16px */
--text-lg:   1.125rem;  /* 18px */
--text-xl:   1.25rem;   /* 20px */
--text-2xl:  1.5rem;    /* 24px */
--text-3xl:  2rem;      /* 32px */

--weight-regular: 400;
--weight-medium:  500;
--weight-semibold:600;
--weight-bold:    700;

--leading-tight: 1.2;
--leading-normal: 1.5;
```

### Radii & Shadows

```css
--radius-sm: 6px;
--radius-md: 10px;
--radius-lg: 16px;
--radius-full: 9999px;

--shadow-sm: 0 1px 2px rgba(13, 17, 23, 0.06);
--shadow-md: 0 4px 12px rgba(13, 17, 23, 0.08);
--shadow-lg: 0 12px 32px rgba(13, 17, 23, 0.12);
```

### Motion

```css
--ease-out: cubic-bezier(0.2, 0.7, 0.2, 1);
--duration-fast: 120ms;
--duration-base: 200ms;
--duration-slow: 320ms;
```

---

## 3. Breakpoints (mobile-first)

```css
/* base: 0–479px, phone */
@media (min-width: 480px)  { /* large phone */ }
@media (min-width: 768px)  { /* tablet */ }
@media (min-width: 1024px) { /* laptop */ }
@media (min-width: 1280px) { /* desktop */ }
```

Write the mobile layout first. Add breakpoints only when layout actually needs to change.

---

## 4. Component Primitives

Primitives live in `components/ui/`. Every primitive exposes a small, predictable API.

### Button

- **Variants:** `primary` (brand-500 bg), `secondary` (outlined), `ghost` (text only), `danger` (danger-500 bg).
- **Sizes:** `sm` (36px), `md` (44px, default), `lg` (52px).
- **States:** default, hover, active, focus-visible (2px `--color-brand-500` ring), disabled, loading (spinner replaces label, button stays same width).
- **Touch target:** minimum 44×44px. The "Pay Now" button is `lg`, full-width, and never below 52px tall.

### Input & Textarea

- 44px minimum height, 16px font size (prevents iOS auto-zoom).
- Label above the field, not placeholder-as-label.
- Error state: `--color-danger-500` border + error message below in `--text-sm`.

### Card

- `--color-surface` background, `--radius-lg`, `--shadow-sm`.
- Padding `--space-5` on mobile, `--space-6` on tablet+.

### Toast / Alert

- Success, error, info variants using semantic colors.
- Auto-dismiss after 4s for success, 6s for error. Errors are also dismissable.

---

## 5. Page Patterns

### Product Page (`/p/[slug]`) — the most important screen

- Single column, max-width 480px on desktop (it's meant to feel mobile-native).
- Order: product image (16:9 or square, full-width) → product name (`--text-2xl`, semibold) → price (`--text-3xl`, bold, `--color-ink-900`) → description (`--text-base`, `--color-ink-700`) → seller business name (`--text-sm`, `--color-ink-500`) → sticky "Pay Now" button at bottom.
- No navigation, no header, no footer links. This is a checkout page.
- Page must render under 1.5s on a mid-range Android over 4G.

### Dashboard

- Left-aligned sidebar on desktop (`>=1024px`), bottom tab bar on mobile.
- Three tabs: **Products**, **Orders**, **Profile**.
- Empty states are friendly and action-oriented: "No products yet. Create your first one."

### Create Product Form

- One field per row on mobile. Fields stack: Image → Name → Price → Description.
- Sticky submit button at the bottom labeled "Create product & get link".
- On success, go straight to a "share" screen with the link pre-copied and a WhatsApp share button.

---

## 6. Imagery

- Product images are uploaded by sellers; accept JPG, PNG, WebP up to 5MB.
- Server-side compress and convert to WebP. Serve through `next/image` with `sizes` set correctly.
- Always render a neutral placeholder (`--color-ink-100`) during load — never a layout shift.

---

## 7. Copy

- **Friendly, short, second-person.** "Create your first product", not "User should now create a product".
- **No jargon.** "Link" not "URL". "Payment" not "transaction" (except in technical contexts like the dashboard's Orders table).
- **Currency:** Nigerian Naira by default — "₦12,500" not "NGN 12500". A `formatCurrency` helper in `lib/utils/` handles this.
- **Error messages describe what to do**, not what went wrong: "Please add a price before creating the product." Not "price is required".

---

## 8. Accessibility Baseline

See code-style.md §12 for the developer-facing accessibility requirements. This section covers the design intent:

- Color contrast: text on background meets WCAG AA (4.5:1 for body, 3:1 for large text).
- Every interactive element has a visible `:focus-visible` state using the brand ring.
- Forms: every input has a label associated via `htmlFor`/`id`. Errors are announced via `aria-describedby`.
- Buttons are `<button>`. Links are `<a>`. Don't mix them up.
- All images have `alt` text. Decorative images use `alt=""`.

---

## 9. Iconography

- Use **Lucide** (`lucide-react`) — a single, consistent set.
- Icons sit on an even grid: 16px, 20px, or 24px. Never arbitrary sizes.
- Never rely on icon alone for meaning — pair with text or an `aria-label`.

---

## 10. What Not to Do

- No drop shadows on every element. Shadows are signal, not decoration.
- No gradients except sparingly on the landing hero.
- No carousels on the dashboard. No animated backgrounds. No auto-playing video.
- No dark mode in v1. Focus.
