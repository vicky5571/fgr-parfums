# Implementation Plan: Catalog Instant Multi-Field Search & URL Filter

- **Date:** 2026-11-22
- **Status:** Complete (Implemented & Verified)
- **Spec:** docs/superpowers/specs/2026-11-22-catalog-instant-search-design.md
- **Refs:** ADR-0020

---

## 1. Overview & File Manifest

This plan details the phased execution to introduce an instant, multi-field search bar on the `/catalog` page, seamlessly integrated with existing category and olfactory note filters.

| Target File | Operation | LOC Target | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/components/catalog/CatalogSearchBar.tsx` | Create | ~65 LOC | Atomic search input component with SVG lens icon and clear button. |
| `src/components/catalog/CatalogViewer.tsx` | Modify | < 140 LOC | Coordinates multi-field filtering logic, local typing state, and debounced URL sync. |

---

## 2. Phased Execution Tasks

### Phase 1: Component Scaffolding (`CatalogSearchBar.tsx`)
- [x] Task 1.1: Create `src/components/catalog/CatalogSearchBar.tsx`:
  - Mark with `'use client'`.
  - Accept `CatalogSearchBarProps` (`value`, `onChange`, `onClear`, `placeholder`, `className`).
  - Render dark atelier input container with SVG search lens icon on left.
  - Render clear button (`✕`) on right when `value.length > 0`.
  - Ensure zero emoji compliance and full accessibility attributes (`aria-label`).

### Phase 2: CatalogViewer Integration & URL Sync (`CatalogViewer.tsx`)
- [x] Task 2.1: Import `CatalogSearchBar` into `src/components/catalog/CatalogViewer.tsx`.
- [x] Task 2.2: Add `searchQuery` state initialized from `useSearchParams().get('q') || ''`.
- [x] Task 2.3: Implement multi-field filtering inside `useMemo` (matching `name`, `slug`, `tagline`, `description`, and pyramid `notes`).
- [x] Task 2.4: Implement 300ms debounced URL parameter synchronization with `router.replace(..., { scroll: false })`.
- [x] Task 2.5: Mount `CatalogSearchBar` right above the `CategoryFilter`.
- [x] Task 2.6: Update empty state to reset `searchQuery`, `selectedCategory`, and `selectedNote`.
- [x] Task 2.7: Ensure `CatalogViewer.tsx` line count remains strictly below 140 LOC (< 250 LOC invariant).

### Phase 3: Verification & Invariant Enforcement
- [x] Task 3.1: Execute `npm run drift:check` — verify zero drift, SSOT adherence, and LOC constraints.
- [x] Task 3.2: Execute `npm test` — verify all 44 unit tests pass with zero failures.
- [x] Task 3.3: Execute `npm run build:check` — verify Next.js production build succeeds with clean static prerendering.
- [x] Task 3.4: Author execution-ready handover document `docs/superpowers/handover-catalog-instant-search.md`.

