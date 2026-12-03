'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { MOBILE_DRAWER_LINK_CLASS, NavLinkPending } from './NavLinkPending.tsx';
import { refreshBrowserAuthState, useBrowserAuthState } from '../../lib/use-backoffice-auth.ts';

interface AccountNavButtonProps {
  isMobileDrawer?: boolean;
  onNavigate?: (targetHref: string) => void;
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
  const prefetch = isCustomer ? undefined : true;

  if (isMobileDrawer) {
    return (
      <div className="border-t border-[var(--line)] pt-1.5">
        <Link
          href={href}
          prefetch={prefetch}
          onClick={() => onNavigate?.(href)}
          aria-label={ariaLabel}
          className={`${MOBILE_DRAWER_LINK_CLASS} text-[var(--ink)] hover:text-[var(--gold)] active:text-[var(--gold)]`}
        >
          <span className="inline-flex items-center gap-2">
            <span>{label}</span>
            <NavLinkPending variant="drawer" />
          </span>
          <span className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
            {href}
          </span>
        </Link>
      </div>
    );
  }

  return (
    <Link
      href={href}
      prefetch={prefetch}
      aria-label={ariaLabel}
      className="relative hidden md:inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ink)] transition-all hover:border-[var(--gold)] hover:text-[var(--gold)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      <NavLinkPending variant="ring" />
      {label}
    </Link>
  );
}
