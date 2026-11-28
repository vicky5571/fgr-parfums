import React from 'react';
import { checkAdminSetupStatus } from '../../../actions/auth.ts';
import { LoginForm } from '../../../components/admin/LoginForm.tsx';

export default async function AdminLoginPage() {
  const { isSetupComplete } = await checkAdminSetupStatus();

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center px-6 py-12 text-[var(--ink)] transition-colors">
      <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)]">
        <div className="text-center mb-8">
          <span className="inline-block rounded-full bg-[var(--gold-soft)] px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[var(--gold-strong)] border border-[var(--gold-border)] mb-3">
            Backoffice Access
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
            FRG Parfume Admin
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[var(--muted)]">
            Masuk untuk mengelola katalog, piramida aroma, dan ketersediaan stok.
          </p>
        </div>

        <LoginForm isSetupComplete={isSetupComplete} />
      </div>
    </div>
  );
}
