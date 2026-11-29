import React, { Suspense } from 'react';
import { checkAdminSetupStatus } from '../../../actions/auth.ts';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { LoginForm } from '../../../components/admin/LoginForm.tsx';

async function LoginFormSection() {
  const { isSetupComplete } = await checkAdminSetupStatus();
  return <LoginForm isSetupComplete={isSetupComplete} />;
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center px-6 py-12 text-[var(--ink)] transition-colors">
      <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)]">
        <AdminPageHeader section="login" variant="auth" />
        <Suspense fallback={<div className="h-48 rounded-xl bg-[var(--bg)]/50 animate-pulse" />}>
          <LoginFormSection />
        </Suspense>
      </div>
    </div>
  );
}
