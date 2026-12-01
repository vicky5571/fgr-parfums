# ADR-0052: Product Detail Admin Edit Quick-Access Button & Shared Backoffice Auth Hook

- **Status:** Accepted (`Checkpoint 1` Approved — Option 1 Selected)
- **Date:** 2026-12-01
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0014, ADR-0019, ADR-0041, ADR-0042, ADR-0043, ADR-0045

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Context & Business Problem

Authenticated `admin` and `superadmin` staff inspecting a live product page (`/products/[slug]`) currently have no direct shortcut to edit that specific fragrance in `/admin/products/[id]/edit`. Under [ADR-0019](0019-storefront-navbar-admin-quick-access-button.md), public storefront routes must remain statically prerendered (`cacheComponents: true`) with zero admin UI exposed to anonymous retail buyers.

---

## 2. Options Considered

### Option 1 (Chosen): Shared `useIsBackofficeUser()` Hook + Atomic `AdminProductEditButton` (`target="_blank"`)
- Extract the client-side Supabase session / `fgr_ui_role` cookie + `fgr-auth-changed` listener from [AdminNavButton.tsx](../../src/components/common/AdminNavButton.tsx) into a shared `useIsBackofficeUser()` hook (`src/lib/use-backoffice-auth.ts`).
- Render an atomic `AdminProductEditButton` (`< 40` LOC) aligned right beside the `<h1>` title in [ProductDetailHeader.tsx](../../src/components/product/ProductDetailHeader.tsx), opening `/admin/products/${product.id}/edit` in a new tab (`target="_blank" rel="noopener noreferrer"`).
- **Pros:** Zero duplicated auth-listener logic, preserves static `/products/[slug]` prerendering (`ADR-0019`), clean `< 250` LOC files, zero visual noise for retail customers.

### Option 2: Inline Auth Check Inside `ProductDetailHeader.tsx`
- Duplicate the `useEffect` Supabase/cookie auth listener directly inside `ProductDetailHeader.tsx`.
- **Cons:** Duplicates ~45 lines of auth-subscription logic across two components.

### Option 3 (Rejected): Server-Side `cookies()` Check in `products/[slug]/page.tsx`
- **Cons:** Forces `/products/[slug]` into dynamic SSR (`ƒ`) for all anonymous visitors, breaking `ADR-0019`.

---

## 3. Decision & Architectural Contracts

1. **Shared Client Auth Hook (`src/lib/use-backoffice-auth.ts`, `< 65` LOC):** Exports `useIsBackofficeUser(): boolean`, initializing to `false` for SSR parity and subscribing to Supabase `onAuthStateChange` + `fgr-auth-changed`. Consumed by both [AdminNavButton.tsx](../../src/components/common/AdminNavButton.tsx) and `AdminProductEditButton.tsx`.
2. **Atomic Pencil Edit Button (`src/components/product/AdminProductEditButton.tsx`, `< 45` LOC):** Renders `null` unless `isBackofficeUser === true`. Uses an inline SVG Pencil icon (zero emojis), `.touch-target` (`>= 44×44px` hit area), theme tokens (`border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--gold-border)] hover:text-[var(--gold-strong)]`), and `target="_blank" rel="noopener noreferrer"` pointing to `/admin/products/${productId}/edit`.
3. **Header Alignment ([ProductDetailHeader.tsx](../../src/components/product/ProductDetailHeader.tsx)):** Wraps `<h1>` + `<AdminProductEditButton productId={product.id} productName={product.name} />` in `mt-4 flex items-start justify-between gap-4`.

---

## 4. Consequences & Accepted Technical Debt
- **Positive:** 1-click product editing from the live storefront in a new tab without losing storefront scroll/context; zero SSR/PPR penalty; DRY auth detection.
- **Accepted Debt:** ~30–60ms client mount delay before the Pencil icon appears for signed-in admins (identical to `AdminNavButton`, `ADR-0019`).

