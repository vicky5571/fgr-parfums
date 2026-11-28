'use client';

import React from 'react';
import type { JournalCategory } from '../../../types/index.ts';
import { Checkbox } from '../../ui/Checkbox.tsx';
import { Select } from '../../ui/Select.tsx';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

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
  const { t } = useLanguage();
  const j = t.admin.ops.journal;
  const categories: { value: JournalCategory; label: string }[] = [
    { value: 'PROVENANCE', label: j.categories.PROVENANCE },
    { value: 'OLFACTIVE_GUIDE', label: j.categories.OLFACTIVE_GUIDE },
    { value: 'RITUAL', label: j.categories.RITUAL },
    { value: 'CRAFT', label: j.categories.CRAFT },
  ];

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] [box-shadow:var(--panel-shadow)] p-6 backdrop-blur-sm">
      <h2 className="font-serif text-lg font-semibold text-[var(--ink)]">{j.basicHeading}</h2>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="md:col-span-2 flex flex-col gap-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            {j.titleLabel} <span className="text-[var(--gold-strong)]">*</span>
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => onFieldChange('title', e.target.value)}
            placeholder={j.titlePlaceholder}
            className="rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
          />
        </div>

        <div className="md:col-span-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
              {j.slugLabel} <span className="text-[var(--gold-strong)]">*</span>
            </label>
            <Checkbox
              label={<span className="font-mono text-[10px] text-[var(--muted)]">{j.autoSlugLabel}</span>}
              checked={isAutoSlug}
              onChange={(e) => onAutoSlugToggle(e.target.checked)}
              accentColor="amber"
            />
          </div>
          <input
            type="text"
            required
            disabled={isAutoSlug}
            value={slug}
            onChange={(e) => onFieldChange('slug', e.target.value)}
            placeholder="menyelami-kemurnian-akar-wangi-garut"
            className={`rounded-xl border border-[var(--control-line)] px-4 py-2.5 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none ${
              isAutoSlug ? 'bg-[var(--surface)] text-[var(--muted)] cursor-not-allowed' : 'bg-[var(--bg)]'
            }`}
          />
        </div>

        <div className="md:col-span-2 flex flex-col gap-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            {j.subtitleLabel}
          </label>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => onFieldChange('subtitle', e.target.value)}
            placeholder={j.subtitlePlaceholder}
            className="rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
          />
        </div>

        <Select
          label={j.categoryLabel}
          value={category}
          onChange={(val) => onFieldChange('category', val as JournalCategory)}
          options={categories}
        />

        <div className="flex flex-col gap-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            {j.authorLabel}
          </label>
          <input
            type="text"
            value={author}
            onChange={(e) => onFieldChange('author', e.target.value)}
            className="rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            {j.readingTimeLabel}
          </label>
          <input
            type="text"
            value={readingTime}
            onChange={(e) => onFieldChange('readingTime', e.target.value)}
            placeholder={j.readingTimePlaceholder}
            className="rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            {j.publishedAtLabel}
          </label>
          <input
            type="date"
            value={publishedAt}
            onChange={(e) => onFieldChange('publishedAt', e.target.value)}
            className="rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
