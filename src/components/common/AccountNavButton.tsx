'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { UserRole } from '../../types/index.ts';
import { parseRoleFromCookieString } from '../../lib/auth-state.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { isSupabaseConfigured } from '../../lib/supabase/env.ts';
import { getUserRole, isBackofficeRole, isUserBanned } from '../../lib/supabase/roles.ts';

interface AccountNavButtonProps {
  isMobileDrawer?: boolean;
  onNavigate?: () => void;
}

export function AccountNavButton({
  isMobileDrawer = false,
  onNavigate,
}: AccountNavButtonProps) {
  const pathname = usePathname();
  const [role, setRole] = useState<UserRole | null>(null);
  const { t } = useLanguage();
  const n = t.auth.nav;

  useEffect(() => {
    let isMounted = true;
    let unsubAuth: (() => void) | undefined;

    async function checkAuth() {
      if (isSupabaseConfigured()) {
        try {
          const { createClient } = await import('../../lib/supabase/client.ts');
          const supabase = createClient();
          const {
            data: { session },
          } = await supabase.auth.getSession();

          if (isMounted) {
            const user = session?.user;
            setRole(user && !isUserBanned(user) ? (getUserRole(user) ?? 'customer') : null);
          }

          if (!unsubAuth) {
            const {
              data: { subscription },
            } = supabase.auth.onAuthStateChange((_event, nextSession) => {
              if (isMounted) {
                const user = nextSession?.user;
                setRole(user && !isUserBanned(user) ? (getUserRole(user) ?? 'customer') : null);
              }
            });
            unsubAuth = () => subscription.unsubscribe();
          }
        } catch {
          if (isMounted) setRole(null);
        }
      } else if (isMounted) {
        setRole(parseRoleFromCookieString(document.cookie));
      }
    }

    checkAuth();
    const onAuthChanged = () => {
      checkAuth();
    };
    window.addEventListener('frg-auth-changed', onAuthChanged);

    return () => {
      isMounted = false;
      window.removeEventListener('frg-auth-changed', onAuthChanged);
      unsubAuth?.();
    };
  }, [pathname]);

  if (isBackofficeRole(role)) {
    return null;
  }

  const isCustomer = role === 'customer';
  const href = isCustomer ? '/account' : '/login';
  const label = isCustomer ? n.account : n.signIn;
  const ariaLabel = isCustomer ? n.accountAria : n.signInAria;

  if (isMobileDrawer) {
    return (
      <Link
        href={href}
        onClick={onNavigate}
        aria-label={ariaLabel}
        className="font-mono text-xs uppercase tracking-wider py-2 flex items-center justify-between text-[var(--ink)] hover:text-[var(--gold)] border-t border-[var(--line)] pt-3 transition-colors"
      >
        <span>{label}</span>
        <span className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
          {isCustomer ? '/account' : '/login'}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className="hidden md:inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ink)] transition-all hover:border-[var(--gold)] hover:text-[var(--gold)] active:scale-95"
    >
      {label}
    </Link>
  );
}
