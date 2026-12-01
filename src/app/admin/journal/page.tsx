import React, { Suspense } from 'react';
import { fetchLiveArticles } from '../../../lib/journal.ts';
import { getOlfactoryGuideWithStatus } from '../../../lib/guide-data.ts';
import { buildGuideSlotBadgeMap, remapFallbackGuideSlotsToEntities } from '../../../lib/guide-resolver.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { JournalSubNav } from '../../../components/admin/journal/JournalSubNav.tsx';
import { JournalTable } from '../../../components/admin/journal/JournalTable.tsx';

async function AdminJournalContent() {
  const [articles, guideMeta] = await Promise.all([
    fetchLiveArticles({ includeDrafts: true }),
    getOlfactoryGuideWithStatus(),
  ]);
  const effectiveConfig = guideMeta.fromFallback
    ? remapFallbackGuideSlotsToEntities(guideMeta.config, articles)
    : guideMeta.config;
  const guideSlots = Object.fromEntries(buildGuideSlotBadgeMap(effectiveConfig));
  return <JournalTable articles={articles} guideSlots={guideSlots} />;
}

export default function AdminJournalPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="journal" ctaHref="/admin/journal/new" />
      <JournalSubNav active="articles" />
      <Suspense fallback={<div className="h-64 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
        <AdminJournalContent />
      </Suspense>
    </div>
  );
}
