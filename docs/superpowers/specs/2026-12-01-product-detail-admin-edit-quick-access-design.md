# Specification: Storefront Product Detail & Catalog Admin Edit Quick-Access Button

- **Date:** 2026-12-01
- **Status:** Implemented & Verified (`Checkpoint 2` + Catalog Card Extension)
- **ADR:** [ADR-0052](../../adr/0052-product-detail-admin-edit-quick-access.md)
- **Specs Directory:** [README.md](README.md)

---

<!-- Updated to match shipped Product Detail & Catalog implementation -->

## 1. Executive Summary & Scope
- **In Scope:**
  - Module-level singleton auth hook `useIsBackofficeUser()` in [`src/lib/use-backoffice-auth.ts`](../../../src/lib/use-backoffice-auth.ts) shared across [AdminNavButton.tsx](../../../src/components/common/AdminNavButton.tsx) and [AdminProductEditButton.tsx](../../../src/components/product/AdminProductEditButton.tsx).
  - EN/ID `editProductAria(name)` localization in [`src/lib/i18n/catalog.ts`](../../../src/lib/i18n/catalog.ts) (`Edit ${name} in backoffice` / `Edit ${name} di backoffice`).
  - Mounting `<AdminProductEditButton />` beside `<h1>` in [ProductDetailHeader.tsx](../../../src/components/product/ProductDetailHeader.tsx) (`variant="detail"`, default) and beside `<h3>` on every card in [ProductCard.tsx](../../../src/components/catalog/ProductCard.tsx) (`variant="card"`) on `/catalog`.
- **Non-Goals:** Changes to `/admin/products/[id]/edit`, middleware, RLS, database schemas, `/journal`, or homepage product highlight slides.

## 2. Component & Hook Contracts
1. **`src/lib/use-backoffice-auth.ts` (`76` LOC):**
   - `export function useIsBackofficeUser(): boolean`
   - Implemented via `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` with module-level state (`memoryIsBackoffice`, `listeners`, `initialized`, `supabaseSubscribed`) and `getServerSnapshot()` returning `false` (SSR parity).
   - First browser subscriber triggers `ensureInitialized()`, attaching one `fgr-auth-changed` window listener and invoking `checkAuthState()`: when `isSupabaseConfigured()` is `true`, calls `supabase.auth.getSession()` and subscribes once to `supabase.auth.onAuthStateChange`; in memory/fallback mode, parses `fgr_ui_role` cookie via `isBackofficeRole(parseRoleFromCookieString(document.cookie))`.
   - Zero `next/navigation` import so pure-Node `--experimental-strip-types` SSR tests run without ESM module errors.
2. **`src/components/product/AdminProductEditButton.tsx` (`56` LOC):**
   - Props: `{ productId: string; productName: string; variant?: 'detail' | 'card' }` (default `variant = 'detail'`).
   - Returns `null` when `!isBackofficeUser`.
   - Variant classes:
     - `'detail'`: `mt-1.5 sm:mt-3 lg:mt-4 h-9 w-9 sm:h-10 sm:w-10` with `h-4 w-4` inline Pencil SVG (aligned optically with `.type-page-display` cap-height across breakpoints).
     - `'card'`: `relative z-20 mt-0.5 h-8 w-8` with `h-3.5 w-3.5` inline Pencil SVG (sits above card stretched link `z-10`).
   - Renders `<a href={`/admin/products/${productId}/edit`} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={`touch-target ${sizeClasses} inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--gold-border)] hover:bg-[var(--gold-soft)] hover:text-[var(--gold-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]`}>` (`aria-hidden="true"` on SVG).
3. **`src/components/product/ProductDetailHeader.tsx` (`73` LOC):**
   - Renders `<h1>` beside `<AdminProductEditButton />`:
     ```tsx
     <div className="mt-4 flex items-start justify-between gap-4">
       <h1 className="min-w-0 font-serif type-page-display font-normal tracking-tight text-[var(--ink)]">
         {product.name}
       </h1>
       <AdminProductEditButton productId={product.id} productName={product.name} />
     </div>
     ```
4. **`src/components/catalog/ProductCard.tsx` (`119` LOC):**
   - Root element is `<article className="group relative flex flex-col h-full transition-all duration-300">` (omits `isolate` so `CatalogViewer.tsx` grid `isolate` preserves `.pcard-glow` `z-0` behind neighboring cards).
   - 4:5 image container sits at `relative z-[1]`.
   - Typography wrapper `<div className="flex flex-col pt-3.5 pb-2 gap-1">` MUST remain un-positioned so `<Link href={`/products/${product.slug}`}>` inside `<h3>` stretches cleanly to `<article>` bounds via `after:content-[''] after:absolute after:inset-0 after:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]`.
   - Lines 1, 3, and 4 sit at `relative z-[1]` above `.pcard-glow` and beneath the stretched link.
   - Line 2 renders `<div className="flex items-start justify-between gap-2">` containing `<h3 className="min-w-0 font-serif text-xl sm:text-2xl ..."><Link ...>{product.name}</Link></h3>` followed cleanly by `<AdminProductEditButton productId={product.id} productName={product.name} variant="card" />` (`z-20`), ensuring zero nested `<a>` elements and non-overlapping pointer/keyboard targets.

## 3. Edge Cases, Invariants & Acceptance Criteria
- **Anonymous / Customer User:** `useIsBackofficeUser()` returns `false` on SSR and after client mount -> `AdminProductEditButton` renders `null`; zero visual change on `/catalog` or `/products/[slug]`, and both routes remain `○` static.
- **Multi-Card `/catalog` Scaling:** N product cards share 1 `getSession()` call and 1 auth listener via the singleton store.
- **Admin Signs Out in Another Tab:** `onAuthStateChange` / `fgr-auth-changed` updates `memoryIsBackoffice = false` -> all Pencil buttons disappear simultaneously; `/admin/products/[id]/edit` remains protected by middleware & RLS.
- **Interactive Separation & Nested Anchor Prevention:** Clicking the `z-20` Pencil link opens `/admin/products/[id]/edit` in a new tab without triggering the card's stretched `<Link>` (`z-10`); `</Link></h3>` closes strictly before `<AdminProductEditButton />`.
- **320px Mobile:** `min-w-0` on `<h1>` / `<h3>` + `shrink-0` on `AdminProductEditButton` prevents horizontal overflow even on long product names; `.touch-target` preserves accessible mobile hit areas.
- **Verification Gates:** `npm run drift:check` (`< 250` LOC, zero emojis), `npm test`, and `npm run build:check`.
