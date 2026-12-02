'use client';

import React, { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { logoutAction } from '../../actions/auth.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { isSupabaseConfigured } from '../../lib/supabase/env.ts';
import {
  clearBrowserAuthState,
  useBrowserAuthState,
} from '../../lib/use-backoffice-auth.ts';

interface AdminAccountMenuProps {
  onOpenChangePassword: () => void;
}

export function AdminAccountMenu({ onOpenChangePassword }: AdminAccountMenuProps) {
  const { t } = useLanguage();
  const m = t.auth.portal.adminMenu;
  const roles = t.auth.account.roles;
  const { role, email } = useBrowserAuthState();

  const [open, setOpen] = useState(false);
  const [signingOut, startSignOut] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open]);

  function handleSignOut() {
    setOpen(false);
    startSignOut(async () => {
      if (isSupabaseConfigured()) {
        try {
          const { createClient } = await import('../../lib/supabase/client.ts');
          await createClient().auth.signOut();
        } catch {
          // Proceed cleanly with server cookie revocation
        }
      }
      clearBrowserAuthState();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('fgr-auth-changed'));
      }
      await logoutAction('admin');
    });
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={m.menuAria}
        className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--gold)] hover:text-[var(--gold-strong)] cursor-pointer whitespace-nowrap"
      >
        <span>{m.buttonLabel}</span>
        <svg
          className={`h-3.5 w-3.5 text-[var(--muted)] transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1.5 shadow-xl z-50 [box-shadow:var(--panel-shadow)]"
        >
          <div className="border-b border-[var(--line)] px-3 py-2 mb-1">
            <span className="inline-block rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--gold-strong)]">
              {role ? roles[role] : roles.admin}
            </span>
            {email && (
              <p className="mt-1 truncate font-mono text-[11px] text-[var(--muted)]">{email}</p>
            )}
          </div>

          <Link
            href="/account"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--bg)] hover:text-[var(--gold-strong)]"
          >
            <span>{m.myAccount}</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onOpenChangePassword();
            }}
            className="flex w-full items-center rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--bg)] hover:text-[var(--gold-strong)] cursor-pointer"
          >
            {m.changePassword}
          </button>

          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="md:hidden flex items-center rounded-lg px-3 py-2 text-xs font-medium text-[var(--muted)] transition hover:bg-[var(--bg)] hover:text-[var(--gold-strong)]"
          >
            {m.viewStore}
          </Link>

          <div className="my-1 border-t border-[var(--line)]" />

          <button
            type="button"
            role="menuitem"
            disabled={signingOut}
            onClick={handleSignOut}
            className="flex w-full items-center rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--danger-text)] transition hover:bg-[var(--danger-bg)] disabled:opacity-50 cursor-pointer"
          >
            {signingOut ? m.signingOut : m.signOut}
          </button>
        </div>
      )}
    </div>
  );
}
