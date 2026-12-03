'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { changeOwnPasswordAction } from '../../actions/auth.ts';
import { validatePassword } from '../../lib/auth-state.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { PasswordInput } from './PasswordInput.tsx';

interface ChangePasswordFormProps {
  onSuccess?: () => void;
}

export function ChangePasswordForm({ onSuccess }: ChangePasswordFormProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const l = t.auth.login;
  const c = t.auth.changePassword;

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError(c.currentRequiredError);
      return;
    }
    if (!validatePassword(newPassword).valid) {
      setError(c.minLengthError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(c.mismatchError);
      return;
    }
    if (newPassword === currentPassword) {
      setError(c.samePasswordError);
      return;
    }

    setSaving(true);
    try {
      const res = await changeOwnPasswordAction({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (!res.success) {
        const mapped =
          res.error === 'Current password is incorrect.'
            ? c.incorrectCurrentError
            : res.error || c.failedFallback;
        setError(mapped);
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess(c.successMsg);
      router.refresh();
      onSuccess?.();
    } catch {
      setError(c.failedFallback);
    } finally {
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
      {success && (
        <div className="rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] p-3 text-xs text-[var(--ok-text)]">
          {success}
        </div>
      )}

      <PasswordInput
        id="cp-current"
        name="currentPassword"
        label={c.currentLabel}
        value={currentPassword}
        onChange={setCurrentPassword}
        autoComplete="current-password"
        required
        showAria={l.showPasswordAria}
        hideAria={l.hidePasswordAria}
      />

      <PasswordInput
        id="cp-new"
        name="newPassword"
        label={c.newLabel}
        value={newPassword}
        onChange={setNewPassword}
        autoComplete="new-password"
        minLength={8}
        required
        hint={t.auth.signUp.passwordHint}
        showAria={l.showPasswordAria}
        hideAria={l.hidePasswordAria}
      />

      <PasswordInput
        id="cp-confirm"
        name="confirmPassword"
        label={c.confirmLabel}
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
        className="mt-2 w-full rounded-xl bg-[var(--gold)] py-2.5 text-sm font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
      >
        {saving ? c.savingBtn : c.submitBtn}
      </button>
    </form>
  );
}
