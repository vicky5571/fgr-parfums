'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

interface JournalSubNavProps {
  active: 'articles' | 'guide';
}

export function JournalSubNav({ active }: JournalSubNavProps) {
  const { t } = useLanguage();
  const j = t.admin.ops.journal;

  const items = [
    { key: 'articles' as const, href: '/admin/journal', label: j.subNavAll },
    { key: 'guide' as const, href: '/admin/journal/guide', label: j.subNavGuide },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
      {items.map((item) => {
        const isActive = item.key === active;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={`rounded-full border px-3.5 py-1.5 transition-colors ${
              isActive
                ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)] font-semibold'
                : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
