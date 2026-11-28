import React from 'react';
import type { Metadata } from 'next';
import { Header } from '../../components/common/Header.tsx';
import { ApothecaryTicker } from '../../components/common/ApothecaryTicker.tsx';
import { BespokeCoordinator } from '../../components/bespoke/BespokeCoordinator.tsx';
import { getAllNotesWithUsage } from '../../lib/notes-data.ts';
import { getAllBespokeVessels } from '../../lib/bespoke-vessels.ts';

export const metadata: Metadata = {
  title: 'Racik Formula Privat (Bespoke) — FRG Parfume',
  description:
    'Atelier peracikan wewangian kustom privat. Kurasi piramida aroma orisinal Anda dengan visualisasi flacon langsung dan maserasi dingin eksklusif.',
};

export default async function BespokePage() {
  const [allNotes, vessels] = await Promise.all([
    getAllNotesWithUsage(),
    getAllBespokeVessels(),
  ]);
  const activeNotes = allNotes.filter((n) => n.isBespokeActive !== false);

  return (
    <div className="min-h-screen bg-neutral-950 storefront-aurora-noir text-neutral-100 selection:bg-amber-400 selection:text-black">
      <Header />
      <ApothecaryTicker />

      <main className="w-full pb-20">
        {/* Atelier Atmospheric Hero Header */}
        <section className="relative overflow-hidden border-b border-neutral-800/80 bg-neutral-950 py-12 sm:py-16">
          <div
            className="pointer-events-none absolute inset-0 opacity-50"
            style={{
              background:
                'radial-gradient(ellipse 70% 60% at 50% 20%, color-mix(in oklab, var(--brand-vermilion) 14%, transparent) 0%, color-mix(in oklab, var(--brand-coral) 6%, transparent) 45%, transparent 70%)',
            }}
            aria-hidden="true"
          />
          <div className="page-container relative text-center">
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-amber-400">
              Atelier Peracikan Kustom &bull; Haute Parfumerie
            </span>
            <h1 className="mt-3 font-serif text-3xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-white">
              Racik Formula Privat
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-xs sm:text-sm text-neutral-400 font-light leading-relaxed">
              Sebuah karya seni cair orisinal yang diciptakan eksklusif untuk Anda. Kurasi bejana, piramida aroma, serta harmonisasi rasio akor pribadi.
            </p>
          </div>
        </section>

        {/* 4-Stage Interactive Bespoke Laboratory */}
        <BespokeCoordinator activeNotes={activeNotes} vessels={vessels} />
      </main>

      <footer className="border-t border-neutral-900 bg-neutral-950 py-10 text-center text-xs text-neutral-500 font-sans">
        <div className="page-container">
          <p>&copy; 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.</p>
        </div>
      </footer>
    </div>
  );
}
