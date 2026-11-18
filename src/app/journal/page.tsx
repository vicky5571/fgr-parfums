import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getAllArticles } from '../../lib/journal.ts';
import { Header } from '../../components/common/Header.tsx';
import { ApothecaryTicker } from '../../components/common/ApothecaryTicker.tsx';

export const metadata: Metadata = {
  title: 'Jurnal Wewangian — FRG Parfume',
  description: 'Esai artisanal, panduan olfaktori, dan kisah asal-usul bahan baku wewangian Nusantara.',
};

export default function JournalFeedPage() {
  const articles = getAllArticles();
  const featuredArticle = articles[0];
  const secondaryArticles = articles.slice(1);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <Header />
      <ApothecaryTicker />

      <main className="w-full pb-24">
        {/* Editorial Journal Feed Header */}
        <section className="border-b border-[var(--line)] py-12 sm:py-16">
          <div className="page-container">
            <div className="flex items-center gap-3 mb-4">
              <span className="h-px w-6 bg-amber-500" />
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-amber-500 font-medium">
                Arsip & Narasi Olfaktori
              </span>
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-[var(--ink)]">
              Jurnal Wewangian
            </h1>
            <p className="mt-4 font-sans text-base sm:text-lg text-[var(--muted)] max-w-2xl font-light leading-relaxed">
              Catatan peracikan, eksplorasi bahan mentah Nusantara, dan panduan menikmati seni wewangian berkelas internasional.
            </p>
          </div>
        </section>

        {/* Featured Hero Article */}
        {featuredArticle && (
          <section className="py-12 border-b border-[var(--line)]">
            <div className="page-container">
              <Link
                href={`/journal/${featuredArticle.slug}`}
                className="group grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-10 hover:border-amber-500/50 transition duration-300"
              >
                <div className="lg:col-span-7 flex flex-col items-start">
                  <div className="flex items-center gap-3 mb-4 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                    <span className="text-amber-500 font-semibold">{featuredArticle.category}</span>
                    <span>·</span>
                    <span>{featuredArticle.readingTime}</span>
                    <span>·</span>
                    <span>{featuredArticle.publishedAt}</span>
                  </div>
                  <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors tracking-tight leading-snug">
                    {featuredArticle.title}
                  </h2>
                  {featuredArticle.subtitle && (
                    <p className="mt-2 font-serif italic text-amber-500/90 text-sm sm:text-base">
                      {featuredArticle.subtitle}
                    </p>
                  )}
                  <p className="mt-4 font-sans text-sm sm:text-base text-[var(--muted)] font-light leading-relaxed line-clamp-3">
                    {featuredArticle.excerpt}
                  </p>
                  <span className="mt-6 inline-flex items-center gap-2 font-sans text-xs font-semibold text-[var(--accent)] group-hover:underline">
                    Baca Esai Lengkap →
                  </span>
                </div>

                <div className="lg:col-span-5 aspect-16/10 lg:aspect-4/3 w-full rounded-2xl bg-[var(--bg)] border border-[var(--line)] flex items-center justify-center p-8 text-center">
                  <div className="font-serif text-3xl sm:text-4xl text-[var(--muted)] opacity-60">
                    FRG Atelier Archives
                  </div>
                </div>
              </Link>
            </div>
          </section>
        )}

        {/* Secondary Articles Grid */}
        <section className="py-16">
          <div className="page-container">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {secondaryArticles.map((article) => (
                <Link
                  key={article.id}
                  href={`/journal/${article.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-8 hover:border-amber-500/50 transition duration-300"
                >
                  <div>
                    <div className="flex items-center gap-3 mb-4 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                      <span className="text-amber-500 font-semibold">{article.category}</span>
                      <span>·</span>
                      <span>{article.readingTime}</span>
                    </div>
                    <h3 className="font-serif text-2xl font-normal text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors leading-snug">
                      {article.title}
                    </h3>
                    <p className="mt-3 font-sans text-xs sm:text-sm text-[var(--muted)] font-light leading-relaxed line-clamp-3">
                      {article.excerpt}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-[var(--line)] flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                      {article.author}
                    </span>
                    <span className="font-sans text-xs font-medium text-[var(--accent)] group-hover:underline">
                      Baca →
                    </span>
                  </div>
                </Link>
              ))}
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
