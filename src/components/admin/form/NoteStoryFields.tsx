'use client';

import React from 'react';
import type { NoteLayer, NoteStory } from '../../../types/index.ts';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

interface NoteStoryFieldsProps {
  note: string;
  layer: NoteLayer;
  value?: NoteStory;
  onChange: (story: NoteStory) => void;
}

export function NoteStoryFields({ note, layer, value, onChange }: NoteStoryFieldsProps) {
  const { t } = useLanguage();
  const p = t.admin.productForm.pyramid;
  const layerLabel = t.admin.productForm.layerShort[layer];

  function emitChange(patch: Partial<NoteStory>) {
    onChange({
      note,
      layer,
      tagline: value?.tagline ?? '',
      paragraph: value?.paragraph ?? '',
      ...(value?.displayName !== undefined ? { displayName: value.displayName } : {}),
      ...patch,
    });
  }

  const trimmedAlias = value?.displayName?.trim();

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4">
      <p className="mb-3 font-serif text-sm text-[var(--ink)]">
        {p.storyPrefix} <span className="text-[var(--gold-strong)]">{note}</span>
        {trimmedAlias && trimmedAlias !== note && (
          <span className="ml-1.5 font-sans text-xs font-medium text-[var(--ink)]">
            → {trimmedAlias}
          </span>
        )}
        <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
          {layerLabel}
        </span>
      </p>
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {p.customDisplayLabel}
          </span>
          <input
            type="text"
            maxLength={80}
            value={value?.displayName ?? ''}
            onChange={(e) => emitChange({ displayName: e.target.value })}
            placeholder={p.customDisplayPlaceholder(note)}
            className="rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {p.storyTaglineLabel}
          </span>
          <input
            type="text"
            value={value?.tagline ?? ''}
            onChange={(e) => emitChange({ tagline: e.target.value })}
            placeholder={p.storyTaglinePlaceholder}
            className="rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {p.storyParagraphLabel}
          </span>
          <textarea
            value={value?.paragraph ?? ''}
            onChange={(e) => emitChange({ paragraph: e.target.value })}
            rows={3}
            placeholder={p.storyParagraphPlaceholder}
            className="resize-y rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-2 text-xs leading-relaxed text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
          />
        </label>
      </div>
    </div>
  );
}
