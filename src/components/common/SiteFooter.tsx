'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface SiteFooterProps {
  className?: string;
}

export function SiteFooter({ className = '' }: SiteFooterProps) {
  const { t } = useLanguage();

  return (
    <footer
      className={`border-t border-[var(--line)] bg-[var(--surface)] pt-10 mobile-footer-dock-pad text-center text-xs text-[var(--muted)] font-sans ${className}`.trim()}
    >
      <div className="page-container">
        <p>{t.common.footerRights}</p>
      </div>
    </footer>
  );
}
