'use client';

import React from 'react';
import Image from 'next/image';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

interface JournalCoverImageFieldProps {
  coverImage: string;
  isUploading: boolean;
  onCoverImageChange: (url: string) => void;
  onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function JournalCoverImageField({
  coverImage,
  isUploading,
  onCoverImageChange,
  onImageUpload,
}: JournalCoverImageFieldProps) {
  const { t } = useLanguage();
  const j = t.admin.ops.journal;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] [box-shadow:var(--panel-shadow)] p-6 backdrop-blur-sm">
      <h2 className="font-serif text-lg font-semibold text-[var(--ink)]">{j.coverHeading}</h2>
      <div className="flex flex-col sm:flex-row items-start gap-6">
        <div className="relative h-36 w-full sm:w-56 shrink-0 overflow-hidden rounded-xl border border-[var(--control-line)] bg-[var(--bg)]">
          <Image src={coverImage} alt="Preview" fill sizes="224px" className="object-cover" />
        </div>
        <div className="flex flex-col gap-3 flex-1 w-full">
          <div className="flex flex-col gap-1">
            <label className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
              {j.uploadFileLabel}
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml,.jpg,.jpeg"
              onChange={onImageUpload}
              disabled={isUploading}
              className="text-xs text-[var(--muted)] file:mr-3 file:rounded-lg file:border file:border-[var(--control-line)] file:bg-[var(--surface-hover)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--ink)] hover:file:opacity-85 cursor-pointer"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
              {j.urlFallbackLabel}
            </label>
            <input
              type="text"
              value={coverImage}
              onChange={(e) => onCoverImageChange(e.target.value)}
              placeholder="/images/products/sello-cendana-01.webp"
              className="rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
