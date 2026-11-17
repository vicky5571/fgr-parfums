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
      <label className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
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
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-mono uppercase tracking-wider transition cursor-pointer ${
                isSelected
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-bold shadow-sm'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--muted)] hover:bg-[var(--surface-hover)] font-medium'
              } ${isOutOfStock ? 'opacity-50 line-through' : ''}`}
            >
              <span>{v.name}</span>
              {isPreOrder && (
                <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9px] font-mono tracking-[0.15em] text-[var(--accent)] border border-[var(--accent)]/30">
                  PO
                </span>
              )}
              {isOutOfStock && (
                <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-mono tracking-[0.15em] text-rose-500 border border-rose-500/30">
                  HABIS
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
