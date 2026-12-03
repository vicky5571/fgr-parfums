import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getHeroActs } from '../../../lib/hero-data.ts';
import { parseHeroActParam } from '../../../lib/hero-utils.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { HomepageSubNav } from '../../../components/admin/HomepageSubNav.tsx';
import { HeroEditorClient } from '../../../components/admin/hero/HeroEditorClient.tsx';
import { AdminEditorSkeleton } from '../../../components/skeletons/AdminSkeletons.tsx';

export const metadata: Metadata = {
  title: 'Homepage Hero — FGR Backoffice',
  description: 'Manage bilingual scrollytelling hero acts, Act 3 olfactory pyramid notes, and CTA routes.',
};

interface AdminHeroPageProps {
  searchParams: Promise<{ act?: string | string[] }>;
}

async function AdminHeroContent({ searchParams }: AdminHeroPageProps) {
  const [acts, resolvedSearchParams] = await Promise.all([getHeroActs(), searchParams]);
  const initialActId = parseHeroActParam(resolvedSearchParams.act);
  return <HeroEditorClient initialActs={acts} initialActId={initialActId} />;
}

export default function AdminHeroPage({ searchParams }: AdminHeroPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <HomepageSubNav active="hero" />
      <AdminPageHeader section="hero" />
      <Suspense fallback={<AdminEditorSkeleton />}>
        <AdminHeroContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
