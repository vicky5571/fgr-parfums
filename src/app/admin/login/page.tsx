import React from 'react';
import { checkAdminSetupStatus } from '../../../actions/auth.ts';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { LoginForm } from '../../../components/admin/LoginForm.tsx';

export default async function AdminLoginPage() {
  const { isSetupComplete } = await checkAdminSetupStatus();

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center px-6 py-12 text-[var(--ink)] transition-colors">
      <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)]">
        <AdminPageHeader section="login" variant="auth" />
        <LoginForm isSetupComplete={isSetupComplete} />
      </div>
    </div>
  );
}
