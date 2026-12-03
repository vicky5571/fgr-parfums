import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getAllNotesWithUsage } from '../../../lib/notes-data.ts';
import { getAllNoteCategories } from '../../../lib/note-categories.ts';
import { isSupabaseConfigured } from '../../../lib/supabase/env.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { FragranceNoteTable } from '../../../components/admin/notes/FragranceNoteTable.tsx';
import { AdminTableSkeleton } from '../../../components/skeletons/AdminSkeletons.tsx';

export const metadata: Metadata = {
  title: 'Fragrance Notes — FGR Backoffice',
  description: 'Olfactory master data and fragrance pyramid integration.',
};

async function AdminNotesContent() {
  const [notes, noteCategories] = await Promise.all([
    getAllNotesWithUsage({ useAuthClient: isSupabaseConfigured() }),
    getAllNoteCategories(),
  ]);

  return <FragranceNoteTable initialNotes={notes} noteCategories={noteCategories} />;
}

export default function AdminNotesPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="notes" />
      <Suspense fallback={<AdminTableSkeleton />}>
        <AdminNotesContent />
      </Suspense>
    </div>
  );
}
