import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getEditorialTeasersWithStatus } from '../../../lib/teasers-data.ts';
import { fetchLiveArticles } from '../../../lib/journal.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { HomepageSubNav } from '../../../components/admin/HomepageSubNav.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { EditorialTeasersEditorClient } from '../../../components/admin/teasers/EditorialTeasersEditorClient.tsx';
import { AdminEditorSkeleton } from '../../../components/skeletons/AdminSkeletons.tsx';

export const metadata: Metadata = {
  title: 'Editorial Teasers — FGR Backoffice',
  description: 'Curate homepage bottom Journal & Bespoke editorial cards, featured article pin, and EN/ID CTA copy.',
};

async function AdminEditorialTeasersContent() {
  const [teasersMeta, articles] = await Promise.all([
    getEditorialTeasersWithStatus(),
    fetchLiveArticles({ includeDrafts: true }),
  ]);

  return (
    <EditorialTeasersEditorClient
      initialConfig={teasersMeta.config}
      articles={articles}
      migrationMissing={teasersMeta.migrationMissing}
    />
  );
}

export default function AdminTeasersPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <HomepageSubNav active="teasers" />
      <AdminPageHeader section="editorialTeasers" />
      <Suspense fallback={<AdminEditorSkeleton />}>
        <AdminEditorialTeasersContent />
      </Suspense>
    </div>
  );
}
