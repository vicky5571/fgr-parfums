import React, { Suspense } from 'react';
import { fetchLiveProducts } from '../../../../lib/catalog.ts';
import { AdminPageHeader } from '../../../../components/admin/AdminPageHeader.tsx';
import { JournalFormCoordinator } from '../../../../components/admin/journal/JournalFormCoordinator.tsx';

async function NewJournalContent() {
  const products = await fetchLiveProducts();
  return <JournalFormCoordinator products={products} />;
}

export default function NewJournalArticlePage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader section="newJournal" variant="form" breadcrumbParentHref="/admin/journal" />
      <Suspense fallback={<div className="h-96 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
        <NewJournalContent />
      </Suspense>
    </div>
  );
}
