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
    <div className="flex flex-wrap items-center gap-x-9 gap-y-3 border-b border-[var(--line)] pb-3">
      {CATEGORIES.map((cat) => {
        const isActive = selectedCategory === cat.key;
        return (
          <button
            key={cat.key}
            type="button"
            onClick={() => onSelectCategory(cat.key)}
            className={`relative pb-3 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              isActive
                ? 'text-[var(--ink)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
            aria-pressed={isActive}
          >
            {cat.label}
            {isActive && (
              <span className="absolute bottom-0 left-0 right-0 h-px bg-[var(--accent)]" />
            )}
          </button>
        );
      })}
    </div>
  );
}
