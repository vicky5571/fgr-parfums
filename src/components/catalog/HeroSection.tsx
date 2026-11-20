import React from 'react';
import Link from 'next/link';
import { InteractiveHoverButton } from '../ui/InteractiveHoverButton.tsx';

export function HeroSection() {
  return (
    <section className="relative w-full border-b border-[var(--line)] py-16 sm:py-24 lg:py-32 overflow-hidden">
      <div className="page-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Editorial Headline & Narrative */}
          <div className="lg:col-span-8 flex flex-col items-start text-left">
            <div className="flex items-center gap-3 mb-6">
              <span className="h-px w-8 bg-amber-500" />
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-amber-500 font-medium">
                Haute Parfumerie Indonesia
              </span>
            </div>

            <h1 className="font-serif text-5xl sm:text-7xl lg:text-8xl font-normal leading-[1.05] tracking-tight text-[var(--ink)]">
              Buat yang <br />
              jalan sendiri.
            </h1>

            <p className="mt-6 font-sans text-base sm:text-lg text-[var(--muted)] max-w-xl leading-relaxed font-light">
              Solivagant wewangian artisanal yang diracik dari bahan mentah, rempah, dan damar Nusantara. Diracik tangan untuk meninggalkan impresi yang abadi — bukan sekadar tren.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <InteractiveHoverButton
                href="/catalog"
                variant="amber"
                className="px-8 py-3.5"
              >
                Jelajahi Katalog
              </InteractiveHoverButton>
              <Link
                href="/bespoke"
                className="rounded-full border border-[var(--line)] px-6 py-3.5 font-mono text-xs uppercase tracking-wider text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--muted)] transition"
              >
                Bespoke Perfumery
              </Link>
            </div>
          </div>

          {/* Right Column: Olfactive Compass Motif */}
          <div className="hidden lg:flex lg:col-span-4 justify-center items-center relative">
            <div className="relative flex items-center justify-center w-64 h-64 rounded-full border border-[var(--line)]">
              <div className="absolute w-2 h-2 rounded-full bg-amber-500 animate-ping" />
              <div className="absolute w-2 h-2 rounded-full bg-amber-500" />
              <span className="font-mono text-[9px] uppercase tracking-[0.3em] text-[var(--muted)] text-center px-4 leading-loose">
                TEMBANG · RITUAL · RAW MATERIALS · BOTANICAL
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Scroll Indicator */}
        <div className="mt-16 sm:mt-24 flex justify-end">
          <a
            href="#kurasi"
            className="group flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--muted)] hover:text-[var(--ink)] transition cursor-pointer"
          >
            <span>Gulir</span>
            <span className="group-hover:translate-y-1 transition-transform">↓</span>
          </a>
        </div>
      </div>
    </section>
  );
}
