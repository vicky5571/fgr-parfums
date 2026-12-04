'use client';

import React from 'react';
import type { AppLanguage, HeroActId, HeroLocaleCopy } from '../../../types/index.ts';
import type { AdminHeroMessages } from '../../../lib/i18n/admin-hero.ts';
import { HERO_FIELD_LIMITS } from '../../../lib/hero-utils.ts';

interface HeroLocaleColumnProps {
  actId: HeroActId;
  lang: AppLanguage;
  copy: HeroLocaleCopy;
  isDraftTranslated: boolean;
  isDirty: boolean;
  labels: AdminHeroMessages;
  onChangeField: (lang: AppLanguage, field: keyof Omit<HeroLocaleCopy, 'pyramidNotes'>, value: string) => void;
  onChangePyramidRow: (lang: AppLanguage, rowIndex: number, prop: 'level' | 'notes', value: string) => void;
}

const INPUT_CLS =
  'w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none';
const LABEL_CLS =
  'mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]';

export function HeroLocaleColumn({
  actId,
  lang,
  copy,
  isDraftTranslated,
  isDirty,
  labels,
  onChangeField,
  onChangePyramidRow,
}: HeroLocaleColumnProps) {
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

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
          {columnTitle}
        </span>
        <span className={`font-mono text-[10px] px-2 py-0.5 rounded border ${badgeStyle}`}>
          {badgeText}
        </span>
      </div>

      {actId === 2 && (
        <div>
          <label className={LABEL_CLS}>
            <span>{labels.fields.eyebrow}</span>
            <span>{copy.eyebrow.length}/{HERO_FIELD_LIMITS.eyebrow}</span>
          </label>
          <input
            type="text"
            maxLength={HERO_FIELD_LIMITS.eyebrow}
            value={copy.eyebrow}
            onChange={(e) => onChangeField(lang, 'eyebrow', e.target.value)}
            className={INPUT_CLS}
          />
        </div>
      )}

      <div>
        <label className={LABEL_CLS}>
          <span>{labels.fields.title}</span>
          <span>{copy.title.length}/{HERO_FIELD_LIMITS.title}</span>
        </label>
        <input
          type="text"
          maxLength={HERO_FIELD_LIMITS.title}
          value={copy.title}
          onChange={(e) => onChangeField(lang, 'title', e.target.value)}
          className={INPUT_CLS}
        />
      </div>

      {actId === 2 && (
        <div>
          <label className={LABEL_CLS}>
            <span>{labels.fields.spec}</span>
            <span>{copy.spec.length}/{HERO_FIELD_LIMITS.spec}</span>
          </label>
          <input
            type="text"
            maxLength={HERO_FIELD_LIMITS.spec}
            value={copy.spec}
            onChange={(e) => onChangeField(lang, 'spec', e.target.value)}
            className={INPUT_CLS}
          />
        </div>
      )}

      {(actId === 1 || actId === 2) && (
        <div>
          <label className={LABEL_CLS}>
            <span>{labels.fields.body}</span>
            <span>{copy.body.length}/{HERO_FIELD_LIMITS.body}</span>
          </label>
          <textarea
            rows={5}
            maxLength={HERO_FIELD_LIMITS.body}
            value={copy.body}
            onChange={(e) => onChangeField(lang, 'body', e.target.value)}
            className={INPUT_CLS}
          />
        </div>
      )}

      {actId === 3 && (
        <div>
          <div className={LABEL_CLS}>
            <span>{labels.fields.pyramid}</span>
            <span>{labels.fields.pyramidHint}</span>
          </div>
          <div className="space-y-1.5">
            {copy.pyramidNotes.map((row, idx) => (
              <div key={idx} className="grid grid-cols-3 gap-1.5">
                <input
                  type="text"
                  maxLength={HERO_FIELD_LIMITS.pyramidLevel}
                  value={row.level}
                  placeholder={labels.fields.tierPlaceholder}
                  onChange={(e) => onChangePyramidRow(lang, idx, 'level', e.target.value)}
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  maxLength={HERO_FIELD_LIMITS.pyramidNotes}
                  value={row.notes}
                  placeholder={labels.fields.notesPlaceholder}
                  onChange={(e) => onChangePyramidRow(lang, idx, 'notes', e.target.value)}
                  className={`col-span-2 ${INPUT_CLS}`}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className={LABEL_CLS}>
          <span>{labels.fields.primaryCtaLabel}</span>
          <span>{copy.primaryCtaLabel.length}/{HERO_FIELD_LIMITS.ctaLabel}</span>
        </label>
        <input
          type="text"
          maxLength={HERO_FIELD_LIMITS.ctaLabel}
          value={copy.primaryCtaLabel}
          onChange={(e) => onChangeField(lang, 'primaryCtaLabel', e.target.value)}
          className={INPUT_CLS}
        />
      </div>

      {actId === 3 && (
        <div>
          <label className={LABEL_CLS}>
            <span>{labels.fields.secondaryCtaLabel}</span>
            <span>{copy.secondaryCtaLabel.length}/{HERO_FIELD_LIMITS.ctaLabel}</span>
          </label>
          <input
            type="text"
            maxLength={HERO_FIELD_LIMITS.ctaLabel}
            value={copy.secondaryCtaLabel}
            onChange={(e) => onChangeField(lang, 'secondaryCtaLabel', e.target.value)}
            className={INPUT_CLS}
          />
        </div>
      )}
    </div>
  );
}
