import React from 'react';
import { redirect } from 'next/navigation';
import { checkAdminSetupStatus } from '../../../actions/auth.ts';
import { SetupForm } from '../../../components/admin/SetupForm.tsx';

export default async function AdminSetupPage() {
  const { isSetupComplete } = await checkAdminSetupStatus();

  if (isSetupComplete) {
    redirect('/admin/login');
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center px-6 py-12 text-[var(--ink)] transition-colors">
      <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)]">
        <div className="text-center mb-8">
          <span className="inline-block rounded-full bg-[var(--gold-soft)] px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[var(--gold-strong)] border border-[var(--gold-border)] mb-3">
            In-App Setup
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
            Setup Admin Perdana
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[var(--muted)]">
            Buat akun admin pertama untuk mengelola katalog wewangian dan pesanan WhatsApp.
          </p>
        </div>

        <SetupForm />
      </div>
    </div>
  );
}
