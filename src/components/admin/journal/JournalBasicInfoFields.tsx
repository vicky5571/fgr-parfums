'use client';

import React from 'react';
import type { JournalCategory } from '../../../types/index.ts';

interface JournalBasicInfoFieldsProps {
  title: string;
  slug: string;
  subtitle: string;
  category: JournalCategory;
  author: string;
  readingTime: string;
  publishedAt: string;
  isAutoSlug: boolean;
  onFieldChange: (field: string, value: string) => void;
  onAutoSlugToggle: (enabled: boolean) => void;
}

const CATEGORIES: { value: JournalCategory; label: string }[] = [
  { value: 'PROVENANCE', label: 'Provenance (Asal-Usul Bahan Mentah)' },
  { value: 'OLFACTIVE_GUIDE', label: 'Olfactive Guide (Panduan Aroma)' },
  { value: 'RITUAL', label: 'Ritual (Seni Pemakaian)' },
  { value: 'CRAFT', label: 'Craft (Teknik Peracikan)' },
];

export function JournalBasicInfoFields({
  title,
  slug,
  subtitle,
  category,
  author,
  readingTime,
  publishedAt,
  isAutoSlug,
  onFieldChange,
  onAutoSlugToggle,
}: JournalBasicInfoFieldsProps) {
  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 backdrop-blur-sm">
      <h2 className="font-serif text-lg font-semibold text-neutral-100">Informasi Pokok Artikel</h2>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="md:col-span-2 flex flex-col gap-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
            Judul Artikel <span className="text-amber-400">*</span>
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => onFieldChange('title', e.target.value)}
            placeholder="mis. Menyelami Kemurnian Akar Wangi Garut"
            className="rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="md:col-span-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
              Slug URL <span className="text-amber-400">*</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isAutoSlug}
                onChange={(e) => onAutoSlugToggle(e.target.checked)}
                className="rounded border-neutral-700 bg-neutral-900 text-amber-500 focus:ring-0"
              />
              <span className="font-mono text-[10px] text-neutral-500">Auto-generate</span>
            </label>
          </div>
          <input
            type="text"
            required
            disabled={isAutoSlug}
            value={slug}
            onChange={(e) => onFieldChange('slug', e.target.value)}
            placeholder="menyelami-kemurnian-akar-wangi-garut"
            className={`rounded-xl border border-neutral-800 px-4 py-2.5 font-mono text-xs text-neutral-100 placeholder-neutral-600 focus:border-amber-400 focus:outline-none ${
              isAutoSlug ? 'bg-neutral-900/40 text-neutral-400 cursor-not-allowed' : 'bg-neutral-950'
            }`}
          />
        </div>

        <div className="md:col-span-2 flex flex-col gap-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
            Subjudul / Narasi Pendamping
          </label>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => onFieldChange('subtitle', e.target.value)}
            placeholder="mis. Dari dataran tinggi Priangan hingga distilasi uap modern"
            className="rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
            Kategori Editorial <span className="text-amber-400">*</span>
          </label>
          <select
            value={category}
            onChange={(e) => onFieldChange('category', e.target.value)}
            className="rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
            Penulis / Kurator
          </label>
          <input
            type="text"
            value={author}
            onChange={(e) => onFieldChange('author', e.target.value)}
            className="rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
            Estimasi Waktu Baca
          </label>
          <input
            type="text"
            value={readingTime}
            onChange={(e) => onFieldChange('readingTime', e.target.value)}
            placeholder="4 min baca"
            className="rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
            Tanggal Publikasi
          </label>
          <input
            type="date"
            value={publishedAt}
            onChange={(e) => onFieldChange('publishedAt', e.target.value)}
            className="rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
