import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { Header } from '../../components/common/Header.tsx';
import { ApothecaryTicker } from '../../components/common/ApothecaryTicker.tsx';
import { SiteFooter } from '../../components/common/SiteFooter.tsx';
import { BespokeHeroHeader } from '../../components/bespoke/BespokeHeroHeader.tsx';
import { BespokeCoordinator } from '../../components/bespoke/BespokeCoordinator.tsx';
import { getAllNotesWithUsage } from '../../lib/notes-data.ts';
import { getAllBespokeVessels } from '../../lib/bespoke-vessels.ts';

export const metadata: Metadata = {
  title: 'Compose Private Formula (Bespoke) — FGR Parfums',
  description:
    'Private custom fragrance compounding atelier. Curate your bespoke olfactory pyramid with live flacon visualization and small-batch cold maceration.',
};

async function BespokeContent() {
  const [allNotes, vessels] = await Promise.all([
    getAllNotesWithUsage(),
    getAllBespokeVessels(),
  ]);
  const activeNotes = allNotes.filter((n) => n.isBespokeActive !== false);

  return <BespokeCoordinator activeNotes={activeNotes} vessels={vessels} />;
}

export default function BespokePage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora storefront-aurora-bespoke text-[var(--ink)] selection:bg-[var(--gold)] selection:text-[var(--gold-ink)] transition-colors">
      <Header />
      <ApothecaryTicker />

      <main className="w-full pb-20">
        {/* Atelier Atmospheric Hero Header */}
        <BespokeHeroHeader />

        {/* 4-Stage Interactive Bespoke Laboratory */}
        <Suspense fallback={<div className="page-container py-12"><div className="h-96 rounded-2xl bg-[var(--surface)]/30 animate-pulse" /></div>}>
          <BespokeContent />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
