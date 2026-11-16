'use client';

import React from 'react';

interface CategoryFilterProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

const CATEGORIES = [
  { key: 'ALL', label: 'Semua Koleksi' },
  { key: 'UNISEX', label: 'Unisex' },
  { key: 'MEN', label: 'Pria' },
  { key: 'WOMEN', label: 'Wanita' },
];

export function CategoryFilter({
  selectedCategory,
  onSelectCategory,
}: CategoryFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {CATEGORIES.map((cat) => {
        const isActive = selectedCategory === cat.key;
        return (
          <button
            key={cat.key}
            type="button"
            onClick={() => onSelectCategory(cat.key)}
            className={`rounded-full px-5 py-2 text-xs sm:text-sm font-medium transition cursor-pointer ${
              isActive
                ? 'bg-amber-500 text-neutral-950 font-semibold shadow-md shadow-amber-500/20'
                : 'bg-neutral-900 text-neutral-400 border border-neutral-800 hover:border-neutral-700 hover:text-neutral-200'
            }`}
          >
            {cat.label}
          </button>
        );
      })}
    </div>
  );
}
