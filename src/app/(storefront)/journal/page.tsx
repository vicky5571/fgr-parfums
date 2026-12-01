import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getCachedLiveArticles } from '../../../lib/storefront-cache.ts';
import { ApothecaryTicker } from '../../../components/common/ApothecaryTicker.tsx';
import { JournalFeedClient } from '../../../components/journal/JournalFeedClient.tsx';

export const metadata: Metadata = {
  title: 'Olfactory Journal — FGR Parfums',
  description: 'Formulation field notes, journeys into Indonesian raw ingredients, and guides to wearing fine perfumery.',
};

async function JournalFeedContent() {
  const articles = await getCachedLiveArticles();
  return <JournalFeedClient articles={articles} />;
}

export default function JournalFeedPage() {
  return (
    <>
      <ApothecaryTicker />
      <Suspense fallback={<div className="page-container py-16"><div className="h-96 rounded-2xl bg-[var(--surface)]/30 animate-pulse" /></div>}>
        <JournalFeedContent />
      </Suspense>
    </>
  );
}
