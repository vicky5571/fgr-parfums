import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginCardHeader, LoginForm } from '../../../components/auth/LoginForm.tsx';
import { resolvePostLoginRedirect, sanitizeRedirectPath, validateEmail } from '../../../lib/auth-state.ts';
import { resolveAuthenticatedActor } from '../../../lib/users-data.ts';
import { AuthFormBodySkeleton } from '../../../components/skeletons/AuthSkeletons.tsx';

export const metadata: Metadata = {
  title: 'Sign In — FGR Parfums',
  description: 'Sign in or create your FGR Parfums collector account or atelier backoffice.',
};

type LoginSearchParams = Promise<{
  next?: string;
  reset?: string;
  verify?: string;
  mode?: string;
  email?: string;
}>;

async function LoginCardContent({ searchParams }: { searchParams: LoginSearchParams }) {
  const { next, reset, verify, mode, email } = await searchParams;
  const safeNext = sanitizeRedirectPath(next);
  const actor = await resolveAuthenticatedActor();
  if (actor) {
    redirect(resolvePostLoginRedirect(actor.role, safeNext));
  }

  const resetBanner = reset === 'success' || reset === 'error' ? reset : undefined;
  const verifyBanner = verify === 'success' || verify === 'error' ? verify : undefined;
  const initialMode = mode === 'signup' ? 'signup' : 'signin';
  const initialEmail = email && validateEmail(email) ? email.trim() : undefined;

  return (
    <LoginForm
      nextPath={safeNext ?? undefined}
      initialEmail={initialEmail}
      initialMode={initialMode}
      resetBanner={resetBanner}
      verifyBanner={verifyBanner}
    />
  );
}

export default function LoginPage({ searchParams }: { searchParams: LoginSearchParams }) {
  return (
    <main className="flex-1 flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)]">
        <LoginCardHeader />
        <Suspense fallback={<AuthFormBodySkeleton />}>
          <LoginCardContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
