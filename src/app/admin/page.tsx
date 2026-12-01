import React, { Suspense } from 'react';
import { fetchAdminProducts } from '../../lib/catalog.ts';
import { getHighlightSlotConfigs } from '../../lib/highlight-data.ts';
import { CatalogTable } from '../../components/admin/CatalogTable.tsx';
import { AdminHeaderTabs } from '../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';

async function AdminCatalogContent() {
  const [products, highlightSlots] = await Promise.all([
    fetchAdminProducts(),
    getHighlightSlotConfigs(),
  ]);

  return <CatalogTable products={products} highlightSlots={highlightSlots} />;
}

export default function AdminDashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="dashboard" ctaHref="/admin/products/new" />
      <Suspense fallback={<div className="h-64 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
        <AdminCatalogContent />
      </Suspense>
    </div>
  );
}
