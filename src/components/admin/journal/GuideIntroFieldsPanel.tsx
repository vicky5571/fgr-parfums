'use client';

import React from 'react';
import type { AppLanguage, OlfactoryGuideLocaleCopy } from '../../../types/index.ts';
import type { AdminGuideMessages } from '../../../lib/i18n/admin-guide.ts';
import { GUIDE_FIELD_LIMITS } from '../../../lib/guide-validation.ts';
import { HOME_DICTIONARY } from '../../../lib/i18n/home.ts';

interface GuideIntroFieldsPanelProps {
  locales: Record<AppLanguage, OlfactoryGuideLocaleCopy>;
  ctaHref: string;
  draftTranslated: Record<AppLanguage, boolean>;
  isDirty: boolean;
  hasUndoSnapshot: boolean;
  isTranslating: boolean;
  isSaving: boolean;
  labels: AdminGuideMessages;
  onChangeField: (lang: AppLanguage, field: keyof OlfactoryGuideLocaleCopy, value: string) => void;
  onChangeHref: (href: string) => void;
  onTranslate: (from: AppLanguage, to: AppLanguage) => void;
  onUndo: () => void;
  onRestoreSeed: () => void;
}

const INPUT_CLS =
  'w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none';
const LABEL_CLS =
  'mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]';

export function GuideIntroFieldsPanel({
  locales,
  ctaHref,
  draftTranslated,
  isDirty,
  hasUndoSnapshot,
  isTranslating,
  isSaving,
  labels,
  onChangeField,
  onChangeHref,
  onTranslate,
  onUndo,
  onRestoreSeed,
}: GuideIntroFieldsPanelProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--line)]">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
          {labels.introHeading}
        </span>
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
          <button type="button" onClick={onRestoreSeed} className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer">
            {labels.restoreSeedBtn}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(['id', 'en'] as const).map((lang) => {
          const copy = locales[lang];
          const fallback = HOME_DICTIONARY[lang].guide;
          const isDraft = draftTranslated[lang];
          const badgeText = isDraft ? labels.badgeDraftTranslated : isDirty ? labels.badgeUnsaved : labels.badgeSaved;
          const badgeStyle = isDraft
            ? 'border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info-text)]'
            : isDirty
              ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
              : 'border-[var(--line)] text-[var(--muted)]';
          return (
            <div key={lang} className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
                  {lang === 'id' ? labels.colIndonesian : labels.colEnglish}
                </span>
                <span className={`font-mono text-[10px] px-2 py-0.5 rounded border ${badgeStyle}`}>
                  {badgeText}
                </span>
              </div>

              <div>
                <label className={LABEL_CLS}>
                  <span>{labels.fields.eyebrow}</span>
                  <span>{copy.eyebrow.length}/{GUIDE_FIELD_LIMITS.eyebrow}</span>
                </label>
                <input type="text" maxLength={GUIDE_FIELD_LIMITS.eyebrow} value={copy.eyebrow} placeholder={fallback.eyebrow} onChange={(e) => onChangeField(lang, 'eyebrow', e.target.value)} className={INPUT_CLS} />
              </div>

              <div>
                <label className={LABEL_CLS}>
                  <span>{labels.fields.heading}</span>
                  <span>{copy.heading.length}/{GUIDE_FIELD_LIMITS.heading}</span>
                </label>
                <input type="text" maxLength={GUIDE_FIELD_LIMITS.heading} value={copy.heading} placeholder={fallback.heading} onChange={(e) => onChangeField(lang, 'heading', e.target.value)} className={INPUT_CLS} />
              </div>

              <div>
                <label className={LABEL_CLS}>
                  <span>{labels.fields.body}</span>
                  <span>{copy.body.length}/{GUIDE_FIELD_LIMITS.body}</span>
                </label>
                <textarea rows={3} maxLength={GUIDE_FIELD_LIMITS.body} value={copy.body} placeholder={fallback.body} onChange={(e) => onChangeField(lang, 'body', e.target.value)} className={INPUT_CLS} />
              </div>

              <div>
                <label className={LABEL_CLS}>
                  <span>{labels.fields.ctaLabel}</span>
                  <span>{copy.ctaLabel.length}/{GUIDE_FIELD_LIMITS.ctaLabel}</span>
                </label>
                <input type="text" maxLength={GUIDE_FIELD_LIMITS.ctaLabel} value={copy.ctaLabel} placeholder={fallback.cta} onChange={(e) => onChangeField(lang, 'ctaLabel', e.target.value)} className={INPUT_CLS} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <label htmlFor="guide-cta-href" className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {labels.fields.ctaHref}
          </label>
          <button type="button" onClick={() => onChangeHref('/journal')} className="rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer">
            {labels.fields.ctaShortcutJournal}
          </button>
        </div>
        <input id="guide-cta-href" type="text" maxLength={120} value={ctaHref} onChange={(e) => onChangeHref(e.target.value)} placeholder="/journal" className={INPUT_CLS} />
        <p className="mt-1.5 text-[11px] text-[var(--muted)]">{labels.fields.ctaHrefHint}</p>
      </div>
    </div>
  );
}
