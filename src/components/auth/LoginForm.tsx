'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { loginAction } from '../../actions/auth.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { PasswordInput } from './PasswordInput.tsx';

export function LoginCardHeader() {
  const { t } = useLanguage();
  const l = t.auth.login;

  return (
    <div className="text-center mb-8">
      <span className="inline-block rounded-full bg-[var(--gold-soft)] px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[var(--gold-strong)] border border-[var(--gold-border)] mb-3">
        {l.badge}
      </span>
      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
        {l.title}
      </h1>
      <p className="mt-2 text-xs sm:text-sm text-[var(--muted)]">{l.subtitle}</p>
    </div>
  );
}

interface LoginFormProps {
  nextPath?: string;
}

export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const l = t.auth.login;
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const result = await loginAction(formData);

    if (!result.success) {
      setError(result.error || l.errorFallback);
      setLoading(false);
      return;
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('frg-auth-changed'));
    }
    router.push(result.redirectTo || '/account');
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {nextPath && <input type="hidden" name="next" value={nextPath} />}

      {error && (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
          {error}
        </div>
      )}

      <div>
        <label
          htmlFor="login-email"
          className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5"
        >
          {l.emailLabel}
        </label>
        <input
          id="login-email"
          type="email"
          name="email"
          autoComplete="email"
          required
          placeholder={l.emailPlaceholder}
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <PasswordInput
        id="login-password"
        name="password"
        label={l.passwordLabel}
        autoComplete="current-password"
        required
        showAria={l.showPasswordAria}
        hideAria={l.hidePasswordAria}
      />

      <button
        type="submit"
        disabled={loading}
        className="mt-2 w-full rounded-xl bg-[var(--gold)] py-3 text-sm font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
      >
        {loading ? l.verifyingBtn : l.submitBtn}
      </button>
    </form>
  );
}
