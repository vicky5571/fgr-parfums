import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { fetchLiveArticles, fetchLiveArticleBySlug } from '../../../lib/journal.ts';
import { getProductBySlug } from '../../../lib/catalog.ts';
import { Header } from '../../../components/common/Header.tsx';
import { ApothecaryTicker } from '../../../components/common/ApothecaryTicker.tsx';
import { SiteFooter } from '../../../components/common/SiteFooter.tsx';
import { JournalArticleClient } from '../../../components/journal/JournalArticleClient.tsx';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await fetchLiveArticleBySlug(slug);

  if (!article) {
    return { title: 'Article Not Found — FRG Parfume' };
  }

  return {
    title: `${article.title} — FRG Parfume Journal`,
    description: article.excerpt,
  };
}

export async function generateStaticParams() {
  const articles = await fetchLiveArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

export default async function JournalArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = await fetchLiveArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const relatedProducts = (article.relatedProductSlugs || [])
    .map((pSlug) => getProductBySlug(pSlug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora storefront-aurora-article text-[var(--ink)] transition-colors">
      <Header />
      <ApothecaryTicker />
      <JournalArticleClient article={article} relatedProducts={relatedProducts} />
      <SiteFooter />
    </div>
  );
}
