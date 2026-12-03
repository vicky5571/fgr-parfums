import React, { Suspense } from 'react';
import { getAllNotesWithUsage } from '../../../../lib/notes-data.ts';
import { isSupabaseConfigured } from '../../../../lib/supabase/env.ts';
import { AdminPageHeader } from '../../../../components/admin/AdminPageHeader.tsx';
import { ProductFormCoordinator } from '../../../../components/admin/form/ProductFormCoordinator.tsx';
import { AdminEditorSkeleton } from '../../../../components/skeletons/AdminSkeletons.tsx';

async function NewProductContent() {
  const availableNotes = await getAllNotesWithUsage({ useAuthClient: isSupabaseConfigured() });
  return <ProductFormCoordinator availableNotes={availableNotes} />;
}

export default function NewProductPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader section="newProduct" variant="form" breadcrumbParentHref="/admin" />
      <Suspense fallback={<AdminEditorSkeleton />}>
        <NewProductContent />
      </Suspense>
    </div>
  );
}
