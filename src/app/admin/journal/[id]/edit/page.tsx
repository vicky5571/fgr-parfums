import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllProducts } from '../../../../../lib/catalog.ts';
import { getAllArticles, getArticleBySlug } from '../../../../../lib/journal.ts';
import { JournalFormCoordinator } from '../../../../../components/admin/journal/JournalFormCoordinator.tsx';
import type { JournalArticle } from '../../../../../types/index.ts';

interface EditJournalPageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  const articles = getAllArticles({ includeDrafts: true });
  return articles.map((a) => ({ id: a.id }));
}

export const instant = false;

export default async function EditJournalArticlePage({ params }: EditJournalPageProps) {
  const { id } = await params;

  let article: JournalArticle | undefined = getAllArticles({ includeDrafts: true }).find(
    (a) => a.id === id || a.slug === id
  );

  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured && !article) {
    try {
      const { fetchLiveArticleBySlug } = await import('../../../../../lib/journal.ts');
      article = await fetchLiveArticleBySlug(id, { includeDrafts: true });
    } catch {
      // Fallback to local
    }
  }

  if (!article) {
    notFound();
  }

  const products = getAllProducts();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2 text-xs font-mono text-[var(--muted)]">
        <Link href="/admin/journal" className="hover:text-[var(--gold)] transition-colors">
          Jurnal &amp; Esai
        </Link>
        <span>/</span>
        <span className="text-[var(--ink)]">Edit Artikel</span>
      </div>

      <div className="border-b border-[var(--line)] pb-4">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
          Edit Narasi Editorial
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
          Perbarui konten narasi, kutipan, atau wewangian terkait untuk artikel &quot;{article.title}&quot;.
        </p>
      </div>

      <JournalFormCoordinator initialArticle={article} products={products} isEditMode />
    </div>
  );
}
