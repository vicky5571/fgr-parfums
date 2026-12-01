# Implementation Plan: Product Detail Admin Edit Quick-Access Button

- **Date:** 2026-12-01
- **Status:** Ready for Execution (`Checkpoint 3` Approved — Planning-Only Session)
- **ADR:** [ADR-0052](../../adr/0052-product-detail-admin-edit-quick-access.md)
- **Spec:** [2026-12-01-product-detail-admin-edit-quick-access-design.md](../specs/2026-12-01-product-detail-admin-edit-quick-access-design.md)
- **Handover:** [handover-product-detail-admin-edit-quick-access.md](handover-product-detail-admin-edit-quick-access.md)
- **Plans Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Manifest & LOC Budget

| File Path | Action | Responsibility | Current -> Target LOC (< 250) |
| :--- | :--- | :--- | :--- |
| `src/lib/use-backoffice-auth.ts` | Create | Shared `useIsBackofficeUser()` client hook (Supabase session + `fgr_ui_role` cookie + `fgr-auth-changed`) | `New -> ~60 LOC` |
| [src/components/common/AdminNavButton.tsx](../../../src/components/common/AdminNavButton.tsx) | Modify | Consume `useIsBackofficeUser()` instead of inline auth `useEffect` | `101 -> ~52 LOC` |
| [src/lib/i18n/catalog.ts](../../../src/lib/i18n/catalog.ts) | Modify | Add `editProductAria: (name: string) => string` in `en` and `id` | `~180 -> ~184 LOC` |
| `src/components/product/AdminProductEditButton.tsx` | Create | Admin-only Pencil icon link to `/admin/products/${productId}/edit` (`target="_blank" rel="noopener noreferrer"`) | `New -> ~42 LOC` |
| [src/components/product/ProductDetailHeader.tsx](../../../src/components/product/ProductDetailHeader.tsx) | Modify | Wrap `<h1>` + `<AdminProductEditButton />` in `mt-4 flex items-start justify-between gap-4` | `69 -> ~75 LOC` |
| `tests/product-edit-button.test.ts` | Create | Pure Node contract test verifying shared hook reuse, `target="_blank"`, zero emojis, and `< 250` LOC | `New -> ~45 LOC` |

## 2. Phases
- **Phase 1:** Create `src/lib/use-backoffice-auth.ts`, refactor `AdminNavButton.tsx`, add `editProductAria` in `src/lib/i18n/catalog.ts`.
- **Phase 2:** Create `AdminProductEditButton.tsx`, mount in `ProductDetailHeader.tsx`, add `tests/product-edit-button.test.ts`, and run `npm run drift:check`, `npm test`, and `npm run build:check`.

