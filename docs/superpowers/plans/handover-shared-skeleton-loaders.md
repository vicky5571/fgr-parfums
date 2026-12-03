# Handover: Shared Shape-Matched Skeleton Loaders for Dynamic Storefront, Cart & Backoffice Routes

- **Status:** Executed & Verified (`ADR-0062` Complete)
- **Date:** 2026-12-03
- **ADR:** [docs/adr/0062-shared-skeleton-loaders-for-dynamic-and-cart-routes.md](../../adr/0062-shared-skeleton-loaders-for-dynamic-and-cart-routes.md)
- **Spec:** [docs/superpowers/specs/2026-12-03-shared-skeleton-loaders-design.md](../specs/2026-12-03-shared-skeleton-loaders-design.md)
- **Plan:** [docs/superpowers/plans/2026-12-03-shared-skeleton-loaders.md](2026-12-03-shared-skeleton-loaders.md)
- **Refs:** ADR-0045, ADR-0046, ADR-0049, ADR-0051, ADR-0057, ADR-0059, ADR-0060, ADR-0062

---

## 1. File Paths, Purpose & Explicit Do-Not-Touch List

### Target Files by Execution Order
1. `src/components/skeletons/ProductDetailSkeleton.tsx` *(Create)* — Canonical 6/6 gallery & detail skeleton shared by `products/[slug]/{loading,page}.tsx`.
2. `src/components/skeletons/AuthSkeletons.tsx` *(Create)* — `AuthFormBodySkeleton` (inner form) and `AuthCardSkeleton` (full centered card shell).
3. `src/components/skeletons/AccountPortalSkeleton.tsx` *(Create)* — Header + 3-col summary + profile/archive/password card skeleton.
4. `src/components/skeletons/CartSkeleton.tsx` *(Create)* — Editorial header + 7/5 2-column bag & summary card skeleton.
5. `src/components/skeletons/AdminSkeletons.tsx` *(Create)* — `AdminTableSkeleton`, `AdminEditorSkeleton`, and `AdminWorkspaceSkeleton`.
6. `src/app/(storefront)/{account,login,reset-password,cart}/loading.tsx` & `src/app/admin/loading.tsx` *(Create 5 files)* — Route-level `loading.tsx` wrappers preventing mismatched fallback flashes.
7. `src/app/(storefront)/products/[slug]/{loading,page}.tsx` *(Modify)* — Deduplicate `ProductDetailSkeleton`.
8. `src/app/(storefront)/{account,login,reset-password}/page.tsx` & `src/components/cart/CartView.tsx` *(Modify)* — Replace flat inner `<Suspense>` boxes and `"Loading..."` text with shared skeletons.
9. `src/app/admin/**` (`14` `page.tsx` files) *(Modify)* — Replace flat `h-64` / `h-96` `<Suspense>` boxes with `<AdminTableSkeleton />`, `<AdminEditorSkeleton />`, or `<AdminWorkspaceSkeleton showTabs={false} variant="editor" />`.
10. `tests/storefront-navigation-cache.test.ts` *(Modify)* — Add regression tests verifying all 5 `loading.tsx` routes, shared `ProductDetailSkeleton`, `aria-hidden="true"`, `motion-reduce:animate-none`, and zero `'use client'` / `cookies()`.
11. `docs/SESSION_STATE.md` & `CHANGELOG.md` *(Modify)* — Record `ADR-0062` completion after all gates pass.

### Explicit Do-Not-Touch List (with Reasons)
- **`src/app/(storefront)/{page,catalog/page,bespoke/page,journal/page,journal/[slug]/page}.tsx` & their existing `loading.tsx`:** Static/cached storefront routes (`Priority 3`) are explicitly out of scope (`YAGNI`).
- **`src/app/globals.css`:** Do NOT add custom `@keyframes` shimmer rules; reuse Tailwind `animate-pulse motion-reduce:animate-none` + existing CSS tokens (`--surface`, `--line`, `--bg`).
- **`src/app/admin/layout.tsx`, `src/app/(storefront)/layout.tsx`, `Header.tsx`, & `NavLinkPending.tsx`:** Persistent navigation shells already stream cleanly (`ADR-0051`).
- **`src/app/admin/login/page.tsx` & `src/app/admin/journal/guide/page.tsx`:** Pure server `redirect(...)` pages (`5` LOC each); no skeleton needed.

---

## 2. Numbered Execution Order
1. Create the 5 shared primitives in `src/components/skeletons/`.
2. Create the 5 missing `loading.tsx` files (`account`, `login`, `reset-password`, `cart`, `admin`).
3. Deduplicate `products/[slug]/{loading,page}.tsx` and wire storefront dynamic/cart routes (`account/page.tsx`, `login/page.tsx`, `reset-password/page.tsx`, `CartView.tsx`).
4. Wire `<AdminTableSkeleton />`, `<AdminEditorSkeleton />`, and `<AdminWorkspaceSkeleton showTabs={false} variant="editor" />` across the 14 `/admin/**` pages.
5. Extend `tests/storefront-navigation-cache.test.ts`, run `npm run drift:check && npm test && npm run build:check`, and update `docs/SESSION_STATE.md` + `CHANGELOG.md`.

---

## 3. Exact Change Instructions (Steps 1–3)

### Step 1 — Create Shared Skeleton Primitives (`src/components/skeletons/`)
All 5 files MUST omit `'use client'`, avoid `cookies()` / `next/headers`, use `aria-hidden="true"` + `animate-pulse motion-reduce:animate-none`, and stay strictly `< 250` LOC.

1. **`src/components/skeletons/ProductDetailSkeleton.tsx`:**
   ```tsx
   import React from 'react';

   export function ProductDetailSkeleton() {
     return (
       <div className="animate-pulse motion-reduce:animate-none" aria-hidden="true">
         <div className="mb-8 h-4 w-48 rounded bg-[var(--line)]" />
         <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
           <div className="lg:col-span-6">
             <div className="aspect-4/5 w-full rounded-3xl bg-[var(--surface)]" />
           </div>
           <div className="flex flex-col lg:col-span-6 gap-6">
             <div className="h-6 w-32 rounded bg-[var(--line)]" />
             <div className="h-16 w-3/4 rounded bg-[var(--line)]" />
             <div className="h-4 w-full rounded bg-[var(--line)]" />
             <div className="h-4 w-5/6 rounded bg-[var(--line)]" />
             <div className="mt-8 h-40 rounded-2xl bg-[var(--surface)]" />
           </div>
         </div>
       </div>
     );
   }
   ```

2. **`src/components/skeletons/AuthSkeletons.tsx`:**
   ```tsx
   import React from 'react';

   export function AuthFormBodySkeleton() {
     return (
       <div className="space-y-4 animate-pulse motion-reduce:animate-none" aria-hidden="true">
         <div className="h-10 rounded-xl bg-[var(--bg)] border border-[var(--line)]" />
         <div className="space-y-1.5">
           <div className="h-3 w-24 rounded bg-[var(--line)]" />
           <div className="h-10 rounded-xl bg-[var(--bg)] border border-[var(--line)]" />
         </div>
         <div className="space-y-1.5">
           <div className="h-3 w-20 rounded bg-[var(--line)]" />
           <div className="h-10 rounded-xl bg-[var(--bg)] border border-[var(--line)]" />
         </div>
         <div className="mt-2 h-11 rounded-xl bg-[var(--line)]" />
       </div>
     );
   }

   export function AuthCardSkeleton() {
     return (
       <main className="flex-1 flex items-center justify-center px-6 py-12">
         <div
           className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)] animate-pulse motion-reduce:animate-none"
           aria-hidden="true"
         >
           <div className="flex flex-col items-center gap-3 mb-6">
             <div className="h-5 w-28 rounded-full bg-[var(--line)]" />
             <div className="h-7 w-56 rounded bg-[var(--line)]" />
             <div className="h-3 w-64 rounded bg-[var(--line)]" />
           </div>
           <AuthFormBodySkeleton />
         </div>
       </main>
     );
   }
   ```

3. **`src/components/skeletons/AccountPortalSkeleton.tsx`:**
   ```tsx
   import React from 'react';

   export function AccountPortalSkeleton() {
     return (
       <div className="mx-auto max-w-4xl space-y-6 animate-pulse motion-reduce:animate-none" aria-hidden="true">
         <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--line)] pb-6">
           <div className="space-y-2">
             <div className="h-3 w-28 rounded bg-[var(--line)]" />
             <div className="h-8 w-44 rounded bg-[var(--line)]" />
             <div className="h-3 w-72 max-w-full rounded bg-[var(--line)]" />
           </div>
           <div className="h-9 w-24 rounded-xl bg-[var(--surface)] border border-[var(--line)]" />
         </div>
         <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-5">
           <div className="h-10 rounded bg-[var(--line)]" />
           <div className="h-10 rounded bg-[var(--line)]" />
           <div className="h-10 rounded bg-[var(--line)]" />
         </div>
         <div className="h-56 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/75" />
         <div className="h-44 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/75" />
         <div className="h-44 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/75" />
       </div>
     );
   }
   ```

4. **`src/components/skeletons/CartSkeleton.tsx`:**
   ```tsx
   import React from 'react';

   export function CartSkeleton() {
     return (
       <div className="flex flex-col gap-8 animate-pulse motion-reduce:animate-none" aria-hidden="true">
         <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between border-b border-[var(--line)] pb-6 gap-2">
           <div className="space-y-2">
             <div className="h-3 w-28 rounded bg-[var(--line)]" />
             <div className="h-9 w-56 max-w-full rounded bg-[var(--line)]" />
           </div>
           <div className="h-4 w-36 rounded bg-[var(--line)]" />
         </div>
         <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
           <div className="lg:col-span-7 space-y-4">
             <div className="h-28 rounded-2xl border border-[var(--line)] bg-[var(--surface)]" />
             <div className="h-28 rounded-2xl border border-[var(--line)] bg-[var(--surface)]" />
           </div>
           <div className="lg:col-span-5">
             <div className="h-72 rounded-2xl border border-[var(--line)] bg-[var(--surface)]" />
           </div>
         </div>
       </div>
     );
   }
   ```

5. **`src/components/skeletons/AdminSkeletons.tsx`:**
   ```tsx
   import React from 'react';

   export function AdminTableSkeleton() {
     return (
       <div className="space-y-4 animate-pulse motion-reduce:animate-none" aria-hidden="true">
         <div className="h-10 w-72 max-w-full rounded-xl bg-[var(--surface)] border border-[var(--line)]" />
         <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 p-4 space-y-3">
           <div className="h-8 rounded-lg bg-[var(--line)]/70" />
           <div className="h-11 rounded-lg bg-[var(--bg)]/70" />
           <div className="h-11 rounded-lg bg-[var(--bg)]/70" />
           <div className="h-11 rounded-lg bg-[var(--bg)]/70" />
           <div className="h-11 rounded-lg bg-[var(--bg)]/70" />
         </div>
       </div>
     );
   }

   export function AdminEditorSkeleton() {
     return (
       <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 animate-pulse motion-reduce:animate-none" aria-hidden="true">
         <div className="lg:col-span-7 h-80 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50" />
         <div className="lg:col-span-5 h-64 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50" />
       </div>
     );
   }

   export function AdminWorkspaceSkeleton({
     showTabs = true,
     variant = 'table',
   }: {
     showTabs?: boolean;
     variant?: 'table' | 'editor';
   }) {
     return (
       <div className="flex flex-col gap-6 animate-pulse motion-reduce:animate-none" aria-hidden="true">
         {showTabs && (
           <div className="flex gap-2 overflow-hidden border-b border-[var(--line)] pb-3">
             <div className="h-8 w-20 rounded-full bg-[var(--surface)]" />
             <div className="h-8 w-24 rounded-full bg-[var(--surface)]" />
             <div className="h-8 w-20 rounded-full bg-[var(--surface)]" />
             <div className="h-8 w-20 rounded-full bg-[var(--surface)]" />
             <div className="h-8 w-24 rounded-full bg-[var(--surface)]" />
           </div>
         )}
         <div className="flex items-end justify-between gap-4">
           <div className="space-y-2">
             <div className="h-7 w-52 max-w-full rounded bg-[var(--line)]" />
             <div className="h-3 w-72 max-w-full rounded bg-[var(--line)]" />
           </div>
           <div className="h-9 w-32 rounded-xl bg-[var(--surface)] border border-[var(--line)]" />
         </div>
         {variant === 'editor' ? <AdminEditorSkeleton /> : <AdminTableSkeleton />}
       </div>
     );
   }
   ```

---

### Step 2 — Create Missing `loading.tsx` Files (5 Files)
1. **`src/app/(storefront)/account/loading.tsx`:** `<main className="page-container flex-1 py-10 sm:py-14"><AccountPortalSkeleton /></main>`.
2. **`src/app/(storefront)/login/loading.tsx`:** returns `<AuthCardSkeleton />`.
3. **`src/app/(storefront)/reset-password/loading.tsx`:** returns `<AuthCardSkeleton />`.
4. **`src/app/(storefront)/cart/loading.tsx`:** `<main className="page-container py-8 sm:py-12 mb-20"><CartSkeleton /></main>`.
5. **`src/app/admin/loading.tsx`:** returns `<AdminWorkspaceSkeleton />`.

---

### Step 3 — Deduplicate `products/[slug]` & Update Storefront Dynamic + Cart Fallbacks
1. **`src/app/(storefront)/products/[slug]/loading.tsx` (`Lines 1–21`):**
   - **Delete** duplicated JSX inside `ProductDetailLoading`; wrap `<ProductDetailSkeleton />` imported from `../../../../components/skeletons/ProductDetailSkeleton.tsx` inside `<main className="page-container py-8 sm:py-12 mb-20">`.
2. **`src/app/(storefront)/products/[slug]/page.tsx` (`Lines 36–54` & `99`):**
   - **Delete** local `function ProductDetailSkeleton()` (`Lines 36–54`) and import `ProductDetailSkeleton` from `../../../../components/skeletons/ProductDetailSkeleton.tsx` (used identically on `Line 99`).
3. **`src/app/(storefront)/account/page.tsx` (`Lines 43–49`):**
   - **Current:**
     ```tsx
           <Suspense
             fallback={
               <div className="mx-auto max-w-4xl h-96 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />
             }
           >
     ```
   - **Replace with:** `<Suspense fallback={<AccountPortalSkeleton />}>`.
4. **`src/app/(storefront)/login/page.tsx` (`Line 50`) & `src/app/(storefront)/reset-password/page.tsx` (`Line 46`):**
   - **Current:** `<Suspense fallback={<div className="h-52 rounded-xl bg-[var(--bg)]/50 animate-pulse" />}>`
   - **Replace with:** `<Suspense fallback={<AuthFormBodySkeleton />}>` imported from `../../../components/skeletons/AuthSkeletons.tsx`.
5. **`src/components/cart/CartView.tsx` (`Lines 24–32`):**
   - **Current:**
     ```tsx
       if (!isHydrated) {
         return (
           <div className="flex min-h-[360px] items-center justify-center rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-12">
             <div className="font-mono text-xs uppercase tracking-widest text-[var(--muted)] animate-pulse">
               {c.loading}
             </div>
           </div>
         );
       }
     ```
   - **Replace with:** `if (!isHydrated) { return <CartSkeleton />; }` imported from `../skeletons/CartSkeleton.tsx`. (Leave `c.loading` in `journal-cart.ts` untouched so `tests/i18n.test.ts` and existing consumers stay unchanged.)

---

### Step 4 — Replace Flat `<Suspense>` Boxes Across All 14 `/admin/**` Pages
1. **5 Admin Table Pages (`<AdminTableSkeleton />` from `AdminSkeletons.tsx`):**
   - `src/app/admin/page.tsx` (`Line 22`), `src/app/admin/journal/page.tsx` (`Line 37`), `src/app/admin/notes/page.tsx` (`Line 29`), `src/app/admin/users/page.tsx` (`Line 29`), `src/app/admin/vessels/page.tsx` (`Line 23`).
   - **Current:**
     ```tsx
     <Suspense fallback={<div className="h-64 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
     ```
   - **Replace with:** `<Suspense fallback={<AdminTableSkeleton />}>`.

2. **7 Admin Studio & New-Form Pages (`<AdminEditorSkeleton />` from `AdminSkeletons.tsx`):**
   - `src/app/admin/hero/page.tsx` (`Line 31`), `src/app/admin/highlights/page.tsx` (`Line 50`), `src/app/admin/guide/page.tsx` (`Line 40`), `src/app/admin/teasers/page.tsx` (`Line 36`), `src/app/admin/settings/page.tsx` (`Line 23`), `src/app/admin/products/new/page.tsx` (`Line 16`), `src/app/admin/journal/new/page.tsx` (`Line 15`).
   - **Current:**
     ```tsx
     <Suspense fallback={<div className="h-96 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
     ```
   - **Replace with:** `<Suspense fallback={<AdminEditorSkeleton />}>`.

3. **2 Admin Dynamic Edit Pages (`<AdminWorkspaceSkeleton showTabs={false} variant="editor" />`):**
   - `src/app/admin/products/[id]/edit/page.tsx` (`Line 72`) & `src/app/admin/journal/[id]/edit/page.tsx` (`Line 46`) — `<Suspense>` wraps both `<AdminPageHeader />` (which displays async `entityLabel`) and the form coordinator.
   - **Current (`edit/page.tsx`):**
     ```tsx
     <Suspense fallback={<div className="h-96 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
     ```
   - **Replace with:** `<Suspense fallback={<AdminWorkspaceSkeleton showTabs={false} variant="editor" />}>`.

---

### Step 5 — Add Contract Tests (`tests/storefront-navigation-cache.test.ts`) & Sync Docs
1. **Current tail (`tests/storefront-navigation-cache.test.ts#L86-L96`):**
   ```ts
     assert.match(layout, /<Header\s*\/>[\s\S]*<SiteFooter\s*\/>/);
     assert.doesNotMatch(adminLayout, /StorefrontSurface|SiteFooter|<Header/);
     assert.doesNotMatch(catalogLib, /from\s+['"]next\/cache['"]/);
     assert.doesNotMatch(journalLib, /from\s+['"]next\/cache['"]/);
     assert.match(storefrontCache, /use cache/);
     assert.match(pendingComp, /useLinkStatus/);
     assert.match(dock, /<NavLinkPending\s+variant="dock"\s*\/>/);
     assert.match(header, /<NavLinkPending\s+variant="underline"\s*\/>/);
     assert.doesNotMatch(header, /<nav[^>]*>[\s\S]*?<NavLinkPending[\s\S]*?<\/nav>/);
     assert.doesNotMatch(pendingComp, /[\u{1F300}-\u{1FAFF}]/u);
   });
   ```
   **Append a test** asserting:
   - All 5 new `loading.tsx` files (`account`, `login`, `reset-password`, `cart`, `admin`) exist and import from `src/components/skeletons/`.
   - `products/[slug]/loading.tsx` and `products/[slug]/page.tsx` both import shared `ProductDetailSkeleton` (zero local `function ProductDetailSkeleton()` inside `page.tsx`).
   - All 5 files under `src/components/skeletons/` include `aria-hidden="true"` and `motion-reduce:animate-none`, and contain zero `'use client'`, zero `cookies()`, and zero `next/headers`.
   - `CartView.tsx` renders `<CartSkeleton />` when `!isHydrated`.
   - Zero flat `h-64 rounded-2xl`, `h-96 rounded-2xl`, or `h-52 rounded-xl` placeholders remain across `/admin/**`, `/account`, `/login`, and `/reset-password`.

2. Update `docs/SESSION_STATE.md` and `CHANGELOG.md` after all gates pass.

---

## 4. Acceptance Criteria Checklist

- [x] `src/components/skeletons/{ProductDetailSkeleton,AuthSkeletons,AccountPortalSkeleton,CartSkeleton,AdminSkeletons}.tsx` exist, contain zero `'use client'` or `cookies()`, and include `aria-hidden="true"` + `motion-reduce:animate-none`.
- [x] `src/app/(storefront)/{account,login,reset-password,cart}/loading.tsx` and `src/app/admin/loading.tsx` exist and match inner `<Suspense>` / `CartView` skeletons cleanly.
- [x] `ProductDetailSkeleton` has 1 definition and 2 consumers (`products/[slug]/loading.tsx` & `page.tsx`).
- [x] All 14 `/admin/**` `<Suspense>` fallbacks use `AdminTableSkeleton`, `AdminEditorSkeleton`, or `AdminWorkspaceSkeleton showTabs={false} variant="editor"`.
- [x] `npm run drift:check` (`✅ No drift detected`, all files `<= 250` LOC), `npm test` (`fail 0`), and `npm run build:check` (`tsc --noEmit && next build`, exit `0`, static routes preserved) all pass.



