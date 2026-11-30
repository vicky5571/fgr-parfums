import React, { Suspense } from 'react';
import { cacheTag } from 'next/cache';
import { getHeroActs } from '../lib/hero-data.ts';
import { getHighlightStories } from '../lib/catalog.ts';
import { fetchLiveArticles, selectGuideArticles } from '../lib/journal.ts';
import { Header } from '../components/common/Header.tsx';
import { ApothecaryTicker } from '../components/common/ApothecaryTicker.tsx';
import { SiteFooter } from '../components/common/SiteFooter.tsx';
import { VideoStoryHero } from '../components/home/VideoStoryHero.tsx';
import { ProductHighlightShowcase } from '../components/home/ProductHighlightShowcase.tsx';
import { BrandManifesto } from '../components/home/BrandManifesto.tsx';
import { OlfactoryGuideSection } from '../components/home/OlfactoryGuideSection.tsx';
import { EditorialTeasers } from '../components/home/EditorialTeasers.tsx';

async function getCachedHeroActs() {
  'use cache';
  cacheTag('hero-acts');
  return getHeroActs();
}

async function HeroSection() {
  const acts = await getCachedHeroActs();
  return <VideoStoryHero acts={acts} />;
}

async function HomeEditorialSections() {
  const articles = await fetchLiveArticles();
  const guideArticles = selectGuideArticles(articles, 3);
  const latestArticle = articles[0];

  return (
    <>
      {/* Beginner Olfactory Guide Section (Rhen-Inspired Dual-Canvas) */}
      <OlfactoryGuideSection articles={guideArticles} />

      {/* Editorial Teasers: Journal & Bespoke */}
      <EditorialTeasers latestArticle={latestArticle} />
    </>
  );
}

export default function HomePage() {
  const highlightStories = getHighlightStories();

  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora text-[var(--ink)] transition-colors">
      <Header isFixed />

      <main className="w-full pb-24">
        {/* Full-Bleed Video Scrollytelling Hero */}
        <Suspense fallback={<VideoStoryHero />}>
          <HeroSection />
        </Suspense>

        {/* Text Ticker positioned below Hero */}
        <ApothecaryTicker />

        {/* Cinematic Product Highlight Showcase (Rhen Atelier Mirroring) */}
        <ProductHighlightShowcase stories={highlightStories} />

        {/* Parallax Brand Manifesto */}
        <BrandManifesto />

        <Suspense fallback={<div className="page-container py-16"><div className="h-64 rounded-2xl bg-[var(--surface)]/30 animate-pulse" /></div>}>
          <HomeEditorialSections />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
