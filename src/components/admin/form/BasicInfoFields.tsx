'use client';

import React from 'react';
import type { Gender, GenderCategory, Category } from '../../../types/index.ts';
import { Checkbox } from '../../ui/Checkbox.tsx';
import { Select } from '../../ui/Select.tsx';

const GENDER_OPTIONS = [
  { value: 'UNISEX', label: 'Unisex' },
  { value: 'MEN', label: 'Pria (Men)' },
  { value: 'WOMEN', label: 'Wanita (Women)' },
];

interface BasicInfoFieldsProps {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  gender?: Gender;
  category?: GenderCategory;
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
    gender: Gender;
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
  gender,
  category,
  categorySlugs,
  availableCategories,
  longevity,
  sillage,
  isFeatured,
  isActive,
  onChange,
}: BasicInfoFieldsProps) {
  const currentGender = (gender || category || 'UNISEX') as Gender;
  function handleNameChange(newName: string) {
    const autoSlug = newName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    onChange({ name: newName, slug: slug || autoSlug });
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 [box-shadow:var(--panel-shadow)]">
      <h3 className="font-serif text-base font-bold text-[var(--ink)] border-b border-[var(--line)] pb-3">
        1. Informasi Dasar Wewangian
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
            Nama Parfum *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="e.g. Santal Royal"
            className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
            Slug URL *
          </label>
          <input
            type="text"
            required
            value={slug}
            onChange={(e) => onChange({ slug: e.target.value })}
            placeholder="e.g. santal-royal"
            className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] font-mono text-xs focus:border-[var(--gold)] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
          Tagline Singkat
        </label>
        <input
          type="text"
          value={tagline}
          onChange={(e) => onChange({ tagline: e.target.value })}
          placeholder="e.g. Kehangatan kayu cendana yang memikat dan elegan"
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
          Deskripsi Lengkap *
        </label>
        <textarea
          required
          rows={3}
          value={description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Ceritakan kisah aroma, nuansa emosional, dan karakter wewangian..."
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] p-4 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      {availableCategories && availableCategories.length > 0 && (
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-2">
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
                      const g = cat.slug.toUpperCase() as Gender;
                      updates.gender = g;
                      updates.category = g;
                    }
                    onChange(updates);
                  }}
                  className={`rounded-full px-3.5 py-1.5 font-mono text-xs transition cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--gold)] text-[var(--gold-ink)] font-semibold'
                      : 'bg-[var(--surface-hover)] text-[var(--muted)] hover:text-[var(--ink)]'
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
        <Select
          label="Gender *"
          value={currentGender}
          onChange={(val) => onChange({ gender: val as Gender, category: val as Gender })}
          options={GENDER_OPTIONS}
        />

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
            Longevity (Ketahanan)
          </label>
          <input
            type="text"
            value={longevity}
            onChange={(e) => onChange({ longevity: e.target.value })}
            placeholder="e.g. 8-12 Jam"
            className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
            Sillage (Jejak Aroma)
          </label>
          <input
            type="text"
            value={sillage}
            onChange={(e) => onChange({ sillage: e.target.value })}
            placeholder="e.g. Moderate to Strong"
            className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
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
