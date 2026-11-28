import React from 'react';
import { fetchLiveArticles } from '../../../lib/journal.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { JournalTable } from '../../../components/admin/journal/JournalTable.tsx';

export default async function AdminJournalPage() {
  const articles = await fetchLiveArticles({ includeDrafts: true });

  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="journal" ctaHref="/admin/journal/new" />
      <JournalTable articles={articles} />
    </div>
  );
}
