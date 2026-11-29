'use client';

import React from 'react';
import Link from 'next/link';
import type { AuthenticatedActor } from '../../types/index.ts';
import { logoutAction } from '../../actions/auth.ts';
import { isBackofficeRole } from '../../lib/supabase/roles.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { ChangePasswordForm } from './ChangePasswordForm.tsx';
import { MustChangePasswordNotice } from './MustChangePasswordNotice.tsx';

interface AccountDashboardClientProps {
  actor: AuthenticatedActor;
}

export function AccountDashboardClient({ actor }: AccountDashboardClientProps) {
  const { t } = useLanguage();
  const a = t.auth.account;
  const c = t.auth.changePassword;
  const isStaff = isBackofficeRole(actor.role);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--line)] pb-6">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--gold-strong)]">
            {a.eyebrow}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[var(--ink)]">{a.title}</h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">{a.subtitle}</p>
        </div>

        <div className="flex items-center gap-2.5">
          {isStaff && (
            <Link
              href="/admin"
              className="rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3.5 py-2 font-mono text-xs font-semibold text-[var(--gold-strong)] transition hover:bg-[var(--gold)] hover:text-[var(--gold-ink)]"
            >
              {a.backofficeBtn}
            </Link>
          )}
          <form action={() => logoutAction('account')}>
            <button
              type="submit"
              onClick={() => {
                if (typeof window !== 'undefined') window.dispatchEvent(new Event('frg-auth-changed'));
              }}
              className="rounded-xl border border-[var(--control-line)] bg-[var(--surface)] px-4 py-2 font-mono text-xs font-medium text-[var(--ink)] transition hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
            >
              {a.signOutBtn}
            </button>
          </form>
        </div>
      </div>

      {actor.mustChangePassword && <MustChangePasswordNotice />}

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-5 [box-shadow:var(--panel-shadow)]">
        <div>
          <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {a.nameLabel}
          </span>
          <p className="mt-1 text-sm font-medium text-[var(--ink)]">{actor.fullName || a.unnamed}</p>
        </div>
        <div>
          <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {a.emailLabel}
          </span>
          <p className="mt-1 text-sm font-mono text-[var(--ink)] break-all">{actor.email}</p>
        </div>
        <div>
          <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {a.roleLabel}
          </span>
          <span className="mt-1 inline-block rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--gold-strong)]">
            {a.roles[actor.role]}
          </span>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-6 [box-shadow:var(--panel-shadow)] space-y-5">
        <div className="border-b border-[var(--line)] pb-4">
          <h2 className="font-serif text-lg font-bold text-[var(--ink)]">{c.sectionTitle}</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">{c.sectionSubtitle}</p>
        </div>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
