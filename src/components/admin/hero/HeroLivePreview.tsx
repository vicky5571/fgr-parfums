'use client';

import React from 'react';
import Image from 'next/image';
import type { AppLanguage, HeroActConfig } from '../../../types/index.ts';
import type { AdminHeroMessages } from '../../../lib/i18n/admin-hero.ts';

interface HeroLivePreviewProps {
  act: HeroActConfig;
  previewLang: AppLanguage;
  onChangePreviewLang: (lang: AppLanguage) => void;
  labels: AdminHeroMessages;
}

export function HeroLivePreview({
  act,
  previewLang,
  onChangePreviewLang,
  labels,
}: HeroLivePreviewProps) {
  const copy = act.locales[previewLang];
  const p = labels.preview;

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
            {p.eyebrow}
          </span>
          <p className="text-xs font-medium text-[var(--ink)] mt-0.5">{p.subtitle}</p>
        </div>
        <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--bg)] p-0.5 text-xs font-mono shrink-0">
          {(['en', 'id'] as const).map((langOption) => (
            <button
              key={langOption}
              type="button"
              onClick={() => onChangePreviewLang(langOption)}
              className={`px-3 py-1 rounded-full transition cursor-pointer ${
                previewLang === langOption
                  ? 'bg-[var(--gold)] text-[var(--gold-ink)] font-semibold'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {langOption.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="relative rounded-xl overflow-hidden bg-black text-white border border-white/15 min-h-[430px] flex flex-col justify-between p-5">
        <Image
          src="/images/hero/hero-poster.webp"
          alt="FGR Parfums hero background preview"
          fill
          sizes="(max-width: 1280px) 100vw, 42vw"
          className="object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-black/50 pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between pb-3 border-b border-white/15 font-mono text-[10px] tracking-wider text-white/80">
          <span className="font-serif tracking-[0.18em] text-xs text-white">{p.brandTitle}</span>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full border border-white/25 text-white">
              {previewLang.toUpperCase()}
            </span>
            <span className="px-2 py-0.5 rounded-full border border-white/20">{p.signInLabel}</span>
          </div>
        </div>

        <div className="relative z-10 my-auto py-7 max-w-md space-y-3">
          {act.id === 2 && (
            <span className="block font-mono text-[10px] uppercase tracking-[0.25em] text-white/65">
              {copy.eyebrow}
            </span>
          )}
          <h3 className="font-serif text-3xl sm:text-4xl font-normal leading-[1.06] tracking-tight">
            {copy.title}
          </h3>
          {act.id === 2 && (
            <span className="block font-mono text-[11px] uppercase tracking-widest text-white/75">
              {copy.spec}
            </span>
          )}
          {(act.id === 1 || act.id === 2) && (
            <p className="text-xs sm:text-sm text-white/85 leading-relaxed font-light">
              {copy.body}
            </p>
          )}
          {act.id === 3 && (
            <div className="w-full max-w-sm">
              {copy.pyramidNotes.map((row, idx) => (
                <div
                  key={idx}
                  className="flex justify-between py-1.5 border-b border-white/15 font-mono text-[11px]"
                >
                  <span className="text-white/55 uppercase">{row.level}</span>
                  <span className="text-white/90 text-right">{row.notes}</span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full bg-white text-black px-4 py-2 text-xs font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              {copy.primaryCtaLabel}
            </span>
            {act.id === 3 && (
              <span className="inline-flex items-center rounded-full border border-white/30 px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-white">
                {copy.secondaryCtaLabel}
              </span>
            )}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between pt-3 border-t border-white/15 font-mono text-[9px] uppercase tracking-[0.2em] text-white/65">
          <span>{p.scrollPrompt} &darr;</span>
          <span className="px-2.5 py-1 rounded-full border border-white/20 bg-black/50 text-white/80">
            {p.pauseLabel}
          </span>
        </div>
      </div>

      <p className="text-[11px] text-[var(--muted)] leading-relaxed">{p.videoNotice}</p>
    </div>
  );
}
