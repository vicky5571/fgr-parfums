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
    <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center px-6 py-12 text-neutral-100">
      <div className="w-full max-w-md rounded-3xl border border-neutral-800 bg-neutral-900/60 p-8 backdrop-blur-md shadow-2xl">
        <div className="text-center mb-8">
          <span className="inline-block rounded-full bg-amber-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-amber-400 border border-amber-500/20 mb-3">
            In-App Setup
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-neutral-100">
            Setup Admin Perdana
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-neutral-400">
            Buat akun admin pertama untuk mengelola katalog wewangian dan pesanan WhatsApp.
          </p>
        </div>

        <SetupForm />
      </div>
    </div>
  );
}
