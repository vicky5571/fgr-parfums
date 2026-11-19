'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { ProductHighlightStory } from '../../types/index.ts';

interface HighlightSlideStageProps {
  story: ProductHighlightStory;
}

export function HighlightSlideStage({ story }: HighlightSlideStageProps) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)] transition-all duration-700">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[520px]">
        {/* Left Column: Narrative & Product Spec */}
        <div className="flex flex-col justify-between p-8 sm:p-12 lg:p-16 lg:col-span-6 z-10">
          <div className="flex flex-col gap-4">
            <span
              className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.25em] font-semibold"
              style={{ color: story.ambientAccent }}
            >
              — {story.chapterBadge}
            </span>

            <div>
              <h3 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-[var(--ink)] tracking-tight">
                {story.name}
              </h3>
              <p className="mt-2 font-serif italic text-base sm:text-lg text-[var(--accent)] font-normal">
                {story.tagline}
              </p>
            </div>

            <p className="font-sans text-xs sm:text-sm text-[var(--muted)] leading-relaxed font-light max-w-md pt-1">
              {story.storyProse}
            </p>

            <div className="pt-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                {story.accords}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-6 pt-8 border-t border-[var(--line)]/60 mt-6">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                Harga Formulasi
              </span>
              <span className="font-mono text-lg sm:text-xl font-semibold text-[var(--ink)]">
                {story.priceFormatted}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                href={`/products/${story.slug}`}
                className="inline-flex items-center justify-center rounded-full border border-[var(--ink)] bg-[var(--ink)] px-7 py-3 font-mono text-xs uppercase tracking-wider text-[var(--bg)] hover:bg-transparent hover:text-[var(--ink)] transition-colors"
              >
                Lihat produk
              </Link>
              {story.journalSlug && (
                <Link
                  href={`/journal/${story.journalSlug}`}
                  className="inline-flex items-center gap-1 font-mono text-xs uppercase tracking-wider text-[var(--accent)] hover:underline py-2"
                >
                  <span>Baca ceritanya</span>
                  <span className="text-sm">↗</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Heroic Bottle Presentation & Atmospheric Glow */}
        <div
          className="relative lg:col-span-6 min-h-[380px] lg:min-h-full flex items-center justify-center overflow-hidden border-t lg:border-t-0 lg:border-l border-[var(--line)]"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${story.ambientAccent}22 0%, ${story.ambientBg} 85%)`,
          }}
        >
          {/* Top-Right Chapter Index */}
          <div className="absolute top-6 right-6 font-mono text-xs tracking-widest text-[var(--muted)]/80 select-none">
            {story.chapterNumber}
          </div>

          {/* Centered Hero Bottle Image */}
          <div className="relative w-4/5 h-[320px] sm:h-[400px] lg:h-[440px] transition-transform duration-700 ease-out hover:scale-105">
            <Image
              src={story.heroImage}
              alt={story.name}
              fill
              priority
              sizes="(max-width: 1024px) 80vw, 40vw"
              className="object-contain drop-shadow-2xl"
            />
          </div>

          {/* Bottom-Right Volume Spec */}
          <div className="absolute bottom-6 right-6 font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--muted)]/70 select-none">
            {story.volumeLabel}
          </div>
        </div>
      </div>
    </div>
  );
}
