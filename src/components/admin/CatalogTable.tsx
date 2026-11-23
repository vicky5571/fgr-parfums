'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { Product } from '../../types/index.ts';
import { QuickStockToggle } from './QuickStockToggle.tsx';
import { toggleProductActiveAction, deleteProductAction } from '../../actions/catalog.ts';

interface CatalogTableProps {
  products: Product[];
}

export function CatalogTable({ products }: CatalogTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isPending, startTransition] = useTransition();

  const filteredProducts = products.filter((p) => {
    const term = searchTerm.toLowerCase();
    return (
      p.name.toLowerCase().includes(term) ||
      (p.gender && p.gender.toLowerCase().includes(term)) ||
      (p.category && p.category.toLowerCase().includes(term)) ||
      p.categories?.some((c) => c.name.toLowerCase().includes(term))
    );
  });

  function handleToggleActive(productId: string, currentActive: boolean) {
    startTransition(async () => {
      await toggleProductActiveAction(productId, !currentActive);
    });
  }

  function handleDelete(productId: string, productName: string) {
    if (!confirm(`Yakin ingin menghapus parfum "${productName}"? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    startTransition(async () => {
      await deleteProductAction(productId);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <input
          type="text"
          placeholder="Cari parfum atau kategori..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full sm:w-72 rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2 text-xs sm:text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-400 focus:outline-none"
        />
        <span className="text-xs text-neutral-500">
          Total: <strong className="text-neutral-300">{filteredProducts.length}</strong> wewangian
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-neutral-800 bg-neutral-900/60 shadow-xl backdrop-blur-sm">
        <table className="w-full text-left text-xs sm:text-sm text-neutral-300">
          <thead className="border-b border-neutral-800 bg-neutral-950/80 text-[11px] uppercase tracking-wider text-neutral-400">
            <tr>
              <th className="px-5 py-4">Wewangian</th>
              <th className="px-5 py-4">Kategori</th>
              <th className="px-5 py-4">Status Stok Varian</th>
              <th className="px-5 py-4 text-center">Tampil di Etalase</th>
              <th className="px-5 py-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/60">
            {filteredProducts.map((p) => {
              const primaryImg = p.images?.find((img) => img.isPrimary) || p.images?.[0];
              return (
                <tr key={p.id} className="transition hover:bg-neutral-800/20">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950 p-1 flex items-center justify-center">
                        {primaryImg ? (
                          <Image
                            src={primaryImg.imageUrl}
                            alt={p.name}
                            width={40}
                            height={48}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-neutral-600">FRG</span>
                        )}
                      </div>
                      <div>
                        <div className="font-serif font-bold text-neutral-100">{p.name}</div>
                        {p.tagline && (
                          <div className="line-clamp-1 text-[11px] text-neutral-500 font-light">
                            {p.tagline}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span className="rounded-full bg-neutral-900 border border-neutral-800 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-300">
                      {p.categories && p.categories.length > 0
                        ? p.categories.map((c) => c.name).join(', ')
                        : p.gender || p.category || 'UNISEX'}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {p.variants?.map((v) => (
                        <QuickStockToggle
                          key={v.id}
                          variantId={v.id}
                          variantName={v.name}
                          initialStatus={v.status}
                        />
                      ))}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-center">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggleActive(p.id, p.isActive)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold border transition cursor-pointer ${
                        p.isActive
                          ? 'border-emerald-500/30 bg-emerald-950/80 text-emerald-400'
                          : 'border-neutral-700 bg-neutral-900 text-neutral-500'
                      }`}
                    >
                      {p.isActive ? 'Aktif' : 'Arsip'}
                    </button>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/admin/products/${p.id}/edit`}
                        className="rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-300 transition hover:border-amber-400 hover:text-amber-400"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(p.id, p.name)}
                        className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-neutral-500 transition hover:border-rose-500/40 hover:bg-rose-950/50 hover:text-rose-400 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
