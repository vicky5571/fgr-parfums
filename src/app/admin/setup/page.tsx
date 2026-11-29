import React, { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { checkAdminSetupStatus } from '../../../actions/auth.ts';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { SetupForm } from '../../../components/admin/SetupForm.tsx';

async function SetupFormSection() {
  const { isSetupComplete } = await checkAdminSetupStatus();

  if (isSetupComplete) {
    redirect('/admin/login');
  }

  return <SetupForm />;
}

export default function AdminSetupPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center px-6 py-12 text-[var(--ink)] transition-colors">
      <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)]">
        <AdminPageHeader section="setup" variant="auth" />
        <Suspense fallback={<div className="h-64 rounded-xl bg-[var(--bg)]/50 animate-pulse" />}>
          <SetupFormSection />
        </Suspense>
      </div>
    </div>
  );
}
