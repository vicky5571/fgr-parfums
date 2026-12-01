import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getHighlightSlotConfigs } from '../../../lib/highlight-data.ts';
import { parseHighlightSlotParam } from '../../../lib/highlight-validation.ts';
import { fetchAdminProducts } from '../../../lib/catalog.ts';
import { fetchLiveArticles } from '../../../lib/journal.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { HighlightEditorClient } from '../../../components/admin/highlights/HighlightEditorClient.tsx';

export const metadata: Metadata = {
  title: 'Homepage Highlights — FGR Backoffice',
  description: 'Curate the 4 featured showcase slots, link catalog fragrances and essays, and edit EN/ID narrative copy.',
};

interface AdminHighlightsPageProps {
  searchParams: Promise<{ slot?: string | string[] }>;
}

async function AdminHighlightsContent({ searchParams }: AdminHighlightsPageProps) {
  const [slots, products, articles, resolvedSearchParams] = await Promise.all([
    getHighlightSlotConfigs(),
    fetchAdminProducts(),
    fetchLiveArticles({ includeDrafts: true }),
    searchParams,
  ]);
  const initialSlotId = parseHighlightSlotParam(resolvedSearchParams.slot);
  return (
    <HighlightEditorClient
      initialSlots={slots}
      initialSlotId={initialSlotId}
      products={products}
      articles={articles}
    />
  );
}

export default function AdminHighlightsPage({ searchParams }: AdminHighlightsPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="highlights" />
      <Suspense fallback={<div className="h-96 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
        <AdminHighlightsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
