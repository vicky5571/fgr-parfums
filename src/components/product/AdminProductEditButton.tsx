'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { useIsBackofficeUser } from '../../lib/use-backoffice-auth.ts';

interface AdminProductEditButtonProps {
  productId: string;
  productName: string;
  variant?: 'detail' | 'card';
}

/** Backoffice shortcut opening the product editor in a new tab without altering static storefront prerendering. */
export function AdminProductEditButton({
  productId,
  productName,
  variant = 'detail',
}: AdminProductEditButtonProps) {
  const isBackofficeUser = useIsBackofficeUser();
  const { t } = useLanguage();

  if (!isBackofficeUser) {
    return null;
  }

  const label = t.catalog.card.editProductAria(productName);
  const sizeClasses =
    variant === 'card'
      ? 'relative z-20 mt-0.5 h-8 w-8'
      : 'mt-1.5 sm:mt-3 lg:mt-4 h-9 w-9 sm:h-10 sm:w-10';
  const iconSizeClasses = variant === 'card' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <a
      href={`/admin/products/${productId}/edit`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={`touch-target ${sizeClasses} inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--gold-border)] hover:bg-[var(--gold-soft)] hover:text-[var(--gold-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]`}
    >
      <svg
        className={`${iconSizeClasses} stroke-current`}
        viewBox="0 0 24 24"
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
      </svg>
    </a>
  );
}
