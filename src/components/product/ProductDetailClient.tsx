'use client';

import React, { useState } from 'react';
import type { Product, ProductVariant } from '../../types/index.ts';
import { formatRupiah } from '../../lib/formatters.ts';
import { VariantSelector } from './VariantSelector.tsx';
import { WhatsAppOrderButton } from './WhatsAppOrderButton.tsx';
import { useCart } from '../../lib/cart-store.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { getPrimaryProductImage } from '../../lib/image-order.ts';
import { WoodenBoxPackagingCard } from '../common/WoodenBoxPackagingCard.tsx';

interface ProductDetailClientProps {
  product: Product;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const { t } = useLanguage();
  const det = t.product.detail;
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
  const [quantity, setQuantity] = useState(1);
  const [toastVisible, setToastVisible] = useState(false);
  const { addItem } = useCart();

  const isOutOfStock = selectedVariant.status === 'OUT_OF_STOCK';

  const handleAddToCart = () => {
    if (isOutOfStock) return;

    addItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantId: selectedVariant.id,
      variantName: selectedVariant.name,
      sizeMl: selectedVariant.sizeMl,
      unitPrice: selectedVariant.price,
      quantity,
      imageUrl: getPrimaryProductImage(product.images)?.imageUrl,
      isPreOrder: selectedVariant.status === 'PRE_ORDER',
    });

    setToastVisible(true);
    setTimeout(() => {
      setToastVisible(false);
    }, 2800);
  };

  return (
    <div className="relative flex flex-col">
      {/* Price — editorial serif, not a card */}
      <div className="flex items-baseline justify-between border-b border-[var(--line)] pb-4">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
          {det.priceLabel}
        </span>
        <span className="font-serif text-4xl font-normal text-[var(--ink)] sm:text-5xl">
          {formatRupiah(selectedVariant.price)}
        </span>
      </div>

      <VariantSelector
        variants={variants}
        selectedVariant={selectedVariant}
        onSelectVariant={setSelectedVariant}
      />

      {/* Quantity Stepper */}
      <div className="flex items-center justify-between border-b border-[var(--line)] py-4">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
          {det.quantityLabel}
        </span>
        <div className="flex items-center rounded-full border border-[var(--line)] bg-[var(--surface)] p-1">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={isOutOfStock || quantity <= 1}
            className="touch-target h-8 w-8 rounded-full flex items-center justify-center font-mono text-base text-[var(--ink)] hover:bg-[var(--surface-hover)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label={det.decreaseQtyAria}
          >
            &minus;
          </button>
          <span className="w-10 text-center font-mono text-sm font-semibold text-[var(--ink)]">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            disabled={isOutOfStock}
            className="touch-target h-8 w-8 rounded-full flex items-center justify-center font-mono text-base text-[var(--ink)] hover:bg-[var(--surface-hover)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label={det.increaseQtyAria}
          >
            +
          </button>
        </div>
      </div>

      {/* Included Packaging */}
      <div className="border-b border-[var(--line)] py-4">
        <WoodenBoxPackagingCard variant="compact" />
      </div>

      {/* Dual CTAs */}
      <div className="flex flex-col gap-3 pt-6">
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={handleAddToCart}
          className="flex w-full items-center justify-center gap-2.5 rounded-full border border-[var(--ink)] bg-transparent py-4 px-6 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
        >
          <svg
            className="w-4 h-4 stroke-current"
            viewBox="0 0 24 24"
            fill="none"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
          <span>{det.addToBag}</span>
        </button>

        <WhatsAppOrderButton
          product={product}
          variant={selectedVariant}
          quantity={quantity}
        />
      </div>

      <p className="mt-4 text-center text-[11px] text-[var(--muted)]">
        {det.whatsappFootnote}
      </p>

      {/* Toast Notification */}
      {toastVisible && (
        <div
          role="status"
          className="fixed bottom-24 left-4 right-4 md:bottom-6 md:left-auto md:right-6 md:max-w-md z-50 safe-bottom flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-5 py-3.5 shadow-2xl backdrop-blur-md text-xs font-mono text-[var(--ink)] animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          <svg className="w-4 h-4 text-emerald-500 stroke-current flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <span>{det.addedToast(quantity, product.name)}</span>
        </div>
      )}
    </div>
  );
}
