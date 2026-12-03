'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { resendVerificationAction, signUpAction } from '../../actions/auth.ts';
import { validateEmail, validatePassword } from '../../lib/auth-state.ts';
import { containsEmoji } from '../../lib/store-settings-validation.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { PasswordInput } from './PasswordInput.tsx';

interface SignUpFormPanelProps {
  nextPath?: string;
  initialEmail?: string;
  onSwitchToSignIn: (email?: string) => void;
}

export function SignUpFormPanel({
  nextPath,
  initialEmail = '',
  onSwitchToSignIn,
}: SignUpFormPanelProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const l = t.auth.login;
  const s = t.auth.signUp;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmEmailSent, setConfirmEmailSent] = useState(false);
  const [offlineConfirmToken, setOfflineConfirmToken] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setError(s.nameMinError);
      return;
    }
    if (containsEmoji(trimmedName)) {
      setError(s.emojiError);
      return;
    }
    if (!validateEmail(email)) {
      setError(s.invalidEmailError);
      return;
    }
    if (!validatePassword(password).valid) {
      setError(s.passwordMinError);
      return;
    }
    if (password !== confirmPassword) {
      setError(s.mismatchError);
      return;
    }

    setLoading(true);
    const res = await signUpAction({
      fullName: trimmedName,
      email: email.trim(),
      password,
      confirmPassword,
      nextPath,
    });
    setLoading(false);

    if (!res.success) {
      setError(res.error || s.invalidEmailError);
      return;
    }
    if (res.requiresEmailConfirmation === false) {
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('fgr-auth-changed'));
      router.push(nextPath || '/account');
      router.refresh();
      return;
    }

    setOfflineConfirmToken(res.offlineConfirmToken ?? null);
    setConfirmEmailSent(true);
  }

  async function handleResend() {
    setResending(true);
    setResendNotice(null);
    const res = await resendVerificationAction(email, nextPath);
    setResending(false);
    if (res.offlineConfirmToken) setOfflineConfirmToken(res.offlineConfirmToken);
    if (res.success) setResendNotice(s.resendSentNotice);
  }

  if (confirmEmailSent) {
    const offlineConfirmHref = offlineConfirmToken
      ? `/auth/callback?offline_confirm=${encodeURIComponent(offlineConfirmToken)}&next=${encodeURIComponent(nextPath || '/account')}`
      : null;

    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] p-4 text-xs text-[var(--ok-text)] space-y-2">
          <p className="font-serif text-base font-semibold">{s.confirmTitle}</p>
          <p className="leading-relaxed">{s.confirmSentNotice(email.trim())}</p>
        </div>

        {resendNotice && (
          <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-xs text-[var(--ink)]">
            {resendNotice}
          </div>
        )}

        {offlineConfirmHref && (
          <div className="rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] p-3 text-xs space-y-2">
            <p className="text-[var(--muted)]">{s.offlineConfirmHint}</p>
            <a
              href={offlineConfirmHref}
              className="inline-block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--gold-strong)] underline"
            >
              {s.offlineConfirmCta} &rarr;
            </a>
          </div>
        )}

        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--surface)] py-2.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--gold)] hover:text-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
        >
          {resending ? s.resendingBtn : s.resendBtn}
        </button>

        <button
          type="button"
          onClick={() => onSwitchToSignIn(email.trim())}
          className="w-full rounded-xl bg-[var(--gold)] py-2.5 text-xs font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] cursor-pointer"
        >
          {s.backToSignInBtn}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <p className="text-xs text-[var(--muted)] leading-relaxed">{s.subtitle}</p>

      {error && (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
          {error}
        </div>
      )}

      <div>
        <label
          htmlFor="signup-fullname"
          className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5"
        >
          {s.fullNameLabel}
        </label>
        <input
          id="signup-fullname"
          type="text"
          name="fullName"
          autoComplete="name"
          maxLength={80}
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder={s.fullNamePlaceholder}
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="signup-email"
          className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5"
        >
          {s.emailLabel}
        </label>
        <input
          id="signup-email"
          type="email"
          name="email"
          autoComplete="username"
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="none"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <PasswordInput
        id="signup-password"
        name="password"
        label={s.passwordLabel}
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        minLength={8}
        required
        hint={s.passwordHint}
        showAria={l.showPasswordAria}
        hideAria={l.hidePasswordAria}
      />

      <PasswordInput
        id="signup-confirm"
        name="confirmPassword"
        label={s.confirmPasswordLabel}
        value={confirmPassword}
        onChange={setConfirmPassword}
        autoComplete="new-password"
        minLength={8}
        required
        showAria={l.showPasswordAria}
        hideAria={l.hidePasswordAria}
      />

      <button
        type="submit"
        disabled={loading}
        className="mt-1 w-full rounded-xl bg-[var(--gold)] py-3 text-sm font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
      >
        {loading ? s.creatingBtn : s.submitBtn}
      </button>
    </form>
  );
}
