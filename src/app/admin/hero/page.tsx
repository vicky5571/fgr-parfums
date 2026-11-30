import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getHeroActs } from '../../../lib/hero-data.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { HeroEditorClient } from '../../../components/admin/hero/HeroEditorClient.tsx';

export const metadata: Metadata = {
  title: 'Homepage Hero — FGR Backoffice',
  description: 'Manage bilingual scrollytelling hero acts, Act 3 olfactory pyramid notes, and CTA routes.',
};

async function AdminHeroContent() {
  const acts = await getHeroActs();
  return <HeroEditorClient initialActs={acts} />;
}

export default function AdminHeroPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="hero" />
      <Suspense fallback={<div className="h-96 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
        <AdminHeroContent />
      </Suspense>
    </div>
  );
}
