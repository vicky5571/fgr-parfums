import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import {
  getHighlightSlotConfigsWithStatus,
  remapFallbackSlotsToEntities,
} from '../../../lib/highlight-data.ts';
import { parseHighlightSlotParam } from '../../../lib/highlight-validation.ts';
import { fetchAdminProducts } from '../../../lib/catalog.ts';
import { fetchLiveArticles } from '../../../lib/journal.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminEditorSkeleton } from '../../../components/skeletons/AdminSkeletons.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { HomepageSubNav } from '../../../components/admin/HomepageSubNav.tsx';
import { HighlightEditorClient } from '../../../components/admin/highlights/HighlightEditorClient.tsx';

export const metadata: Metadata = {
  title: 'Homepage Highlights — FGR Backoffice',
  description: 'Curate the 4 featured showcase slots, link catalog fragrances and articles, and edit EN/ID narrative copy.',
};

interface AdminHighlightsPageProps {
  searchParams: Promise<{ slot?: string | string[] }>;
}

async function AdminHighlightsContent({ searchParams }: AdminHighlightsPageProps) {
  const [{ slots, fromFallback, migrationMissing }, products, articles, resolvedSearchParams] = await Promise.all([
    getHighlightSlotConfigsWithStatus(),
    fetchAdminProducts(),
    fetchLiveArticles({ includeDrafts: true }),
    searchParams,
  ]);
  const initialSlots = fromFallback ? remapFallbackSlotsToEntities(slots, products, articles) : slots;
  const initialSlotId = parseHighlightSlotParam(resolvedSearchParams.slot);
  return (
    <HighlightEditorClient
      initialSlots={initialSlots}
      initialSlotId={initialSlotId}
      products={products}
      articles={articles}
      migrationMissing={migrationMissing}
    />
  );
}

export default function AdminHighlightsPage({ searchParams }: AdminHighlightsPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <HomepageSubNav active="highlights" />
      <AdminPageHeader section="highlights" />
      <Suspense fallback={<AdminEditorSkeleton />}>
        <AdminHighlightsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
