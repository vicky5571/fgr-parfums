'use client';

import React, { useState, useMemo } from 'react';
import type { Product } from '../../types/index.ts';
import { CategoryFilter } from './CategoryFilter.tsx';
import { FragranceNoteFilter } from './FragranceNoteFilter.tsx';
import { ProductCard } from './ProductCard.tsx';

interface CatalogViewerProps {
  initialProducts: Product[];
  notes: string[];
}

export function CatalogViewer({ initialProducts, notes }: CatalogViewerProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedNote, setSelectedNote] = useState<string>('ALL');

  const filteredProducts = useMemo(() => {
    return initialProducts.filter((product) => {
      if (selectedCategory !== 'ALL' && product.category !== selectedCategory) {
        return false;
      }
      if (selectedNote !== 'ALL') {
        if (!product.notes) return false;
        const allNotes = [
          ...product.notes.top,
          ...product.notes.middle,
          ...product.notes.base,
        ];
        if (!allNotes.includes(selectedNote)) {
          return false;
        }
      }
      return true;
    });
  }, [initialProducts, selectedCategory, selectedNote]);

  return (
    <section id="katalog" className="mt-12 flex flex-col gap-8">
      <div className="flex flex-col gap-6 rounded-2xl border border-neutral-800 bg-neutral-900/40 p-6 backdrop-blur-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2 className="text-xl font-bold font-serif text-neutral-100">Katalog Wewangian</h2>
          <CategoryFilter
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />
        </div>

        <FragranceNoteFilter
          notes={notes}
          selectedNote={selectedNote}
          onSelectNote={setSelectedNote}
        />
      </div>

      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-800 py-16 text-center">
          <p className="text-base text-neutral-400">
            Tidak ada wewangian yang cocok dengan filter yang dipilih.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('ALL');
              setSelectedNote('ALL');
            }}
            className="mt-4 text-sm font-medium text-amber-400 hover:underline cursor-pointer"
          >
            Reset semua filter
          </button>
        </div>
      )}
    </section>
  );
}
