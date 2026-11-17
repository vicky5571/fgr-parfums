import React from 'react';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-neutral-900 via-neutral-950 to-black px-6 py-16 text-center text-white sm:px-12 sm:py-24 border border-neutral-800 shadow-2xl">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent pointer-events-none" />
      
      <div className="relative mx-auto max-w-2xl">
        <span className="inline-block rounded-full bg-amber-500/10 px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.25em] text-amber-400 border border-amber-500/20 mb-6">
          Haute Parfumerie
        </span>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl text-neutral-100 font-serif font-normal tracking-tight">
          FRG PARFUME
        </h1>
        <p className="mt-4 text-base sm:text-lg text-neutral-300 font-sans font-light leading-relaxed">
          Koleksi wewangian mewah dengan racikan aroma autentik dan berkarakter. Dibuat untuk meninggalkan impresi yang tak terlupakan.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <a
            href="#katalog"
            className="rounded-full bg-amber-500 px-7 py-3 text-sm font-semibold text-neutral-950 transition hover:bg-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-2 focus:ring-offset-neutral-900 shadow-lg shadow-amber-500/20 cursor-pointer"
          >
            Jelajahi Koleksi
          </a>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-neutral-400 font-medium">
            Checkout via WhatsApp
          </span>
        </div>
      </div>
    </section>
  );
}
