import React from 'react';
import { getAllProducts } from '../../../../lib/catalog.ts';
import { AdminPageHeader } from '../../../../components/admin/AdminPageHeader.tsx';
import { JournalFormCoordinator } from '../../../../components/admin/journal/JournalFormCoordinator.tsx';

export default function NewJournalArticlePage() {
  const products = getAllProducts();

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader section="newJournal" variant="form" breadcrumbParentHref="/admin/journal" />
      <JournalFormCoordinator products={products} />
    </div>
  );
}
