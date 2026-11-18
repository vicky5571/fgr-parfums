import React from 'react';
import Link from 'next/link';
import { getAllProducts } from '../lib/catalog.ts';
import { getAllArticles } from '../lib/journal.ts';
import { Header } from '../components/common/Header.tsx';
import { ApothecaryTicker } from '../components/common/ApothecaryTicker.tsx';
import { HeroSection } from '../components/catalog/HeroSection.tsx';
import { ProductCard } from '../components/catalog/ProductCard.tsx';

export default function HomePage() {
  const allProducts = getAllProducts();
  const highlightProducts = allProducts.slice(0, 4);
  const latestArticle = getAllArticles()[0];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <Header />
      <ApothecaryTicker />

      <main className="w-full pb-24">
        {/* Full-Bleed Solivagant Hero */}
        <HeroSection />

        {/* Curated Signature Line (4 Highlights) */}
        <section id="kurasi" className="border-b border-[var(--line)] py-16 sm:py-24">
          <div className="page-container">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
              <div>
                <span className="font-mono text-xs uppercase tracking-[0.25em] text-amber-500 font-medium block mb-2">
                  Kurasi Unggulan
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl text-[var(--ink)] font-normal">
                  Signature Selection
                </h2>
              </div>
              <Link
                href="/catalog"
                className="font-sans text-xs uppercase tracking-wider text-[var(--accent)] font-semibold hover:underline inline-flex items-center gap-1.5"
              >
                <span>Lihat Seluruh Koleksi ({allProducts.length} Wewangian)</span>
                <span>→</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {highlightProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            <div className="mt-14 text-center">
              <Link
                href="/catalog"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] px-8 py-3.5 text-xs font-mono uppercase tracking-wider text-[var(--ink)] transition"
              >
                Jelajahi Seluruh Koleksi & Filter Aroma →
              </Link>
            </div>
          </div>
        </section>

        {/* Brand Manifesto Block */}
        <section className="border-b border-[var(--line)] py-20 sm:py-28 bg-[var(--surface)]">
          <div className="page-container text-center max-w-3xl mx-auto">
            <span className="font-mono text-xs uppercase tracking-[0.3em] text-amber-500 font-semibold mb-6 block">
              Manifesto Butik
            </span>
            <blockquote className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[var(--ink)] font-normal leading-relaxed italic">
              &ldquo;Wewangian sejati tidak berteriak untuk mencari perhatian. Ia berbicara pelan melalui kehangatan kulit, meninggalkan jejak ingatan yang abadi.&rdquo;
            </blockquote>
            <p className="mt-8 font-sans text-sm sm:text-base text-[var(--muted)] font-light leading-relaxed max-w-xl mx-auto">
              Setiap formula FRG Parfume diracik tangan dari distilasi bahan alami Nusantara dan belahan dunia. Diproduksi dalam batch terbatas untuk menjaga kemurnian dan kedalaman emosional aroma.
            </p>
          </div>
        </section>

        {/* Editorial Teasers: Journal & Bespoke */}
        <section className="py-20">
          <div className="page-container">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Journal Teaser Card */}
              <div className="flex flex-col justify-between rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-8 sm:p-12">
                <div>
                  <span className="font-mono text-xs uppercase tracking-[0.25em] text-amber-500 font-semibold mb-4 block">
                    Jurnal Olfaktori
                  </span>
                  <h3 className="font-serif text-2xl sm:text-3xl font-normal text-[var(--ink)] mb-4">
                    {latestArticle ? latestArticle.title : 'Narasi Bahan Mentah Nusantara'}
                  </h3>
                  <p className="font-sans text-sm text-[var(--muted)] font-light leading-relaxed line-clamp-3 mb-6">
                    {latestArticle
                      ? latestArticle.excerpt
                      : 'Eksplorasi mendalam mengenai asal-usul kayu cendana, maserasi minyak nilam, dan panduan piramida wewangian.'}
                  </p>
                </div>
                <div>
                  <Link
                    href="/journal"
                    className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[var(--accent)] font-semibold hover:underline"
                  >
                    Buka Arsip Jurnal →
                  </Link>
                </div>
              </div>

              {/* Bespoke Teaser Card */}
              <div className="flex flex-col justify-between rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-8 sm:p-12">
                <div>
                  <span className="font-mono text-xs uppercase tracking-[0.25em] text-amber-500 font-semibold mb-4 block">
                    Layanan Privat
                  </span>
                  <h3 className="font-serif text-2xl sm:text-3xl font-normal text-[var(--ink)] mb-4">
                    Bespoke Perfumery
                  </h3>
                  <p className="font-sans text-sm text-[var(--muted)] font-light leading-relaxed mb-6">
                    Konsultasi eksklusif bersama master perfumer kami untuk merancang formula aroma pribadi yang diciptakan khusus hanya untuk Anda.
                  </p>
                </div>
                <div>
                  <Link
                    href="/bespoke"
                    className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[var(--accent)] font-semibold hover:underline"
                  >
                    Pelajari Layanan Bespoke →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--muted)] font-sans">
        <div className="page-container">
          <p>&copy; 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.</p>
        </div>
      </footer>
    </div>
  );
}
