'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '../../lib/i18n/language-context.ts';

export function AdminHeaderTabs() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const labels = t.admin.header.tabs;

  const isCatalog =
    pathname === '/admin' || pathname.startsWith('/admin/products');
  const isNotes = pathname.startsWith('/admin/notes');
  const isVessels = pathname.startsWith('/admin/vessels');
  const isJournal = pathname.startsWith('/admin/journal');
  const isHomepage =
    pathname.startsWith('/admin/hero') ||
    pathname.startsWith('/admin/highlights') ||
    pathname.startsWith('/admin/guide') ||
    pathname.startsWith('/admin/teasers');
  const isUsers = pathname.startsWith('/admin/users');
  const isSettings = pathname.startsWith('/admin/settings');

  const tabs = [
    { href: '/admin', label: labels.catalog, active: isCatalog },
    { href: '/admin/notes', label: labels.notes, active: isNotes },
    { href: '/admin/vessels', label: labels.vessels, active: isVessels },
    { href: '/admin/journal', label: labels.journal, active: isJournal },
    { href: '/admin/hero', label: labels.homepage, active: isHomepage },
    { href: '/admin/users', label: labels.users, active: isUsers },
    { href: '/admin/settings', label: labels.settings, active: isSettings },
  ];

  return (
    <nav className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] pb-3 font-mono text-xs uppercase tracking-wider">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={`rounded-lg px-3 py-1.5 sm:px-4 sm:py-2 transition-colors ${
            tab.active
              ? 'bg-[var(--surface-hover)] text-[var(--gold-strong)] font-semibold border border-[var(--line)]'
              : 'text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]'
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
