'use client';

import React from 'react';
import Link from 'next/link';
import { logoutAdminAction } from '../../actions/auth.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { LanguageSwitcher } from '../common/LanguageSwitcher.tsx';
import { ThemeSwitcher } from '../common/ThemeSwitcher.tsx';

export function AdminHeaderBadge() {
  const { t } = useLanguage();
  return (
    <span className="hidden sm:inline-block rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium border border-[var(--line)] text-[var(--muted)]">
      {t.admin.header.badge}
    </span>
  );
}

export function AdminHeaderControls() {
  const { t } = useLanguage();
  const h = t.admin.header;

  return (
    <div className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm">
      <div className="flex items-center gap-2">
        <LanguageSwitcher />
        <span className="h-4 w-px bg-[var(--line)]" aria-hidden="true" />
        <ThemeSwitcher />
      </div>

      <Link
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="text-[var(--muted)] hover:text-[var(--gold)] transition"
      >
        {h.viewPublicStore}
      </Link>

      <form action={logoutAdminAction}>
        <button
          type="submit"
          className="rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]/85 transition hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
        >
          {h.signOut}
        </button>
      </form>
    </div>
  );
}
