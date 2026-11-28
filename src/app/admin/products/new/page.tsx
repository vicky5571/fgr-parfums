import React from 'react';
import { getAllNotesWithUsage } from '../../../../lib/notes-data.ts';
import { AdminPageHeader } from '../../../../components/admin/AdminPageHeader.tsx';
import { ProductFormCoordinator } from '../../../../components/admin/form/ProductFormCoordinator.tsx';

export default async function NewProductPage() {
  const availableNotes = await getAllNotesWithUsage();

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader section="newProduct" variant="form" breadcrumbParentHref="/admin" />
      <ProductFormCoordinator availableNotes={availableNotes} />
    </div>
  );
}
