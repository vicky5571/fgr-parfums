'use client';

import React from 'react';
import Link from 'next/link';
import type { Gender, GenderCategory } from '../../../types/index.ts';
import { Checkbox } from '../../ui/Checkbox.tsx';
import { Select } from '../../ui/Select.tsx';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

interface BasicInfoFieldsProps {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  gender?: Gender;
  category?: GenderCategory;
  longevity: string;
  sillage: string;
  isFeatured: boolean;
  isActive: boolean;
  onChange: (fields: Partial<{
    name: string;
    slug: string;
    tagline: string;
    description: string;
    gender: Gender;
    category: GenderCategory;
    longevity: string;
    sillage: string;
    isFeatured: boolean;
    isActive: boolean;
  }>) => void;
}

export function BasicInfoFields({
  name,
  slug,
  tagline,
  description,
  gender,
  category,
  longevity,
  sillage,
  isActive,
  onChange,
}: BasicInfoFieldsProps) {
  const { t } = useLanguage();
  const b = t.admin.productForm.basic;
  const gOpts = t.admin.productForm.genderOptions;
  const genderOptions = [
    { value: 'UNISEX', label: gOpts.UNISEX },
    { value: 'MEN', label: gOpts.MEN },
    { value: 'WOMEN', label: gOpts.WOMEN },
  ];
  const currentGender = (gender || category || 'UNISEX') as Gender;
  function handleNameChange(newName: string) {
    const autoSlug = newName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    onChange({ name: newName, slug: slug || autoSlug });
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 [box-shadow:var(--panel-shadow)]">
      <h3 className="font-serif text-base font-bold text-[var(--ink)] border-b border-[var(--line)] pb-3">
        {b.heading}
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
            {b.nameLabel}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder={b.namePlaceholder}
            className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
            {b.slugLabel}
          </label>
          <input
            type="text"
            required
            value={slug}
            onChange={(e) => onChange({ slug: e.target.value })}
            placeholder={b.slugPlaceholder}
            className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] font-mono text-xs focus:border-[var(--gold)] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
          {b.taglineLabel}
        </label>
        <input
          type="text"
          value={tagline}
          onChange={(e) => onChange({ tagline: e.target.value })}
          placeholder={b.taglinePlaceholder}
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
          {b.descriptionLabel}
        </label>
        <textarea
          required
          rows={3}
          value={description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder={b.descriptionPlaceholder}
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] p-4 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Select
          label={b.genderLabel}
          value={currentGender}
          onChange={(val) => onChange({ gender: val as Gender, category: val as Gender })}
          options={genderOptions}
        />

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
            {b.longevityLabel}
          </label>
          <input
            type="text"
            value={longevity}
            onChange={(e) => onChange({ longevity: e.target.value })}
            placeholder={b.longevityPlaceholder}
            className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
            {b.sillageLabel}
          </label>
          <input
            type="text"
            value={sillage}
            onChange={(e) => onChange({ sillage: e.target.value })}
            placeholder={b.sillagePlaceholder}
            className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[var(--line)]">
        <Checkbox
          label={b.activeCheckbox}
          checked={isActive}
          onChange={(e) => onChange({ isActive: e.target.checked })}
          accentColor="emerald"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-xs">
          <div className="min-w-0">
            <p className="font-semibold text-[var(--ink)]">{b.highlightManagedTitle}</p>
            <p className="text-[11px] text-[var(--muted)]">{b.highlightManagedHint}</p>
          </div>
          <Link
            href="/admin/highlights"
            className="shrink-0 rounded-lg border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--gold-strong)] hover:opacity-85 transition"
          >
            {b.highlightManagedLink}
          </Link>
        </div>
      </div>
    </div>
  );
}
