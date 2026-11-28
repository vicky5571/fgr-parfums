import React from 'react';
import Link from 'next/link';
import { getAllProducts } from '../../../../lib/catalog.ts';
import { JournalFormCoordinator } from '../../../../components/admin/journal/JournalFormCoordinator.tsx';

export default function NewJournalArticlePage() {
  const products = getAllProducts();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2 text-xs font-mono text-[var(--muted)]">
        <Link href="/admin/journal" className="hover:text-[var(--gold)] transition-colors">
          Jurnal &amp; Esai
        </Link>
        <span>/</span>
        <span className="text-[var(--ink)]">Tulis Artikel Baru</span>
      </div>

      <div className="border-b border-[var(--line)] pb-4">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
          Tulis Narasi Editorial Baru
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
          Buat esai artisanal baru untuk memperdalam apresiasi pembaca terhadap seni parfum.
        </p>
      </div>

      <JournalFormCoordinator products={products} />
    </div>
  );
}
