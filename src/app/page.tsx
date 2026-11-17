import React from 'react';
import { getAllProducts, getAllFragranceNotes } from '../lib/catalog.ts';
import { HeroSection } from '../components/catalog/HeroSection.tsx';
import { CatalogViewer } from '../components/catalog/CatalogViewer.tsx';

export default function HomePage() {
  const products = getAllProducts();
  const notes = getAllFragranceNotes();

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="sticky top-0 z-30 border-b border-neutral-900 bg-neutral-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <a href="/" className="font-serif text-xl font-normal tracking-[0.2em] text-amber-400">
            FRG PARFUME
          </a>
          <nav className="flex items-center gap-6 text-sm text-neutral-400">
            <a href="#katalog" className="transition hover:text-amber-400">
              Katalog
            </a>
            <span className="rounded-full bg-neutral-900 px-3 py-1 font-mono text-[10px] uppercase tracking-wider border border-neutral-800 text-neutral-300">
              WhatsApp Order Ready
            </span>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 sm:py-12">
        <HeroSection />
        <CatalogViewer initialProducts={products} notes={notes} />
      </main>

      <footer className="mt-20 border-t border-neutral-900 bg-neutral-950 py-10 text-center text-xs text-neutral-500">
        <p className="mx-auto max-w-7xl px-6">
          &copy; 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.
        </p>
      </footer>
    </div>
  );
}
