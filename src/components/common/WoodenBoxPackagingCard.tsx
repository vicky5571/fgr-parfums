'use client';

import React from 'react';
import Image from 'next/image';
import { useLanguage } from '../../lib/i18n/language-context.ts';

export interface WoodenBoxPackagingCardProps {
  variant?: 'showcase' | 'compact';
  label?: string;
  description?: string;
  imageAlt?: string;
  badge?: string;
}

export function WoodenBoxPackagingCard({
  variant = 'compact',
  label,
  description,
  imageAlt,
  badge,
}: WoodenBoxPackagingCardProps) {
  const { t } = useLanguage();
  const pkg = t.common.packaging;

  const resolvedDesc = description ?? pkg.description;
  const resolvedAlt = imageAlt ?? pkg.imageAlt;
  const resolvedBadge = badge ?? pkg.includedBadge;
  const isShowcase = variant === 'showcase';

  return (
    <div className={isShowcase ? 'space-y-3' : undefined}>
      {isShowcase && (
        <span className="block font-mono text-[11px] uppercase tracking-wider text-[var(--ink)]/80">
          {label ?? pkg.label}
        </span>
      )}
      <div
        className={
          isShowcase
            ? 'flex flex-col gap-4 rounded-xl border border-[var(--line)] bg-[var(--bg)]/60 p-3.5 sm:flex-row sm:items-center'
            : 'flex items-center gap-3.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/70 p-3'
        }
      >
        <div
          className={`relative aspect-[3/4] shrink-0 overflow-hidden rounded-lg border border-[var(--line)]/80 bg-[var(--bg)] ${
            isShowcase ? 'w-20 sm:w-24' : 'w-12 sm:w-14'
          }`}
        >
          <Image
            src="/images/brand/packaging.webp"
            alt={resolvedAlt}
            fill
            sizes={isShowcase ? '(min-width: 640px) 96px, 80px' : '56px'}
            className="object-cover"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`font-serif font-medium text-[var(--ink)] ${
                isShowcase ? 'text-sm' : 'text-xs sm:text-sm'
              }`}
            >
              {pkg.title}
            </span>
            <span className="rounded-full border border-[var(--gold)]/30 bg-[var(--gold-soft)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--gold-strong)]">
              {resolvedBadge}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            {resolvedDesc}
          </p>
        </div>
      </div>
    </div>
  );
}
