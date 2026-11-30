'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { loginAction, requestPasswordResetAction } from '../../actions/auth.ts';
import { validateEmail } from '../../lib/auth-state.ts';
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
  initialEmail?: string;
  resetBanner?: 'success' | 'error';
}

export function LoginForm({ nextPath, initialEmail = '', resetBanner }: LoginFormProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const l = t.auth.login;
  const f = t.auth.forgotPassword;
  const r = t.auth.resetPassword;

  const [mode, setMode] = useState<'signin' | 'forgot'>('signin');
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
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
      window.dispatchEvent(new Event('fgr-auth-changed'));
    }
    router.push(result.redirectTo || '/account');
    router.refresh();
  }

  async function handleForgotSubmit(e: React.FormEvent<HTMLFormElement>) {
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

  function switchMode(nextMode: 'signin' | 'forgot') {
    setMode(nextMode);
    setError(null);
    setSentNotice(null);
  }

  if (mode === 'forgot') {
    return (
      <form onSubmit={handleForgotSubmit} className="flex flex-col gap-4">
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
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={l.emailPlaceholder}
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
          onClick={() => switchMode('signin')}
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--surface)] py-2.5 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--gold)] hover:text-[var(--gold-strong)] cursor-pointer"
        >
          {f.backBtn}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSignIn} className="flex flex-col gap-4">
      {nextPath && <input type="hidden" name="next" value={nextPath} />}

      {resetBanner === 'success' && !error && (
        <div className="rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] p-3 text-xs text-[var(--ok-text)]">
          {r.successLoginBanner}
        </div>
      )}
      {resetBanner === 'error' && !error && (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
          {r.errorLoginBanner}
        </div>
      )}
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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={l.emailPlaceholder}
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <PasswordInput
        id="login-password"
        name="password"
        label={l.passwordLabel}
        labelAction={
          <button
            type="button"
            onClick={() => switchMode('forgot')}
            className="text-[11px] font-medium text-[var(--gold-strong)] hover:underline cursor-pointer"
          >
            {f.linkBtn}
          </button>
        }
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
