'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { refreshBrowserAuthState, useBrowserAuthState } from '../../lib/use-backoffice-auth.ts';

interface AccountNavButtonProps {
  isMobileDrawer?: boolean;
  onNavigate?: () => void;
}

export function AccountNavButton({
  isMobileDrawer = false,
  onNavigate,
}: AccountNavButtonProps) {
  const pathname = usePathname();
  const { isBackoffice, isCustomer } = useBrowserAuthState();
  const { t } = useLanguage();
  const n = t.auth.nav;

  useEffect(() => {
    refreshBrowserAuthState();
  }, [pathname]);

  if (isBackoffice) {
    return null;
  }

  const href = isCustomer ? '/account' : '/login';
  const label = isCustomer ? n.account : n.signIn;
  const ariaLabel = isCustomer ? n.accountAria : n.signInAria;

  if (isMobileDrawer) {
    return (
      <Link
        href={href}
        onClick={onNavigate}
        aria-label={ariaLabel}
        className="font-mono text-xs uppercase tracking-wider py-2 flex items-center justify-between text-[var(--ink)] hover:text-[var(--gold)] border-t border-[var(--line)] pt-3 transition-colors"
      >
        <span>{label}</span>
        <span className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
          {href}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className="hidden md:inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ink)] transition-all hover:border-[var(--gold)] hover:text-[var(--gold)] active:scale-95"
    >
      {label}
    </Link>
  );
}
