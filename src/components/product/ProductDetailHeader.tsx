'use client';

import React from 'react';
import Link from 'next/link';
import type { Product } from '../../types/index.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { AdminProductEditButton } from './AdminProductEditButton.tsx';

interface ProductDetailHeaderProps {
  product: Product;
}

export function ProductDetailHeader({ product }: ProductDetailHeaderProps) {
  const { t } = useLanguage();
  const genderKey = product.gender || product.category || 'UNISEX';
  const genderLabel = t.common.gender[genderKey] ?? genderKey;

  return (
    <>
      <nav className="mb-8 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
        <Link href="/catalog" className="hover:text-[var(--ink)] transition-colors">
          {t.common.nav.catalog}
        </Link>
        <span>/</span>
        <span className="text-[var(--muted)]">{genderLabel}</span>
        <span>/</span>
        <span className="text-[var(--accent)] font-medium">{product.name}</span>
      </nav>

      <div className="mb-7 text-[var(--accent)]" aria-hidden="true">
        <svg
          width="46"
          height="46"
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M24 43V22" />
          <path d="M24 35c-7 0-12-5-13-13 8 0 13 5 13 13Z" />
          <path d="M24 29c7 0 12-5 13-13-8 0-13 5-13 13Z" />
          <path d="M24 22c-5-3-7-9-5-15 5 3 7 9 5 15Z" />
          <path d="M24 22c5-3 7-9 5-15-5 3-7 9-5 15Z" />
          <path d="M24 22c0-6 3-10 8-12 0 6-3 10-8 12Z" />
          <path d="M13 43h22" />
        </svg>
      </div>

      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
        {genderLabel} &middot; Eau de Parfum &middot; {product.variants?.[0]?.name ?? '30 ml'}
      </p>

      <div className="mt-4 flex items-start justify-between gap-4">
        <h1 className="min-w-0 font-serif type-page-display font-normal tracking-tight text-[var(--ink)]">
          {product.name}
        </h1>
        <AdminProductEditButton productId={product.id} productName={product.name} />
      </div>

      {product.tagline && (
        <p className="mt-4 font-serif text-lg font-normal italic text-[var(--muted)]">
          {product.tagline}
        </p>
      )}

      <p className="mt-6 font-sans text-sm sm:text-base font-light leading-relaxed text-[var(--muted)]">
        {product.description}
      </p>
    </>
  );
}
