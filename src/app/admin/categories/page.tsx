import React from 'react';
import type { Metadata } from 'next';
import { getAllCategories } from '../../../lib/categories.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { CategoryTable } from '../../../components/admin/categories/CategoryTable.tsx';

export const metadata: Metadata = {
  title: 'Manajemen Kategori — FRG Backoffice',
  description: 'Kelola kategori wewangian dinamis dan pengelompokan koleksi.',
};

export default async function AdminCategoriesPage() {
  const categories = await getAllCategories();

  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />

      <div className="border-b border-[var(--line)] pb-6">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
          Manajemen Kategori
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
          Kelola kategori wewangian dinamis, urutan tampilan etalase, dan klasifikasi koleksi.
        </p>
      </div>

      <CategoryTable initialCategories={categories} />
    </div>
  );
}
