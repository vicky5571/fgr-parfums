import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AccountDashboardClient } from '../../../components/auth/AccountDashboardClient.tsx';
import { fetchCustomerFormulas } from '../../../lib/account-data.ts';
import {
  getCachedBespokeVessels,
  getCachedPublicNotesWithUsage,
} from '../../../lib/storefront-cache.ts';
import { resolveAuthenticatedActor } from '../../../lib/users-data.ts';

export const metadata: Metadata = {
  title: 'My Account — FGR Parfums',
  description: 'Manage your FGR Parfums delivery defaults, saved bespoke formulas, and security.',
};

async function AccountContent() {
  const actor = await resolveAuthenticatedActor();
  if (!actor) {
    redirect('/login?next=/account');
  }

  const [formulasResult, activeNotes, vessels] = await Promise.all([
    fetchCustomerFormulas(actor.id),
    getCachedPublicNotesWithUsage(),
    getCachedBespokeVessels(),
  ]);

  return (
    <AccountDashboardClient
      actor={actor}
      initialFormulas={formulasResult.formulas}
      formulasMigrationMissing={formulasResult.migrationMissing}
      activeNotes={activeNotes}
      vessels={vessels}
    />
  );
}

export default function AccountPage() {
  return (
    <main className="page-container flex-1 py-10 sm:py-14">
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl h-96 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />
        }
      >
        <AccountContent />
      </Suspense>
    </main>
  );
}
