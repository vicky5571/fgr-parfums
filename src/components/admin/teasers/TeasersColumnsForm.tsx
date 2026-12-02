'use client';

import React from 'react';
import type {
  AppLanguage,
  EditorialTeaserBespokeLocaleCopy,
  EditorialTeaserJournalLocaleCopy,
  EditorialTeasersLocaleCopy,
} from '../../../types/index.ts';
import type { AdminTeasersMessages } from '../../../lib/i18n/admin-teasers.ts';
import { TEASER_FIELD_LIMITS } from '../../../lib/teasers-validation.ts';
import { buildTeasersLocaleDefault } from '../../../lib/teasers-defaults.ts';

interface TeasersColumnsFormProps {
  locales: Record<AppLanguage, EditorialTeasersLocaleCopy>;
  draftTranslated: Record<AppLanguage, boolean>;
  isDirty: boolean;
  hasUndoSnapshot: boolean;
  isTranslating: boolean;
  isSaving: boolean;
  labels: AdminTeasersMessages;
  onChangeJournal: (lang: AppLanguage, field: keyof EditorialTeaserJournalLocaleCopy, value: string) => void;
  onChangeBespoke: (lang: AppLanguage, field: keyof EditorialTeaserBespokeLocaleCopy, value: string) => void;
  onTranslate: (from: AppLanguage, to: AppLanguage) => void;
  onUndo: () => void;
  onRestoreDefaults: () => void;
}

const INPUT_CLS =
  'w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none';
const LABEL_CLS =
  'mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]';

export function TeasersColumnsForm({
  locales,
  draftTranslated,
  isDirty,
  hasUndoSnapshot,
  isTranslating,
  isSaving,
  labels,
  onChangeJournal,
  onChangeBespoke,
  onTranslate,
  onUndo,
  onRestoreDefaults,
}: TeasersColumnsFormProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--line)]">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={isTranslating || isSaving} onClick={() => onTranslate('id', 'en')} className="rounded-lg border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--gold-strong)] hover:opacity-85 disabled:opacity-50 cursor-pointer">
            {isTranslating ? labels.translatingBtn : labels.autoTranslateIdToEn}
          </button>
          <button type="button" disabled={isTranslating || isSaving} onClick={() => onTranslate('en', 'id')} className="rounded-lg border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--gold-strong)] hover:opacity-85 disabled:opacity-50 cursor-pointer">
            {isTranslating ? labels.translatingBtn : labels.autoTranslateEnToId}
          </button>
          {hasUndoSnapshot && (
            <button type="button" onClick={onUndo} className="rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--ink)] hover:border-[var(--gold)] cursor-pointer">
              {labels.undoDraftBtn}
            </button>
          )}
        </div>
        <button type="button" onClick={onRestoreDefaults} className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer">
          {labels.restoreSeedBtn}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(['id', 'en'] as const).map((lang) => {
          const copy = locales[lang];
          const fb = buildTeasersLocaleDefault(lang);
          const isDraft = draftTranslated[lang];
          const badgeText = isDraft ? labels.badgeDraftTranslated : isDirty ? labels.badgeUnsaved : labels.badgeSaved;
          const badgeStyle = isDraft
            ? 'border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info-text)]'
            : isDirty
              ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
              : 'border-[var(--line)] text-[var(--muted)]';
          return (
            <div key={lang} className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
                  {lang === 'id' ? labels.colIndonesian : labels.colEnglish}
                </span>
                <span className={`font-mono text-[10px] px-2 py-0.5 rounded border ${badgeStyle}`}>{badgeText}</span>
              </div>

              <div className="space-y-3">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--gold-strong)]">
                  {labels.leftCardHeading}
                </p>
                <div>
                  <label className={LABEL_CLS}>
                    <span>{labels.fields.eyebrow}</span>
                    <span>{copy.journal.eyebrow.length}/{TEASER_FIELD_LIMITS.eyebrow}</span>
                  </label>
                  <input type="text" maxLength={TEASER_FIELD_LIMITS.eyebrow} value={copy.journal.eyebrow} onChange={(e) => onChangeJournal(lang, 'eyebrow', e.target.value)} placeholder={fb.journal.eyebrow} className={INPUT_CLS} />
                </div>
                <div>
                  <label className={LABEL_CLS}>
                    <span>{labels.fields.fallbackTitle}</span>
                    <span>{copy.journal.fallbackTitle.length}/{TEASER_FIELD_LIMITS.title}</span>
                  </label>
                  <input type="text" maxLength={TEASER_FIELD_LIMITS.title} value={copy.journal.fallbackTitle} onChange={(e) => onChangeJournal(lang, 'fallbackTitle', e.target.value)} placeholder={fb.journal.fallbackTitle} className={INPUT_CLS} />
                </div>
                <div>
                  <label className={LABEL_CLS}>
                    <span>{labels.fields.fallbackExcerpt}</span>
                    <span>{copy.journal.fallbackExcerpt.length}/{TEASER_FIELD_LIMITS.body}</span>
                  </label>
                  <textarea rows={2} maxLength={TEASER_FIELD_LIMITS.body} value={copy.journal.fallbackExcerpt} onChange={(e) => onChangeJournal(lang, 'fallbackExcerpt', e.target.value)} placeholder={fb.journal.fallbackExcerpt} className={INPUT_CLS} />
                </div>
                <div>
                  <label className={LABEL_CLS}>
                    <span>{labels.fields.ctaLabel}</span>
                    <span>{copy.journal.ctaLabel.length}/{TEASER_FIELD_LIMITS.ctaLabel}</span>
                  </label>
                  <input type="text" maxLength={TEASER_FIELD_LIMITS.ctaLabel} value={copy.journal.ctaLabel} onChange={(e) => onChangeJournal(lang, 'ctaLabel', e.target.value)} placeholder={fb.journal.ctaLabel} className={INPUT_CLS} />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-[var(--line)]">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--gold-strong)]">
                  {labels.rightCardHeading}
                </p>
                <div>
                  <label className={LABEL_CLS}>
                    <span>{labels.fields.eyebrow}</span>
                    <span>{copy.bespoke.eyebrow.length}/{TEASER_FIELD_LIMITS.eyebrow}</span>
                  </label>
                  <input type="text" maxLength={TEASER_FIELD_LIMITS.eyebrow} value={copy.bespoke.eyebrow} onChange={(e) => onChangeBespoke(lang, 'eyebrow', e.target.value)} placeholder={fb.bespoke.eyebrow} className={INPUT_CLS} />
                </div>
                <div>
                  <label className={LABEL_CLS}>
                    <span>{labels.fields.bespokeTitle}</span>
                    <span>{copy.bespoke.title.length}/{TEASER_FIELD_LIMITS.title}</span>
                  </label>
                  <input type="text" maxLength={TEASER_FIELD_LIMITS.title} value={copy.bespoke.title} onChange={(e) => onChangeBespoke(lang, 'title', e.target.value)} placeholder={fb.bespoke.title} className={INPUT_CLS} />
                </div>
                <div>
                  <label className={LABEL_CLS}>
                    <span>{labels.fields.bespokeBody}</span>
                    <span>{copy.bespoke.body.length}/{TEASER_FIELD_LIMITS.body}</span>
                  </label>
                  <textarea rows={3} maxLength={TEASER_FIELD_LIMITS.body} value={copy.bespoke.body} onChange={(e) => onChangeBespoke(lang, 'body', e.target.value)} placeholder={fb.bespoke.body} className={INPUT_CLS} />
                </div>
                <div>
                  <label className={LABEL_CLS}>
                    <span>{labels.fields.ctaLabel}</span>
                    <span>{copy.bespoke.ctaLabel.length}/{TEASER_FIELD_LIMITS.ctaLabel}</span>
                  </label>
                  <input type="text" maxLength={TEASER_FIELD_LIMITS.ctaLabel} value={copy.bespoke.ctaLabel} onChange={(e) => onChangeBespoke(lang, 'ctaLabel', e.target.value)} placeholder={fb.bespoke.ctaLabel} className={INPUT_CLS} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
