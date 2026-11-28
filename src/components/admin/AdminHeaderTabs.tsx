'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function AdminHeaderTabs() {
  const pathname = usePathname();

  const isCatalog =
    pathname === '/admin' || pathname.startsWith('/admin/products');
  const isCategories = pathname.startsWith('/admin/categories');
  const isNotes = pathname.startsWith('/admin/notes');
  const isVessels = pathname.startsWith('/admin/vessels');
  const isJournal = pathname.startsWith('/admin/journal');

  const tabs = [
    { href: '/admin', label: 'Katalog Wewangian', active: isCatalog },
    { href: '/admin/categories', label: 'Kategori', active: isCategories },
    { href: '/admin/notes', label: 'Catatan Aroma', active: isNotes },
    { href: '/admin/vessels', label: 'Bejana Bespoke', active: isVessels },
    { href: '/admin/journal', label: 'Jurnal & Esai', active: isJournal },
  ];

  return (
    <nav className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] pb-3 font-mono text-xs uppercase tracking-wider">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={`rounded-lg px-4 py-2 transition-colors ${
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
