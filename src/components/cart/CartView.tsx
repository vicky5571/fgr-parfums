'use client';

import React from 'react';
import Link from 'next/link';
import { useCart } from '../../lib/cart-store.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { CartEmptyState } from './CartEmptyState.tsx';
import { CartItemList } from './CartItemList.tsx';
import { CartSummaryCard } from './CartSummaryCard.tsx';

export function CartView() {
  const { t } = useLanguage();
  const c = t.journalCart.cart;
  const {
    items,
    totalCount,
    subtotal,
    isHydrated,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  if (!isHydrated) {
    return (
      <div className="flex min-h-[360px] items-center justify-center rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-12">
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--muted)] animate-pulse">
          {c.loading}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return <CartEmptyState />;
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between border-b border-[var(--line)] pb-6 gap-2">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--muted)]">
            {c.eyebrow}
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[var(--ink)] tracking-tight">
            {c.title}
          </h1>
        </div>
        <Link
          href="/catalog"
          className="font-mono text-xs uppercase tracking-wider text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
        >
          ← {c.addMoreCta}
        </Link>
      </div>

      {/* 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <CartItemList
            items={items}
            onUpdateQuantity={updateQuantity}
            onRemoveItem={removeItem}
          />
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <CartSummaryCard
            items={items}
            subtotal={subtotal}
            totalCount={totalCount}
            onClearCart={clearCart}
          />
        </div>
      </div>
    </div>
  );
}
