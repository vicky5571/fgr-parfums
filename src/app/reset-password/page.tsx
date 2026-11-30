import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Header } from '../../components/common/Header.tsx';
import { SiteFooter } from '../../components/common/SiteFooter.tsx';
import { ResetCardHeader, ResetPasswordForm } from '../../components/auth/ResetPasswordForm.tsx';
import { isSupabaseConfigured } from '../../lib/supabase/env.ts';
import { peekMemoryRecoveryTokenEmail, resolveAuthenticatedActor } from '../../lib/users-data.ts';

export const metadata: Metadata = {
  title: 'Reset Password — FGR Parfums',
  description: 'Set a new password for your FGR Parfums account.',
};

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const cookieStore = await cookies();
  const hasRecoveryCookie = cookieStore.get('fgr_recovery_flow')?.value === '1';
  const actor = await resolveAuthenticatedActor();

  if (isSupabaseConfigured()) {
    if (!actor) redirect('/login?reset=error');
    if (!hasRecoveryCookie) redirect('/account');
    return <ResetPasswordForm />;
  }

  const tokenEmail = peekMemoryRecoveryTokenEmail(token);
  if (!tokenEmail && (!hasRecoveryCookie || !actor)) {
    redirect(actor ? '/account' : '/login?reset=error');
  }
  return <ResetPasswordForm offlineToken={tokenEmail ? token : undefined} />;
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora text-[var(--ink)] flex flex-col transition-colors">
      <Header />

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)]">
          <ResetCardHeader />
          <Suspense fallback={<div className="h-52 rounded-xl bg-[var(--bg)]/50 animate-pulse" />}>
            <ResetPasswordContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
