'use client';

import React from 'react';
import type { JournalArticle, Product } from '../../../types/index.ts';
import type { AdminHighlightsMessages } from '../../../lib/i18n/admin-highlights.ts';
import { Checkbox } from '../../ui/Checkbox.tsx';
import { Select } from '../../ui/Select.tsx';

interface HighlightPickerCardProps {
  isEnabled: boolean;
  productId: string | null;
  journalId: string | null;
  products: Product[];
  articles: JournalArticle[];
  labels: AdminHighlightsMessages;
  onChange: (patch: Partial<{ isEnabled: boolean; productId: string | null; journalId: string | null }>) => void;
}

export function HighlightPickerCard({
  isEnabled,
  productId,
  journalId,
  products,
  articles,
  labels,
  onChange,
}: HighlightPickerCardProps) {
  const sortedProducts = [...products].sort((a, b) => Number(b.isActive) - Number(a.isActive));
  const productOptions = [
    { value: '', label: labels.picker.productPlaceholder },
    ...sortedProducts.map((p) => ({
      value: p.id,
      label: p.isActive ? p.name : `${p.name} ${labels.picker.archivedSuffix}`,
    })),
  ];

  const sortedArticles = [...articles].sort(
    (a, b) => Number(b.isPublished !== false) - Number(a.isPublished !== false)
  );
  const journalOptions = [
    { value: '', label: labels.picker.journalNoneOption },
    ...sortedArticles.map((a) => ({
      value: a.id,
      label: a.isPublished !== false ? a.title : `${a.title} ${labels.picker.journalDraftSuffix}`,
    })),
  ];

  const selectedProduct = productId ? products.find((p) => p.id === productId) : undefined;
  const selectedArticle = journalId ? articles.find((a) => a.id === journalId) : undefined;

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
          {labels.picker.heading}
        </span>
        <Checkbox
          label={labels.picker.enableLabel}
          description={labels.picker.enableDescription}
          checked={isEnabled}
          onChange={(e) => onChange({ isEnabled: e.target.checked })}
          accentColor="emerald"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Select
          label={labels.picker.productLabel}
          value={productId ?? ''}
          onChange={(val) => onChange({ productId: val || null })}
          options={productOptions}
          placeholder={labels.picker.productPlaceholder}
        />

        <Select
          label={labels.picker.journalLabel}
          value={journalId ?? ''}
          onChange={(val) => onChange({ journalId: val || null })}
          options={journalOptions}
          placeholder={labels.picker.journalNoneOption}
        />
      </div>

      {selectedProduct && !selectedProduct.isActive && (
        <div
          className="rounded-xl border px-3.5 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger-text)',
            borderColor: 'var(--danger-border)',
          }}
        >
          {labels.archivedWarning}
        </div>
      )}

      {selectedArticle && selectedArticle.isPublished === false && (
        <div
          className="rounded-xl border px-3.5 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--info-bg)',
            color: 'var(--info-text)',
            borderColor: 'var(--info-border)',
          }}
        >
          {labels.draftJournalWarning}
        </div>
      )}

      <p className="text-[11px] text-[var(--muted)] leading-relaxed">{labels.picker.liveDerivedHint}</p>
    </div>
  );
}
