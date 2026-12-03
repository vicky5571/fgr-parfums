'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { loginAction } from '../../actions/auth.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { ForgotPasswordPanel } from './ForgotPasswordPanel.tsx';
import { PasswordInput } from './PasswordInput.tsx';
import { SignUpFormPanel } from './SignUpFormPanel.tsx';

export function LoginCardHeader() {
  const { t } = useLanguage();
  const l = t.auth.login;

  return (
    <div className="text-center mb-6">
      <span className="inline-block rounded-full bg-[var(--gold-soft)] px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[var(--gold-strong)] border border-[var(--gold-border)] mb-3">
        {l.badge}
      </span>
      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">{l.title}</h1>
      <p className="mt-2 text-xs sm:text-sm text-[var(--muted)]">{l.subtitle}</p>
    </div>
  );
}

interface LoginFormProps {
  nextPath?: string;
  initialEmail?: string;
  initialMode?: 'signin' | 'signup';
  resetBanner?: 'success' | 'error';
  verifyBanner?: 'success' | 'error';
}

export function LoginForm({
  nextPath,
  initialEmail = '',
  initialMode = 'signin',
  resetBanner,
  verifyBanner,
}: LoginFormProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const l = t.auth.login;
  const f = t.auth.forgotPassword;
  const r = t.auth.resetPassword;

  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>(initialMode);
  const [signInEmail, setSignInEmail] = useState(initialMode === 'signin' ? initialEmail : '');
  const [signUpSeedEmail, setSignUpSeedEmail] = useState(initialMode === 'signup' ? initialEmail : '');
  const [error, setError] = useState<string | null>(null);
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

    if (typeof window !== 'undefined') window.dispatchEvent(new Event('fgr-auth-changed'));
    router.push(result.redirectTo || '/account');
    router.refresh();
  }

  function switchMode(nextMode: 'signin' | 'signup' | 'forgot', nextEmail?: string) {
    if (nextEmail !== undefined) setSignInEmail(nextEmail);
    setSignUpSeedEmail('');
    setMode(nextMode);
    setError(null);
  }

  if (mode === 'forgot') {
    return (
      <ForgotPasswordPanel
        email={signInEmail}
        onChangeEmail={setSignInEmail}
        onBack={() => switchMode('signin')}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label={l.title}
        className="grid grid-cols-2 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-1 gap-1"
      >
        {(['signin', 'signup'] as const).map((tab) => {
          const active = mode === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchMode(tab)}
              className={`rounded-lg py-2 font-mono text-xs font-semibold uppercase tracking-wider transition cursor-pointer ${
                active
                  ? 'bg-[var(--gold)] text-[var(--gold-ink)] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {tab === 'signin' ? l.signInTab : l.signUpTab}
            </button>
          );
        })}
      </div>

      {mode === 'signup' ? (
        <SignUpFormPanel
          nextPath={nextPath}
          initialEmail={signUpSeedEmail}
          onSwitchToSignIn={(registeredEmail) => switchMode('signin', registeredEmail)}
        />
      ) : (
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
          {verifyBanner === 'success' && !error && (
            <div className="rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] p-3 text-xs text-[var(--ok-text)]">
              {l.verifySuccessBanner}
            </div>
          )}
          {verifyBanner === 'error' && !error && (
            <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
              {l.verifyErrorBanner}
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
              autoComplete="username"
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="none"
              required
              value={signInEmail}
              onChange={(e) => setSignInEmail(e.target.value)}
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
      )}
    </div>
  );
}
