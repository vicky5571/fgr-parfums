'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { ChangePasswordModal } from '../auth/ChangePasswordModal.tsx';
import { LanguageSwitcher } from '../common/LanguageSwitcher.tsx';
import { ThemeSwitcher } from '../common/ThemeSwitcher.tsx';
import { AdminAccountMenu } from './AdminAccountMenu.tsx';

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
  const [pwModalOpen, setPwModalOpen] = useState(false);

  return (
    <>
      <div className="flex items-center gap-2 sm:gap-3.5 text-xs sm:text-sm shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <LanguageSwitcher />
          <span className="h-4 w-px bg-[var(--line)]" aria-hidden="true" />
          <ThemeSwitcher />
        </div>

        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden md:inline-block whitespace-nowrap text-[var(--muted)] hover:text-[var(--gold)] transition"
        >
          {h.viewPublicStore}
        </Link>

        <AdminAccountMenu onOpenChangePassword={() => setPwModalOpen(true)} />
      </div>

      <ChangePasswordModal isOpen={pwModalOpen} onClose={() => setPwModalOpen(false)} />
    </>
  );
}
