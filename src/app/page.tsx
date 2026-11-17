import React from 'react';
import { getAllProducts, getAllFragranceNotes } from '../lib/catalog.ts';
import { HeroSection } from '../components/catalog/HeroSection.tsx';
import { CatalogViewer } from '../components/catalog/CatalogViewer.tsx';
import { Header } from '../components/common/Header.tsx';
import { ApothecaryTicker } from '../components/common/ApothecaryTicker.tsx';

export default function HomePage() {
  const products = getAllProducts();
  const notes = getAllFragranceNotes();

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <Header />
      <ApothecaryTicker />

      <main className="mx-auto max-w-7xl px-6 py-8 sm:py-12">
        <HeroSection />
        <CatalogViewer initialProducts={products} notes={notes} />
      </main>

      <footer className="mt-20 border-t border-[var(--line)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--muted)] font-sans">
        <p className="mx-auto max-w-7xl px-6">
          &copy; 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.
        </p>
      </footer>
    </div>
  );
}
