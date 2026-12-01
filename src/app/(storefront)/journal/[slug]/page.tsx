import React, { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  getCachedLiveArticleBySlug,
  getCachedLiveArticles,
  getCachedLiveProductBySlug,
} from '../../../../lib/storefront-cache.ts';
import { ApothecaryTicker } from '../../../../components/common/ApothecaryTicker.tsx';
import { JournalArticleClient } from '../../../../components/journal/JournalArticleClient.tsx';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getCachedLiveArticleBySlug(slug);

  if (!article) {
    return { title: 'Article Not Found — FGR Parfums' };
  }

  return {
    title: `${article.title} — FGR Parfums Journal`,
    description: article.excerpt,
  };
}

export async function generateStaticParams() {
  const articles = await getCachedLiveArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

async function JournalArticleContent({ params }: PageProps) {
  const { slug } = await params;
  const article = await getCachedLiveArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const relatedRaw = await Promise.all(
    (article.relatedProductSlugs || []).map((pSlug) => getCachedLiveProductBySlug(pSlug))
  );
  const relatedProducts = relatedRaw.filter((p): p is NonNullable<typeof p> => Boolean(p));

  return <JournalArticleClient article={article} relatedProducts={relatedProducts} />;
}

export default function JournalArticlePage({ params }: PageProps) {
  return (
    <>
      <ApothecaryTicker />
      <Suspense fallback={<div className="page-container py-16"><div className="h-96 rounded-2xl bg-[var(--surface)]/30 animate-pulse" /></div>}>
        <JournalArticleContent params={params} />
      </Suspense>
    </>
  );
}
