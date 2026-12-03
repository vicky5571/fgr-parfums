# Specification: Shared Shape-Matched Skeleton Loaders for Dynamic Storefront, Cart & Backoffice Routes

- **Date:** 2026-12-03
- **Status:** Implemented & Verified (`ADR-0062` Complete)
- **ADR:** [ADR-0062](../../adr/0062-shared-skeleton-loaders-for-dynamic-and-cart-routes.md)
- **Specs Directory:** [README.md](README.md)

---

## 1. Executive Summary, Scope & Non-Goals

### 1.1 Executive Summary
Replace mismatched generic fallback grids, flat single-box `<Suspense>` placeholders, duplicated product skeleton JSX, and `/cart`'s `"Loading..."` text with compact, shape-matched, accessible skeleton primitives (`ADR-0062`, **Option 1**):
1. Create 5 focused presentational skeleton modules under `src/components/skeletons/` (`AccountPortalSkeleton`, `AuthSkeletons`, `CartSkeleton`, `ProductDetailSkeleton`, `AdminSkeletons`) enforcing `aria-hidden="true"`, `animate-pulse motion-reduce:animate-none`, zero `cookies()`, zero `'use client'`, zero emojis, and `<= 250` LOC per file.
2. Add missing `loading.tsx` files on dynamic/client-hydrated routes (`/account`, `/login`, `/reset-password`, `/cart`, `/admin`) and wire the exact same skeleton primitives into inner `<Suspense>` fallbacks and `CartView`'s `!isHydrated` state so `loading.tsx` -> `<Suspense>` -> live content transitions cleanly without layout shift.
3. Deduplicate `ProductDetailSkeleton` between `products/[slug]/loading.tsx` and `products/[slug]/page.tsx`.

### 1.2 In Scope
- **New Primitives (`src/components/skeletons/`):** `AccountPortalSkeleton.tsx`, `AuthSkeletons.tsx`, `CartSkeleton.tsx`, `ProductDetailSkeleton.tsx`, `AdminSkeletons.tsx`.
- **New `loading.tsx` Routes:** `src/app/(storefront)/{account,login,reset-password,cart}/loading.tsx` and `src/app/admin/loading.tsx`.
- **Modified Pages & Components:** `account/page.tsx`, `login/page.tsx`, `reset-password/page.tsx`, `products/[slug]/{loading,page}.tsx`, `CartView.tsx`, and 14 `/admin/**` `page.tsx` routes (`admin`, `journal`, `notes`, `vessels`, `users`, `hero`, `highlights`, `guide`, `teasers`, `settings`, `products/new`, `products/[id]/edit`, `journal/new`, `journal/[id]/edit`).
- **Contract Tests:** Extend `tests/storefront-navigation-cache.test.ts` (or add focused skeleton contract assertions) verifying presence of `loading.tsx` files, zero duplicated `ProductDetailSkeleton`, zero `cookies()` / `'use client'` inside `src/components/skeletons/`, and uniform `aria-hidden="true"` + `motion-reduce:animate-none`.

### 1.3 Explicit Non-Goals
- No custom `@keyframes` shimmer rules in `src/app/globals.css`.
- No edits to static/cached storefront routes (`/`, `/catalog`, `/bespoke`, `/journal`, `/journal/[slug]`), `AdminLayout`, `Header.tsx`, or `NavLinkPending.tsx`.
- No edits to redirect-only admin routes (`src/app/admin/login/page.tsx`, `src/app/admin/journal/guide/page.tsx`).

---

## 2. Loading State Architecture & Transitions

### 2.1 Two-Layer Streaming Contract (`loading.tsx` -> `<Suspense>`)
Under Next.js 16 `cacheComponents: true` (`ADR-0051`):
- **Cold / Un-prefetched Navigation (`loading.tsx`):** Displays the full route-level skeleton inside the persistent parent layout (`(storefront)/layout.tsx` or `AdminLayout`).
- **PPR / Shell-First Streaming (`<Suspense fallback>`):** Once the route's static wrapper shell (`<main>`, `<LoginCardHeader />`, `<AdminHeaderTabs />`, `<AdminPageHeader />`) renders, the inner `<Suspense>` hole renders **only** the remaining dynamic body skeleton—preventing duplicated headers or vertical height jumps.

| Route / Component | Cold Navigation (`loading.tsx`) | Streamed / Hydrating Fallback (`<Suspense>` / Client) | Outer Shell Preserved |
| :--- | :--- | :--- | :--- |
| `/account` | `<main className="page-container flex-1 py-10 sm:py-14"><AccountPortalSkeleton /></main>` | `<AccountPortalSkeleton />` | `(storefront)/layout.tsx` |
| `/login` | `<AuthCardSkeleton />` (wrapped in centered `<main>`) | `<AuthFormBodySkeleton />` (below `<LoginCardHeader />`) | `(storefront)/layout.tsx` |
| `/reset-password` | `<AuthCardSkeleton />` (wrapped in centered `<main>`) | `<AuthFormBodySkeleton />` (below `<ResetCardHeader />`) | `(storefront)/layout.tsx` |
| `/cart` | `<main className="page-container py-8 sm:py-12 mb-20"><CartSkeleton /></main>` | `CartView`: `!isHydrated` -> `<CartSkeleton />` | `(storefront)/layout.tsx` |
| `/products/[slug]` | `<main className="page-container py-8 sm:py-12 mb-20"><ProductDetailSkeleton /></main>` | `<ProductDetailSkeleton />` | `(storefront)/layout.tsx` |
| `/admin` & Table Routes (`journal`, `notes`, `vessels`, `users`) | `admin/loading.tsx` -> `<AdminWorkspaceSkeleton />` | `<AdminTableSkeleton />` (below `AdminHeaderTabs` + `AdminPageHeader`) | `AdminLayout` |
| Admin Studio & New Forms (`hero`, `highlights`, `guide`, `teasers`, `settings`, `products/new`, `journal/new`) | `admin/loading.tsx` -> `<AdminWorkspaceSkeleton />` | `<AdminEditorSkeleton />` (below `AdminHeaderTabs`/`AdminPageHeader`) | `AdminLayout` |
| Admin Dynamic Edit Routes (`products/[id]/edit`, `journal/[id]/edit`) | `admin/loading.tsx` -> `<AdminWorkspaceSkeleton />` | `<AdminWorkspaceSkeleton showTabs={false} variant="editor" />` (`<Suspense>` wraps `AdminPageHeader` too because `entityLabel` is async) | `AdminLayout` |

### 2.2 Failure & Accessibility Modes
- **Reduced Motion (`prefers-reduced-motion: reduce`):** Every pulsing skeleton container carries `animate-pulse motion-reduce:animate-none` so static shapes remain visible with zero oscillation for motion-sensitive users.
- **Screen-Reader Noise Suppression:** Every skeleton primitive root carries `aria-hidden="true"` so assistive technologies ignore decorative placeholder blocks while the route streams.
- **`/cart` Empty-State Transition:** Because `localStorage` cart length cannot be read during static SSR, `!isHydrated` renders `<CartSkeleton />` for one hydration tick and transitions cleanly to `<CartEmptyState />` (0 items) or the 7/5 `<CartItemList />` + `<CartSummaryCard />` layout.

---

## 3. Component Signatures & Layout Geometry

### 3.1 `src/components/skeletons/` Primitives (All Pure Components, `0` Client Directives)
1. **`AccountPortalSkeleton.tsx` (`export function AccountPortalSkeleton()`):**
   - Root: `<div className="mx-auto max-w-4xl space-y-6 animate-pulse motion-reduce:animate-none" aria-hidden="true">`
   - Mirrors `AccountDashboardClient`: top header bar (eyebrow + `h-8 w-44` title + subtitle + right action pill), 3-column summary card (`grid-cols-1 sm:grid-cols-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-5`), profile form card (`h-52 rounded-2xl`), saved bespoke archive card (`h-44 rounded-2xl`), and change-password card (`h-40 rounded-2xl`).
2. **`AuthSkeletons.tsx` (`AuthFormBodySkeleton` & `AuthCardSkeleton`):**
   - `AuthFormBodySkeleton`: `<div className="space-y-4 animate-pulse motion-reduce:animate-none" aria-hidden="true">` containing a 2-tab pill strip (`h-9 rounded-xl bg-[var(--bg)]`), two labeled input bars (`h-10 rounded-xl`), and a full-width submit bar (`h-11 rounded-xl`).
   - `AuthCardSkeleton`: centered `<main className="flex-1 flex items-center justify-center px-6 py-12">` -> `max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 [box-shadow:var(--panel-shadow)]` with badge/title/subtitle header bars + `<AuthFormBodySkeleton />`.
3. **`CartSkeleton.tsx` (`export function CartSkeleton()`):**
   - Root: `<div className="flex flex-col gap-8 animate-pulse motion-reduce:animate-none" aria-hidden="true">`
   - Mirrors `CartView`: header row (`eyebrow` + `h-9 w-56` title + right back link bar) above `<div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">` with 2 item rows (`h-28 rounded-2xl` inside `lg:col-span-7`) and 1 summary card (`h-72 rounded-2xl` inside `lg:col-span-5`).
4. **`ProductDetailSkeleton.tsx` (`export function ProductDetailSkeleton()`):**
   - Root: `<div className="animate-pulse motion-reduce:animate-none" aria-hidden="true">`
   - Preserves exact 6/6 gallery & detail layout currently in `products/[slug]/loading.tsx` and `products/[slug]/page.tsx` (`aspect-4/5 rounded-3xl` + title/desc/order panel blocks), adding `motion-reduce:animate-none` and `aria-hidden="true"` once in one canonical module.
5. **`AdminSkeletons.tsx` (`AdminTableSkeleton`, `AdminEditorSkeleton`, `AdminWorkspaceSkeleton`):**
   - `AdminTableSkeleton`: `<div className="space-y-4 animate-pulse motion-reduce:animate-none" aria-hidden="true">` with search/filter toolbar (`h-10 w-72 rounded-xl`) and bordered table shell (`rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50`) holding a header bar + 5 row bars (`h-11`).
   - `AdminEditorSkeleton`: `<div className="grid grid-cols-1 gap-6 lg:grid-cols-12 animate-pulse motion-reduce:animate-none" aria-hidden="true">` with left form card (`lg:col-span-7 h-80 rounded-2xl`) and right preview/settings card (`lg:col-span-5 h-64 rounded-2xl`).
   - `AdminWorkspaceSkeleton({ showTabs = true, variant = 'table' }: { showTabs?: boolean; variant?: 'table' | 'editor' })`: `<div className="flex flex-col gap-6 animate-pulse motion-reduce:animate-none" aria-hidden="true">`, optionally rendering 6–7 tab pills (`showTabs`), a page-header block (`h-7 w-52` + subtitle + right action pill), and `<AdminTableSkeleton />` or `<AdminEditorSkeleton />`.

### 3.2 Structural & Caching Invariants
- **No `'use client'` inside `src/components/skeletons/`:** All 5 files remain pure Server-compatible React components so both RSC `loading.tsx` / `<Suspense>` and client `CartView.tsx` can import them cleanly with minimal bundle cost.
- **No `cookies()` or Dynamic Imports:** Preserves `ADR-0051` `cacheComponents: true` static shell generation for `/products/[slug]` and `/cart`.
- **File Size Budget:** Every new and modified file remains well under `250` LOC (`scripts/drift-check.ts`).

---

## 4. Acceptance Criteria
1. Navigating to `/account`, `/login`, `/reset-password`, `/cart`, or `/admin/*` renders shape-matched skeletons (never `(storefront)/loading.tsx`'s 3-column catalog grid or flat `h-52`/`h-64`/`h-96` boxes).
2. `CartView.tsx` no longer shows plain `"Loading..."` text during `!isHydrated`; it renders `<CartSkeleton />`.
3. `ProductDetailSkeleton` exists in exactly one place (`src/components/skeletons/ProductDetailSkeleton.tsx`) and is shared by both `products/[slug]/loading.tsx` and `products/[slug]/page.tsx`.
4. All Priority 1 & Priority 2 skeletons enforce `aria-hidden="true"` and `motion-reduce:animate-none` with zero emojis.
5. `src/components/skeletons/*` contain zero `'use client'`, zero `cookies()`, and zero `next/headers` imports.

---

## 5. Verification Checklist
- [x] `rg -n "ProductDetailSkeleton" src/` shows 1 definition and 2 consumers (`products/[slug]/loading.tsx` & `page.tsx`).
- [x] `rg -n "h-64 rounded-2xl|h-96 rounded-2xl|h-52 rounded-xl" src/app/admin/ src/app/\(storefront\)/account/ src/app/\(storefront\)/login/ src/app/\(storefront\)/reset-password/` returns `0` matches.
- [x] `tests/storefront-navigation-cache.test.ts` passes new assertions for all added `loading.tsx` routes, shared `ProductDetailSkeleton`, `aria-hidden`, `motion-reduce:animate-none`, and zero `'use client'` / `cookies()` in skeletons.
- [x] `npm run drift:check` (`✅ No drift detected`), `npm test` (`fail 0`), and `npm run build:check` (`tsc --noEmit && next build`, exit `0`) all pass.


