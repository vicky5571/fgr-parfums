import React, { Suspense } from 'react';
import { fetchLiveArticles } from '../../../lib/journal.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { JournalTable } from '../../../components/admin/journal/JournalTable.tsx';

async function AdminJournalContent() {
  const articles = await fetchLiveArticles({ includeDrafts: true });
  return <JournalTable articles={articles} />;
}

export default function AdminJournalPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="journal" ctaHref="/admin/journal/new" />
      <Suspense fallback={<div className="h-64 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
        <AdminJournalContent />
      </Suspense>
    </div>
  );
}
