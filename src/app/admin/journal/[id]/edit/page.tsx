import React, { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { fetchLiveProducts } from '../../../../../lib/catalog.ts';
import { fetchLiveArticleBySlugOrId, getAllArticles } from '../../../../../lib/journal.ts';
import { AdminPageHeader } from '../../../../../components/admin/AdminPageHeader.tsx';
import { JournalFormCoordinator } from '../../../../../components/admin/journal/JournalFormCoordinator.tsx';
import { AdminWorkspaceSkeleton } from '../../../../../components/skeletons/AdminSkeletons.tsx';

interface EditJournalPageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  const articles = getAllArticles({ includeDrafts: true });
  return articles.map((a) => ({ id: a.id }));
}

export const instant = false;

async function EditJournalContent({ params }: EditJournalPageProps) {
  const { id } = await params;
  const [article, products] = await Promise.all([
    fetchLiveArticleBySlugOrId(id, { includeDrafts: true }),
    fetchLiveProducts(),
  ]);

  if (!article) {
    notFound();
  }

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

export default function EditJournalArticlePage({ params }: EditJournalPageProps) {
  return (
    <Suspense fallback={<AdminWorkspaceSkeleton showTabs={false} variant="editor" />}>
      <EditJournalContent params={params} />
    </Suspense>
  );
}
