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
      <div className="flex items-center gap-3 text-xs text-neutral-500">
        <Link href="/admin" className="hover:text-neutral-300">
          Katalog
        </Link>
        <span>/</span>
        <span className="text-amber-400 font-medium">Tambah Wewangian Baru</span>
      </div>

      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-neutral-100">
          Tambah Wewangian Baru
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-neutral-400">
          Lengkapi formulir untuk menambahkan varian parfum baru ke katalog dan database.
        </p>
      </div>

      <ProductFormCoordinator availableCategories={categories} availableNotes={availableNotes} />
    </div>
  );
}
