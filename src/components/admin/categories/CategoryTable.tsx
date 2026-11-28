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
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
          Total: {categories.length} Kategori
        </p>
        <button
          type="button"
          onClick={() => {
            setSelectedCategory(null);
            setIsModalOpen(true);
          }}
          className="rounded-lg bg-[var(--gold)] px-4 py-2 font-mono text-xs font-medium text-[var(--gold-ink)] hover:bg-[var(--gold-strong)] cursor-pointer transition-colors"
        >
          + Tambah Kategori
        </button>
      </div>

      {errorBanner && (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 text-xs text-[var(--danger-text)]">
          <div className="flex items-center justify-between">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="ml-4 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]/85">
        <table className="w-full text-left font-sans text-xs text-[var(--ink)]/85">
          <thead className="border-b border-[var(--line)] bg-[var(--surface-hover)]/75 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3 text-center">Urutan</th>
              <th className="px-4 py-3">Nama &amp; Deskripsi</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3 text-center">Produk Terkait</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {categories.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[var(--muted)]">
                  Belum ada kategori yang terdaftar.
                </td>
              </tr>
            ) : (
              categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-[var(--surface-hover)]/45">
                  <td className="px-4 py-3 text-center font-mono text-[var(--muted)]">
                    {cat.displayOrder}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-[var(--ink)]">{cat.name}</span>
                    {cat.description && (
                      <p className="mt-0.5 text-[11px] text-[var(--muted)] max-w-sm truncate">
                        {cat.description}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-[var(--muted)]">
                    {cat.slug}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--gold-strong)]">
                      {cat.productCount ?? 0}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(cat.id, cat.isActive)}
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider cursor-pointer ${
                        cat.isActive
                          ? 'bg-[var(--ok-bg)] text-[var(--ok-text)] border border-[var(--ok-border)]'
                          : 'bg-[var(--bg)] text-[var(--muted)] border border-[var(--control-line)]'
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
                      className="text-[var(--muted)] hover:text-[var(--gold)] font-mono text-[11px] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === cat.id}
                      onClick={() => handleDelete(cat.id, cat.name)}
                      className="text-[var(--muted)] hover:text-[var(--danger-text)] font-mono text-[11px] disabled:opacity-40 cursor-pointer"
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
