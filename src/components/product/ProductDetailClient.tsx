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
    <div className="flex flex-col gap-6 rounded-3xl border border-neutral-800 bg-neutral-900/40 p-6 sm:p-8 backdrop-blur-sm">
      <div className="flex items-baseline justify-between border-b border-neutral-800 pb-4">
        <span className="text-xs uppercase tracking-wider text-neutral-400 font-medium">
          Harga Varian
        </span>
        <span className="text-2xl sm:text-3xl font-bold font-mono text-amber-400">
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

      <p className="text-center text-[11px] text-neutral-500">
        Pemesanan diproses langsung oleh tim official FRG Parfume via WhatsApp.
      </p>
    </div>
  );
}
