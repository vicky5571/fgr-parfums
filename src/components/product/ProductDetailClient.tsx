'use client';

import React, { useState } from 'react';
import type { Product, ProductVariant } from '../../types/index.ts';
import { formatRupiah } from '../../lib/formatters.ts';
import { VariantSelector } from './VariantSelector.tsx';
import { WhatsAppOrderButton } from './WhatsAppOrderButton.tsx';

interface ProductDetailClientProps {
  product: Product;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const variants = product.variants || [];
  const defaultVariant: ProductVariant = variants.find((v) => v.status === 'IN_STOCK') ||
    variants[0] || {
      id: 'default',
      productId: product.id,
      name: 'Standard',
      price: 0,
      status: 'OUT_OF_STOCK',
      displayOrder: 0,
    };

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant>(defaultVariant);

  return (
    <div className="flex flex-col gap-6 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 transition-colors">
      <div className="flex items-baseline justify-between border-b border-[var(--line)] pb-4">
        <span className="text-xs uppercase tracking-wider text-[var(--muted)] font-medium">
          Harga Varian
        </span>
        <span className="text-2xl sm:text-3xl font-bold font-mono text-[var(--accent)]">
          {formatRupiah(selectedVariant.price)}
        </span>
      </div>

      <VariantSelector
        variants={variants}
        selectedVariant={selectedVariant}
        onSelectVariant={setSelectedVariant}
      />

      <div className="pt-2">
        <WhatsAppOrderButton product={product} variant={selectedVariant} />
      </div>

      <p className="text-center text-[11px] text-[var(--muted)]">
        Pemesanan diproses langsung oleh tim official FRG Parfume via WhatsApp.
      </p>
    </div>
  );
}
