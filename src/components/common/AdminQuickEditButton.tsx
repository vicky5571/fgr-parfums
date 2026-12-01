'use client';

import React from 'react';
import { useIsBackofficeUser } from '../../lib/use-backoffice-auth.ts';

export type AdminQuickEditVariant = 'detail' | 'section' | 'card';

interface AdminQuickEditButtonProps {
  href: string;
  ariaLabel: string;
  variant?: AdminQuickEditVariant;
}

const VARIANT_CLASSES: Record<AdminQuickEditVariant, { button: string; icon: string }> = {
  detail: { button: 'mt-1.5 sm:mt-3 lg:mt-4 h-9 w-9 sm:h-10 sm:w-10', icon: 'h-4 w-4' },
  section: { button: 'mt-0.5 sm:mt-1.5 lg:mt-2.5 h-9 w-9 sm:h-10 sm:w-10', icon: 'h-4 w-4' },
  card: { button: 'relative z-20 mt-0.5 h-8 w-8', icon: 'h-3.5 w-3.5' },
};

/** Shared backoffice Pencil shortcut opening the target admin editor in a new tab without SSR drift. */
export function AdminQuickEditButton({
  href,
  ariaLabel,
  variant = 'detail',
}: AdminQuickEditButtonProps) {
  const isBackofficeUser = useIsBackofficeUser();
  if (!isBackofficeUser) return null;

  const { button, icon } = VARIANT_CLASSES[variant];

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`touch-target ${button} inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--gold-border)] hover:bg-[var(--gold-soft)] hover:text-[var(--gold-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]`}
    >
      <svg
        className={`${icon} stroke-current`}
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
