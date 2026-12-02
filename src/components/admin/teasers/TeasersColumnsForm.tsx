'use client';

import React from 'react';
import Link from 'next/link';
import type {
  AppLanguage,
  EditorialTeaserBespokeLocaleCopy,
  EditorialTeaserJournalLocaleCopy,
  EditorialTeaserSectionSide,
  EditorialTeasersLocaleCopy,
  JournalArticle,
} from '../../../types/index.ts';
import type { AdminTeasersMessages } from '../../../lib/i18n/admin-teasers.ts';
import { TEASER_FIELD_LIMITS } from '../../../lib/teasers-validation.ts';
import { buildTeasersLocaleDefault } from '../../../lib/teasers-defaults.ts';
import {
  CtaRouteField,
  SectionLanguageCard,
  SectionTranslateToolbar,
  TEASER_INPUT_CLS,
  type TeaserFieldDescriptor,
} from './TeasersSectionFields.tsx';

interface TeasersColumnsFormProps {
  featuredArticleId: string | null;
  journalCtaHref: string;
  bespokeCtaHref: string;
  articles: JournalArticle[];
  locales: Record<AppLanguage, EditorialTeasersLocaleCopy>;
  draftTranslated: Record<EditorialTeaserSectionSide, Record<AppLanguage, boolean>>;
  isDirty: boolean;
  undoSections: Record<EditorialTeaserSectionSide, boolean>;
  translatingSection: EditorialTeaserSectionSide | null;
  isSaving: boolean;
  labels: AdminTeasersMessages;
  onChangeFeaturedArticle: (id: string | null) => void;
  onChangeJournalHref: (href: string) => void;
  onChangeBespokeHref: (href: string) => void;
  onChangeJournal: (lang: AppLanguage, field: keyof EditorialTeaserJournalLocaleCopy, value: string) => void;
  onChangeBespoke: (lang: AppLanguage, field: keyof EditorialTeaserBespokeLocaleCopy, value: string) => void;
  onTranslate: (section: EditorialTeaserSectionSide, from: AppLanguage, to: AppLanguage) => void;
  onUndo: (section: EditorialTeaserSectionSide) => void;
  onRestoreDefaults: () => void;
}

export function TeasersColumnsForm({
  featuredArticleId,
  journalCtaHref,
  bespokeCtaHref,
  articles,
  locales,
  draftTranslated,
  isDirty,
  undoSections,
  translatingSection,
  isSaving,
  labels,
  onChangeFeaturedArticle,
  onChangeJournalHref,
  onChangeBespokeHref,
  onChangeJournal,
  onChangeBespoke,
  onTranslate,
  onUndo,
  onRestoreDefaults,
}: TeasersColumnsFormProps) {
  const defaults = { en: buildTeasersLocaleDefault('en'), id: buildTeasersLocaleDefault('id') };
  const publishedArticles = articles.filter((a) => a.isPublished !== false);
  const selected = featuredArticleId ? articles.find((a) => a.id === featuredArticleId) : undefined;
  const isDraftOrMissing = Boolean(featuredArticleId && (!selected || selected.isPublished === false));
  const anyBusy = Boolean(translatingSection) || isSaving;

  const getBadgeMeta = (section: EditorialTeaserSectionSide, lang: AppLanguage) => {
    if (draftTranslated[section][lang]) return { mode: 'draft' as const, text: labels.badgeDraftTranslated };
    if (isDirty) return { mode: 'dirty' as const, text: labels.badgeUnsaved };
    return { mode: 'saved' as const, text: labels.badgeSaved };
  };

  const buildJournalFields = (lang: AppLanguage): TeaserFieldDescriptor[] => {
    const c = locales[lang].journal;
    const fb = defaults[lang].journal;
    return [
      { key: 'eyebrow', label: labels.fields.eyebrow, value: c.eyebrow, placeholder: fb.eyebrow, max: TEASER_FIELD_LIMITS.eyebrow },
      { key: 'fallbackTitle', label: labels.fields.fallbackTitle, value: c.fallbackTitle, placeholder: fb.fallbackTitle, max: TEASER_FIELD_LIMITS.title },
      { key: 'fallbackExcerpt', label: labels.fields.fallbackExcerpt, value: c.fallbackExcerpt, placeholder: fb.fallbackExcerpt, max: TEASER_FIELD_LIMITS.body, multiline: true, rows: 2 },
      { key: 'ctaLabel', label: labels.fields.ctaLabel, value: c.ctaLabel, placeholder: fb.ctaLabel, max: TEASER_FIELD_LIMITS.ctaLabel },
    ];
  };

  const buildBespokeFields = (lang: AppLanguage): TeaserFieldDescriptor[] => {
    const c = locales[lang].bespoke;
    const fb = defaults[lang].bespoke;
    return [
      { key: 'eyebrow', label: labels.fields.eyebrow, value: c.eyebrow, placeholder: fb.eyebrow, max: TEASER_FIELD_LIMITS.eyebrow },
      { key: 'title', label: labels.fields.bespokeTitle, value: c.title, placeholder: fb.title, max: TEASER_FIELD_LIMITS.title },
      { key: 'body', label: labels.fields.bespokeBody, value: c.body, placeholder: fb.body, max: TEASER_FIELD_LIMITS.body, multiline: true, rows: 3 },
      { key: 'ctaLabel', label: labels.fields.ctaLabel, value: c.ctaLabel, placeholder: fb.ctaLabel, max: TEASER_FIELD_LIMITS.ctaLabel },
    ];
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--line)]">
        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
          {labels.pinHeading}
        </span>
        <button type="button" onClick={onRestoreDefaults} className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer">
          {labels.restoreSeedBtn}
        </button>
      </div>

      {/* Section-First Split: Left Card (Olfactory Journal) | Right Card (Bespoke Perfumery) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--gold-strong)]">
              {labels.leftCardHeading}
            </span>
            {selected && (
              <Link href={`/admin/journal/${selected.id}/edit`} className="font-mono text-[10px] text-[var(--gold-strong)] hover:underline">
                {labels.pinEditLink}
              </Link>
            )}
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] mb-1">
              {labels.pinSelectLabel}
            </label>
            <select
              value={featuredArticleId || ''}
              onChange={(e) => onChangeFeaturedArticle(e.target.value || null)}
              className={TEASER_INPUT_CLS}
            >
              <option value="">{labels.pinAutoOption}</option>
              {isDraftOrMissing && featuredArticleId && (
                <option value={featuredArticleId}>
                  {selected ? `${selected.title} ${labels.pinDraftOptionSuffix}` : labels.pinDraftOptionSuffix}
                </option>
              )}
              {publishedArticles.map((art) => (
                <option key={art.id} value={art.id}>
                  {art.title}
                </option>
              ))}
            </select>
          </div>

          <SectionTranslateToolbar
            isBusy={translatingSection === 'journal'}
            disabled={anyBusy}
            hasUndo={undoSections.journal}
            translateIdToEnLabel={labels.autoTranslateIdToEn}
            translateEnToIdLabel={labels.autoTranslateEnToId}
            translatingLabel={labels.translatingBtn}
            undoLabel={labels.undoDraftBtn}
            onTranslate={(from, to) => onTranslate('journal', from, to)}
            onUndo={() => onUndo('journal')}
          />

          {(['id', 'en'] as const).map((lang) => {
            const badge = getBadgeMeta('journal', lang);
            return (
              <SectionLanguageCard
                key={`journal-${lang}`}
                heading={lang === 'id' ? labels.colIndonesian : labels.colEnglish}
                badgeText={badge.text}
                badgeMode={badge.mode}
                fields={buildJournalFields(lang)}
                onChangeField={(k, v) => onChangeJournal(lang, k as keyof EditorialTeaserJournalLocaleCopy, v)}
              />
            );
          })}

          <CtaRouteField
            label={labels.journalCtaHrefLabel}
            value={journalCtaHref}
            placeholder="/journal"
            hint={labels.ctaHrefHint}
            onChange={onChangeJournalHref}
          />
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--gold-strong)]">
              {labels.rightCardHeading}
            </span>
          </div>

          <SectionTranslateToolbar
            isBusy={translatingSection === 'bespoke'}
            disabled={anyBusy}
            hasUndo={undoSections.bespoke}
            translateIdToEnLabel={labels.autoTranslateIdToEn}
            translateEnToIdLabel={labels.autoTranslateEnToId}
            translatingLabel={labels.translatingBtn}
            undoLabel={labels.undoDraftBtn}
            onTranslate={(from, to) => onTranslate('bespoke', from, to)}
            onUndo={() => onUndo('bespoke')}
          />

          {(['id', 'en'] as const).map((lang) => {
            const badge = getBadgeMeta('bespoke', lang);
            return (
              <SectionLanguageCard
                key={`bespoke-${lang}`}
                heading={lang === 'id' ? labels.colIndonesian : labels.colEnglish}
                badgeText={badge.text}
                badgeMode={badge.mode}
                fields={buildBespokeFields(lang)}
                onChangeField={(k, v) => onChangeBespoke(lang, k as keyof EditorialTeaserBespokeLocaleCopy, v)}
              />
            );
          })}

          <CtaRouteField
            label={labels.bespokeCtaHrefLabel}
            value={bespokeCtaHref}
            placeholder="/bespoke"
            hint={labels.ctaHrefHint}
            onChange={onChangeBespokeHref}
          />
        </div>
      </div>
    </div>
  );
}
