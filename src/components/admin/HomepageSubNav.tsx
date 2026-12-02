'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface HomepageSubNavProps {
  active: 'hero' | 'highlights' | 'guide' | 'teasers';
}

export function HomepageSubNav({ active }: HomepageSubNavProps) {
  const { t } = useLanguage();
  const labels = t.admin.header.homepageSubNav;

  const items = [
    { key: 'hero' as const, href: '/admin/hero', label: labels.hero },
    { key: 'highlights' as const, href: '/admin/highlights', label: labels.highlights },
    { key: 'guide' as const, href: '/admin/guide', label: labels.guide },
    { key: 'teasers' as const, href: '/admin/teasers', label: labels.teasers },
  ];

  return (
    <nav
      aria-label={t.admin.header.tabs.homepage}
      className="mb-4 flex flex-wrap items-center gap-6 border-b border-[var(--line)] font-mono text-xs"
    >
      {items.map((item) => {
        const isActive = item.key === active;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={`-mb-px border-b-2 pb-2.5 transition-colors ${
              isActive
                ? 'border-[var(--gold-strong)] text-[var(--gold-strong)] font-semibold'
                : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
