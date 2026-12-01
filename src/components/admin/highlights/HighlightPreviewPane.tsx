'use client';

import React from 'react';
import type { AppLanguage, HighlightSlotConfig, JournalArticle, Product } from '../../../types/index.ts';
import type { AdminHighlightsMessages } from '../../../lib/i18n/admin-highlights.ts';
import { resolveLiveHighlightStories } from '../../../lib/highlight-resolver.ts';
import { LanguageContext } from '../../../lib/i18n/language-context.ts';
import { getDictionary } from '../../../lib/i18n/index.ts';
import { HighlightSlideStage } from '../../home/HighlightSlideStage.tsx';

interface HighlightPreviewPaneProps {
  slot: HighlightSlotConfig;
  products: Product[];
  articles: JournalArticle[];
  previewLang: AppLanguage;
  onChangePreviewLang: (lang: AppLanguage) => void;
  labels: AdminHighlightsMessages;
}

export function HighlightPreviewPane({
  slot,
  products,
  articles,
  previewLang,
  onChangePreviewLang,
  labels,
}: HighlightPreviewPaneProps) {
  const selectedProduct = slot.productId ? products.find((p) => p.id === slot.productId) : undefined;
  const previewProducts = selectedProduct
    ? products.map((p) => (p.id === selectedProduct.id ? { ...p, isActive: true } : p))
    : products;
  const previewStory = selectedProduct
    ? resolveLiveHighlightStories({
        slots: [{ ...slot, isEnabled: true }],
        products: previewProducts,
        articles,
      })[0]
    : undefined;
  const isHiddenOnStorefront = !slot.isEnabled || !selectedProduct?.isActive;

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
            {labels.preview.eyebrow}
          </span>
          <p className="text-xs font-medium text-[var(--ink)] mt-0.5">{labels.preview.subtitle}</p>
        </div>

        <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--bg)] p-0.5 text-xs font-mono shrink-0">
          {(['en', 'id'] as const).map((langOption) => (
            <button
              key={langOption}
              type="button"
              onClick={() => onChangePreviewLang(langOption)}
              className={`px-3 py-1 rounded-full transition cursor-pointer ${
                previewLang === langOption
                  ? 'bg-[var(--gold)] text-[var(--gold-ink)] font-semibold'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {langOption.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {isHiddenOnStorefront && selectedProduct && (
        <div
          className="rounded-xl border px-3.5 py-2 text-xs"
          style={{
            backgroundColor: 'var(--info-bg)',
            color: 'var(--info-text)',
            borderColor: 'var(--info-border)',
          }}
        >
          {labels.preview.hiddenNotice}
        </div>
      )}

      {previewStory ? (
        <div className="overflow-hidden rounded-xl border border-white/10">
          <LanguageContext.Provider
            value={{
              lang: previewLang,
              mounted: true,
              setLanguage: () => {},
              toggleLanguage: () => {},
              t: getDictionary(previewLang),
            }}
          >
            <HighlightSlideStage story={previewStory} hideQuickEdit />
          </LanguageContext.Provider>
        </div>
      ) : (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--line)] bg-[var(--bg)] p-8 text-center">
          <p className="font-serif text-lg text-[var(--ink)]">{labels.preview.emptyTitle}</p>
          <p className="mt-1.5 max-w-md text-xs text-[var(--muted)]">{labels.preview.emptyBody}</p>
        </div>
      )}
    </div>
  );
}
