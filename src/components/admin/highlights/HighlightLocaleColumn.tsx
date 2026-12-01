'use client';

import React from 'react';
import type { AppLanguage, HighlightLocaleCopy, HighlightSlotId, Product } from '../../../types/index.ts';
import type { AdminHighlightsMessages } from '../../../lib/i18n/admin-highlights.ts';
import {
  DEFAULT_CHAPTER_BADGES,
  HIGHLIGHT_FIELD_LIMITS,
  deriveProductDefaultCopy,
} from '../../../lib/highlight-validation.ts';

interface HighlightLocaleColumnProps {
  slotId: HighlightSlotId;
  lang: AppLanguage;
  copy: HighlightLocaleCopy;
  selectedProduct?: Product;
  isDraftTranslated: boolean;
  isDirty: boolean;
  labels: AdminHighlightsMessages;
  onChangeField: (lang: AppLanguage, field: keyof HighlightLocaleCopy, value: string) => void;
  onResetToDefault: (lang: AppLanguage) => void;
}

const INPUT_CLS =
  'w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none';
const LABEL_CLS =
  'mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]';

export function HighlightLocaleColumn({
  slotId,
  lang,
  copy,
  selectedProduct,
  isDraftTranslated,
  isDirty,
  labels,
  onChangeField,
  onResetToDefault,
}: HighlightLocaleColumnProps) {
  const columnTitle = lang === 'id' ? labels.colIndonesian : labels.colEnglish;
  const badgeText = isDraftTranslated
    ? labels.badgeDraftTranslated
    : isDirty
      ? labels.badgeUnsaved
      : labels.badgeSaved;
  const badgeStyle = isDraftTranslated
    ? 'border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info-text)]'
    : isDirty
      ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
      : 'border-[var(--line)] text-[var(--muted)]';

  const badgeFallback = DEFAULT_CHAPTER_BADGES[slotId][lang];
  const productDefaults = deriveProductDefaultCopy(selectedProduct);
  const taglineFallback = productDefaults.tagline || labels.fields.taglinePlaceholder;
  const proseFallback = productDefaults.storyProse || labels.fields.storyProsePlaceholder;
  const isAtProductDefault = Boolean(
    selectedProduct && copy.tagline === productDefaults.tagline && copy.storyProse === productDefaults.storyProse
  );

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
          {columnTitle}
        </span>
        <div className="flex items-center gap-2">
          {selectedProduct && (
            <button
              type="button"
              disabled={isAtProductDefault}
              title={labels.resetToProductDefaultTitle}
              onClick={() => onResetToDefault(lang)}
              className="rounded border border-[var(--control-line)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)] transition hover:border-[var(--gold)] hover:text-[var(--gold-strong)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {labels.resetToProductDefaultBtn}
            </button>
          )}
          <span className={`font-mono text-[10px] px-2 py-0.5 rounded border ${badgeStyle}`}>
            {badgeText}
          </span>
        </div>
      </div>

      <div>
        <label className={LABEL_CLS}>
          <span>{labels.fields.chapterBadge}</span>
          <span>{copy.chapterBadge.length}/{HIGHLIGHT_FIELD_LIMITS.chapterBadge}</span>
        </label>
        <input
          type="text"
          maxLength={HIGHLIGHT_FIELD_LIMITS.chapterBadge}
          value={copy.chapterBadge}
          placeholder={badgeFallback}
          onChange={(e) => onChangeField(lang, 'chapterBadge', e.target.value)}
          className={INPUT_CLS}
        />
      </div>

      <div>
        <label className={LABEL_CLS}>
          <span>{labels.fields.tagline}</span>
          <span>{copy.tagline.length}/{HIGHLIGHT_FIELD_LIMITS.tagline}</span>
        </label>
        <input
          type="text"
          maxLength={HIGHLIGHT_FIELD_LIMITS.tagline}
          value={copy.tagline}
          placeholder={taglineFallback}
          onChange={(e) => onChangeField(lang, 'tagline', e.target.value)}
          className={INPUT_CLS}
        />
      </div>

      <div>
        <label className={LABEL_CLS}>
          <span>{labels.fields.storyProse}</span>
          <span>{copy.storyProse.length}/{HIGHLIGHT_FIELD_LIMITS.storyProse}</span>
        </label>
        <textarea
          rows={4}
          maxLength={HIGHLIGHT_FIELD_LIMITS.storyProse}
          value={copy.storyProse}
          placeholder={proseFallback}
          onChange={(e) => onChangeField(lang, 'storyProse', e.target.value)}
          className={INPUT_CLS}
        />
      </div>
    </div>
  );
}
