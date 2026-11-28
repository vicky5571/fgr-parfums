import React from 'react';
import type { Metadata } from 'next';
import { fetchLiveArticles } from '../../lib/journal.ts';
import { Header } from '../../components/common/Header.tsx';
import { ApothecaryTicker } from '../../components/common/ApothecaryTicker.tsx';
import { SiteFooter } from '../../components/common/SiteFooter.tsx';
import { JournalFeedClient } from '../../components/journal/JournalFeedClient.tsx';

export const metadata: Metadata = {
  title: 'Olfactory Journal — FRG Parfume',
  description: 'Formulation field notes, journeys into Indonesian raw ingredients, and guides to wearing fine perfumery.',
};

export default async function JournalFeedPage() {
  const articles = await fetchLiveArticles();

  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora storefront-aurora-journal text-[var(--ink)] transition-colors">
      <Header />
      <ApothecaryTicker />
      <JournalFeedClient articles={articles} />
      <SiteFooter />
    </div>
  );
}
