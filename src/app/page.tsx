import React from 'react';
import { getHighlightStories } from '../lib/catalog.ts';
import { fetchLiveArticles, selectGuideArticles } from '../lib/journal.ts';
import { Header } from '../components/common/Header.tsx';
import { ApothecaryTicker } from '../components/common/ApothecaryTicker.tsx';
import { VideoStoryHero } from '../components/home/VideoStoryHero.tsx';
import { ProductHighlightShowcase } from '../components/home/ProductHighlightShowcase.tsx';
import { BrandManifesto } from '../components/home/BrandManifesto.tsx';
import { OlfactoryGuideSection } from '../components/home/OlfactoryGuideSection.tsx';
import { EditorialTeasers } from '../components/home/EditorialTeasers.tsx';

export default async function HomePage() {
  const highlightStories = getHighlightStories();
  const articles = await fetchLiveArticles();
  const guideArticles = selectGuideArticles(articles, 3);
  const latestArticle = articles[0];

  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora text-[var(--ink)] transition-colors">
      <Header isFixed dynamicHero />

      <main className="w-full pb-24">
        {/* Full-Bleed Video Scrollytelling Hero */}
        <VideoStoryHero />

        {/* Text Ticker positioned below Hero */}
        <ApothecaryTicker />

        {/* Cinematic Product Highlight Showcase (Rhen Atelier Mirroring) */}
        <ProductHighlightShowcase stories={highlightStories} />

        {/* Parallax Brand Manifesto */}
        <BrandManifesto />

        {/* Beginner Olfactory Guide Section (Rhen-Inspired Dual-Canvas) */}
        <OlfactoryGuideSection articles={guideArticles} />

        {/* Editorial Teasers: Journal & Bespoke */}
        <EditorialTeasers latestArticle={latestArticle} />
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--muted)] font-sans">
        <div className="page-container">
          <p>&copy; 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.</p>
        </div>
      </footer>
    </div>
  );
}
