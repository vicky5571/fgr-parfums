import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAllArticles, getArticleBySlug } from '../../../lib/journal.ts';
import { getProductBySlug } from '../../../lib/catalog.ts';
import { Header } from '../../../components/common/Header.tsx';
import { ApothecaryTicker } from '../../../components/common/ApothecaryTicker.tsx';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    return { title: 'Artikel Tidak Ditemukan — FRG Parfume' };
  }

  return {
    title: `${article.title} — Jurnal FRG Parfume`,
    description: article.excerpt,
  };
}

export async function generateStaticParams() {
  const articles = getAllArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

export default async function JournalArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const relatedProducts = (article.relatedProductSlugs || [])
    .map((pSlug) => getProductBySlug(pSlug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <Header />
      <ApothecaryTicker />

      <main className="w-full pb-24">
        {/* Article Breadcrumb & Header */}
        <article className="page-container py-12 sm:py-16 max-w-3xl">
          <nav className="mb-8 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
            <Link href="/" className="hover:text-[var(--ink)] transition-colors">
              Beranda
            </Link>
            <span>/</span>
            <Link href="/journal" className="hover:text-[var(--ink)] transition-colors">
              Jurnal
            </Link>
            <span>/</span>
            <span className="text-amber-500 font-medium">{article.category}</span>
          </nav>

          <header className="mb-12 border-b border-[var(--line)] pb-8">
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.1] tracking-tight text-[var(--ink)]">
              {article.title}
            </h1>
            {article.subtitle && (
              <p className="mt-4 font-serif italic text-lg sm:text-xl text-[var(--muted)] font-normal">
                {article.subtitle}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs font-mono text-[var(--muted)]">
              <span>Oleh {article.author}</span>
              <span>·</span>
              <span>{article.readingTime}</span>
              <span>·</span>
              <span>Dipublikasikan {article.publishedAt}</span>
            </div>
          </header>

          {/* Article Prose Content with Drop Cap */}
          <div className="prose prose-neutral dark:prose-invert max-w-none">
            {article.content.map((paragraph, index) => (
              <p
                key={index}
                className={`font-sans text-base sm:text-lg text-[var(--ink)]/90 leading-relaxed font-light mb-6 ${
                  index === 0
                    ? 'first-letter:text-5xl first-letter:font-serif first-letter:float-left first-letter:mr-3 first-letter:text-amber-500'
                    : ''
                }`}
              >
                {paragraph}
              </p>
            ))}
          </div>

          {/* Related Perfumes Spotlight Banner */}
          {relatedProducts.length > 0 && (
            <div className="mt-16 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-8">
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-amber-500 font-medium block mb-4">
                Wewangian Terkait Esai Ini
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedProducts.map((p) => (
                  <Link
                    key={p.id}
                    href={`/products/${p.slug}`}
                    className="flex items-center justify-between p-4 rounded-xl border border-[var(--line)] bg-[var(--bg)] hover:border-amber-500/50 transition group"
                  >
                    <div>
                      <h4 className="font-serif text-base text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                        {p.name}
                      </h4>
                      <p className="font-mono text-[10px] uppercase text-[var(--muted)]">
                        {p.category}
                      </p>
                    </div>
                    <span className="font-sans text-xs font-medium text-[var(--accent)] group-hover:underline">
                      Eksplorasi →
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Back to Journal Link */}
          <div className="mt-12 text-center">
            <Link
              href="/journal"
              className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[var(--muted)] hover:text-[var(--ink)] transition"
            >
              ← Kembali ke Seluruh Jurnal
            </Link>
          </div>
        </article>
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--muted)] font-sans">
        <div className="page-container">
          <p>&copy; 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.</p>
        </div>
      </footer>
    </div>
  );
}
