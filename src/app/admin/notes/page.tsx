import React from 'react';
import type { Metadata } from 'next';
import { getAllNotesWithUsage } from '../../../lib/notes-data.ts';
import { getAllNoteCategories } from '../../../lib/note-categories.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { FragranceNoteTable } from '../../../components/admin/notes/FragranceNoteTable.tsx';

export const metadata: Metadata = {
  title: 'Catatan Aroma — FRG Backoffice',
  description: 'Master data aroma olfaktori dan integrasi piramida aroma wewangian.',
};

export default async function AdminNotesPage() {
  const [notes, noteCategories] = await Promise.all([
    getAllNotesWithUsage(),
    getAllNoteCategories(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />

      <div className="border-b border-[var(--line)] pb-6">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
          Master Catatan Aroma
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
          Kelola master data aroma olfaktori Nusantara dan dunia, famili aroma, dan pemantauan penggunaannya di piramida produk.
        </p>
      </div>

      <FragranceNoteTable initialNotes={notes} noteCategories={noteCategories} />
    </div>
  );
}
