'use client';

import React from 'react';
import type { ProductVariant } from '../../types/index.ts';

interface VariantSelectorProps {
  variants: ProductVariant[];
  selectedVariant: ProductVariant;
  onSelectVariant: (variant: ProductVariant) => void;
}

export function VariantSelector({
  variants,
  selectedVariant,
  onSelectVariant,
}: VariantSelectorProps) {
  if (variants.length <= 1) return null;

  return (
    <div className="flex flex-col gap-3">
      <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
        Pilih Ukuran Varian:
      </label>
      <div className="flex flex-wrap gap-3">
        {variants.map((v) => {
          const isSelected = selectedVariant.id === v.id;
          const isOutOfStock = v.status === 'OUT_OF_STOCK';
          const isPreOrder = v.status === 'PRE_ORDER';

          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onSelectVariant(v)}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition cursor-pointer ${
                isSelected
                  ? 'border-amber-400 bg-amber-500/10 text-amber-300 shadow-md shadow-amber-500/10'
                  : 'border-neutral-800 bg-neutral-900/60 text-neutral-300 hover:border-neutral-700 hover:bg-neutral-900'
              } ${isOutOfStock ? 'opacity-50 line-through' : ''}`}
            >
              <span>{v.name}</span>
              {isPreOrder && (
                <span className="rounded bg-amber-950 px-1.5 py-0.5 text-[10px] text-amber-400 border border-amber-500/30">
                  PO
                </span>
              )}
              {isOutOfStock && (
                <span className="rounded bg-rose-950 px-1.5 py-0.5 text-[10px] text-rose-400 border border-rose-500/30">
                  Habis
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
