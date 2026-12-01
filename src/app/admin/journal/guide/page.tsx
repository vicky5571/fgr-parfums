import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getOlfactoryGuideWithStatus } from '../../../../lib/guide-data.ts';
import { remapFallbackGuideSlotsToEntities } from '../../../../lib/guide-resolver.ts';
import { fetchLiveArticles } from '../../../../lib/journal.ts';
import { AdminHeaderTabs } from '../../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../../components/admin/AdminPageHeader.tsx';
import { JournalSubNav } from '../../../../components/admin/journal/JournalSubNav.tsx';
import { OlfactoryGuideEditorClient } from '../../../../components/admin/journal/OlfactoryGuideEditorClient.tsx';

export const metadata: Metadata = {
  title: 'Homepage Olfactory Guide — FGR Backoffice',
  description: 'Curate up to 3 beginner guide articles and manage bilingual EN/ID editorial intro copy for /.',
};

async function AdminOlfactoryGuideContent() {
  const [guideMeta, articles] = await Promise.all([
    getOlfactoryGuideWithStatus(),
    fetchLiveArticles({ includeDrafts: true }),
  ]);
  const initialConfig = guideMeta.fromFallback
    ? remapFallbackGuideSlotsToEntities(guideMeta.config, articles)
    : guideMeta.config;

  return (
    <OlfactoryGuideEditorClient
      initialConfig={initialConfig}
      articles={articles}
      migrationMissing={guideMeta.migrationMissing}
    />
  );
}

export default function AdminJournalGuidePage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="journalGuide" />
      <JournalSubNav active="guide" />
      <Suspense fallback={<div className="h-96 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
        <AdminOlfactoryGuideContent />
      </Suspense>
    </div>
  );
}
