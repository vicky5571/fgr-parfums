'use client';

import React from 'react';
import type { AppLanguage } from '../../../types/index.ts';

export const TEASER_INPUT_CLS =
  'w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none';

const PRESET_ROUTES = ['/journal', '/bespoke', '/catalog'] as const;

export interface TeaserFieldDescriptor {
  key: string;
  label: string;
  value: string;
  placeholder: string;
  max: number;
  multiline?: boolean;
  rows?: number;
}

interface SectionTranslateToolbarProps {
  isBusy: boolean;
  disabled: boolean;
  hasUndo: boolean;
  translateIdToEnLabel: string;
  translateEnToIdLabel: string;
  translatingLabel: string;
  undoLabel: string;
  onTranslate: (from: AppLanguage, to: AppLanguage) => void;
  onUndo: () => void;
}

/** Card-local Auto-Translate & Undo bar scoped strictly to either Left or Right card. */
export function SectionTranslateToolbar({
  isBusy,
  disabled,
  hasUndo,
  translateIdToEnLabel,
  translateEnToIdLabel,
  translatingLabel,
  undoLabel,
  onTranslate,
  onUndo,
}: SectionTranslateToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)]/70 p-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onTranslate('id', 'en')}
        className="rounded-md border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--gold-strong)] hover:opacity-85 disabled:opacity-50 cursor-pointer"
      >
        {isBusy ? translatingLabel : translateIdToEnLabel}
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onTranslate('en', 'id')}
        className="rounded-md border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--gold-strong)] hover:opacity-85 disabled:opacity-50 cursor-pointer"
      >
        {isBusy ? translatingLabel : translateEnToIdLabel}
      </button>
      {hasUndo && (
        <button
          type="button"
          onClick={onUndo}
          className="rounded-md border border-[var(--control-line)] bg-[var(--surface)] px-2 py-1 font-mono text-[10px] text-[var(--ink)] hover:border-[var(--gold)] cursor-pointer"
        >
          {undoLabel}
        </button>
      )}
    </div>
  );
}

interface SectionLanguageCardProps {
  heading: string;
  badgeText: string;
  badgeMode: 'saved' | 'dirty' | 'draft';
  fields: TeaserFieldDescriptor[];
  onChangeField: (key: string, value: string) => void;
}

/** Groups all fields of one language (ID or EN) cleanly inside Left or Right card. */
export function SectionLanguageCard({
  heading,
  badgeText,
  badgeMode,
  fields,
  onChangeField,
}: SectionLanguageCardProps) {
  const badgeStyle =
    badgeMode === 'draft'
      ? 'border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info-text)]'
      : badgeMode === 'dirty'
        ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
        : 'border-[var(--line)] text-[var(--muted)]';

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)]/55 p-3.5 space-y-3">
      <div className="flex items-center justify-between border-b border-[var(--line)] pb-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
          {heading}
        </span>
        <span className={`font-mono text-[10px] px-2 py-0.5 rounded border ${badgeStyle}`}>
          {badgeText}
        </span>
      </div>

      {fields.map((field) => (
        <div key={field.key}>
          <label className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            <span>{field.label}</span>
            <span>
              {field.value.length}/{field.max}
            </span>
          </label>
          {field.multiline ? (
            <textarea
              rows={field.rows ?? 2}
              maxLength={field.max}
              value={field.value}
              onChange={(e) => onChangeField(field.key, e.target.value)}
              placeholder={field.placeholder}
              className={TEASER_INPUT_CLS}
            />
          ) : (
            <input
              type="text"
              maxLength={field.max}
              value={field.value}
              onChange={(e) => onChangeField(field.key, e.target.value)}
              placeholder={field.placeholder}
              className={TEASER_INPUT_CLS}
            />
          )}
        </div>
      ))}
    </div>
  );
}

interface CtaRouteFieldProps {
  label: string;
  value: string;
  placeholder: string;
  hint: string;
  onChange: (href: string) => void;
}

/** Shared internal CTA path editor with one-click preset route pills. */
export function CtaRouteField({ label, value, placeholder, hint, onChange }: CtaRouteFieldProps) {
  return (
    <div className="pt-3 border-t border-[var(--line)] space-y-1.5">
      <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${TEASER_INPUT_CLS} font-mono`}
      />
      <div className="flex flex-wrap items-center gap-1.5">
        {PRESET_ROUTES.map((route) => (
          <button
            key={route}
            type="button"
            onClick={() => onChange(route)}
            className={`rounded-md border px-2 py-0.5 font-mono text-[10px] cursor-pointer ${
              value === route
                ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)] font-semibold'
                : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            {route}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-[var(--muted)]">{hint}</p>
    </div>
  );
}
