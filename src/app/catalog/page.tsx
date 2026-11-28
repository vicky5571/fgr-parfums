import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { fetchLiveProducts, getFragranceNotesFromProducts } from '../../lib/catalog.ts';
import { Header } from '../../components/common/Header.tsx';
import { ApothecaryTicker } from '../../components/common/ApothecaryTicker.tsx';
import { CatalogViewer } from '../../components/catalog/CatalogViewer.tsx';

export const metadata: Metadata = {
  title: 'Katalog Wewangian — FRG Parfume',
  description: 'Jelajahi seluruh katalog wewangian artisanal FRG Parfume dengan piramida aroma autentik.',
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
        <section className="border-b border-[var(--line)] py-12 sm:py-16">
          <div className="page-container">
            <div className="flex items-center gap-3 mb-4">
              <span className="h-px w-6 bg-amber-500" />
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-amber-500 font-medium">
                Haute Parfumerie · Katalog Wewangian
              </span>
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-[var(--ink)]">
              Eksplorasi Seluruh Formula
            </h1>
            <p className="mt-4 font-sans text-base sm:text-lg text-[var(--muted)] max-w-2xl font-light leading-relaxed">
              Enam wewangian artisanal yang diracik dari bahan baku terpilih Nusantara dan dunia. Setiap botol diproduksi dalam jumlah terbatas dengan konsentrasi Eau de Parfum murni.
            </p>
          </div>
        </section>

        {/* Interactive Filter & Product Grid */}
        <div className="page-container py-10">
          <Suspense fallback={<div className="h-96 w-full animate-pulse rounded-2xl bg-[var(--surface)]/20" />}>
            <CatalogContent />
          </Suspense>
        </div>
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--muted)] font-sans">
        <div className="page-container">
          <p>&copy; 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.</p>
        </div>
      </footer>
    </div>
  );
}
