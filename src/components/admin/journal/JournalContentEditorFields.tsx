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
    <div className="flex flex-col gap-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] [box-shadow:var(--panel-shadow)] p-6 backdrop-blur-sm">
      <h2 className="font-serif text-lg font-semibold text-[var(--ink)]">Konten & Narasi Editorial</h2>

      <div className="flex flex-col gap-1.5">
        <label className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
          Ringkasan / Excerpt <span className="text-[var(--gold-strong)]">*</span>
        </label>
        <p className="text-xs text-[var(--muted)]">
          Digunakan pada kartu etalase publik dan metadata preview artikel (maks 3-4 kalimat).
        </p>
        <textarea
          required
          rows={3}
          value={excerpt}
          onChange={(e) => onFieldChange('excerpt', e.target.value)}
          placeholder="Tulis ringkasan singkat artikel di sini..."
          className="rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            Naskah Narasi Esai <span className="text-[var(--gold-strong)]">*</span>
          </label>
          <span className="font-mono text-[11px] text-[var(--gold-strong)]">
            {paragraphCount} Bagian narasi terdeteksi
          </span>
        </div>
        <p className="text-xs text-[var(--muted)]">
          Pisahkan tiap bagian narasi dengan baris kosong ganda (tekan Enter dua kali). Bagian pembuka akan otomatis mendapatkan styling drop-cap editorial.
        </p>
        <textarea
          required
          rows={10}
          value={contentRaw}
          onChange={(e) => onFieldChange('contentRaw', e.target.value)}
          placeholder="Mulai naskah dengan latar belakang, filosofi, atau asal-usul bahan mentah...&#10;&#10;Lanjutkan dengan kisah proses peracikan, nuansa aroma, dan karakter emosional...&#10;&#10;Tutup dengan refleksi seni ritual pemakaian atau jejak kesan yang abadi..."
          className="rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-3 font-sans text-sm leading-relaxed text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-2 pt-2">
        <label className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
          Tautkan Parfum Terkait (Katalog Wewangian)
        </label>
        <p className="text-xs text-[var(--muted)]">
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
                    ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)] font-medium'
                    : 'border-[var(--control-line)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--ink)]/50 hover:text-[var(--ink)]'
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
