# Execution Handover: Catalog Instant Multi-Field Search & URL Filter

- **Date:** 2026-11-22
- **Status:** Execution-Ready
- **Spec:** docs/superpowers/specs/2026-11-22-catalog-instant-search-design.md
- **Plan:** docs/superpowers/plans/2026-11-22-catalog-instant-search.md
- **Refs:** ADR-0020

---

## 1. File Manifest & Execution Order

| Step | File Path | Action | LOC Target | Purpose |
| :---: | :--- | :---: | :---: | :--- |
| **1** | `src/components/catalog/CatalogSearchBar.tsx` | Create | ~50 LOC | Atomic search input sub-component with SVG lens icon and clear button. |
| **2** | `src/components/catalog/CatalogViewer.tsx` | Edit | ~125 LOC | Integrates search state, multi-field filter logic, and debounced URL sync. |
| **3** | `docs/SESSION_STATE.md` | Edit | ~60 LOC | Updates session state with completed implementation. |

---

## 2. Step 1: Create `src/components/catalog/CatalogSearchBar.tsx`

Create a new file at `src/components/catalog/CatalogSearchBar.tsx` with the exact contents below:

```tsx
'use client';

import React from 'react';

export interface CatalogSearchBarProps {
  value: string;
  onChange: (query: string) => void;
  onClear: () => void;
  placeholder?: string;
  className?: string;
}

export function CatalogSearchBar({
  value,
  onChange,
  onClear,
  placeholder = 'Cari wewangian, aroma, atau piramida notes...',
  className = '',
}: CatalogSearchBarProps) {
  return (
    <div className={`relative w-full max-w-xl ${className}`}>
      <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]">
        <svg className="h-4 w-4 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </div>

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Cari wewangian di katalog"
        className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)]/80 py-3 pl-11 pr-10 text-xs sm:text-sm text-[var(--ink)] placeholder-[var(--muted)] backdrop-blur-md transition-all focus:border-amber-500/60 focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-amber-500/10"
      />

      {value.length > 0 && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Hapus kata kunci pencarian"
          className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <svg className="h-3.5 w-3.5 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </div>
  );
}
```

---

## 3. Step 2: Edit `src/components/catalog/CatalogViewer.tsx`

Replace the entire content of `src/components/catalog/CatalogViewer.tsx` with the complete, execution-verified implementation below:

```tsx
'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { Product } from '../../types/index.ts';
import { CatalogSearchBar } from './CatalogSearchBar.tsx';
import { CategoryFilter } from './CategoryFilter.tsx';
import { FragranceNoteFilter } from './FragranceNoteFilter.tsx';
import { ProductCard } from './ProductCard.tsx';

interface CatalogViewerProps {
  initialProducts: Product[];
  notes: string[];
}

export function CatalogViewer({ initialProducts, notes }: CatalogViewerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedNote, setSelectedNote] = useState<string>('ALL');

  useEffect(() => {
    const timer = setTimeout(() => {
      const currentParam = searchParams.get('q') || '';
      const trimmedQuery = searchQuery.trim();
      if (trimmedQuery !== currentParam) {
        if (trimmedQuery) {
          router.replace(`/catalog?q=${encodeURIComponent(trimmedQuery)}`, { scroll: false });
        } else {
          router.replace('/catalog', { scroll: false });
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, router, searchParams]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return initialProducts.filter((product) => {
      if (selectedCategory !== 'ALL' && product.category !== selectedCategory) return false;

      if (selectedNote !== 'ALL') {
        if (!product.notes) return false;
        const allNotes = [...product.notes.top, ...product.notes.middle, ...product.notes.base];
        if (!allNotes.includes(selectedNote)) return false;
      }

      if (q) {
        const matchesName = product.name.toLowerCase().includes(q);
        const matchesSlug = product.slug.toLowerCase().includes(q);
        const matchesTagline = Boolean(product.tagline && product.tagline.toLowerCase().includes(q));
        const matchesDescription = product.description.toLowerCase().includes(q);
        const matchesNotes = Boolean(
          product.notes &&
            [...product.notes.top, ...product.notes.middle, ...product.notes.base].some((n) =>
              n.toLowerCase().includes(q)
            )
        );

        if (!matchesName && !matchesSlug && !matchesTagline && !matchesDescription && !matchesNotes) {
          return false;
        }
      }

      return true;
    });
  }, [initialProducts, selectedCategory, selectedNote, searchQuery]);

  return (
    <section id="katalog" className="mt-12 flex flex-col gap-10">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="block font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--muted)]">
              Koleksi
            </span>
            <h2 className="mt-2 font-serif text-3xl font-normal text-[var(--ink)] sm:text-4xl">
              Katalog Wewangian
            </h2>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
            {filteredProducts.length} wewangian ditemukan
          </p>
        </div>

        <CatalogSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          onClear={() => setSearchQuery('')}
        />

        <CategoryFilter
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        <FragranceNoteFilter
          notes={notes}
          selectedNote={selectedNote}
          onSelectNote={setSelectedNote}
        />
      </div>

      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)]/40 py-16 text-center">
          <p className="text-base text-[var(--muted)]">
            Tidak ada wewangian yang cocok dengan kata kunci atau filter yang dipilih.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('ALL');
              setSelectedNote('ALL');
            }}
            className="mt-4 text-sm font-medium text-[var(--accent)] hover:underline cursor-pointer"
          >
            Reset pencarian dan filter
          </button>
        </div>
      )}
    </section>
  );
}
```

---

## 4. Explicit "Do Not Touch" List

| File / Component | Reason to Protect |
| :--- | :--- |
| `src/app/catalog/page.tsx` | Server component providing static SSG data; do not add dynamic server calls. |
| `src/components/catalog/CategoryFilter.tsx` | Gender filter buttons; zero modifications needed. |
| `src/components/catalog/FragranceNoteFilter.tsx` | Olfactory note pills; zero modifications needed. |
| `src/components/catalog/ProductCard.tsx` | Individual product card presentation; zero modifications needed. |

---

## 5. Verification Checklist & Acceptance Gates

Execute the full verification gate in one chained command:
```bash
npm run drift:check && npm test && npm run build:check
```

- [ ] `npm run drift:check`: Passes with zero drift and `CatalogViewer.tsx` < 140 LOC (< 250 LOC invariant).
- [ ] `npm test`: Full test suite passes (44/44 tests).
- [ ] `npm run build:check`: TypeScript compilation succeeds (0 errors), and `/catalog` remains static.


