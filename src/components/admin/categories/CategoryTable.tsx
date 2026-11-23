'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Category } from '../../../types/index.ts';
import { toggleCategoryActiveAction, deleteCategoryAction } from '../../../actions/categories.ts';
import { CategoryModal } from './CategoryModal.tsx';

interface CategoryTableProps {
  initialCategories: Category[];
}

export function CategoryTable({ initialCategories }: CategoryTableProps) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleToggleActive = async (id: string, current: boolean) => {
    setErrorBanner(null);
    const res = await toggleCategoryActiveAction(id, !current);
    if (res.success) {
      setCategories((prev) =>
        prev.map((c) => (c.id === id ? { ...c, isActive: !current } : c))
      );
      router.refresh();
    } else {
      setErrorBanner(res.error || 'Gagal mengubah status aktif.');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus kategori "${name}"?`)) return;

    setDeletingId(id);
    setErrorBanner(null);
    const res = await deleteCategoryAction(id);
    setDeletingId(null);

    if (res.success) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      router.refresh();
    } else {
      setErrorBanner(res.error || 'Gagal menghapus kategori.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-xs uppercase tracking-wider text-neutral-400">
          Total: {categories.length} Kategori
        </p>
        <button
          type="button"
          onClick={() => {
            setSelectedCategory(null);
            setIsModalOpen(true);
          }}
          className="rounded-lg bg-amber-500 px-4 py-2 font-mono text-xs font-medium text-black hover:bg-amber-400"
        >
          + Tambah Kategori
        </button>
      </div>

      {errorBanner && (
        <div className="rounded-xl border border-red-500/30 bg-red-950/40 p-4 text-xs text-red-200">
          <div className="flex items-center justify-between">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="ml-4 text-neutral-400 hover:text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-neutral-800 bg-neutral-900/60">
        <table className="w-full text-left font-sans text-xs text-neutral-300">
          <thead className="border-b border-neutral-800 bg-neutral-950/80 font-mono text-[11px] uppercase tracking-wider text-neutral-400">
            <tr>
              <th className="px-4 py-3 text-center">Urutan</th>
              <th className="px-4 py-3">Nama & Deskripsi</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3 text-center">Produk Terkait</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/60">
            {categories.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-neutral-500">
                  Belum ada kategori yang terdaftar.
                </td>
              </tr>
            ) : (
              categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-neutral-800/40">
                  <td className="px-4 py-3 text-center font-mono text-neutral-400">
                    {cat.displayOrder}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-neutral-100">{cat.name}</span>
                    {cat.description && (
                      <p className="mt-0.5 text-[11px] text-neutral-400 max-w-sm truncate">
                        {cat.description}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-neutral-400">
                    {cat.slug}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="rounded-full bg-neutral-800 px-2.5 py-0.5 font-mono text-[10px] text-amber-400">
                      {cat.productCount ?? 0}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(cat.id, cat.isActive)}
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                        cat.isActive
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/40'
                          : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                      }`}
                    >
                      {cat.isActive ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setIsModalOpen(true);
                      }}
                      className="text-neutral-400 hover:text-amber-400 font-mono text-[11px]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === cat.id}
                      onClick={() => handleDelete(cat.id, cat.name)}
                      className="text-neutral-500 hover:text-red-400 font-mono text-[11px] disabled:opacity-40"
                    >
                      {deletingId === cat.id ? 'Menghapus...' : 'Hapus'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <CategoryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        category={selectedCategory}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
