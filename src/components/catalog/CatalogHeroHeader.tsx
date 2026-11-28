'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';

export function CatalogHeroHeader() {
  const { t } = useLanguage();
  const hero = t.catalog.hero;

  return (
    <section className="border-b border-[var(--line)] py-12 sm:py-16">
      <div className="page-container">
        <div className="flex items-center gap-3 mb-4">
          <span className="h-px w-6 bg-amber-500" />
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-amber-500 font-medium">
            {hero.eyebrow}
          </span>
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-[var(--ink)]">
          {hero.title}
        </h1>
        <p className="mt-4 font-sans text-base sm:text-lg text-[var(--muted)] max-w-2xl font-light leading-relaxed">
          {hero.description}
        </p>
      </div>
    </section>
  );
}
