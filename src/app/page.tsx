import React from 'react';
import { getAllProducts, getHighlightStories } from '../lib/catalog.ts';
import { getAllArticles } from '../lib/journal.ts';
import { Header } from '../components/common/Header.tsx';
import { ApothecaryTicker } from '../components/common/ApothecaryTicker.tsx';
import { VideoStoryHero } from '../components/home/VideoStoryHero.tsx';
import { ProductHighlightShowcase } from '../components/home/ProductHighlightShowcase.tsx';
import { BrandManifesto } from '../components/home/BrandManifesto.tsx';
import { InteractiveHoverButton } from '../components/ui/InteractiveHoverButton.tsx';
import { EditorialTeasers } from '../components/home/EditorialTeasers.tsx';

export default function HomePage() {
  const allProducts = getAllProducts();
  const highlightStories = getHighlightStories();
  const latestArticle = getAllArticles()[0];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <Header isFixed dynamicHero />

      <main className="w-full pb-24">
        {/* Full-Bleed Video Scrollytelling Hero */}
        <VideoStoryHero />

        {/* Text Ticker positioned below Hero */}
        <ApothecaryTicker />

        {/* Cinematic Product Highlight Showcase (Rhen Atelier Mirroring) */}
        <ProductHighlightShowcase stories={highlightStories} />

        {/* Action Callout to Full Catalog */}
        <div className="py-10 text-center border-b border-[var(--line)] bg-[var(--surface)]/30">
          <div className="page-container">
            <InteractiveHoverButton href="/catalog">
              Jelajahi Seluruh Koleksi ({allProducts.length} Wewangian)
            </InteractiveHoverButton>
          </div>
        </div>

        {/* Parallax Brand Manifesto */}
        <BrandManifesto />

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
