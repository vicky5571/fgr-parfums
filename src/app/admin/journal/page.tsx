import React from 'react';
import Link from 'next/link';
import { fetchLiveArticles } from '../../../lib/journal.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { JournalTable } from '../../../components/admin/journal/JournalTable.tsx';

export default async function AdminJournalPage() {
  const articles = await fetchLiveArticles({ includeDrafts: true });

  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--line)] pb-6">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
            Jurnal &amp; Esai Olfaktori
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
            Kelola narasi editorial, panduan bahan baku Nusantara, dan ritual wewangian.
          </p>
        </div>

        <Link
          href="/admin/journal/new"
          className="inline-flex items-center justify-center rounded-xl bg-[var(--gold)] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)]"
        >
          + Tulis Artikel Baru
        </Link>
      </div>

      <JournalTable articles={articles} />
    </div>
  );
}
