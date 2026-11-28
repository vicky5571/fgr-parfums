import React from 'react';
import { notFound } from 'next/navigation';
import { getAllProducts } from '../../../../../lib/catalog.ts';
import { getAllArticles } from '../../../../../lib/journal.ts';
import { AdminPageHeader } from '../../../../../components/admin/AdminPageHeader.tsx';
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
      <AdminPageHeader
        section="editJournal"
        variant="form"
        breadcrumbParentHref="/admin/journal"
        entityLabel={article.title}
      />

      <JournalFormCoordinator initialArticle={article} products={products} isEditMode />
    </div>
  );
}
