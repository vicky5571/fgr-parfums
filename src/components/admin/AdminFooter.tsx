'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';

export function AdminFooter() {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--bg)] py-6 text-center text-xs text-[var(--muted)]">
      {t.admin.header.footer}
    </footer>
  );
}
