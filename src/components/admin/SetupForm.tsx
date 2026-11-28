'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { setupFirstAdminAction } from '../../actions/auth.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

export function SetupForm() {
  const router = useRouter();
  const { t } = useLanguage();
  const a = t.admin.auth;
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const result = await setupFirstAdminAction(formData);

    if (!result.success) {
      setError(result.error || a.setupErrorFallback);
      setLoading(false);
    } else {
      router.push('/admin');
      router.refresh();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
          {a.emailLabel}
        </label>
        <input
          type="email"
          name="email"
          required
          placeholder="admin@frgparfume.com"
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
          {a.passwordSetupLabel}
        </label>
        <input
          type="password"
          name="password"
          required
          minLength={8}
          placeholder="••••••••"
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
          {a.storeNameLabel}
        </label>
        <input
          type="text"
          name="storeName"
          defaultValue="FRG Parfume Official"
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">
          {a.whatsappPhoneLabel}
        </label>
        <input
          type="text"
          name="whatsappPhone"
          defaultValue="6283144995745"
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-2 w-full rounded-xl bg-[var(--gold)] py-3 text-sm font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
      >
        {loading ? a.registeringBtn : a.registerBtn}
      </button>
    </form>
  );
}
