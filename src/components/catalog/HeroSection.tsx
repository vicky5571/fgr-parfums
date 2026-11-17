import React from 'react';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-[var(--surface)] border border-[var(--line)] px-6 py-16 text-center sm:px-12 sm:py-24 shadow-sm transition-colors">
      <div className="relative mx-auto max-w-2xl">
        <span className="inline-block rounded-full bg-[var(--accent-soft)] px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.25em] text-[var(--accent)] border border-[var(--line)] mb-6">
          Haute Parfumerie
        </span>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl text-[var(--ink)] font-serif font-normal tracking-tight">
          FRG PARFUME
        </h1>
        <p className="mt-4 text-base sm:text-lg text-[var(--muted)] font-sans font-light leading-relaxed">
          Koleksi wewangian mewah dengan racikan aroma autentik dan berkarakter. Dibuat untuk meninggalkan impresi yang tak terlupakan.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <a
            href="#katalog"
            className="rounded-full bg-[var(--accent)] px-7 py-3 text-sm font-semibold text-white transition hover:opacity-90 focus:outline-none shadow-md shadow-[var(--accent)]/20 cursor-pointer"
          >
            Jelajahi Koleksi
          </a>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--muted)] font-medium">
            Checkout via WhatsApp
          </span>
        </div>
      </div>
    </section>
  );
}
