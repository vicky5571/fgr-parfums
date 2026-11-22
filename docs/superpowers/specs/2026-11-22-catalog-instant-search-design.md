# Technical Specification: Catalog Instant Multi-Field Search & URL Filter Architecture

- **Date:** 2026-11-22
- **Status:** Draft
- **Refs:** ADR-0001, ADR-0003, ADR-0005, ADR-0007, ADR-0020

---

## 1. Executive Summary & User Experience Flow

This specification defines the engineering contracts, state management, and algorithmic filtering for the Catalog Instant Multi-Field Search bar on the `/catalog` route. The search bar empowers fragrance connoisseurs to instantly filter artisan fragrances by title, olfactory narrative, tagline, or pyramid notes, while synchronizing query parameters to the URL for shareability across WhatsApp without degrading static site generation (SSG) performance.

### 1.1 UX Flow & Interactions

```
+---------------------------------------------------------------------------------+
|                       USER TYPES IN SEARCH INPUT (e.g. "cendana")               |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                         Local State Updated Immediately                         |
|                 (Instant 60fps typing response, 0ms input latency)              |
+---------------------------------------------------------------------------------+
                         /                               \
                        v                                 v
+-----------------------------------------------+   +-----------------------------+
|    Client-Side Multi-Field In-Memory Filter   |   |   Debounced URL Param Sync  |
|  - Matches name, tagline, description         |   |   (300ms timer via          |
|  - Matches top, middle, base pyramid notes    |   |    router.replace without   |
|  - Intersects with Category & Note Filters    |   |    reloading or scrolling)  |
+-----------------------------------------------+   +-----------------------------+
                        |                                         |
                        v                                         v
+-----------------------------------------------+   +-----------------------------+
|   Product Grid Updates with Match Count       |   | URL updated to:             |
|   (or Empty State with "Reset" action)        |   | /catalog?q=cendana          |
+-----------------------------------------------+   +-----------------------------+
```

---

## 2. Component Architecture & Data Contracts

### 2.1 File Allocation
- **New Atomic Sub-component**: `src/components/catalog/CatalogSearchBar.tsx` (~65 LOC).
  - Handles the visual input frame, SVG search icon, clear button (`✕`), and keyboard shortcuts.
- **Consumer Component**: `src/components/catalog/CatalogViewer.tsx` (~125 LOC).
  - Holds `searchQuery` state, orchestrates URL debouncing, and intersects search queries with gender category and single-note pill filters.

### 2.2 Component Interface (`CatalogSearchBarProps`)

```typescript
export interface CatalogSearchBarProps {
  value: string;
  onChange: (query: string) => void;
  onClear: () => void;
  placeholder?: string;
  className?: string;
}
```

---

## 3. Pure Logic & Algorithmic Contracts

### 3.1 Multi-Field Filter Function (`filterProductsByQuery`)

```typescript
export function matchesProductSearch(product: Product, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  // 1. Check title & slug
  if (product.name.toLowerCase().includes(q)) return true;
  if (product.slug.toLowerCase().includes(q)) return true;

  // 2. Check tagline & description
  if (product.tagline && product.tagline.toLowerCase().includes(q)) return true;
  if (product.description.toLowerCase().includes(q)) return true;

  // 3. Check olfactory notes (Top, Middle/Heart, Base)
  if (product.notes) {
    const allNotes = [
      ...product.notes.top,
      ...product.notes.middle,
      ...product.notes.base,
    ];
    if (allNotes.some((note) => note.toLowerCase().includes(q))) {
      return true;
    }
  }

  return false;
}
```

### 3.2 Debounced URL Synchronization
- When `searchQuery` changes, an effect schedules a 300ms timer via `setTimeout`.
- If the query string is non-empty, invokes `router.replace(`/catalog?q=${encodeURIComponent(query)}`, { scroll: false })`.
- If the query string is empty, clears the query param: `router.replace('/catalog', { scroll: false })`.
- On initial mount, reads `useSearchParams().get('q') || ''` to initialize the search field seamlessly when linked from external channels.

---

## 4. Visual Tokens & Dark Atelier Aesthetic

- **Container**: `relative flex items-center w-full max-w-xl`
- **Input Styling**:
  - `w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)]/80 px-11 py-3 text-xs sm:text-sm text-[var(--ink)] placeholder-[var(--muted)] backdrop-blur-md transition-all`
  - `focus:border-amber-500/60 focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-amber-500/10`
- **Search Icon (Left)**: Minimalist editorial SVG lens placed at `absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)] pointer-events-none`.
- **Clear Button (Right)**: Minimalist `✕` SVG button visible only when `value.length > 0`, positioned at `absolute right-4 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer`.
- **Zero Emoji Invariant**: Zero emojis allowed (`🔍` or `❌` strictly forbidden).

---

## 5. Failure & Edge-Case Behavior

| Edge Case | Expected System Behavior |
| :--- | :--- |
| **Leading / Trailing Whitespace** | Trimmed before evaluation (`rawQuery.trim()`); spaces alone do not trigger active filtering. |
| **Special Regex Characters (`$`, `*`, `+`)** | Safe plain substring search using `String.prototype.includes()`; immune to ReDoS attacks. |
| **Zero Matches Found** | CatalogViewer renders clean empty state: *"Tidak ada wewangian yang cocok dengan kata kunci..."* with a button to *"Reset pencarian dan filter"*. |
| **Rapid Typing (Keystrokes < 300ms)** | Local state updates immediately on every keystroke (60fps); debounce timer cancels previous URL replace requests, executing only one `router.replace` once the user pauses. |

---

## 6. Acceptance Criteria

- [ ] `CatalogSearchBar.tsx` is implemented under `src/components/catalog/` (< 75 LOC).
- [ ] `CatalogViewer.tsx` integrates the search bar seamlessly above category filters, maintaining line count < 140 LOC (< 250 LOC invariant).
- [ ] Multi-field matching successfully searches across title, slug, tagline, description, and notes.
- [ ] Typing updates UI instantaneously with zero lag.
- [ ] URL parameter `?q=...` updates after 300ms debounce without scrolling to top.
- [ ] Navigating directly to `/catalog?q=cendana` automatically filters products upon load.
- [ ] Empty state reset button clears query string, category, and fragrance note filters.
- [ ] Zero emoji invariant satisfied across all components.
- [ ] `npm run drift:check` passes with zero drift.
- [ ] `npm test` passes with 44/44 tests.
- [ ] `npm run build:check` compiles cleanly.



