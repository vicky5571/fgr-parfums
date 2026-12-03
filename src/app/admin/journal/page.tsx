import React, { Suspense } from 'react';
import { fetchLiveArticles } from '../../../lib/journal.ts';
import { getOlfactoryGuideWithStatus } from '../../../lib/guide-data.ts';
import { getEditorialTeasersWithStatus } from '../../../lib/teasers-data.ts';
import { buildGuideSlotBadgeMap, remapFallbackGuideSlotsToEntities } from '../../../lib/guide-resolver.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { JournalTable } from '../../../components/admin/journal/JournalTable.tsx';
import { AdminTableSkeleton } from '../../../components/skeletons/AdminSkeletons.tsx';

async function AdminJournalContent() {
  const [articles, guideMeta, teasersMeta] = await Promise.all([
    fetchLiveArticles({ includeDrafts: true }),
    getOlfactoryGuideWithStatus(),
    getEditorialTeasersWithStatus(),
  ]);
  const effectiveConfig = guideMeta.fromFallback
    ? remapFallbackGuideSlotsToEntities(guideMeta.config, articles)
    : guideMeta.config;
  const guideSlots = Object.fromEntries(buildGuideSlotBadgeMap(effectiveConfig));
  const pinnedTeaserArticleId = teasersMeta.fromFallback
    ? null
    : teasersMeta.config.featuredArticleId;
  return (
    <JournalTable
      articles={articles}
      guideSlots={guideSlots}
      pinnedTeaserArticleId={pinnedTeaserArticleId}
    />
  );
}

export default function AdminJournalPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="journal" ctaHref="/admin/journal/new" />
      <Suspense fallback={<AdminTableSkeleton />}>
        <AdminJournalContent />
      </Suspense>
    </div>
  );
}
