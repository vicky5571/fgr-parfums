import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { fetchLiveProducts, getFragranceNotesFromProducts } from '../../lib/catalog.ts';
import { Header } from '../../components/common/Header.tsx';
import { ApothecaryTicker } from '../../components/common/ApothecaryTicker.tsx';
import { SiteFooter } from '../../components/common/SiteFooter.tsx';
import { CatalogHeroHeader } from '../../components/catalog/CatalogHeroHeader.tsx';
import { CatalogViewer } from '../../components/catalog/CatalogViewer.tsx';

export const metadata: Metadata = {
  title: 'Fragrance Catalog — FGR Parfums',
  description: 'Explore our artisanal fragrance collection by FGR Parfums with authentic olfactory pyramids.',
};

async function CatalogContent() {
  const products = await fetchLiveProducts();
  const notes = getFragranceNotesFromProducts(products);
  return <CatalogViewer initialProducts={products} notes={notes} />;
}

export default function CatalogPage() {

  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora storefront-aurora-catalog text-[var(--ink)] transition-colors">
      <Header />
      <ApothecaryTicker />

      <main className="w-full pb-24">
        {/* Editorial Catalog Header */}
        <CatalogHeroHeader />

        {/* Interactive Filter & Product Grid */}
        <div className="page-container py-10">
          <Suspense fallback={<div className="h-96 w-full animate-pulse rounded-2xl bg-[var(--surface)]/20" />}>
            <CatalogContent />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
