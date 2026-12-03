'use client';

import React from 'react';
import Link from 'next/link';
import { MOBILE_DRAWER_LINK_CLASS, NavLinkPending } from './NavLinkPending.tsx';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { useIsBackofficeUser } from '../../lib/use-backoffice-auth.ts';

export interface AdminNavButtonProps {
  isMobileDrawer?: boolean;
  onNavigate?: (targetHref: string) => void;
}

export function AdminNavButton({
  isMobileDrawer = false,
  onNavigate,
}: AdminNavButtonProps) {
  const isAdmin = useIsBackofficeUser();
  const { t } = useLanguage();

  if (!isAdmin) {
    return null;
  }

  if (isMobileDrawer) {
    return (
      <div className="border-t border-[var(--line)] pt-1.5">
        <Link
          href="/admin"
          onClick={() => onNavigate?.('/admin')}
          className={`${MOBILE_DRAWER_LINK_CLASS} text-amber-500 hover:text-amber-400 active:text-amber-400`}
        >
          <span className="inline-flex items-center gap-2">
            <span>{t.common.adminBackoffice}</span>
            <NavLinkPending variant="drawer" />
          </span>
          <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold text-amber-400">
            {t.common.adminBadge} &#8599;
          </span>
        </Link>
      </div>
    );
  }

  return (
    <Link
      href="/admin"
      className="relative hidden md:inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-400 transition-all hover:border-amber-400 hover:bg-amber-500/20 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      title={t.common.adminAccessTitle}
    >
      <NavLinkPending variant="ring" />
      <span>{t.common.adminBadge}</span>
      <span aria-hidden="true">&#8599;</span>
    </Link>
  );
}
