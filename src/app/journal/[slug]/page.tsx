import React, { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { fetchLiveArticles, fetchLiveArticleBySlug } from '../../../lib/journal.ts';
import { fetchLiveProductBySlug } from '../../../lib/catalog.ts';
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

async function JournalArticleContent({ params }: PageProps) {
  const { slug } = await params;
  const article = await fetchLiveArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const relatedRaw = await Promise.all(
    (article.relatedProductSlugs || []).map((pSlug) => fetchLiveProductBySlug(pSlug))
  );
  const relatedProducts = relatedRaw.filter((p): p is NonNullable<typeof p> => Boolean(p));

  return <JournalArticleClient article={article} relatedProducts={relatedProducts} />;
}

export default function JournalArticlePage({ params }: PageProps) {
  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora storefront-aurora-article text-[var(--ink)] transition-colors">
      <Header />
      <ApothecaryTicker />
      <Suspense fallback={<div className="page-container py-16"><div className="h-96 rounded-2xl bg-[var(--surface)]/30 animate-pulse" /></div>}>
        <JournalArticleContent params={params} />
      </Suspense>
      <SiteFooter />
    </div>
  );
}
