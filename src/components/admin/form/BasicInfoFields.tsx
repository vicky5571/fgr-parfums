'use client';

import React from 'react';
import type { GenderCategory, Category } from '../../../types/index.ts';
import { Checkbox } from '../../ui/Checkbox.tsx';

interface BasicInfoFieldsProps {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  category: GenderCategory;
  categorySlugs?: string[];
  availableCategories?: Category[];
  longevity: string;
  sillage: string;
  isFeatured: boolean;
  isActive: boolean;
  onChange: (fields: Partial<{
    name: string;
    slug: string;
    tagline: string;
    description: string;
    category: GenderCategory;
    categorySlugs: string[];
    longevity: string;
    sillage: string;
    isFeatured: boolean;
    isActive: boolean;
  }>) => void;
}

export function BasicInfoFields({
  name,
  slug,
  tagline,
  description,
  category,
  categorySlugs,
  availableCategories,
  longevity,
  sillage,
  isFeatured,
  isActive,
  onChange,
}: BasicInfoFieldsProps) {
  function handleNameChange(newName: string) {
    const autoSlug = newName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    onChange({ name: newName, slug: slug || autoSlug });
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-900/40 p-6 backdrop-blur-sm">
      <h3 className="font-serif text-base font-bold text-neutral-100 border-b border-neutral-800 pb-3">
        1. Informasi Dasar Wewangian
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
            Nama Parfum *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="e.g. Santal Royal"
            className="w-full rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
            Slug URL *
          </label>
          <input
            type="text"
            required
            value={slug}
            onChange={(e) => onChange({ slug: e.target.value })}
            placeholder="e.g. santal-royal"
            className="w-full rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm text-neutral-100 font-mono text-xs focus:border-amber-400 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
          Tagline Singkat
        </label>
        <input
          type="text"
          value={tagline}
          onChange={(e) => onChange({ tagline: e.target.value })}
          placeholder="e.g. Kehangatan kayu cendana yang memikat dan elegan"
          className="w-full rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
          Deskripsi Lengkap *
        </label>
        <textarea
          required
          rows={3}
          value={description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Ceritakan kisah aroma, nuansa emosional, dan karakter wewangian..."
          className="w-full rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
        />
      </div>

      {availableCategories && availableCategories.length > 0 && (
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
            Kategori Koleksi (Bisa Pilih Lebih Dari Satu)
          </label>
          <div className="flex flex-wrap gap-2">
            {availableCategories.map((cat) => {
              const isSelected = (categorySlugs || []).includes(cat.slug);
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => {
                    const current = categorySlugs || [];
                    const next = isSelected
                      ? current.filter((s) => s !== cat.slug)
                      : [...current, cat.slug];
                    const updates: Record<string, any> = { categorySlugs: next };
                    // If a gender category is toggled on, align primary category
                    if (!isSelected && ['unisex', 'men', 'women'].includes(cat.slug)) {
                      updates.category = cat.slug.toUpperCase() as GenderCategory;
                    }
                    onChange(updates);
                  }}
                  className={`rounded-full px-3.5 py-1.5 font-mono text-xs transition cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400 text-black font-semibold'
                      : 'bg-neutral-800 text-neutral-400 hover:text-white'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
            Kategori Gender *
          </label>
          <select
            value={category}
            onChange={(e) => onChange({ category: e.target.value as GenderCategory })}
            className="w-full rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none cursor-pointer"
          >
            <option value="UNISEX">Unisex</option>
            <option value="MEN">Pria (Men)</option>
            <option value="WOMEN">Wanita (Women)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
            Longevity (Ketahanan)
          </label>
          <input
            type="text"
            value={longevity}
            onChange={(e) => onChange({ longevity: e.target.value })}
            placeholder="e.g. 8-12 Jam"
            className="w-full rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
            Sillage (Jejak Aroma)
          </label>
          <input
            type="text"
            value={sillage}
            onChange={(e) => onChange({ sillage: e.target.value })}
            placeholder="e.g. Moderate to Strong"
            className="w-full rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6 pt-2">
        <Checkbox
          label="Jadikan Koleksi Unggulan (Featured)"
          checked={isFeatured}
          onChange={(e) => onChange({ isFeatured: e.target.checked })}
          accentColor="amber"
        />

        <Checkbox
          label="Tampilkan di Etalase Publik (Aktif)"
          checked={isActive}
          onChange={(e) => onChange({ isActive: e.target.checked })}
          accentColor="emerald"
        />
      </div>
    </div>
  );
}
