# ADR-0052: Storefront Product Detail & Catalog Admin Edit Quick-Access Button & Shared Backoffice Auth Singleton

- **Status:** Accepted & Implemented (`Checkpoint 1` Option 1 + Catalog Extension)
- **Date:** 2026-12-01
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0005, ADR-0006, ADR-0014, ADR-0019, ADR-0041, ADR-0042, ADR-0043, ADR-0045

---

<!-- Sections updated incrementally to reflect shipped Product Detail & Catalog implementation -->

## 1. Context & Business Problem

Authenticated `admin` and `superadmin` staff browsing either the storefront catalog (`/catalog`) or a live fragrance page (`/products/[slug]`) need a 1-click shortcut to edit that specific product in `/admin/products/[id]/edit` without losing their browsing position. Under [ADR-0019](0019-storefront-navbar-admin-quick-access-button.md), public storefront routes must remain statically prerendered (`cacheComponents: true`) with zero admin UI exposed to anonymous retail buyers, while `/catalog` (`ProductCard.tsx`) must preserve [ADR-0005](0005-rhen-atelier-product-card.md) 4-line typography and [ADR-0006](0006-chromatic-ambient-hover-glow.md) cross-card hover glow stacking without creating N duplicate auth subscriptions or invalid HTML nested `<a>` tags.

---

## 2. Options Considered

### Option 1 (Chosen): Shared `useSyncExternalStore` Singleton Hook + Atomic `AdminProductEditButton` (`target="_blank"`)
- Extract the client-side Supabase session / `fgr_ui_role` cookie + `fgr-auth-changed` detection from [AdminNavButton.tsx](../../src/components/common/AdminNavButton.tsx) into a module-level singleton store backed by `useSyncExternalStore` in [`src/lib/use-backoffice-auth.ts`](../../src/lib/use-backoffice-auth.ts).
- Render an atomic [`AdminProductEditButton`](../../src/components/product/AdminProductEditButton.tsx) (`variant?: 'detail' | 'card'`, `target="_blank" rel="noopener noreferrer"`) aligned right beside the `<h1>` title in [ProductDetailHeader.tsx](../../src/components/product/ProductDetailHeader.tsx) (`variant="detail"`) and beside the `<h3>` title in [ProductCard.tsx](../../src/components/catalog/ProductCard.tsx) (`variant="card"`).
- Convert [ProductCard.tsx](../../src/components/catalog/ProductCard.tsx)'s root from `<Link>` to `<article>` with a stretched-overlay `<Link>` inside `<h3>` (`after:z-10`) beneath the compact `z-20` edit button so the full card remains clickable without nesting `<a>` inside `<a>`.
- **Pros:** Zero duplicated auth calls across N catalog cards, pure-Node SSR test compatibility (no `next/navigation`), preserves static `/catalog` & `/products/[slug]` prerendering (`ADR-0019`), clean `< 250` LOC files, zero visual noise for retail customers.

### Option 2: Inline `useEffect` Auth Check per Header / Card Instance
- Duplicate the `useEffect` Supabase/cookie auth listener directly inside `ProductDetailHeader.tsx` and every `ProductCard.tsx`.
- **Cons:** Spawns N duplicate `supabase.auth.getSession()` calls and N auth listeners across `/catalog` cards.

### Option 3 (Rejected): Server-Side `cookies()` Check in Storefront Pages
- **Cons:** Forces `/catalog` and `/products/[slug]` into dynamic SSR (`ƒ`) for all anonymous visitors, breaking `ADR-0019`.

---

## 3. Decision & Architectural Contracts

1. **Singleton Client Auth Store (`src/lib/use-backoffice-auth.ts`, `76` LOC):** Exports `useIsBackofficeUser(): boolean` via `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)`. `getServerSnapshot()` returns `false` for static prerender/SSR parity, while client mounts share one `supabase.auth.getSession()` call + `onAuthStateChange` subscription (or `fgr_ui_role` cookie check in memory mode) and one `fgr-auth-changed` window listener. No `next/navigation` import. Consumed by [AdminNavButton.tsx](../../src/components/common/AdminNavButton.tsx) and [AdminProductEditButton.tsx](../../src/components/product/AdminProductEditButton.tsx).
2. **Atomic Pencil Edit Button (`src/components/product/AdminProductEditButton.tsx`, `56` LOC):** Renders `null` unless `isBackofficeUser === true`. Supports `variant?: 'detail' | 'card'` (default `'detail'`: `mt-1.5 sm:mt-3 lg:mt-4 h-9 w-9 sm:h-10 sm:w-10` with `h-4 w-4` SVG; `'card'`: `relative z-20 mt-0.5 h-8 w-8` with `h-3.5 w-3.5` SVG). Uses inline SVG Pencil icon (zero emojis), `.touch-target`, Atelier tokens, and `target="_blank" rel="noopener noreferrer"` pointing to `/admin/products/${productId}/edit`.
3. **Product Detail Alignment ([ProductDetailHeader.tsx](../../src/components/product/ProductDetailHeader.tsx), `73` LOC):** Wraps `<h1 className="min-w-0 ...">` + `<AdminProductEditButton productId={product.id} productName={product.name} />` in `mt-4 flex items-start justify-between gap-4`, optically aligning the `h-9/10` circle against `.type-page-display` cap-height across breakpoints.
4. **Catalog Stretched-Link Card ([ProductCard.tsx](../../src/components/catalog/ProductCard.tsx), `119` LOC):** Uses `<article className="group relative flex flex-col h-full transition-all duration-300">` (without `isolate`, preserving `ADR-0006` grid stacking via `.pcard-glow` `z-0` in `CatalogViewer.tsx`). The 4:5 image container and lines 1/3/4 sit at `relative z-[1]`, the typography wrapper `<div className="flex flex-col pt-3.5 pb-2 gap-1">` omits CSS `position` so `<Link>` inside `<h3>` (`after:content-[''] after:absolute after:inset-0 after:z-10`) expands across the entire `<article>`, while `<AdminProductEditButton variant="card" />` sits beside `<h3>` (outside `</Link>`) at `z-20`.

---

## 4. Consequences & Accepted Technical Debt
- **Positive:** 1-click product editing from both `/catalog` and `/products/[slug]` in a new tab without losing storefront scroll/filter context; O(1) auth checks across any catalog size; zero SSR/PPR penalty; valid accessible DOM with zero nested anchors.
- **Accepted Debt:** ~30–60ms initial client auth check delay before the Pencil icon mounts on first load for signed-in staff (`ADR-0019`); subsequent mounts reuse `memoryIsBackoffice` synchronously.

