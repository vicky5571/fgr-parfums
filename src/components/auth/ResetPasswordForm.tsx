'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { completePasswordResetAction } from '../../actions/auth.ts';
import { validatePassword } from '../../lib/auth-state.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { PasswordInput } from './PasswordInput.tsx';

export function ResetCardHeader() {
  const { t } = useLanguage();
  const r = t.auth.resetPassword;

  return (
    <div className="text-center mb-8">
      <span className="inline-block rounded-full bg-[var(--gold-soft)] px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[var(--gold-strong)] border border-[var(--gold-border)] mb-3">
        {r.badge}
      </span>
      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
        {r.title}
      </h1>
      <p className="mt-2 text-xs sm:text-sm text-[var(--muted)]">{r.subtitle}</p>
    </div>
  );
}

interface ResetPasswordFormProps {
  offlineToken?: string;
}

export function ResetPasswordForm({ offlineToken }: ResetPasswordFormProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const l = t.auth.login;
  const s = t.auth.signUp;
  const c = t.auth.changePassword;
  const r = t.auth.resetPassword;

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!validatePassword(newPassword).valid) {
      setError(c.minLengthError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(c.mismatchError);
      return;
    }

    setSaving(true);
    try {
      const res = await completePasswordResetAction({
        newPassword,
        confirmPassword,
        offlineToken,
      });

      if (!res.success) {
        const mapped =
          res.error?.includes('Recovery session')
            ? r.invalidSessionError
            : res.error || c.failedFallback;
        setError(mapped);
        setSaving(false);
        return;
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('fgr-auth-changed'));
      }
      const nextUrl = res.email
        ? `/login?reset=success&email=${encodeURIComponent(res.email)}`
        : '/login?reset=success';
      router.push(nextUrl);
      router.refresh();
    } catch {
      setError(c.failedFallback);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
          {error}
        </div>
      )}

      <PasswordInput
        id="rp-new"
        name="newPassword"
        label={r.newLabel}
        value={newPassword}
        onChange={setNewPassword}
        autoComplete="new-password"
        minLength={8}
        required
        hint={s.passwordHint}
        showAria={l.showPasswordAria}
        hideAria={l.hidePasswordAria}
      />

      <PasswordInput
        id="rp-confirm"
        name="confirmPassword"
        label={r.confirmLabel}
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
        disabled={saving}
        className="mt-2 w-full rounded-xl bg-[var(--gold)] py-3 text-sm font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
      >
        {saving ? r.savingBtn : r.submitBtn}
      </button>
    </form>
  );
}
