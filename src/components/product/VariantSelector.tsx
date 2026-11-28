'use client';

import React from 'react';
import type { ProductVariant } from '../../types/index.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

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
  const { t } = useLanguage();
  if (variants.length <= 1) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-[var(--line)] pb-4">
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
        {t.product.variant.sizeLabel}
      </span>
      {variants.map((v) => {
        const isSelected = selectedVariant.id === v.id;
        const isOutOfStock = v.status === 'OUT_OF_STOCK';
        const isPreOrder = v.status === 'PRE_ORDER';

        return (
          <button
            key={v.id}
            type="button"
            onClick={() => onSelectVariant(v)}
            className={`relative pb-1 font-serif text-lg transition cursor-pointer ${
              isSelected
                ? 'text-[var(--ink)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            } ${isOutOfStock ? 'opacity-40 line-through' : ''}`}
            aria-pressed={isSelected}
          >
            <span>{v.name}</span>
            {isPreOrder && (
              <span className="ml-1.5 font-mono text-[9px] uppercase tracking-wider text-[var(--accent)]">
                {t.product.variant.preOrderTag}
              </span>
            )}
            {isOutOfStock && (
              <span className="ml-1.5 font-mono text-[9px] uppercase tracking-wider text-rose-500">
                {t.product.variant.outOfStockTag}
              </span>
            )}
            {isSelected && (
              <span className="absolute bottom-0 left-0 right-0 h-px bg-[var(--accent)]" />
            )}
          </button>
        );
      })}
    </div>
  );
}
