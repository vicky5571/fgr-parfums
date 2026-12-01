# Specification: Product Detail Admin Edit Quick-Access Button

- **Date:** 2026-12-01
- **Status:** Approved Scope (`Checkpoint 2`) — Locked Contract
- **ADR:** [ADR-0052](../../adr/0052-product-detail-admin-edit-quick-access.md)
- **Specs Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Executive Summary & Scope
- **In Scope:** Extract `useIsBackofficeUser()` into `src/lib/use-backoffice-auth.ts`, refactor [AdminNavButton.tsx](../../../src/components/common/AdminNavButton.tsx) to use it, add [AdminProductEditButton.tsx](../../../src/components/product/AdminProductEditButton.tsx), add EN/ID `editProductAria(name)` in `src/lib/i18n/catalog.ts`, and mount the Pencil icon beside `<h1>` (`align right`) inside [ProductDetailHeader.tsx](../../../src/components/product/ProductDetailHeader.tsx).
- **Non-Goals:** Changes to `/admin/products/[id]/edit`, middleware, RLS, database schemas, `/catalog`, or `/journal`.

## 2. Component & Hook Contracts
1. **`src/lib/use-backoffice-auth.ts` (`< 65` LOC):**
   - `export function useIsBackofficeUser(): boolean`
   - Initializes `useState(false)` (SSR parity). On mount/pathname change, checks `supabase.auth.getSession()` when `isSupabaseConfigured()` is true (subscribing to `onAuthStateChange`), or `isBackofficeRole(parseRoleFromCookieString(document.cookie))` offline, plus `fgr-auth-changed` window event.
2. **`src/components/product/AdminProductEditButton.tsx` (`< 45` LOC):**
   - Props: `{ productId: string; productName: string }`.
   - Returns `null` when `!isBackofficeUser`.
   - Renders `<a href={`/admin/products/${productId}/edit`} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className="touch-target mt-1 inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--gold-border)] hover:bg-[var(--gold-soft)] hover:text-[var(--gold-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">` with an inline SVG Pencil icon (`16×16px`, `aria-hidden="true"`).
3. **`src/components/product/ProductDetailHeader.tsx` (`< 80` LOC):**
   - Replace standalone `<h1 className="mt-4 ...">` with:
     ```tsx
     <div className="mt-4 flex items-start justify-between gap-4">
       <h1 className="min-w-0 font-serif type-page-display font-normal tracking-tight text-[var(--ink)]">
         {product.name}
       </h1>
       <AdminProductEditButton productId={product.id} productName={product.name} />
     </div>
     ```

## 3. Edge Cases & Acceptance Criteria
- **Anonymous / Customer User:** `isBackofficeUser === false` -> renders `null`; `/products/[slug]` remains `○` static.
- **Admin Signs Out in Another Tab:** `onAuthStateChange` / `fgr-auth-changed` sets `false` -> button hides; direct `/admin/products/[id]/edit` access blocked by middleware & RLS.
- **320px Mobile:** `min-w-0` on `<h1>` + `shrink-0` on button prevents horizontal overflow.
- **Gates:** `npm run drift:check` (`< 250` LOC, zero emojis), `npm test`, `npm run build:check`.

