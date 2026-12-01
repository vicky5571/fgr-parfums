import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AccountDashboardClient } from '../../../components/auth/AccountDashboardClient.tsx';
import { resolveAuthenticatedActor } from '../../../lib/users-data.ts';

export const metadata: Metadata = {
  title: 'My Account — FGR Parfums',
  description: 'Manage your FGR Parfums credentials and account security.',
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
    <main className="page-container flex-1 py-10 sm:py-14">
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl h-80 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />
        }
      >
        <AccountContent />
      </Suspense>
    </main>
  );
}
