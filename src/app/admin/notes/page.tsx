import React from 'react';
import type { Metadata } from 'next';
import { getAllNotesWithUsage } from '../../../lib/notes-data.ts';
import { getAllNoteCategories } from '../../../lib/note-categories.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { FragranceNoteTable } from '../../../components/admin/notes/FragranceNoteTable.tsx';

export const metadata: Metadata = {
  title: 'Fragrance Notes — FRG Backoffice',
  description: 'Olfactory master data and fragrance pyramid integration.',
};

export default async function AdminNotesPage() {
  const [notes, noteCategories] = await Promise.all([
    getAllNotesWithUsage(),
    getAllNoteCategories(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="notes" />
      <FragranceNoteTable initialNotes={notes} noteCategories={noteCategories} />
    </div>
  );
}
