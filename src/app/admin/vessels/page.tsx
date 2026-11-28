import React from 'react';
import type { Metadata } from 'next';
import { getAllBespokeVessels } from '../../../lib/bespoke-vessels.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { BespokeVesselManager } from '../../../components/admin/vessels/BespokeVesselManager.tsx';

export const metadata: Metadata = {
  title: 'Bespoke Vessels — FRG Backoffice',
  description: 'Manage bespoke bottle sizes, vessel names, glass flacon stock readiness, and atelier base pricing.',
};

export default async function AdminVesselsPage() {
  const vessels = await getAllBespokeVessels();

  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="vessels" />
      <BespokeVesselManager initialVessels={vessels} />
    </div>
  );
}
