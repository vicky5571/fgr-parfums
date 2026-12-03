import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getAllBespokeVessels } from '../../../lib/bespoke-vessels.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { BespokeVesselManager } from '../../../components/admin/vessels/BespokeVesselManager.tsx';
import { AdminTableSkeleton } from '../../../components/skeletons/AdminSkeletons.tsx';

export const metadata: Metadata = {
  title: 'Bespoke Vessels — FGR Backoffice',
  description: 'Manage bespoke bottle sizes, vessel names, glass flacon stock readiness, and atelier base pricing.',
};

async function AdminVesselsContent() {
  const vessels = await getAllBespokeVessels();
  return <BespokeVesselManager initialVessels={vessels} />;
}

export default function AdminVesselsPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="vessels" />
      <Suspense fallback={<AdminTableSkeleton />}>
        <AdminVesselsContent />
      </Suspense>
    </div>
  );
}
