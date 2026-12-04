'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { Product, FragrancePyramid } from '../../types/index.ts';
import { formatRupiah, getStartingPrice, getOverallProductStatus, getProductThemeColor } from '../../lib/formatters.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { getPrimaryProductImage } from '../../lib/image-order.ts';
import { AdminProductEditButton } from '../product/AdminProductEditButton.tsx';

interface ProductCardProps {
  product: Product;
}

function getMoodSpotlight(notes?: FragrancePyramid): string {
  if (!notes) {
    return 'radial-gradient(circle at 50% 65%, color-mix(in oklab, var(--accent) 8%, var(--surface)) 0%, var(--surface) 75%)';
  }
  const allNotes = [...notes.top, ...notes.middle, ...notes.base].join(' ').toLowerCase();

  if (allNotes.includes('rose') || allNotes.includes('jasmine') || allNotes.includes('floral')) {
    return 'radial-gradient(circle at 50% 65%, rgba(154, 116, 224, 0.25) 0%, rgba(15, 10, 18, 0.98) 75%)';
  }
  if (allNotes.includes('oud') || allNotes.includes('sandalwood') || allNotes.includes('cedar') || allNotes.includes('wood')) {
    return 'radial-gradient(circle at 50% 65%, rgba(222, 126, 82, 0.25) 0%, rgba(20, 12, 8, 0.98) 75%)';
  }
  if (allNotes.includes('vanilla') || allNotes.includes('amber') || allNotes.includes('sweet')) {
    return 'radial-gradient(circle at 50% 65%, rgba(190, 144, 195, 0.25) 0%, rgba(18, 10, 18, 0.98) 75%)';
  }
  return 'radial-gradient(circle at 50% 65%, rgba(26, 0, 170, 0.25) 0%, rgba(10, 10, 16, 0.98) 75%)';
}

export function ProductCard({ product }: ProductCardProps) {
  const { t } = useLanguage();
  const startingPrice = getStartingPrice(product.variants);
  const status = getOverallProductStatus(product.variants);
  const primaryImage = getPrimaryProductImage(product.images);
  const primaryVariant = product.variants?.[0];
  const hasMultipleVariants = (product.variants?.length || 0) > 1;
  const genderKey = product.gender || product.category || 'UNISEX';

  const displaySize = primaryVariant?.sizeMl ? `${primaryVariant.sizeMl} ml` : primaryVariant?.name || '30 ml';
  const themeColor = getProductThemeColor(product);

  return (
    <article className="group relative flex flex-col h-full transition-all duration-300">
      {/* Atmospheric Chromatic Glow Orb — Stays in background layer */}
      <span
        className="pcard-glow"
        style={{ '--c': themeColor } as React.CSSProperties}
        aria-hidden="true"
      />

      {/* 4:5 Portrait Image Container — z-[1] sits above glow and beneath stretched card link */}
      <div
        className="relative z-[1] aspect-4/5 w-full overflow-hidden bg-[var(--surface)]"
        style={{ background: getMoodSpotlight(product.notes) }}
      >
        {primaryImage ? (
          <Image
            src={primaryImage.imageUrl}
            alt={primaryImage.altText || product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
            priority={product.isFeatured}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--muted)] font-serif text-2xl">
            FGR
          </div>
        )}
      </div>

      {/* 4-Line Rhen Atelier Clean Typography Hierarchy */}
      <div className="flex flex-col pt-3.5 pb-2 gap-1">
        {/* Line 1: Category & Gender (+ Status Flag) */}
        <p className="relative z-[1] font-mono text-[11px] uppercase tracking-wider text-[var(--muted)] font-light">
          Eau de Parfum &middot; {t.common.gender[genderKey] ?? genderKey}
          {status === 'PRE_ORDER' && (
            <span className="ml-1.5 text-amber-500 font-semibold">{t.catalog.card.preOrderFlag}</span>
          )}
          {status === 'OUT_OF_STOCK' && (
            <span className="ml-1.5 text-rose-500 font-semibold">{t.catalog.card.outOfStockFlag}</span>
          )}
        </p>

        {/* Line 2: Product Name Serif + Admin Quick Edit */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 font-serif text-xl sm:text-2xl font-normal text-[var(--ink)] tracking-tight leading-snug group-hover:text-[var(--accent)] transition-colors">
            <Link
              href={`/products/${product.slug}`}
              className="after:content-[''] after:absolute after:inset-0 after:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              {product.name}
            </Link>
          </h3>
          <AdminProductEditButton
            productId={product.id}
            productName={product.name}
            variant="card"
          />
        </div>

        {/* Line 3: Format & Price Inline */}
        <p className="relative z-[1] font-sans text-xs text-[var(--muted)] font-light">
          Eau de Parfum {displaySize} &middot; {hasMultipleVariants ? t.catalog.card.fromPrefix : ''}{formatRupiah(startingPrice)}
        </p>

        {/* Line 4: Signature Atelier Blue Link */}
        <div className="relative z-[1] pt-0.5">
          <span className="inline-block font-sans text-xs font-medium text-[var(--accent)] group-hover:underline transition-all">
            {t.catalog.card.viewProduct}
          </span>
        </div>
      </div>
    </article>
  );
}
