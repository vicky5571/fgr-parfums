import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getStoreCheckoutSettingsWithStatus } from '../../../lib/store-settings-data.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { StoreSettingsEditorClient } from '../../../components/admin/settings/StoreSettingsEditorClient.tsx';
import { AdminEditorSkeleton } from '../../../components/skeletons/AdminSkeletons.tsx';

export const metadata: Metadata = {
  title: 'Store & WhatsApp Settings — FGR Backoffice',
  description: 'Manage active concierge phone number, store display name, SLA lead times, and WhatsApp message framing.',
};

async function AdminSettingsContent() {
  const { config, migrationMissing } = await getStoreCheckoutSettingsWithStatus();
  return <StoreSettingsEditorClient initialConfig={config} migrationMissing={migrationMissing} />;
}

export default function AdminSettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="settings" />
      <Suspense fallback={<AdminEditorSkeleton />}>
        <AdminSettingsContent />
      </Suspense>
    </div>
  );
}
