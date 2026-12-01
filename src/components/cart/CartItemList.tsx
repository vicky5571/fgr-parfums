'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { CartItem } from '../../types/index.ts';
import { formatRupiah } from '../../lib/formatters.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface CartItemListProps {
  items: CartItem[];
  onUpdateQuantity: (variantId: string, quantity: number) => void;
  onRemoveItem: (variantId: string) => void;
}

export function CartItemList({
  items,
  onUpdateQuantity,
  onRemoveItem,
}: CartItemListProps) {
  const { t } = useLanguage();
  const c = t.journalCart.cart;

  return (
    <div className="flex flex-col divide-y divide-[var(--line)] rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-8">
      {items.map((item) => {
        const lineTotal = item.unitPrice * item.quantity;
        const sizeLabel = item.sizeMl ? `${item.sizeMl}ml` : item.variantName;

        return (
          <div
            key={item.variantId}
            className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-5 first:pt-0 last:pb-0"
          >
            {/* Thumbnail + Details */}
            <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
              <div className="relative h-20 w-16 sm:h-24 sm:w-20 flex-shrink-0 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg)]">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.productName}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-serif text-xl text-[var(--muted)]">
                    FGR
                  </div>
                )}
              </div>

              <div className="flex min-w-0 flex-col">
                <Link
                  href={`/products/${item.productSlug}`}
                  className="font-serif text-lg font-medium text-[var(--ink)] hover:text-[var(--accent)] transition-colors"
                >
                  {item.productName}
                </Link>

                <div className="mt-1 flex items-center gap-2">
                  <span className="font-mono text-xs text-[var(--muted)]">
                    {sizeLabel}
                  </span>
                  {item.isPreOrder && (
                    <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-amber-500">
                      {c.preOrderBadge}
                    </span>
                  )}
                </div>

                <span className="mt-1 font-mono text-xs text-[var(--muted)]">
                  {formatRupiah(item.unitPrice)} {c.perBottle}
                </span>
              </div>
            </div>

            {/* Stepper + Subtotal + Remove */}
            <div className="flex flex-wrap items-center justify-between sm:flex-nowrap sm:justify-end gap-3 sm:gap-6 w-full sm:w-auto mt-2 sm:mt-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--line)]">
              {/* Stepper */}
              <div className="flex items-center rounded-xl border border-[var(--line)] bg-[var(--bg)] p-1">
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(item.variantId, item.quantity - 1)}
                  className="touch-target h-7 w-7 rounded-lg flex items-center justify-center font-mono text-sm text-[var(--ink)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                  aria-label={c.decreaseQtyAria}
                >
                  −
                </button>
                <span className="w-8 text-center font-mono text-xs font-semibold text-[var(--ink)]">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(item.variantId, item.quantity + 1)}
                  className="touch-target h-7 w-7 rounded-lg flex items-center justify-center font-mono text-sm text-[var(--ink)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                  aria-label={c.increaseQtyAria}
                >
                  +
                </button>
              </div>

              {/* Line Total */}
              <div className="text-right min-w-0 sm:min-w-[90px]">
                <div className="font-mono text-sm font-semibold text-[var(--accent)]">
                  {formatRupiah(lineTotal)}
                </div>
              </div>

              {/* Remove Button */}
              <button
                type="button"
                onClick={() => onRemoveItem(item.variantId)}
                className="touch-target text-[var(--muted)] hover:text-red-500 transition-colors p-1 cursor-pointer"
                aria-label={c.removeAria(item.productName)}
                title={c.removeTitle}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
