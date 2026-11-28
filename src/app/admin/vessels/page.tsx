import React from 'react';
import type { Metadata } from 'next';
import { getAllBespokeVessels } from '../../../lib/bespoke-vessels.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { BespokeVesselManager } from '../../../components/admin/vessels/BespokeVesselManager.tsx';

export const metadata: Metadata = {
  title: 'Bejana Bespoke — FRG Backoffice',
  description: 'Kelola ukuran, nama, kesiapan stok botol kaca, dan harga dasar peracikan bespoke.',
};

export default async function AdminVesselsPage() {
  const vessels = await getAllBespokeVessels();

  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />

      <div className="border-b border-[var(--line)] pb-6">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
          Manajemen Bejana Bespoke
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
          Atur ukuran botol, nama bejana, ketersediaan flacon kaca, serta harga dasar atelier (EDP &amp; Extrait) yang tampil langsung di halaman peracikan /bespoke.
        </p>
      </div>

      <BespokeVesselManager initialVessels={vessels} />
    </div>
  );
}
