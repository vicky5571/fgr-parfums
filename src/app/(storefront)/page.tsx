import React, { Suspense } from 'react';
import { resolveGuideShowcaseArticles } from '../../lib/guide-resolver.ts';
import { resolveTeaserJournalArticle } from '../../lib/teasers-resolver.ts';
import {
  getCachedEditorialTeasersConfig,
  getCachedHeroActs,
  getCachedHighlightStories,
  getCachedLiveArticles,
  getCachedOlfactoryGuideConfig,
} from '../../lib/storefront-cache.ts';
import { ApothecaryTicker } from '../../components/common/ApothecaryTicker.tsx';
import { VideoStoryHero } from '../../components/home/VideoStoryHero.tsx';
import { ProductHighlightShowcase } from '../../components/home/ProductHighlightShowcase.tsx';
import { BrandManifesto } from '../../components/home/BrandManifesto.tsx';
import { OlfactoryGuideSection } from '../../components/home/OlfactoryGuideSection.tsx';
import { EditorialTeasers } from '../../components/home/EditorialTeasers.tsx';

async function HeroSection() {
  const acts = await getCachedHeroActs();
  return <VideoStoryHero acts={acts} />;
}

async function HomeHighlightsSection() {
  const stories = await getCachedHighlightStories();
  return <ProductHighlightShowcase stories={stories} />;
}

async function HomeEditorialSections() {
  const [articles, guideMeta, teasersMeta] = await Promise.all([
    getCachedLiveArticles(),
    getCachedOlfactoryGuideConfig(),
    getCachedEditorialTeasersConfig(),
  ]);
  const guideArticles = resolveGuideShowcaseArticles({
    config: guideMeta.config,
    articles,
    fromFallback: guideMeta.fromFallback,
  });
  const featuredTeaserArticle = resolveTeaserJournalArticle({
    config: teasersMeta.config,
    articles,
    fromFallback: teasersMeta.fromFallback,
  });

  return (
    <>
      {/* Beginner Olfactory Guide Section (Rhen-Inspired Dual-Canvas) */}
      <OlfactoryGuideSection articles={guideArticles} config={guideMeta.config} />

      {/* Editorial Teasers: Journal & Bespoke */}
      <EditorialTeasers latestArticle={featuredTeaserArticle} config={teasersMeta.config} />
    </>
  );
}

export default function HomePage() {
  return (
    <main className="w-full pb-24">
      {/* Full-Bleed Video Scrollytelling Hero */}
      <Suspense fallback={<VideoStoryHero />}>
        <HeroSection />
      </Suspense>

      {/* Text Ticker positioned below Hero */}
      <ApothecaryTicker />

      {/* Cinematic Product Highlight Showcase (Rhen Atelier Mirroring) */}
      <Suspense
        fallback={
          <div className="page-container py-10 sm:py-16">
            <div className="h-[560px] rounded-2xl bg-[var(--surface)]/30 animate-pulse" />
          </div>
        }
      >
        <HomeHighlightsSection />
      </Suspense>

      {/* Parallax Brand Manifesto */}
      <BrandManifesto />

      <Suspense fallback={<div className="page-container py-16"><div className="h-64 rounded-2xl bg-[var(--surface)]/30 animate-pulse" /></div>}>
        <HomeEditorialSections />
      </Suspense>
    </main>
  );
}
