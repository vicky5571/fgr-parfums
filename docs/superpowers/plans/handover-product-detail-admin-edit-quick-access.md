# Handover: Product Detail Admin Edit Quick-Access Button

- **Status:** Execution-Ready (`Planning-Only Session Complete`)
- **Date:** 2026-12-01
- **ADR:** `docs/adr/0052-product-detail-admin-edit-quick-access.md`
- **Spec:** `docs/superpowers/specs/2026-12-01-product-detail-admin-edit-quick-access-design.md`
- **Plan:** `docs/superpowers/plans/2026-12-01-product-detail-admin-edit-quick-access.md`
- **Refs:** ADR-0014, ADR-0019, ADR-0041, ADR-0045, ADR-0052

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Manifest & Do-Not-Touch List
1. `src/lib/use-backoffice-auth.ts` *(Create)* — Shared `useIsBackofficeUser()` hook.
2. `src/components/common/AdminNavButton.tsx` *(Modify)* — Replace inline `useEffect` with `useIsBackofficeUser()`.
3. `src/lib/i18n/catalog.ts` *(Modify)* — Add `editProductAria` (`EN`: `Edit ${name} in backoffice`, `ID`: `Edit ${name} di backoffice`).
4. `src/components/product/AdminProductEditButton.tsx` *(Create)* — Pencil icon `<a target="_blank" rel="noopener noreferrer">`.
5. `src/components/product/ProductDetailHeader.tsx` *(Modify)* — Flex row beside `<h1>`.
6. `tests/product-edit-button.test.ts` *(Create)* — Pure Node contract tests.

**Do Not Touch:** `src/app/(storefront)/products/[slug]/page.tsx` (must stay `○` static without `cookies()`), `src/app/admin/products/[id]/edit/page.tsx`, `src/middleware.ts`, `supabase/`.

## 2. Exact Change Instructions

### Step 1 — Create `src/lib/use-backoffice-auth.ts`
Move `AdminNavButton.tsx:21-70` into `export function useIsBackofficeUser(): boolean`.

### Step 2 — Refactor `src/components/common/AdminNavButton.tsx`
Replace `const [isAdmin, setIsAdmin] = useState(false);` + `useEffect(...)` (`lines 21-70`) with `const isAdmin = useIsBackofficeUser();`.

### Step 3 — Create `src/components/product/AdminProductEditButton.tsx`
Render `null` when `!useIsBackofficeUser()`. Otherwise render `<a href={`/admin/products/${productId}/edit`} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className="touch-target mt-1 inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--gold-border)] hover:bg-[var(--gold-soft)] hover:text-[var(--gold-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">` with an inline 16×16 Pencil SVG (`aria-hidden="true"`).

### Step 4 — Update `src/components/product/ProductDetailHeader.tsx`
Current (`lines 54-56`):
```tsx
      <h1 className="mt-4 font-serif type-page-display font-normal tracking-tight text-[var(--ink)]">
        {product.name}
      </h1>
```
Replace with:
```tsx
      <div className="mt-4 flex items-start justify-between gap-4">
        <h1 className="min-w-0 font-serif type-page-display font-normal tracking-tight text-[var(--ink)]">
          {product.name}
        </h1>
        <AdminProductEditButton productId={product.id} productName={product.name} />
      </div>
```

### Step 5 — Verify
Run `npm run drift:check`, `npm test`, and `npm run build:check`.

