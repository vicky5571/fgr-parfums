# Implementation Plan: Storefront Product Detail & Catalog Admin Edit Quick-Access Button

- **Date:** 2026-12-01
- **Status:** Implemented & Verified (`Checkpoint 3` + Catalog Card Extension Complete)
- **ADR:** [ADR-0052](../../adr/0052-product-detail-admin-edit-quick-access.md)
- **Spec:** [2026-12-01-product-detail-admin-edit-quick-access-design.md](../specs/2026-12-01-product-detail-admin-edit-quick-access-design.md)
- **Handover:** [handover-product-detail-admin-edit-quick-access.md](handover-product-detail-admin-edit-quick-access.md)
- **Plans Directory:** [README.md](README.md)

---

## 1. File Manifest & LOC Budget

| File Path | Action | Responsibility | Final Measured LOC (< 250) |
| :--- | :--- | :--- | :--- |
| [src/lib/use-backoffice-auth.ts](../../../src/lib/use-backoffice-auth.ts) | Create & Refactor | Module-level `useSyncExternalStore` singleton exporting `useIsBackofficeUser()` without `next/navigation` | `76 LOC` |
| [src/components/common/AdminNavButton.tsx](../../../src/components/common/AdminNavButton.tsx) | Modify | Consume `useIsBackofficeUser()` instead of inline auth `useEffect` | `49 LOC` |
| [src/lib/i18n/catalog.ts](../../../src/lib/i18n/catalog.ts) | Modify | Add `editProductAria: (name: string) => string` in `en` and `id` | `119 LOC` |
| [src/components/product/AdminProductEditButton.tsx](../../../src/components/product/AdminProductEditButton.tsx) | Create & Extend | Admin-only Pencil icon link to `/admin/products/${productId}/edit` (`variant?: 'detail' \| 'card'`, `target="_blank"`) | `56 LOC` |
| [src/components/product/ProductDetailHeader.tsx](../../../src/components/product/ProductDetailHeader.tsx) | Modify | Mount `<AdminProductEditButton />` beside `<h1 className="min-w-0 ...">` in `mt-4 flex items-start justify-between gap-4` | `73 LOC` |
| [src/components/catalog/ProductCard.tsx](../../../src/components/catalog/ProductCard.tsx) | Modify | Convert card root to `<article>`, add stretched-overlay `<Link>` inside `<h3>` (`after:z-10`), mount `variant="card"` beside `<h3>` (`z-20`) | `119 LOC` |
| [tests/product-edit-button.test.ts](../../../tests/product-edit-button.test.ts) | Create & Extend | Pure-Node contract + React `renderToString` SSR safety tests for `detail`, `card`, singleton store, and zero nested `<a>` | `59 LOC` |

## 2. Phases
- [x] **Phase 1 (Shared Hook & Product Detail Quick-Edit):** Extract `useIsBackofficeUser()` into `src/lib/use-backoffice-auth.ts`, refactor `AdminNavButton.tsx`, add `editProductAria` in `src/lib/i18n/catalog.ts`, create `AdminProductEditButton.tsx`, mount beside `<h1>` in `ProductDetailHeader.tsx`, and tune optical top alignment (`mt-1.5 sm:mt-3 lg:mt-4`).
- [x] **Phase 2 (Catalog Card Extension & Singleton Store):** Refactor `use-backoffice-auth.ts` to `useSyncExternalStore` singleton (zero `next/navigation` import), add `variant="card"` (`relative z-20 mt-0.5 h-8 w-8`, icon `h-3.5 w-3.5`) to `AdminProductEditButton.tsx`, and restructure `ProductCard.tsx` (`<article>` + stretched title `<Link>` + sibling `variant="card"`).
- [x] **Phase 3 (Verification):** Add SSR + catalog card assertions in `tests/product-edit-button.test.ts` and verify `npm run drift:check` (`✅ No drift detected`), `npm test` (`128/128` passing), and `npm run build:check` (`tsc --noEmit && next build`, `40/40` static pages, `/catalog` & `/products/[slug]` kept `○` static).

