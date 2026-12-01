'use client';

import React from 'react';
import Link from 'next/link';
import { InteractiveHoverButton } from '../ui/InteractiveHoverButton.tsx';
import { AdminQuickEditButton } from '../common/AdminQuickEditButton.tsx';
import type { HeroActId, HeroLocaleCopy } from '../../types/index.ts';

type ResolvedActCopy = HeroLocaleCopy & {
  primaryCtaHref: string;
  secondaryCtaHref: string;
};

interface HeroStoryActsProps {
  act1: ResolvedActCopy;
  act2: ResolvedActCopy;
  act3: ResolvedActCopy;
  act1Ref: React.RefObject<HTMLDivElement | null>;
  act2Ref: React.RefObject<HTMLDivElement | null>;
  act3Ref: React.RefObject<HTMLDivElement | null>;
  editLabel: (actNumber: HeroActId) => string;
}

/** Three stacked scrollytelling hero acts sharing one physical grid cell with per-act quick edit triggers. */
export function HeroStoryActs({
  act1,
  act2,
  act3,
  act1Ref,
  act2Ref,
  act3Ref,
  editLabel,
}: HeroStoryActsProps) {
  return (
    <div className="grid grid-cols-1 w-full my-auto">
      {/* Act 1 */}
      <div
        ref={act1Ref}
        className="col-start-1 row-start-1 flex flex-col items-start justify-center will-change-transform"
      >
        <div className="flex w-full items-start justify-between gap-4">
          <h1 className="min-w-0 max-w-2xl font-serif type-hero-act1 font-normal leading-[1.05] tracking-tight">
            {act1.title}
          </h1>
          <AdminQuickEditButton
            href="/admin/hero?act=1"
            ariaLabel={editLabel(1)}
            variant="hero"
            tone="hero"
          />
        </div>
        <p className="hero-body-copy mt-6 font-sans text-base sm:text-lg text-white/80 max-w-lg leading-relaxed font-light">
          {act1.body}
        </p>
        <div className="hero-cta-row mt-10 flex flex-wrap items-center gap-4">
          <InteractiveHoverButton href={act1.primaryCtaHref} variant="amber">
            {act1.primaryCtaLabel}
          </InteractiveHoverButton>
        </div>
      </div>

      {/* Act 2 */}
      <div
        ref={act2Ref}
        className="col-start-1 row-start-1 flex flex-col items-start justify-center will-change-transform"
        style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <span className="font-mono text-xs uppercase tracking-[0.25em] text-white/60 mb-2">
          {act2.eyebrow}
        </span>
        <div className="flex w-full items-start justify-between gap-4">
          <h2 className="min-w-0 max-w-2xl font-serif type-hero-act2 font-normal leading-[1.02] tracking-tight">
            {act2.title}
          </h2>
          <AdminQuickEditButton
            href="/admin/hero?act=2"
            ariaLabel={editLabel(2)}
            variant="hero"
            tone="hero"
          />
        </div>
        <span className="mt-2 font-mono text-xs uppercase tracking-widest text-white/70">
          {act2.spec}
        </span>
        <p className="hero-body-copy mt-6 font-sans text-base sm:text-lg text-white/80 max-w-md leading-relaxed font-light">
          {act2.body}
        </p>
        <div className="hero-cta-row mt-10 flex flex-wrap items-center gap-4">
          <InteractiveHoverButton href={act2.primaryCtaHref} variant="amber">
            {act2.primaryCtaLabel}
          </InteractiveHoverButton>
        </div>
      </div>

      {/* Act 3 */}
      <div
        ref={act3Ref}
        className="col-start-1 row-start-1 flex flex-col items-start justify-center will-change-transform"
        style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <div className="flex w-full items-start justify-between gap-4">
          <h2 className="min-w-0 font-serif type-hero-act1 font-normal leading-[1.08] tracking-tight max-w-[16ch]">
            {act3.title}
          </h2>
          <AdminQuickEditButton
            href="/admin/hero?act=3"
            ariaLabel={editLabel(3)}
            variant="hero"
            tone="hero"
          />
        </div>
        <div className="hero-pyramid mt-8 w-full max-w-sm flex flex-col font-mono text-xs tracking-wider">
          {act3.pyramidNotes.map((row, idx) => (
            <div key={`${row.level}-${idx}`} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-1.5 sm:py-2 border-b border-white/15">
              <span className="text-white/50 uppercase">{row.level}</span>
              <span className="text-white/90">{row.notes}</span>
            </div>
          ))}
        </div>
        <div className="hero-cta-row mt-10 flex flex-wrap items-center gap-4">
          <InteractiveHoverButton href={act3.primaryCtaHref} variant="amber">
            {act3.primaryCtaLabel}
          </InteractiveHoverButton>
          <Link
            href={act3.secondaryCtaHref}
            className="rounded-full border border-white/30 px-6 py-3.5 font-mono text-xs uppercase tracking-wider text-white hover:border-white hover:bg-white/10 transition"
          >
            {act3.secondaryCtaLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
