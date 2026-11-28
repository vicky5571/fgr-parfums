'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';

export function BespokeHeroHeader() {
  const { t } = useLanguage();
  const h = t.bespoke.hero;

  return (
    <section className="relative overflow-hidden border-b border-[var(--line)] py-12 sm:py-16">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 60% at 50% 20%, color-mix(in oklab, var(--brand-vermilion) calc(var(--aura-alpha-1) * 0.7), transparent) 0%, color-mix(in oklab, var(--brand-coral) calc(var(--aura-alpha-2) * 0.45), transparent) 45%, transparent 70%)',
        }}
        aria-hidden="true"
      />
      <div className="page-container relative text-center">
        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--gold)]">
          {h.eyebrow}
        </span>
        <h1 className="mt-3 font-serif text-3xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-[var(--ink)]">
          {h.title}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-xs sm:text-sm text-[var(--muted)] font-light leading-relaxed">
          {h.description}
        </p>
      </div>
    </section>
  );
}
