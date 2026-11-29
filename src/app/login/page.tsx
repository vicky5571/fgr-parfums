import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Header } from '../../components/common/Header.tsx';
import { SiteFooter } from '../../components/common/SiteFooter.tsx';
import { LoginCardHeader, LoginForm } from '../../components/auth/LoginForm.tsx';
import { resolvePostLoginRedirect, sanitizeRedirectPath, validateEmail } from '../../lib/auth-state.ts';
import { resolveAuthenticatedActor } from '../../lib/users-data.ts';

export const metadata: Metadata = {
  title: 'Sign In — FRG Parfume',
  description: 'Sign in to your FRG Parfume collector account or atelier backoffice.',
};

async function LoginCardContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string; email?: string }>;
}) {
  const { next, reset, email } = await searchParams;
  const safeNext = sanitizeRedirectPath(next);
  const actor = await resolveAuthenticatedActor();
  if (actor) {
    redirect(resolvePostLoginRedirect(actor.role, safeNext));
  }

  const resetBanner = reset === 'success' || reset === 'error' ? reset : undefined;
  const initialEmail = email && validateEmail(email) ? email.trim() : undefined;

  return (
    <LoginForm
      nextPath={safeNext ?? undefined}
      initialEmail={initialEmail}
      resetBanner={resetBanner}
    />
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string; email?: string }>;
}) {
  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora text-[var(--ink)] flex flex-col transition-colors">
      <Header />

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)]">
          <LoginCardHeader />
          <Suspense fallback={<div className="h-52 rounded-xl bg-[var(--bg)]/50 animate-pulse" />}>
            <LoginCardContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
