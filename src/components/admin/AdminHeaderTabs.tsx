'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function AdminHeaderTabs() {
  const pathname = usePathname();

  const isCatalog =
    pathname === '/admin' || pathname.startsWith('/admin/products');
  const isJournal = pathname.startsWith('/admin/journal');

  return (
    <nav className="flex items-center gap-2 border-b border-neutral-800 pb-3 font-mono text-xs uppercase tracking-wider">
      <Link
        href="/admin"
        className={`rounded-lg px-4 py-2 transition-colors ${
          isCatalog
            ? 'bg-neutral-800 text-amber-400 font-semibold'
            : 'text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200'
        }`}
      >
        Katalog Wewangian
      </Link>
      <Link
        href="/admin/journal"
        className={`rounded-lg px-4 py-2 transition-colors ${
          isJournal
            ? 'bg-neutral-800 text-amber-400 font-semibold'
            : 'text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200'
        }`}
      >
        Jurnal & Esai
      </Link>
    </nav>
  );
}
