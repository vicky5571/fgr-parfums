import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Header } from '../../components/common/Header.tsx';
import { SiteFooter } from '../../components/common/SiteFooter.tsx';
import { AccountDashboardClient } from '../../components/auth/AccountDashboardClient.tsx';
import { resolveAuthenticatedActor } from '../../lib/users-data.ts';

export const metadata: Metadata = {
  title: 'My Account — FRG Parfume',
  description: 'Manage your FRG Parfume credentials and account security.',
};

async function AccountContent() {
  const actor = await resolveAuthenticatedActor();
  if (!actor) {
    redirect('/login?next=/account');
  }
  return <AccountDashboardClient actor={actor} />;
}

export default function AccountPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora text-[var(--ink)] flex flex-col transition-colors">
      <Header showBackLink />

      <main className="page-container flex-1 py-10 sm:py-14">
        <Suspense
          fallback={
            <div className="mx-auto max-w-2xl h-80 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />
          }
        >
          <AccountContent />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
