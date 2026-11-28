import React from 'react';
import Link from 'next/link';
import { getAllCategories } from '../../../../lib/categories.ts';
import { getAllNotesWithUsage } from '../../../../lib/notes-data.ts';
import { ProductFormCoordinator } from '../../../../components/admin/form/ProductFormCoordinator.tsx';

export default async function NewProductPage() {
  const [categories, availableNotes] = await Promise.all([
    getAllCategories(),
    getAllNotesWithUsage(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
        <Link href="/admin" className="hover:text-[var(--ink)]">
          Katalog
        </Link>
        <span>/</span>
        <span className="text-[var(--gold)] font-medium">Tambah Wewangian Baru</span>
      </div>

      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
          Tambah Wewangian Baru
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
          Lengkapi formulir untuk menambahkan varian parfum baru ke katalog dan database.
        </p>
      </div>

      <ProductFormCoordinator availableCategories={categories} availableNotes={availableNotes} />
    </div>
  );
}
