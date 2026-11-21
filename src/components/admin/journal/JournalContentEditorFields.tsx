'use client';

import React from 'react';
import type { Product } from '../../../types/index.ts';
import { parseArticleContent } from '../../../lib/journal-utils.ts';

interface JournalContentEditorFieldsProps {
  excerpt: string;
  contentRaw: string;
  relatedProductSlugs: string[];
  products: Product[];
  onFieldChange: (field: string, value: unknown) => void;
}

export function JournalContentEditorFields({
  excerpt,
  contentRaw,
  relatedProductSlugs,
  products,
  onFieldChange,
}: JournalContentEditorFieldsProps) {
  const paragraphCount = parseArticleContent(contentRaw).length;

  function toggleProductSlug(slug: string) {
    if (relatedProductSlugs.includes(slug)) {
      onFieldChange(
        'relatedProductSlugs',
        relatedProductSlugs.filter((s) => s !== slug)
      );
    } else {
      onFieldChange('relatedProductSlugs', [...relatedProductSlugs, slug]);
    }
  }

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 backdrop-blur-sm">
      <h2 className="font-serif text-lg font-semibold text-neutral-100">Konten & Narasi Editorial</h2>

      <div className="flex flex-col gap-1.5">
        <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
          Ringkasan / Excerpt <span className="text-amber-400">*</span>
        </label>
        <p className="text-xs text-neutral-500">
          Digunakan pada kartu etalase publik dan metadata preview artikel (maks 3-4 kalimat).
        </p>
        <textarea
          required
          rows={3}
          value={excerpt}
          onChange={(e) => onFieldChange('excerpt', e.target.value)}
          placeholder="Tulis ringkasan singkat artikel di sini..."
          className="rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-neutral-100 placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
            Naskah Paragraf Esai <span className="text-amber-400">*</span>
          </label>
          <span className="font-mono text-[11px] text-amber-400">
            {paragraphCount} Paragraf terdeteksi
          </span>
        </div>
        <p className="text-xs text-neutral-500">
          Pisahkan tiap paragraf dengan baris kosong ganda (tekan Enter dua kali). Paragraf pertama akan otomatis mendapatkan styling drop-cap editorial.
        </p>
        <textarea
          required
          rows={10}
          value={contentRaw}
          onChange={(e) => onFieldChange('contentRaw', e.target.value)}
          placeholder="Paragraf pertama esai...&#10;&#10;Paragraf kedua esai...&#10;&#10;Paragraf ketiga esai..."
          className="rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 font-sans text-sm leading-relaxed text-neutral-100 placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-2 pt-2">
        <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
          Tautkan Parfum Terkait (Katalog Wewangian)
        </label>
        <p className="text-xs text-neutral-500">
          Pilih wewangian yang menjadi bahasan dalam artikel untuk ditampilkan di bagian bawah esai.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {products.map((product) => {
            const isSelected = relatedProductSlugs.includes(product.slug);
            return (
              <button
                key={product.slug}
                type="button"
                onClick={() => toggleProductSlug(product.slug)}
                className={`rounded-xl border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-amber-400 bg-amber-400/10 text-amber-300 font-medium'
                    : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
                }`}
              >
                {product.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
