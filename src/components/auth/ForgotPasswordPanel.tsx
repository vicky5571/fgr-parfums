'use client';

import React, { useState } from 'react';
import { requestPasswordResetAction } from '../../actions/auth.ts';
import { validateEmail } from '../../lib/auth-state.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface ForgotPasswordPanelProps {
  email: string;
  onChangeEmail: (email: string) => void;
  onBack: () => void;
}

export function ForgotPasswordPanel({
  email,
  onChangeEmail,
  onBack,
}: ForgotPasswordPanelProps) {
  const { t } = useLanguage();
  const l = t.auth.login;
  const f = t.auth.forgotPassword;
  const [error, setError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSentNotice(null);

    if (!validateEmail(email)) {
      setError(f.invalidEmailError);
      return;
    }

    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const result = await requestPasswordResetAction(formData);
    setLoading(false);

    if (!result.success) {
      setError(result.error || f.invalidEmailError);
      return;
    }
    setSentNotice(f.sentNotice);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="border-b border-[var(--line)] pb-3">
        <h2 className="font-serif text-lg font-bold text-[var(--ink)]">{f.title}</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">{f.subtitle}</p>
      </div>

      {error && (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
          {error}
        </div>
      )}
      {sentNotice && (
        <div className="rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] p-3 text-xs text-[var(--ok-text)]">
          {sentNotice}
        </div>
      )}

      <div>
        <label
          htmlFor="forgot-email"
          className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5"
        >
          {l.emailLabel}
        </label>
        <input
          id="forgot-email"
          type="email"
          name="email"
          autoComplete="username"
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="none"
          required
          value={email}
          onChange={(e) => onChangeEmail(e.target.value)}
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-1 w-full rounded-xl bg-[var(--gold)] py-3 text-sm font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
      >
        {loading ? f.sendingBtn : f.submitBtn}
      </button>

      <button
        type="button"
        onClick={onBack}
        className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--surface)] py-2.5 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--gold)] hover:text-[var(--gold-strong)] cursor-pointer"
      >
        {f.backBtn}
      </button>
    </form>
  );
}
