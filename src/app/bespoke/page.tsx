import React from 'react';
import type { Metadata } from 'next';
import { Header } from '../../components/common/Header.tsx';
import { ApothecaryTicker } from '../../components/common/ApothecaryTicker.tsx';
import { SiteFooter } from '../../components/common/SiteFooter.tsx';
import { BespokeHeroHeader } from '../../components/bespoke/BespokeHeroHeader.tsx';
import { BespokeCoordinator } from '../../components/bespoke/BespokeCoordinator.tsx';
import { getAllNotesWithUsage } from '../../lib/notes-data.ts';
import { getAllBespokeVessels } from '../../lib/bespoke-vessels.ts';

export const metadata: Metadata = {
  title: 'Compose Private Formula (Bespoke) — FRG Parfume',
  description:
    'Private custom fragrance compounding atelier. Curate your bespoke olfactory pyramid with live flacon visualization and small-batch cold maceration.',
};

export default async function BespokePage() {
  const [allNotes, vessels] = await Promise.all([
    getAllNotesWithUsage(),
    getAllBespokeVessels(),
  ]);
  const activeNotes = allNotes.filter((n) => n.isBespokeActive !== false);

  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora storefront-aurora-bespoke text-[var(--ink)] selection:bg-[var(--gold)] selection:text-[var(--gold-ink)] transition-colors">
      <Header />
      <ApothecaryTicker />

      <main className="w-full pb-20">
        {/* Atelier Atmospheric Hero Header */}
        <BespokeHeroHeader />

        {/* 4-Stage Interactive Bespoke Laboratory */}
        <BespokeCoordinator activeNotes={activeNotes} vessels={vessels} />
      </main>

      <SiteFooter />
    </div>
  );
}
