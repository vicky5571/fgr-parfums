'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { setupFirstAdminAction } from '../../actions/auth.ts';

export function SetupForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const result = await setupFirstAdminAction(formData);

    if (!result.success) {
      setError(result.error || 'Terjadi kesalahan saat pendaftaran.');
      setLoading(false);
    } else {
      router.push('/admin');
      router.refresh();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/60 p-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
          Email Admin
        </label>
        <input
          type="email"
          name="email"
          required
          placeholder="admin@frgparfume.com"
          className="w-full rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
          Password (Minimal 8 Karakter)
        </label>
        <input
          type="password"
          name="password"
          required
          minLength={8}
          placeholder="••••••••"
          className="w-full rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
          Nama Store
        </label>
        <input
          type="text"
          name="storeName"
          defaultValue="FRG Parfume Official"
          className="w-full rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
          Nomor WhatsApp CS
        </label>
        <input
          type="text"
          name="whatsappPhone"
          defaultValue="6283144995745"
          className="w-full rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-2 w-full rounded-xl bg-amber-500 py-3 text-sm font-semibold text-neutral-950 transition hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
      >
        {loading ? 'Mendaftarkan Admin...' : 'Daftarkan Admin Perdana'}
      </button>
    </form>
  );
}
