# Handover: Storefront Product Detail & Catalog Admin Edit Quick-Access Button

- **Status:** Completed & Synchronized (Product Detail + Catalog Card Implementation)
- **Date:** 2026-12-01
- **ADR:** `docs/adr/0052-product-detail-admin-edit-quick-access.md`
- **Spec:** `docs/superpowers/specs/2026-12-01-product-detail-admin-edit-quick-access-design.md`
- **Plan:** `docs/superpowers/plans/2026-12-01-product-detail-admin-edit-quick-access.md`
- **Refs:** ADR-0005, ADR-0006, ADR-0014, ADR-0019, ADR-0041, ADR-0045, ADR-0052

---

## 1. File Manifest & Architectural Guardrails
1. `src/lib/use-backoffice-auth.ts` — Module-level `useSyncExternalStore` singleton exporting `useIsBackofficeUser(): boolean` (`getServerSnapshot() => false`).
2. `src/components/common/AdminNavButton.tsx` — Consumes `useIsBackofficeUser()`.
3. `src/lib/i18n/catalog.ts` — Defines `editProductAria` (`EN`: `Edit ${name} in backoffice`, `ID`: `Edit ${name} di backoffice`).
4. `src/components/product/AdminProductEditButton.tsx` — Pencil icon `<a target="_blank" rel="noopener noreferrer">` with `variant?: 'detail' | 'card'`.
5. `src/components/product/ProductDetailHeader.tsx` — Flex row beside `<h1>` (`variant="detail"` default).
6. `src/components/catalog/ProductCard.tsx` — `<article>` root, stretched overlay `<Link>` inside `<h3>` (`after:z-10`), and sibling `<AdminProductEditButton variant="card" />` (`z-20`).
7. `tests/product-edit-button.test.ts` — Pure-Node contract + React `renderToString` SSR verification.

**Do Not Regress (Critical Invariants):**
- **No `cookies()` in storefront routes:** Keep `src/app/(storefront)/products/[slug]/page.tsx` and `src/app/(storefront)/catalog/page.tsx` free of dynamic headers/cookies (`○` static).
- **No extensionless `'next/navigation'` inside `use-backoffice-auth.ts`:** Pure-Node `--experimental-strip-types` SSR tests import `useIsBackofficeUser` directly.
- **No `relative` / `z-*` on `ProductCard`'s outer text wrapper `<div className="flex flex-col pt-3.5 pb-2 gap-1">`:** The title link's `after:absolute after:inset-0` must anchor to `<article>` so clicking the bottle photo still navigates to `/products/[slug]`.
- **No `isolate` on `<article>` inside `ProductCard.tsx`:** Grid-level `isolate` on `CatalogViewer.tsx` keeps `.pcard-glow` (`z-0`) stacked behind neighboring cards (`ADR-0006`).
- **Keep `/admin/products/[id]/edit/page.tsx`, `src/middleware.ts`, and `supabase/` protected:** UI shortcut never weakens server RBAC/RLS.

## 2. Shipped Integration Summary

### Product Detail (`src/components/product/ProductDetailHeader.tsx`)
```tsx
      <div className="mt-4 flex items-start justify-between gap-4">
        <h1 className="min-w-0 font-serif type-page-display font-normal tracking-tight text-[var(--ink)]">
          {product.name}
        </h1>
        <AdminProductEditButton productId={product.id} productName={product.name} />
      </div>
```
- Uses `variant = 'detail'` (`mt-1.5 sm:mt-3 lg:mt-4 h-9 w-9 sm:h-10 sm:w-10`, `h-4 w-4` SVG).

### Catalog Grid Cards (`src/components/catalog/ProductCard.tsx`)
```tsx
      <div className="flex flex-col pt-3.5 pb-2 gap-1">
        <p className="relative z-[1] ...">...</p>

        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 font-serif text-xl sm:text-2xl font-normal text-[var(--ink)] tracking-tight leading-snug group-hover:text-[var(--accent)] transition-colors">
            <Link
              href={`/products/${product.slug}`}
              className="after:content-[''] after:absolute after:inset-0 after:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              {product.name}
            </Link>
          </h3>
          <AdminProductEditButton
            productId={product.id}
            productName={product.name}
            variant="card"
          />
        </div>
```
- Uses `variant = 'card'` (`relative z-20 mt-0.5 h-8 w-8`, `h-3.5 w-3.5` SVG).

## 3. Verification Gates
- `npm run drift:check` — zero drift (`< 250` LOC, zero emojis).
- `npm test` — `128/128` passing.
- `npm run build:check` — TypeScript + Next.js production build clean.

