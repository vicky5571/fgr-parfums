# Implementation Plan: Shared Shape-Matched Skeleton Loaders for Dynamic Storefront, Cart & Backoffice Routes

- **Date:** 2026-12-03
- **Status:** Executed & Verified (`ADR-0062` Complete)
- **ADR:** [ADR-0062](../../adr/0062-shared-skeleton-loaders-for-dynamic-and-cart-routes.md)
- **Spec:** [2026-12-03-shared-skeleton-loaders-design.md](../specs/2026-12-03-shared-skeleton-loaders-design.md)
- **Handover:** [handover-shared-skeleton-loaders.md](handover-shared-skeleton-loaders.md)
- **Plans Directory:** [README.md](README.md)

---

## 1. Execution Phases

### Phase 1: Shared Presentational Skeleton Primitives (`src/components/skeletons/`)
- [x] **1.1** Create [src/components/skeletons/ProductDetailSkeleton.tsx](../../../src/components/skeletons/ProductDetailSkeleton.tsx) (`~25` LOC): extract the canonical 6/6 product gallery & detail skeleton (`aria-hidden="true"`, `animate-pulse motion-reduce:animate-none`).
- [x] **1.2** Create [src/components/skeletons/AuthSkeletons.tsx](../../../src/components/skeletons/AuthSkeletons.tsx) (`~38` LOC): export `AuthFormBodySkeleton` (2-tab bar + 2 fields + CTA) and `AuthCardSkeleton` (centered card wrapper + header bars + `AuthFormBodySkeleton`).
- [x] **1.3** Create [src/components/skeletons/AccountPortalSkeleton.tsx](../../../src/components/skeletons/AccountPortalSkeleton.tsx) (`~42` LOC): mirror `AccountDashboardClient` (header row + 3-col summary strip + profile/archive/password cards).
- [x] **1.4** Create [src/components/skeletons/CartSkeleton.tsx](../../../src/components/skeletons/CartSkeleton.tsx) (`~36` LOC): mirror `CartView` (editorial header + 7/5 2-column cart list & summary card).
- [x] **1.5** Create [src/components/skeletons/AdminSkeletons.tsx](../../../src/components/skeletons/AdminSkeletons.tsx) (`~65` LOC): export `AdminTableSkeleton`, `AdminEditorSkeleton`, and `AdminWorkspaceSkeleton({ showTabs, variant })`.
- **Gate:** Confirm zero `'use client'`, zero `cookies()`, zero emojis, and every module `< 80` LOC.

### Phase 2: Storefront Dynamic, Auth & Cart Routes (`Priority 1` Collector + `Priority 2`)
- [x] **2.1** Deduplicate `/products/[slug]`: replace JSX in [src/app/(storefront)/products/[slug]/loading.tsx](../../../src/app/%28storefront%29/products/%5Bslug%5D/loading.tsx) and remove local `ProductDetailSkeleton` in [src/app/(storefront)/products/[slug]/page.tsx](../../../src/app/%28storefront%29/products/%5Bslug%5D/page.tsx) by importing the shared component.
- [x] **2.2** Create `src/app/(storefront)/{account,login,reset-password,cart}/loading.tsx` using the matching shared skeletons wrapped in each route's `<main>` spacing.
- [x] **2.3** Replace `<Suspense fallback>` boxes in [account/page.tsx](../../../src/app/%28storefront%29/account/page.tsx), [login/page.tsx](../../../src/app/%28storefront%29/login/page.tsx), and [reset-password/page.tsx](../../../src/app/%28storefront%29/reset-password/page.tsx) with `<AccountPortalSkeleton />` and `<AuthFormBodySkeleton />`, and replace the `!isHydrated` block in [CartView.tsx](../../../src/components/cart/CartView.tsx) with `<CartSkeleton />`.
- **Gate:** `npx tsc --noEmit` passes cleanly across all storefront routes.

### Phase 3: Backoffice Route & `<Suspense>` Consolidation (`Priority 1` `/admin/*`)
- [x] **3.1** Create [src/app/admin/loading.tsx](../../../src/app/admin/loading.tsx) (`~8` LOC) rendering `<AdminWorkspaceSkeleton />`.
- [x] **3.2** Wire `<AdminTableSkeleton />` into the 5 table pages (`admin/page.tsx`, `journal/page.tsx`, `notes/page.tsx`, `vessels/page.tsx`, `users/page.tsx`).
- [x] **3.3** Wire `<AdminEditorSkeleton />` into the 7 studio/new-form pages (`hero`, `highlights`, `guide`, `teasers`, `settings`, `products/new`, `journal/new`) and `<AdminWorkspaceSkeleton showTabs={false} variant="editor" />` into `products/[id]/edit/page.tsx` and `journal/[id]/edit/page.tsx`.
- **Gate:** `rg -n "h-64 rounded-2xl|h-96 rounded-2xl|h-52 rounded-xl" src/app/admin/ src/app/\(storefront\)/account/ src/app/\(storefront\)/login/ src/app/\(storefront\)/reset-password/` returns `0` matches.

### Phase 4: Contract Tests, Verification Gates & Governance Sync
- [x] **4.1** Extend [tests/storefront-navigation-cache.test.ts](../../../tests/storefront-navigation-cache.test.ts) asserting presence of the 5 new `loading.tsx` files, shared `ProductDetailSkeleton` usage, `aria-hidden="true"` + `motion-reduce:animate-none` across `src/components/skeletons/*`, and zero `'use client'` / `cookies()`.
- [x] **4.2** Run `npm run drift:check && npm test && npm run build:check` (`0` drift, `0` test failures, `next build` exit `0`).
- [x] **4.3** Update [docs/SESSION_STATE.md](../../../docs/SESSION_STATE.md) and `CHANGELOG.md` referencing `ADR-0062`.

---

## 2. File Manifest, LOC Estimates, Risks & Dependencies

| File Path | Action | Purpose | Est. LOC (`Limit: 250`) |
| :--- | :--- | :--- | :--- |
| `src/components/skeletons/ProductDetailSkeleton.tsx` | Create | Shared 6/6 gallery & product detail skeleton | `~25` |
| `src/components/skeletons/AuthSkeletons.tsx` | Create | `AuthFormBodySkeleton` + `AuthCardSkeleton` | `~38` |
| `src/components/skeletons/AccountPortalSkeleton.tsx` | Create | Shape-matched `/account` collector portal skeleton | `~42` |
| `src/components/skeletons/CartSkeleton.tsx` | Create | Shape-matched 7/5 2-column bag skeleton | `~36` |
| `src/components/skeletons/AdminSkeletons.tsx` | Create | `AdminTableSkeleton`, `AdminEditorSkeleton`, `AdminWorkspaceSkeleton` | `~65` |
| `src/app/(storefront)/{account,login,reset-password,cart}/loading.tsx` | Create (4) | Route-level skeletons preventing 3-card grid flash | `~8–12` each |
| `src/app/admin/loading.tsx` | Create | Shared backoffice route-level skeleton | `~8` |
| `src/app/(storefront)/products/[slug]/{loading,page}.tsx` | Modify (2) | Deduplicate `ProductDetailSkeleton` | `~12` / `~86` |
| `src/app/(storefront)/{account,login,reset-password}/page.tsx`, `CartView.tsx` | Modify (4) | Swap inner `<Suspense>` / `!isHydrated` boxes to shared skeletons | `~52–79` |
| `src/app/admin/**` (`14` `page.tsx` files) | Modify (14) | Swap flat `h-64`/`h-96` boxes to `AdminTableSkeleton` / `AdminEditorSkeleton` / `AdminWorkspaceSkeleton` | `~20–76` |
| `tests/storefront-navigation-cache.test.ts` | Modify | Contract assertions for new skeletons and accessibility invariants | `~130` *(test dir)* |

### Risks & Mitigations
- **Client-bundle boundary (`CartView.tsx`):** `CartSkeleton.tsx` must stay free of server-only imports (`cookies()`, `next/headers`) so `CartView.tsx` (`'use client'`) and `cart/loading.tsx` (RSC) share it cleanly.
- **Edit routes header wrapping (`products/[id]/edit`, `journal/[id]/edit`):** Their `<Suspense>` boundary wraps `<AdminPageHeader />` too (because `entityLabel` comes from async data), mitigated by passing `<AdminWorkspaceSkeleton showTabs={false} variant="editor" />` instead of omitting the header bar.
- **Static prerender safety (`cacheComponents: true`):** Verified via `npm run build:check` (`○` Static routes remain static; `51/51` pages compile cleanly).

