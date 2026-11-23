'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { Product, Category } from '../../types/index.ts';
import { matchesProductSearch } from '../../lib/formatters.ts';
import { CatalogSearchBar } from './CatalogSearchBar.tsx';
import { CategoryFilter } from './CategoryFilter.tsx';
import { FragranceNoteFilter } from './FragranceNoteFilter.tsx';
import { ProductCard } from './ProductCard.tsx';

interface CatalogViewerProps {
  initialProducts: Product[];
  notes: string[];
  categories?: Category[];
}

export function CatalogViewer({ initialProducts, notes, categories }: CatalogViewerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedNote, setSelectedNote] = useState<string>('ALL');
  const lastPushedQueryRef = useRef(initialQuery);

  // Sync state if URL changes externally (e.g. browser back / forward navigation)
  useEffect(() => {
    const urlQuery = searchParams.get('q') || '';
    if (urlQuery !== lastPushedQueryRef.current) {
      lastPushedQueryRef.current = urlQuery;
      setSearchQuery(urlQuery);
    }
  }, [searchParams]);

  // Debounced URL synchronization when typing
  useEffect(() => {
    const timer = setTimeout(() => {
      const currentParam = searchParams.get('q') || '';
      const trimmedQuery = searchQuery.trim();
      if (trimmedQuery !== currentParam) {
        lastPushedQueryRef.current = trimmedQuery;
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
    return initialProducts.filter((product) => {
      if (selectedCategory !== 'ALL') {
        const matchesLegacy = product.category?.toUpperCase() === selectedCategory;
        const matchesMulti = product.categories?.some(
          (c) => c.slug.toUpperCase() === selectedCategory || c.name.toUpperCase() === selectedCategory
        );
        if (!matchesLegacy && !matchesMulti) return false;
      }

      if (selectedNote !== 'ALL') {
        if (!product.notes) return false;
        const allNotes = [...product.notes.top, ...product.notes.middle, ...product.notes.base];
        if (!allNotes.includes(selectedNote)) return false;
      }

      return matchesProductSearch(product, searchQuery);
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
          categories={categories}
        />

        <FragranceNoteFilter
          notes={notes}
          selectedNote={selectedNote}
          onSelectNote={setSelectedNote}
        />
      </div>

      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 isolate">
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
