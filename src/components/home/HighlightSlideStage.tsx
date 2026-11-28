'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { ProductHighlightStory } from '../../types/index.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface HighlightSlideStageProps {
  story: ProductHighlightStory;
  onButtonHover?: (hovered: boolean) => void;
}

export function HighlightSlideStage({ story, onButtonHover }: HighlightSlideStageProps) {
  const { t } = useLanguage();
  const hl = t.home.highlights;
  const localized = hl.stories[story.id];
  const [chapterIndex, chapterTotal] = story.chapterNumber.split('/').map((part) => part.trim());

  return (
    <div
      className="relative min-h-[560px] overflow-hidden transition-all duration-700 lg:min-h-[640px]"
      style={{ backgroundColor: story.ambientBg }}
    >
      {/* Chromatic ambient light pooled toward the product corner */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(ellipse 75% 95% at 86% 86%, ${story.ambientAccent}4D 0%, ${story.ambientAccent}14 45%, transparent 75%)`,
        }}
      />

      <div className="relative grid min-h-[560px] grid-cols-1 lg:min-h-[640px] lg:grid-cols-12">
        {/* Narrative column */}
        <div className="z-10 flex flex-col justify-center px-8 py-14 sm:px-12 lg:col-span-6 lg:px-14 xl:px-20">
          <div className="mb-8 flex items-center gap-4">
            <span className="h-px w-9 bg-white/40" />
            <span
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.28em]"
              style={{ color: story.ambientAccent }}
            >
              {localized?.chapterBadge ?? story.chapterBadge}
            </span>
          </div>

          <h3 className="max-w-[9ch] font-serif text-5xl font-normal leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl xl:text-[5.25rem]">
            {story.name}
          </h3>

          <p className="mt-5 max-w-md font-serif text-xl font-normal leading-snug text-white/85 italic sm:text-2xl">
            {localized?.tagline ?? story.tagline}
          </p>

          <p className="mt-6 max-w-[46ch] font-sans text-xs font-light leading-relaxed text-white/65 sm:text-sm">
            {localized?.storyProse ?? story.storyProse}
          </p>

          <span
            className="mt-6 font-mono text-[10px] uppercase tracking-[0.18em]"
            style={{ color: story.ambientAccent }}
          >
            {story.accords}
          </span>

          <p className="mt-8 font-sans text-lg font-light tracking-wide text-white">
            {story.priceFormatted}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-6">
            <Link
              href={`/products/${story.slug}`}
              onMouseEnter={() => onButtonHover?.(true)}
              onMouseLeave={() => onButtonHover?.(false)}
              className="inline-flex items-center justify-center rounded-full bg-white px-8 py-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-black transition-colors hover:bg-white/85"
            >
              {hl.viewProduct}
            </Link>
            {story.journalSlug && (
              <Link
                href={`/journal/${story.journalSlug}`}
                onMouseEnter={() => onButtonHover?.(true)}
                onMouseLeave={() => onButtonHover?.(false)}
                className="inline-flex items-center gap-2 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-white/75 transition-colors hover:text-white"
              >
                <span>{hl.readStory}</span>
                <span aria-hidden="true" className="text-sm">&nearr;</span>
              </Link>
            )}
          </div>
        </div>

        {/* Product image column */}
        <div className="relative min-h-[360px] lg:col-span-6 lg:min-h-full">
          <Image
            src={story.heroImage}
            alt={story.name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover object-center brightness-[0.78] transition-all duration-700"
          />

          {/* Chromatic glow layered over the photograph */}
          <div
            className="pointer-events-none absolute inset-0 mix-blend-screen"
            style={{
              background: `radial-gradient(ellipse 70% 80% at 78% 82%, ${story.ambientAccent}3D 0%, transparent 70%)`,
            }}
          />

          {/* Seam blend back into the ambient canvas */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(to right, ${story.ambientBg} 0%, transparent 32%), linear-gradient(to top, ${story.ambientBg}80 0%, transparent 28%)`,
            }}
          />

          {/* Chapter counter */}
          <div className="absolute right-7 top-7 z-10 flex items-baseline gap-2 font-serif text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
            <span className="text-4xl leading-none">{chapterIndex}</span>
            <span className="font-mono text-[11px] tracking-widest text-white/70">
              / {chapterTotal}
            </span>
          </div>

          {/* Volume spec */}
          <div className="absolute bottom-7 right-7 z-10 font-mono text-[9px] uppercase tracking-[0.22em] text-white/80 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
            {story.volumeLabel}
          </div>
        </div>
      </div>
    </div>
  );
}
