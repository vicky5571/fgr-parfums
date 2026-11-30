import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { fetchLiveArticles } from '../../lib/journal.ts';
import { Header } from '../../components/common/Header.tsx';
import { ApothecaryTicker } from '../../components/common/ApothecaryTicker.tsx';
import { SiteFooter } from '../../components/common/SiteFooter.tsx';
import { JournalFeedClient } from '../../components/journal/JournalFeedClient.tsx';

export const metadata: Metadata = {
  title: 'Olfactory Journal — FGR Parfums',
  description: 'Formulation field notes, journeys into Indonesian raw ingredients, and guides to wearing fine perfumery.',
};

async function JournalFeedContent() {
  const articles = await fetchLiveArticles();
  return <JournalFeedClient articles={articles} />;
}

export default function JournalFeedPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora storefront-aurora-journal text-[var(--ink)] transition-colors">
      <Header />
      <ApothecaryTicker />
      <Suspense fallback={<div className="page-container py-16"><div className="h-96 rounded-2xl bg-[var(--surface)]/30 animate-pulse" /></div>}>
        <JournalFeedContent />
      </Suspense>
      <SiteFooter />
    </div>
  );
}
